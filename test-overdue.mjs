import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path,{join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
const mod=f=>import(pathToFileURL(join(process.cwd(),f)));
const self=process.argv[1];
const stage=process.argv[2];
const root=process.argv[3];
if(stage && (!['first','restart','verify'].includes(stage)||!root||!/^whale-repeat-[a-z0-9]+$/i.test(path.basename(root)) || path.dirname(path.resolve(root))!==path.resolve('.artifacts/tests'))) throw Error('invalid test root');
if(!stage){
 const {temporaryDirectory}=await mod('tests/temporary-directory.ts');
 test("due during downtime, no replay on second restart",async()=>{
 const dir=await temporaryDirectory('whale-repeat-');
 for(const part of ['first','restart','verify']){
 if(part==='restart')await new Promise(r=>setTimeout(r,1000));
 const p=spawnSync(process.execPath,[self,part,dir],{encoding:'utf8',timeout:35000});
 console.log(p.stdout.slice(0,600),p.stderr.slice(-800));assert.equal(p.status,0);
 }
 });
}else{
 const {boot}=await mod('core/index.ts');
 const put=(p,t)=>fs.writeFileSync(join(root,p),t);
 if(stage==='first'){
 fs.mkdirSync(join(root,'config'));
 put('a.md','测试');
 put('config/config.json',JSON.stringify({log:{level:"error"},web:{port:0},providers:[{id:"test",base_url:"https://unused.invalid/v1",api_key:"synthetic"}],models:[{id:"chat",name:"Test",provider:"test",model:"test",type:"chat",context_window:32000}],model_bindings:{chat:"chat"},personas:{a:{name:"A",file:"a.md",permission:"full"}},channels:{web:{persona:"a",permission:"full"}},memory:{root:"memory",budget_tokens:6000}}));
 for(const id of ['autonomy','qq']){
 fs.mkdirSync(join(root,'plugins',id),{recursive:true});
 put('plugins/'+id+'/plugin.yaml','id: '+id+'\nname: Mock '+id+'\ndescription: Isolated\nversion: 1.0.0\napiVersion: "1"\n');
 }
 const q=fs.readFileSync(new URL('./qq-main.js',import.meta.url),'utf8');
 put('plugins/qq/index.ts',`import {createHash} from 'node:crypto';
 const digest=v=>createHash("sha256").update(JSON.stringify(v)).digest("hex");
 const object=x=>x,account=x=>x,safeError=e=>e.message,QQError=Error;
 `+q.slice(q.indexOf("function reportSignature"),q.indexOf("// src/gallery-send.ts"))+`
 export function apply(ctx){
 let sent=0;
 registerQQTools(ctx,()=>({config:{permission:"full",accountId:"mock"},sendText:async()=>{sent++;return {status:"sent"}}}));
 ctx.provide("qq",{count:()=>sent});
 }`);
 put('plugins/autonomy/plugin.yaml',fs.readFileSync(join(process.cwd(),'plugins/autonomy/plugin.yaml')));
 for(const f of ['runtime','web','index','config','storage','qq-continuation','qq-interruption']){
 let src=fs.readFileSync(['runtime','web'].includes(f)?new URL('./autonomy-'+f+'.ts',import.meta.url):join(process.cwd(),'plugins/autonomy/src',f+'.ts'),'utf8');
 if(f==='index')src=src.replace('new Autonomy(ctx)','new Autonomy(ctx,{timers:false})').replace("ctx.provide('autonomy', {", `ctx.provide('autonomy',{
 async seed(id){
  await runtime.configure({...runtime.config,enabled:true,mode:'adaptive',distantMultiplier:2},runtime.configRevision);
  return runtime.intents.change(id,{action:'remember',kind:'agreement',requestId:'seed1',text:'隔离提醒',source:'conversation',evidence:'模拟提醒',dueAt:new Date(Date.now()+800).toISOString()})
 },tick:()=>runtime.tick(),`);
 put('plugins/autonomy/'+f+'.ts',src);
 }
 }
 const app=await boot(root);
 try{
 const id=await app.sessions.current();
 const act=app.runtime.services.get('autonomy').value;
 const qq=app.runtime.services.get('qq').value;
 if(stage==='first'){
 await act.seed(id);assert.equal((await act.status()).intents.length,1);console.log('seeded',process.pid);
 }else{
 let n=0;
 app.llm.chat=async req=>{
 const runId=(await act.status()).running.id;
 const args=n===0?{userId:"10001",messageId:"alarm",text:"定时测试"}:{runId,decision:"acted",reason:"模拟已执行"};
 assert.ok(n<2);
 return {text:"",toolCalls:[{id:'tool'+n,name:n++===0?'qq_send_message':'autonomy_finish',arguments:JSON.stringify(args)}]};
 };
 await act.tick();
 for(let j=0;j<100 && !(await act.status()).runs.some(r=>r.phase==='completed');j++)await new Promise(r=>setTimeout(r,50));
 await act.tick();
 const st=await act.status();
 console.log('after boot',process.pid,st.runs.map(r=>[r.phase,r.trigger,r.reason]),'deliveries',await qq.count());
 assert.equal(st.runs.length,1);assert.equal(st.runs[0].phase,'completed');assert.equal(st.runs[0].trigger,'agreement');assert.equal(await qq.count(),stage==='verify'?0:1);
 }
 }finally{await app.close()}
}
