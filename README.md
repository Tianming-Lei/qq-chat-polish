# QQ 模组补丁 · 聊天文字打磨（qq-chat-polish）

让 QQ（私聊 + 群聊）出口的文本更干净：去掉 Markdown 符号、右括号不跨气泡拆段、
原图引用里补上"要看原图就调 gallery_view"的工具提示。

> 上游与依赖 ｜ 上游 WhaleLife 主库：https://github.com/iinukami/whalelife ；QQ 插件源码：https://github.com/iinukami/whalelife-plugin-qq
## 文件

| 文件 | 装到 | 作用 |
|---|---|---|
| `qq-main.js` | `plugins\qq\main.js` | 私聊：`stripChatMarkdown` 去 Markdown、`joinClosingBrackets` 收回右括号、`balanceTexts` 兜底合并、原图引用带 gallery_view/gallery_collect 提示 |
| `qq-group-index.ts` | `plugins\qq\sub\group\index.ts` | 群聊：`splitReply` / `send` 各剥一次 Markdown |
| `originals\` / `diffs\` | 本仓库 | 与官方原版的 diff，插件升级后可尝试移植（`git apply -3` 仅作对照，不要直打安装目录） |

## 怎么装

1. 覆盖 `plugins\qq\main.js`、`plugins\qq\sub\group\index.ts`；
2. 控制台重载 qq（`POST /api/plugin {"id":"qq","action":"reload"}`）。

## 注意

- 本模块里的 `qq-main.js` 是**最新版完整文件**（同时含 B 站分享卡解析，见
  [bilibili-share-card] 模块）——想只装文字打磨，就只拷 `qq-group-index.ts`，
  并按本模块 `diffs\qq-main.diff` 挑文字相关行。
- 文件内中文一律 `\uXXXX` 转义（保持 ASCII）；上游更新后按 diff 对照移植。

## License

MIT
