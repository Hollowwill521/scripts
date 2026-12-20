// 微付乐充电小程序去广告（washpayer.com）- 跨平台响应改写
// 兼容 Surge / Loon / Stash / Quantumult X（统一 $request/$done API）
// 数据基线：2026-12-17 Surge 抓包（www.washpayer.com，342 条请求）
(function () {
  var url = ($request && $request.url) ? $request.url : "";
  var ct = "application/json";

  function bodyString() {
    var b = ($response && $response.body);
    if (typeof b === "string") return b;
    if (!b) return "";
    try {
      if (typeof Uint8Array !== "undefined" && b instanceof Uint8Array) {
        var s = "";
        for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
        return decodeURIComponent(escape(s));
      }
      if (typeof ArrayBuffer !== "undefined" && b instanceof ArrayBuffer) {
        var u = new Uint8Array(b), s2 = "";
        for (var j = 0; j < u.length; j++) s2 += String.fromCharCode(u[j]);
        return decodeURIComponent(escape(s2));
      }
    } catch (e) {}
    return "";
  }
  var raw = bodyString();

  function reply(obj) {
    $done({ status: 200, headers: { "Content-Type": ct }, body: JSON.stringify(obj) });
  }
  function editJson(fn) {
    try {
      var j = JSON.parse(raw);
      var r = fn(j);
      if (r === false) { $done({}); return true; }
      $done({ status: 200, headers: { "Content-Type": ct }, body: JSON.stringify(j) });
      return true;
    } catch (e) { return false; }
  }

  // 1) 小程序第三方广告位配置：清空广告位 ID（开屏 / 回执页 banner / 回执页插屏）
  if (url.indexOf("/miniuser/wechat/getMiniAdConfig") !== -1) {
    reply({
      payload: {
        adSource: "",
        enabledPages: [],
        thirdPartyAd: { splash: "", banner: { receipt: "" }, interstitial: { receipt: "" } }
      },
      result: 1,
      description: ""
    });
    return;
  }

  // 2) 促销 / 广告弹窗接口（onsaleId 驱动弹窗）：无活动
  if (url.indexOf("/user/getOnsale") !== -1) {
    reply({ payload: {}, result: 1, description: "" });
    return;
  }

  // 3) 支付后广告（H5 阅读广告 / 支付成功后跳转广告）
  if (url.indexOf("/ad/getPayAfterAd") !== -1) {
    reply({ payload: { adShow: "noshow" }, result: 1, description: "" });
    return;
  }

  // 4) 引导页：去掉“可能有第三方广告”提示（保留 promotions 等业务字段）
  if (url.indexOf("/miniuser/supportMiniAppInfo") !== -1) {
    editJson(function (j) {
      if (j && j.payload) { j.payload.showAdTip = false; j.payload.simpleGuidePage = true; }
      return true;
    });
    return;
  }

  // 5) 设备参数：关闭「支付后广告 / 使用后广告」开关，其余业务字段原样保留
  if (url.indexOf("/user/message/equipmentPara") !== -1) {
    editJson(function (j) {
      if (j && j.payload) { j.payload.payAfterAd = false; j.payload.payAfterUse = false; }
      return true;
    });
    return;
  }

  // 6) 回执：去掉回执页广告信息（浮窗 / 跳转 / 横幅）
  if (url.indexOf("/common/getReceipt") !== -1) {
    editJson(function (j) {
      if (j && j.payload && j.payload.adInfo) j.payload.adInfo = null;
      return true;
    });
    return;
  }

  $done({});
})();
