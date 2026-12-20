# 微付乐充电小程序去广告（washpayer.com）

「扫描自助服务管家（微付乐）」微信小程序（appId `wx10c33a420290536a`）的去广告跨平台插件。
数据基线：2026-12-17 Surge 抓包（session `2026-12-17-073254`，`www.washpayer.com`，342 条请求）。

## 目录

```
washpayer/
├── surge/washpayer.sgmodule    # Surge 模块（Map Local 静态 + Body Rewrite jq 字段手术）
├── loon/washpayer.lpx          # Loon 插件（Script http-response 接单一 JS）
├── qx/washpayer.qx.conf        # QX 配置片段（rewrite_local + filter_local + hostname）
├── stash/washpayer.stoverride  # Stash 覆写（http.script + script-providers）
├── js/washpayer.js             # 单一跨平台 JS（$request.url indexOf 匹配 → $done）
├── data/endpoints.json         # 单一数据基线（各平台由此派生）
├── gen.py                      # 派生脚本（改 endpoints.json 后重跑）
└── README.md
```

## 安装

- **Surge**：导入 `surge/washpayer.sgmodule`
- **Loon**：添加 `loon/washpayer.lpx`
- **QX**：把 `qx/washpayer.qx.conf` 三个段并入对应分区
- **Stash**：导入 `stash/washpayer.stoverride`

## 广告点与处理方式

| # | 端点（www.washpayer.com） | 用途 | 处理 |
|---|---|---|---|
| 1 | `/miniuser/wechat/getMiniAdConfig` | 小程序第三方广告位：`thirdPartyAd.splash` / `banner.receipt` / `interstitial.receipt`（APID 广告位 ID） | Map Local：`adSource=""`、`enabledPages=[]`、三个广告位 ID 置空 |
| 2 | `/user/getOnsale` | 促销 / 广告弹窗（`onsaleId` 驱动弹窗） | Map Local：`payload={}` |
| 3 | `/ad/getPayAfterAd` | 支付后广告（H5 阅读广告 / 支付成功跳转） | Map Local：`adShow="noshow"`（服务端无广告时本来就是这个值） |
| 4 | `/miniuser/supportMiniAppInfo` | 引导页“温馨提示：可能有第三方广告” | 字段手术：`showAdTip=false`、`showSplashAd=false`、`simpleGuidePage=true`（极简引导页，只剩“启动设备”按钮） |
| 5 | `/user/message/equipmentPara` | 设备参数里的支付后/使用后广告开关 | 字段手术：`payAfterAd=false`、`payAfterUse=false`（保留其余 35 个业务字段） |
| 6 | `/common/getReceipt` | 回执页广告（浮窗 / 跳转 / 横幅 `adInfo`） | 字段手术：`payload.adInfo=null` |

另外：`H5 页面`里的口令广告脚本 `n.59ni.com/js/*.js`（跳 `m.adyounger.com`）在 [Rule] 里 reject（`59ni.com` / `adyounger.com`）。`washpayer.com` 走 DIRECT + 拒绝 QUIC（强制回落 TCP 走 MITM）。

## 平台差异

| | Surge | Loon / QX / Stash |
|---|---|---|
| 静态空响应（1-3） | `[Map Local]` 原生 | 走 `js/washpayer.js` 的 `$done` 返回 |
| 字段手术（4-6） | `[Body Rewrite] http-response-jq`（本机 Surge 6.100.0 build 4027 的 JS 脚本引擎出现 `$done` 超时，故不用 Script） | `js/washpayer.js` JSON 改字段后 `$done` |

## 注意事项

- 响应体是 brotli 压缩的 JSON（`content-encoding: br`）；Map Local 直接返回 `application/json` 明文，前端正常解析。
- 字段手术只改广告相关开关，不做整段替换（避免业务字段缺失导致页面异常）。
- 小程序更新后接口/字段变化 → 重新抓包，更新 `data/endpoints.json` 后跑 `python3 gen.py` 重新派生。

## 扫码直达小程序充电页（302）

设备二维码内容是 `http://www.washpayer.com/userLogin?l=<logicalCode>`。插件加了一条 302 重定向：扫码打开该链接时，直接跳转到微信明文 URL Scheme，微信内置浏览器会弹出"是否打开小程序"并直达小程序充电页（实测可行）：

```
^https?://www\.washpayer\.com/userLogin\?l=([0-9A-Za-z]+).*   →   weixin://dl/business/?appid=wx10c33a420290536a&path=pages/device/selectPort&query=logicalCode%3D$1&env_version=release   302
```

- 平台写法：Surge `[URL Rewrite] <pat> <loc> 302`；Loon `[Rewrite] <pat> 302 <loc>`；QX `[rewrite_local] <pat> url 302 <loc>`；Stash `http.url-rewrite: - '<pat> <loc> 302'`
- 不再走的官方链路：userLogin → 微信 OAuth → H5 引导页 → 点"启动设备"（`wx-open-launch-weapp`）→ 小程序
- 注意：微信 webview 拦截 JS 自动跳 `weixin://`（试过 Map Local 替换成自动跳转 HTML 会被拦），但 **HTTP 302 重定向可以**（2026-12-20 用户实测）。
- `$1` 是扫码 URL 的 `logicalCode`，任意设备通用。
