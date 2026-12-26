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
 test("whole host restart",async()=>{
 const dir=await temporaryDirectory('whale-repeat-');
 for(const part of ['first','restart']){
 const p=spawnSync(process.execPath,[self,part,dir],{encoding:'utf8',timeout:35000});
 console.log(p.stdout.slice(-500),p.stderr.slice(-800));assert.equal(p.status,0);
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
  const replies=[];
 const channel=ctx.channels.register({id:"qq",account:"isolated",persona:"a",permission:"full",async send(msg){replies.push(msg.text)}});
 ctx.provide("qq",{count:()=>sent,bind:id=>channel.bind("friend",id),receive:messageId=>channel.receive({peer:"friend",sender:"human",messageId,text:"请再发一遍"}),replies:()=>replies});
 }`);
 for(const f of ['runtime','config','storage','qq-continuation','qq-interruption'])put('plugins/autonomy/'+f+'.ts',fs.readFileSync(f==='runtime'?new URL('./autonomy-runtime.ts',import.meta.url):join(process.cwd(),'plugins/autonomy/src',f+'.ts')));
 put('plugins/autonomy/index.ts',`import {Autonomy} from './runtime.ts';
 export function apply(ctx){ctx.provide("autonomy",{async run(trigger,id){
 if(trigger==='agreement'){
 const dueAt=new Date(Date.now()+5000).toISOString();
 const due={state:'open',kind:'agreement',dueAt,id:'scheduled'};
 const clock={pending:Autonomy.prototype.pending,checking:false,stopped:false,selected:async()=>id,jobs:new Map(),recover:async()=>{},refreshingQq:true,
   now:()=>Date.parse(dueAt)-1,current:id,armedSince:Date.now(),intents:{list:async()=>[due]},
   state:async()=>({claims:{}}),config:{enabled:true,sleep:[],timezone:'Asia/Shanghai'},qq:{ready:async()=>false,recoveryAccount:async()=>null},
   nextCheck:Infinity,begin:async(s,t,list)=>{clock.fired=t;clock.count=(clock.count??0)+1;clock.state=async()=>({claims:{['scheduled:'+dueAt]:'done'}})}};
 await Autonomy.prototype.tick.call(clock);
 if(clock.count)throw Error('early');
 clock.now=()=>Date.parse(dueAt);
 await Autonomy.prototype.tick.call(clock);
 await Autonomy.prototype.tick.call(clock);
 if(clock.count!==1||clock.fired!=='agreement')throw Error('wrong trigger');
 trigger=clock.fired;
}
const job={completed:true,id:'test',session:id,controller:new AbortController()};
 await Autonomy.prototype.execute.call({intents:{list:async()=>[]},state:async()=>({runs:[]}),now:Date.now,config:{timezone:'Asia/Shanghai'},ctx:{sessions:{enqueueTransient:async data=>ctx.sessions.enqueueTransient({...data,beforeRun:()=>true})}},jobs:new Map(),prompt:()=>"isolated test"},job,{trigger,agreements:[]});
 }});}`);
 }
 const app=await boot(root);
 try{
 const id=await app.sessions.current();
 const act=app.runtime.services.get('autonomy').value;
 const qq=app.runtime.services.get('qq').value;
 let seq=0;
 const run=async(trigger,label)=>{
 let n=0;
 const text=trigger==='agreement'?'补交每日汇报。你设置了这条固定的日程提醒，今天也请按时完成材料整理和记录。':stage==='first'?'补交欠的答案。为什么反复发视频？今天查了执行档案又看了最新的视频，给出说明。':'今天补上欠的答案。为什么总是反复发一个视频的消息？前面仍然有问题，所以我再来汇报。';
 app.llm.chat=async req=>{if(n++===1)console.log(label,JSON.stringify(req.messages.at(-1)).slice(0,110));return n===1?{text:"",toolCalls:[{id:'t'+(++seq),name:"qq_send_message",arguments:JSON.stringify({userId:"10001",messageId:label,text})}]}:{text:"ok",toolCalls:[]}};
 await act.run(trigger,id);
 };
 await run("random",stage);
 console.log(stage,process.pid,"sent",await qq.count());
 assert.equal(await qq.count(),stage==='first'?1:0);
 if(stage==='restart'){
 await run('agreement','alarm1');await run('agreement','alarm2');assert.equal(await qq.count(),2);
 const answer="补交欠的答案。为什么反复发视频？今天查了执行档案又看了最新的视频，给出说明。";
 app.llm.chat=async()=>({text:answer,toolCalls:[],usage:{prompt_tokens:10,completion_tokens:8}});
 await qq.bind(id);
 for(const k of ["incoming1","incoming2"])assert.equal((await qq.receive(k)).status,"sent");
 assert.deepEqual(await qq.replies(),[answer,answer]);console.log("normal replies: 2/2");
 }
 }finally{await app.close()}
}
