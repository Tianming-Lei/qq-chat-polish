# QQ 文字与分享卡片

## 2026.12.26.1 自主汇报去重

仅随机唤醒触发的 QQ 私聊汇报参与查重。普通对话、到期约定、自行安排、手动唤醒及续发不走这道检查。核对当前会话最近 72 小时内至多 8 条已行动摘要，不把历史摘要当作送达回执。

按会话、账号和收件人区分，在 QQ 插件本地 random-report-receipts-v1.json 保存最近 36 小时内至多 96 条成功汇报的时间及指纹，过期记录在后续成功写入时淘汰。不保存原文或账号明文。更新前已发送的消息无法补建指纹。相似度判断可能漏判或误判。原有投递账本仍处理同一动作的重试。缓存写入失败时保留本次发送结果，跨进程去重可能不生效。

适配 QQ 0.26.0 与[自主性插件 0.6.3](https://github.com/iinukami/whalelife-plugin-autonomy)。没有自主插件时跳过对应文件，去重功能需两个插件配套。安装后重开鲸鱼。QQ 文字包、B 站卡片包与合集使用相同文件，保留安装记录以便按逆序卸载。

隔离回归可在鲸鱼源码根目录用 Node 24 运行 node 补丁目录/test-restart.mjs。需安装自主性插件及开发依赖。测试使用模拟模型与本地接收端，不发送 QQ 消息。

## 2026.12.20.3 功能实测

修复群聊中 JSON、Ark 和 share 视频卡片只显示占位文字的问题。验证重复事件过滤、分段回复、首段引用和发送回执。使用隔离收发端测试，未向真实群发送消息。与 bilibili-share-card 共享同一份 QQ 主文件。

## 2026.12.20.2 更新与卸载

安装后请保留本目录和鲸鱼 backups 下的安装记录。双击本包的 **卸载补丁.bat**，按编号选择匹配的安装记录，输入大写 YES 确认。自定义目录使用 PowerShell 运行 `.\remove-module.ps1 -Root '鲸鱼目录' -ComfyRoot 'ComfyUI目录'`。先关闭对应程序和守护任务，保留脚本供校验。多个包共享文件时按安装的逆序恢复。恢复前会再次备份，发现未知修改即停止。合集按整次安装还原。没有安装记录时不能自动还原手工覆盖的文件。


用于 [QQ 插件](https://github.com/iinukami/whalelife-plugin-qq)。清理展示用 Markdown 时保护代码、链接和标识符。关闭分段后仍有长消息保护。分享卡片不再记录原文。更新后重载 QQ 和群聊模块。与 bilibili-share-card 共用 qq-main.js，diffs 对应 originals 中的历史基线。

## 安装与恢复

2026.12.20 社区修改版，源自 [WhaleLife](https://github.com/iinukami/whalelife)。请保留许可与来源说明。对照版本为 core 0.1.16、gallery 0.1.4、vision 0.5.0、QQ 0.26.0、群聊 0.6.10、Studio 0.2.26。其他版本先手工合并。旧版本可在 before-20261220 标签查看。

下载本仓库 main 或 zip 分支内的模块压缩包，完整解压。在目录中打开 Windows PowerShell。先预检，再停止受影响的程序并应用。默认目录为 D:\whalelife 和 D:\ComfyUI。可用 -Root 和 -ComfyRoot 指定目标，启动器内置路径需另行核对。

```powershell
.\apply.ps1 -DryRun
.\apply.ps1
.\verify.ps1
```

manifest.json 列出源文件、安装位置和已知版本哈希。发现未知版本会停止，不要绕过检查。脚本会备份改动文件到鲸鱼根目录下的 backups 并输出路径。需要回滚时先停止相关程序，再运行 .\apply.ps1 -Restore '对应备份目录'。多模块按安装逆序恢复。校验只能检查一致性，不能证明文件来源。安装后重新启动对应进程。

## 对应文件

| 仓库文件 | 安装位置 |
|---|---|
| qq-group-index.ts | plugins/qq/sub/group/index.ts |
| qq-main.js | plugins/qq/main.js |
| autonomy-runtime.ts | plugins/autonomy/src/runtime.ts |
