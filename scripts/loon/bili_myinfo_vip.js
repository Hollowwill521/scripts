/// bili_myinfo_vip.js — 哔哩哔哩大会员（账号信息响应侧，Loon 版）
/// 改编自墨鱼手记(ddgksf2013.top)的 bili_myinfo_vip.js，原远程脚本已失效
///
/// 原理：把 /x/v2/account/ (myinfo) 响应里的 vip 字段改成"年度大会员"，
///      仅影响 App 界面显示（我的页面-大会员状态），不改播放画质
///      （画质由请求侧的 bilibili.vip.js 负责）。
///
/// 用法（Loon 新版语法）：
///   response if ${url} ~ = /^https?:\/\/app\.bilibili\.com\/x\/v2\/account\//i
///   then script("bili_myinfo_vip.js")
///   with requires_body=true, timeout=60

let body = $response.body;
let finished = false;
if (body) {
    try {
        const data = JSON.parse(body);
        if (data && data.data) {
            const vip = data.data.vip || {};
            const due = Math.floor(Date.now() / 1000) + 10 * 365 * 24 * 3600;
            data.data.vip = Object.assign({}, vip, {
                type: 2,            // 2 = 年度大会员
                status: 1,          // 1 = 生效中
                due_date: due,      // 十年后到期
                label: '年度大会员',
                label_path: '脉频大会员',
                avatar: vip.avatar || '',
                nickname: vip.nickname || ''
            });
            $done({ body: JSON.stringify(data) });
            finished = true;
        }
    } catch (e) {
        // JSON 解析失败或结构异常：原样放行
    }
}
if (!finished) $done({});
