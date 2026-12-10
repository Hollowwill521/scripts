// Only public presentation configuration; no device, event or account API.
(function () {
  const body = $response.body;
  if (typeof body !== 'string') return $done({});
  try {
    const url = $request.url;
    let updated = body;
    if (/^https:\/\/q5\.jia\.360\.cn\/event\/getStatistics(?:\?|$)/.test(url)) {
      updated = JSON.stringify({ errorCode: 0, data: [], errorMsg: '成功' });
    } else if (/\/conf\/v1\.json(?:\?|$)/.test(url)) {
      const data = JSON.parse(body);
      // 顶部横幅（云录特惠/进群领券/永久云录/以旧换新）
      if (data.topBannerServiceConfig) {
        data.topBannerServiceConfig.on = 0;
        data.topBannerServiceConfig.data = [];
      }
      // 首页各类推广卡片（旧机焕新/云录自由/视觉云/内存卡）
      ['get_new_device_activity', 'get_new_device_activity_copy',
       'video_cloud_banner', 'video_cloud_card', 'cardCloudConfig'].forEach(k => {
        if (data[k]) {
          data[k].on = typeof data[k].on === 'string' ? '0' : 0;
          ['imageUrl', 'jumpUrl', 'jump_url'].forEach(p => {
            if (p in data[k]) data[k][p] = '';
          });
        }
      });
      // 设置页服务横幅（0元得设备/云收藏/以旧换新/云录升级）
      if (data.settingServiceConfig) {
        data.settingServiceConfig.on = 0;
        data.settingServiceConfig.data = [];
      }
      // 内存卡推广
      if (data.memoryCardConfig) data.memoryCardConfig.visible = '0';
      // 云录特惠 tab（元旦特惠）
      if (data.activity) {
        data.activity.mytab = [];
        if (data.activity.mytab2) data.activity.mytab2.flag = 0;
      }
      // 智慧生活引导
      if (data.smarthome_guide) data.smarthome_guide.is_enable = 0;
      // 会员入口
      if (data.accountMember) data.accountMember.on = 0;
      // 看视频免广告入口
      if (data.ad_conf && data.ad_conf.mine_reward_ad_entry) {
        data.ad_conf.mine_reward_ad_entry.visible = false;
      }
      // 底栏商城 tab 强制关闭（云录商城/360商城）
      if (data.tab_conf) {
        ['tab_CloudMall', 'tab_360Mall'].forEach(k => {
          if (data.tab_conf[k]) data.tab_conf[k].on = 0;
        });
      }
      updated = JSON.stringify(data);
    } else if (/\/data\/yunlu\/promotion_app\.json(?:\?|$)/.test(url)) {
      const data = JSON.parse(body);
      const d = data.data || {};
      ['doorbell_activity_open', 'camera_activity_open', 'cloud_pay'].forEach(k => { if (k in d) d[k] = '0'; });
      ['doorbell_activity_tip', 'camera_activity_tip', 'cloud_new_user_tip', 'cloud_repeat_purchase_tip'].forEach(k => { if (k in d) d[k] = ''; });
      ['doorbell_activity_url', 'camera_activity_url'].forEach(k => { if (k in d) d[k] = ''; });
      updated = JSON.stringify(data);
    } else if (/\/data\/yunlu\/specialpromotion\.json(?:\?|$)/.test(url)) {
      updated = body.replace(/(\"isTimer\"\s*:\s*)1/g, '$10');
    } else if (/^https:\/\/ad\.jia\.360\.cn\/advertisement\/getadvertisementlist(?:\?|$)/.test(url)) {
      const data = JSON.parse(body);
      if (data && data.data) data.data.adv_list = [];
      updated = JSON.stringify(data);
    } else if (/^https:\/\/ad\.iot\.360\.cn\/v1\/(?:ad|advertisement)\/(?:list|config)(?:\?|$)/.test(url)) {
      const data = JSON.parse(body);
      if (data && data.data) {
        if (Array.isArray(data.data)) data.data = [];
        else if (data.data.list) data.data.list = [];
        else if (data.data.adv_list) data.data.adv_list = [];
      }
      updated = JSON.stringify(data);
    } else {
      // Preserve JSONP callback, trailing commas and the remaining product data.
      updated = body
        .replace(/("adPopStart"\s*:\s*)true\b/g, '$1false')
        .replace(/("showFlash"\s*:\s*)true\b/g, '$1false')
        .replace(/("is_open_(?:promotion|head_promotion|home_promotion)"\s*:\s*)"1"/g, '$1"0"');
    }
    console.log('360 presentation cleanup: ' + (updated !== body ? 'modified' : 'unchanged'));
    $done(updated === body ? {} : { body: updated });
  } catch (_) {
    console.log('360 presentation cleanup: passthrough (parse error)');
    $done({});
  }
})();
