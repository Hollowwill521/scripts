# 爱视家去广告（dvr163.com）

爱视家 App 的广告位、开屏广告、弹窗、云推广与云存储入口拦截。按 NSNanoCat/util 的跨平台方式组织：同一份数据基线，按各代理的 rewrite 语法派生。

- 数据基线：2026-12-08 Surge 抓包（`openapi.dvr163.com`，413 条请求）
- 端点表：见 `data/endpoints.json`（各平台文件由此派生）

## 目录

```
scripts/
├── surge/aisijia.sgmodule    # Surge 模块（Map Local 静态响应，与已验证配置一致）
├── stash/aishijia.stoverride  # Stash 覆写（.stoverride：rules + http.mock 静态响应）
├── loon/aisijia.loon         # Loon 模块（MitM + Rewrite 静态 respond）
├── qx/
│   ├── aisijia.qx.conf       # QX 配置片段（mitm + rules + rewrite）
│   └── aisijia.js           # QX rewrite 脚本（QX 无静态响应改写，统一走 JS）
└── README.md
```

## 安装

- **Surge**：模块管理 → 从 URL 导入 `surge/aisijia.sgmodule`
- **Stash**：配置模块 → 导入 `stash/aishijia.stoverride`（Stash 覆写文件）
- **Loon**：插件 → 添加 `loon/aisijia.loon`
- **QX**：`qx/aisijia.qx.conf` 中 `[mitm]`/`[rewrite]` 整段粘贴到 conf 末尾，`[rules]` 条目并入 `[rules]` 段；`aisijia.js` 需能被 QX 远程加载（raw 直链）

## 平台差异

| | Surge / Stash | Loon | QX |
|---|---|---|---|
| 响应改写 | Map Local 静态 | Rewrite `action=respond` 静态 | Rewrite + JS 脚本（无静态响应改写） |
| 规则注入 | 模块 [Rule] | 模块无 Rule 段，广告 SDK 域名不拦截（广告位已在 openapi 层拦截） | conf [rules] 段手动并入 |

## 拦截内容

- 广告 SDK 域名：`statisticslinks.com` / `anythinktech.com` / `attrsense.com`（REJECT）
- 广告位接口：`app_adv/adv`、`OperationSlotApi/getOperationSlotList`、`ThirdAdAppApi`、`OssCloudGoods/getFreeCloudGoods`、`VideoDemo/getVideoDemoToList`、`Activities/listAppActivities`（本地空响应）
- 云推广：`distributorMallCustomization` 的开屏页 / 服务栏 / 免费试用弹窗；`custom/clist` 的云试用商品与 `custom_display`（**云存储入口与云回放默认由这条驱动**）
- QUIC：`dvr163.com` 及广告域名的 QUIC 流量阻断（强制回落到 TCP 走 MITM）

## 注意

- **云存储入口移除 = clist 手术**（`cloud_trial_goods_ids=[]`、`openCloudTipForViewFullVidel=false`、`custom_display=[]`）。已验证：只动这一处不闪退；动 `device/device` 的 cap 或清空 `getDeviceEligibleGoods` 商品列表都会闪退（App 强解包）。
- App 更新后接口路径/字段变化 → 重新抓包，更新 `data/endpoints.json` 并重新派生各平台文件。

## 架构（2026-12-08 重构，参照 Yu9191/NeteasemusicAd）

响应改写统一走 **`js/aisijia.js`**（跨平台 `$request`/`$done` API），各平台配置只负责接线：
- Surge：模块内 `[Script]` http-response（Map Local 保留作双保险）
- Loon：`.lpx` `[Script]` 段 `http-response <url> script-path=<js>`
- Stash：`.stoverride` `http.script` 段 `match/script-path`
- QX：`[rewrite_local]` 条目 `url = script-response-body=<js>`

简单场景（整段空响应）也可用原生：Surge Map Local / Loon `reject_dict(200)` / Stash `reject-dict`。
