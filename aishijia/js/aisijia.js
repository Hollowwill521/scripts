// 爱视家（dvr163.com）去广告 - 跨平台响应改写
// 兼容 Surge / Loon / Stash / Quantumult X（统一 $request/$done API）
var BODIES = {
  "/app_adv/adv": "{\"count\":0,\"list\":[]}",
  "getOperationSlotList": "{\"ack\":\"200\",\"msg\":\"ok\",\"data\":{\"list\":[]}}",
  "ThirdAdAppApi": "{\"ack\":\"200\",\"msg\":\"ok\",\"data\":{\"list\":[]}}",
  "distributorMallCustomization": "{\"ack\":\"200\",\"msg\":\"ok\",\"data\":{\"ossCloudBootPage\":{\"app_url\":\"\",\"app_img\":\"\"},\"enabledService\":[]}}",
  "getFreeCloudGoods": "{\"ack\":\"200\",\"msg\":\"ok\",\"data\":{\"list\":[]}}",
  "/custom/clist": "{\"ack\":\"200\",\"msg\":\"ok\",\"data\":{\"count\":0,\"list\":[],\"cloud_trial_goods_ids\":[],\"openCloudTipForViewFullVidel\":false,\"custom_display\":[]}}",
  "getUserAndDeviceService": "{\"ack\":\"200\",\"msg\":\"ok\",\"data\":{\"list\":[],\"is_show_ad\":0,\"count\":0}}",
  "getVideoDemoToList": "{\"ack\":\"200\",\"msg\":\"ok\",\"data\":{\"list\":[]}}",
  "getDeviceEligibleGoods": "{\"ack\":\"200\",\"msg\":\"ok\",\"data\":{\"pay_list\":[],\"list\":[],\"count\":0}}"
};
var url = $request.url;
for (var key in BODIES) {
  if (url.indexOf(key) !== -1) {
    $done({
      status: 200,
      headers: { "Content-Type": "application/json" },
      body: BODIES[key]
    });
    return;
  }
}
$done();
