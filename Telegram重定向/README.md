# Telegram重定向

把 `t.me` / `telegram.me` / `telegram.dog` 链接 302 到指定 Telegram 客户端，
适用于装了多个客户端、想固定用某一个打开短链的用户。

支持的客户端 Scheme：`tg`（官方）、`sg`（Swiftgram）、`turrit`、`ime`（iMe）、
`ng`（Nagram）、`lingo`、`rg`（RezaGram）。默认 `tg`。

## 安装

- Surge：`surge/Telegram重定向.sgmodule`，在模块参数里改 `app`
- Loon：`loon/Telegram重定向.lpx`，在插件设置里选目标客户端
- Quantumult X：`qx/Telegram重定向.qx.conf`，默认官方；改客户端需在脚本持久化里写 `tg_redirect_app`（如 `rg`）
- Stash：`stash/Telegram重定向.stoverride`，改 `argument` 的值

脚本：`js/Telegram重定向.js`（单一跨平台 JS，各平台配置只负责接线）

## 注意

在其他 App 里直接点 `t.me` 链接时，iOS 通用链接会在系统层打开官方 Telegram，
请求不经过代理工具，插件拦不到。只有链接真正走网络加载时（如粘贴到 Safari 打开）
才会触发重定向。
