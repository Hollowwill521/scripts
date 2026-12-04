/// bilibili.vip.js — 哔哩哔哩大会员（PlayViewUnite 请求侧，Loon 版）
/// 改编自墨鱼手记(ddgksf2013.top)的 bilibili.vip.js，原远程脚本已失效
///
/// 原理：服务器按请求身份(authorization 的 access_key + x-bili-mid +
/// buvid + x-bili-ticket)判定大会员并下发 VIP 画质流，四个头全部换成
/// 大会员账号的即可解锁播放画质。请求体是二进制 protobuf，原样透传。
///
/// 用法（Loon 新版语法）：
///   request if ${url} ~ = /^https:\/\/(grpc\.biliapi\.net|app\.bilibili\.com)\/bilibili\.app\.playerunite\.v1\.Player\/PlayViewUnite/i
///   then script("bilibili.vip.js", "access_key|mid|buvid|x-bili-ticket")
///   with requires_body=true, binary_body_mode=true, timeout=60
///
/// 凭据通过 $argument 传入，格式：access_key|mid|buvid|x-bili-ticket
/// （也可用 key=k&mid=m&buvid=b&ticket=t 形式）
/// 请填写自己的大会员凭据，勿外传配置。未填凭据时请求原样放行。

const raw = (typeof $argument === 'string' ? $argument : '').trim();
let KEY = '', MID = '', BUVID = '', TICKET = '';
if (raw) {
    if (raw.indexOf('|') >= 0) {
        const p = raw.split('|');
        KEY = (p[0] || '').trim();
        MID = (p[1] || '').trim();
        BUVID = (p[2] || '').trim();
        TICKET = (p[3] || '').trim();
    } else {
        const q = {};
        raw.split('&').forEach(function (kv) {
            const i = kv.indexOf('=');
            if (i > 0) q[kv.slice(0, i).toLowerCase()] = decodeURIComponent(kv.slice(i + 1));
        });
        KEY = q['key'] || q['access_key'] || '';
        MID = q['mid'] || '';
        BUVID = q['buvid'] || '';
        TICKET = q['ticket'] || q['x-bili-ticket'] || '';
    }
}

const headers = $request.headers;
if (KEY) {
    // authorization 形如 "identify_v1 <access_key>"，只替换 key 部分
    const auth = headers['authorization'] || headers['Authorization'] || '';
    const m = auth.match(/^(\S+\s+)(\S+)/);
    if (m) {
        headers['authorization'] = m[1] + KEY;
    } else {
        headers['authorization'] = 'identify_v1 ' + KEY;
    }
    delete headers['Authorization'];
}
if (MID) headers['x-bili-mid'] = MID;
if (BUVID) headers['buvid'] = BUVID;
if (TICKET) headers['x-bili-ticket'] = TICKET;

if (!KEY && typeof $done === 'function') {
    // 未配置凭据：仅记录，不改动请求
    try { console.log('[bilibili.vip] 未配置大会员凭据，PlayViewUnite 请求原样放行'); } catch (e) {}
}
$done({ headers: headers });
