/// aisijia.js — 爱视家（dvr163.com）广告位 / 云推广 / 云存储入口拦截 · Quantumult X rewrite
/// 配套 rewrite 规则：update-type=response, script-path=<本文件 raw 地址>
/// 依赖：无（QX 原生 $request / $response / $done）
/// 数据基线：2026-12-08 Surge 抓包（openapi.dvr163.com / NewAppApi）

var RULES = {
  "/app_adv/adv": "{\"count\":0,\"list\":[]}",
  "/NewAppApi/OperationSlotApi/getOperationSlotList": "{\"ack\":\"200\",\"msg\":\"ok\",\"data\":{\"list\":[]}}",
  "/NewAppApi/ThirdAdAppApi/adExposureRatioControl": "{\"ack\":\"200\",\"msg\":\"ok\",\"data\":{\"contentChanged\":0}}",
  "/NewAppApi/OssCloudGoods/getFreeCloudGoods": "{\"ack\":\"200\",\"msg\":\"ok\",\"data\":{\"goods_count\":0,\"goods_list\":[]}}",
  "/NewAppApi/VideoDemo/getVideoDemoToList": "{\"ack\":\"200\",\"msg\":\"ok\",\"data\":[]}",
  "/NewAppApi/Activities/listAppActivities": "{\"ack\":\"200\",\"msg\":\"ok\",\"data\":{\"list\":[]}}",
  "/NewAppApi/DvasApi/getUserAndDeviceService": "{\"ack\":\"200\",\"msg\":\"ok\",\"data\":{\"list\":[],\"is_show_ad\":0,\"count\":0}}",
  "/NewAppApi/DvasApi/distributorMallCustomization": "{\"ack\":\"200\",\"msg\":\"ok\",\"data\":{\"ossCloudBootPage\":[],\"enabledService\":[],\"ossCloudStore\":[{\"companyId\":1801,\"goodsDisplayStyle\":1,\"priceDisplayStyle\":2,\"noSlotDeviceServicePurchaseGuideSwitch\":0,\"averagePriceStyle\":3}],\"storageCardAssurance\":{\"orderListSwitch\":0,\"storeSwitch\":[{\"companyId\":1801,\"open\":1}]},\"homePopUpForFreeTrialAutoRenewalPackage\":[],\"wechatCallStore\":[],\"shareDevicePermissionSwitch\":[{\"alarmMessagePushSwitch\":1,\"cloudPlaybackViewSwitch\":1,\"cloudServiceBuySwitch\":1,\"companyId\":1801,\"deviceShareLimit\":\"10\"}],\"defaultMarketingSwitches\":{\"ossCloudStore\":[1,2]},\"ossCloudStoreVersion\":1,\"unpaidOrderReminderPositions\":[1]}}",
  "/custom/clist?method=list": "{\"sslSwitch\":0,\"appCustomSwitch\":{\"hotStart\":1,\"hideDevEditPwd\":1,\"hideInclusiveMultiChannelDevEditPwdInlet\":0,\"inclusiveMultiChannelDevEditPwd\":1,\"hideBluetoothRestartForOwner\":0,\"hideBluetoothRestartForSharer\":0,\"hideBluetoothRestartForAdmin\":1,\"openCloudTipForViewFullVidel\":1,\"modelSwitchConfigStatus\":1,\"hideDualScreenMode\":1,\"definitionStatus\":1},\"custom_display\":[],\"realIp\":\"112.232.110.244\",\"newPayConfig\":{\"newPaySwitch\":1,\"appVersion\":\"1.0.0\"},\"openCloudTips\":\"\u5f00\u4e91\u5b58\",\"IOT4G\":1,\"cloudExpirationReminder\":{\"A\":\"7-9\",\"B\":\"5-7\"},\"maxPreviewDuration\":20,\"alarmReplayDurationForNoCloudUser\":10,\"companyIdAppCustomSwitch\":[{\"hotStart\":1,\"hideDevEditPwd\":1,\"hideInclusiveMultiChannelDevEditPwdInlet\":0,\"inclusiveMultiChannelDevEditPwd\":1,\"hideBluetoothRestartForOwner\":0,\"hideBluetoothRestartForSharer\":0,\"hideBluetoothRestartForAdmin\":1,\"openCloudTipForViewFullVidel\":1,\"modelSwitchConfigStatus\":1,\"hideDualScreenMode\":1,\"definitionStatus\":1,\"companyId\":1801}],\"companyIdAppConfig\":[{\"companyId\":1801}],\"modelPixelChangeConfig\":[{\"model\":\"C3L-Y-A6\",\"value\":\"1280,720;2304,1296\"},{\"model\":\"C3L-S-A6\",\"value\":\"1280,720;2304,1296\"},{\"model\":\"DSM1A\",\"value\":\"1200,1600;1732,2310\"},{\"model\":\"DSQ8A\",\"value\":\"1536,1536;2000,2000\"}],\"modelSwitchConfig\":[{\"model\":\"B3-Q-A-4G\",\"intelligentDetectionAlarm\":1,\"pushMessageAlarm\":0},{\"model\":\"B4-Q-APS-4G\",\"intelligentDetectionAlarm\":1,\"pushMessageAlarm\":0}],\"deviceAddErrorPushConfig\":{\"addErrorTimeLimit\":1800},\"thirdCaptchaInfo\":\"733fI5Ug/q93+50IhvnFwRlySYooo8MzcxpjB3F8LLsxkTzVcpHdaVo6rS0unCunm2Ho64A3TNBIANTfLQyzjiTsqHk8kIJqcOK2smN+ENE=\",\"cloud_pay\":[],\"app_adv\":[],\"cloud_trial_goods_ids\":[],\"openCloudTipForViewFullVidel\":false}",
};

var url = $request.url || "";
var body = $response.body || "";

for (var k in RULES) {
  if (url.indexOf(k) > -1) {
    $done({ body: RULES[k] });
    return;
  }
}

// 未命中：透传原响应
$done({ body: body });
