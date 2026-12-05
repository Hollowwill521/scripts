/**
 * TestFlight 自动加入 - Stash 复写脚本
 * 基于 NSNanoCat/util 跨平台模式改写
 *
 * 用法:
 *   1. 在下方 CONFIG.tf_ids 填入 TestFlight 邀请链接 ID（多个用逗号分隔）
 *      如: https://testflight.apple.com/join/ABC12345 中的 ABC12345
 *   2. Stash 配置文件中添加以下内容:
 *
 *      [MITM]
 *      hostname = testflight.apple.com
 *
 *      [Script]
 *      http-request ^https:\/\/testflight\.apple\.com\/v3\/accounts\/.*\/apps$ script-path=https://raw.githubusercontent.com/Hollowwill521/scripts/main/stash/AutoJoinTF.stash.js, requires-body=false, timeout=10
 *      cron "0/5 * * * * *" script-path=https://raw.githubusercontent.com/Hollowwill521/scripts/main/stash/AutoJoinTF.stash.js, timeout=60
 *
 * 依赖: 无（自包含，兼容 Stash JavaScriptCore 引擎）
 */

// ========================
// 配置区
// ========================
const CONFIG = {
	// 手动填写 TestFlight 邀请链接 ID（多个用逗号分隔，英文）
	// 如: https://testflight.apple.com/join/ABC12345 中的 ABC12345
	// 留空则仅使用抓包自动捕获的 ID
	tf_ids: "",

	// 每次执行循环加入多少次
	join_count: 1,

	// 每次加入之间的等待时间（秒）
	interval: 0,
};

// ========================
// 存储键名
// ========================
const KEYS = {
	key: "tf_key",
	session_id: "tf_session_id",
	session_digest: "tf_session_digest",
	request_id: "tf_request_id",
	apple_store_front: "tf_apple_store_front",
	apple_ta_device: "tf_apple_ta_device",
	apple_amd_m: "tf_apple_amd_m",
	apple_device_model: "tf_apple_device_model",
	user_agent: "tf_user_agent",
	app_ids: "tf_app_ids",
};

// ========================
// 统一存储接口（适配 Stash $persistentStore）
// ========================
const Storage = {
	getItem(key) {
		return $persistentStore.read(key);
	},
	setItem(key, value) {
		return $persistentStore.write(value, key);
	},
};

// ========================
// 统一 HTTP 请求接口（适配 Stash $httpClient）
// ========================
const http = {
	get(url, options = {}) {
		return new Promise((resolve, reject) => {
			$httpClient.get(
				{
					url,
					headers: options.headers || {},
					timeout: options.timeout || 10,
				},
				(error, response, body) => {
					if (error) reject(error);
					else resolve({ status: response.status, body });
				}
			);
		});
	},
	post(url, options = {}) {
		return new Promise((resolve, reject) => {
			$httpClient.post(
				{
					url,
					headers: options.headers || {},
					timeout: options.timeout || 10,
				},
				(error, response, body) => {
					if (error) reject(error);
					else resolve({ status: response.status, body });
				}
			);
		});
	},
};

// ========================
// 统一通知接口（适配 Stash $notification.post）
// ========================
const notify = (title, subtitle, body) => {
	$notification.post(title, subtitle, body);
};

// ========================
// 读取存储
// ========================
const getData = (key) => Storage.getItem(key);

// ========================
// 获取参数（从抓包请求中提取）
// ========================
const getParams = () => {
	const { url, headers: header } = $request;
	const handler = (appId) => {
		const status = "0"; // 0: 未加入 | 1: 已加入
		const CACHE_APP_ID = `${appId}#${status}`;
		let appIds = getData(KEYS.app_ids) || "";
		if (Array.isArray(appIds) === false) appIds = appIds.split(",");
		if (!appIds.includes(CACHE_APP_ID)) {
			appIds.push(CACHE_APP_ID);
			Storage.setItem(KEYS.app_ids, appIds.join(","));
			notify("TestFlight", "应用参数获取成功", `已捕获并存储应用ID: ${appId}`);
		}
	};

	// 打开 TF APP 抓取的信息参数
	if (/^https:\/\/testflight\.apple\.com\/v3\/accounts\/.*\/apps$/.test(url)) {
		const headers = Object.fromEntries(
			Object.entries(header).map(([key, value]) => [key.toLowerCase(), value])
		);
		const session_id = headers["x-session-id"];
		const session_digest = headers["x-session-digest"];
		const request_id = headers["x-request-id"];
		const apple_store_front = headers["x-apple-store-front"];
		const apple_ta_device = headers["x-apple-ta-device"];
		const apple_amd_m = headers["x-apple-amd-m"];
		const apple_device_model = headers["x-apple-device-model"];
		const user_agent = headers["user-agent"];
		const key = /\/accounts\/(.*?)\/apps/.exec(url)?.[1] || null;

		Storage.setItem(KEYS.session_id, session_id);
		Storage.setItem(KEYS.session_digest, session_digest);
		Storage.setItem(KEYS.request_id, request_id);
		Storage.setItem(KEYS.apple_store_front, apple_store_front);
		Storage.setItem(KEYS.apple_ta_device, apple_ta_device);
		Storage.setItem(KEYS.apple_amd_m, apple_amd_m);
		Storage.setItem(KEYS.apple_device_model, apple_device_model);
		Storage.setItem(KEYS.user_agent, user_agent);
		Storage.setItem(KEYS.key, key);

		const encrypt = (str) => str.slice(0, 4) + "***********";
		console.log([
			`SessionId: ${encrypt(session_id)}`,
			`SessionDigest: ${encrypt(session_digest)}`,
			`RequestId: ${encrypt(request_id)}`,
			`AppleStoreFront: ${apple_store_front}`,
			`AppleTaDevice: ${apple_ta_device}`,
			`AppleAMDM: ${apple_amd_m}`,
			`AppleDeviceModel: ${apple_device_model}`,
			`UserAgent: ${user_agent}`,
			`Key: ${encrypt(key)}`,
		].join("\n"));
		notify("TestFlight", "TF参数获取成功", `用户${encrypt(key)}的TF参数获取成功`);
	}
	// 打开链接需要抓取的参数
	else if (/^https:\/\/testflight\.apple\.com\/join\/([A-Za-z0-9]+)$/.test(url)) {
		const appIdMatch = url.match(/^https:\/\/testflight\.apple\.com\/join\/([A-Za-z0-9]+)$/);
		if (appIdMatch && appIdMatch[1]) {
			handler(appIdMatch[1]);
		} else {
			console.log("未捕获到有效的TestFlight APP_ID");
		}
	} else if (/v3\/accounts\/.*\/ru/.test(url)) {
		const reg = /v3\/accounts\/.*\/ru\/(.*[^\/accept])/;
		const appId = reg.exec(url)[1];
		handler(appId);
	}
};

// ========================
// 初始化 APP_IDS 列表（合并手动配置 + 抓包捕获）
// ========================
const initAppIds = () => {
	let appIds = getData(KEYS.app_ids) || "";

	// 合并手动配置的 ID
	if (CONFIG.tf_ids) {
		const manualIds = CONFIG.tf_ids.split(",").map((id) => id.trim()).filter(Boolean);
		for (const id of manualIds) {
			const entry = `${id}#0`;
			if (!appIds.includes(entry)) {
				appIds = appIds ? `${appIds},${entry}` : entry;
			}
		}
		Storage.setItem(KEYS.app_ids, appIds);
	}

	if (!appIds) return [];
	return appIds.split(",").filter(Boolean);
};

// ========================
// 构建请求头
// ========================
const buildHeaders = () => ({
	"content-type": "application/json",
	"x-session-id": getData(KEYS.session_id),
	"x-session-digest": getData(KEYS.session_digest),
	"x-request-id": getData(KEYS.request_id),
	"x-apple-store-front": getData(KEYS.apple_store_front),
	"x-apple-ta-device": getData(KEYS.apple_ta_device),
	"x-apple-amd-m": getData(KEYS.apple_amd_m),
	"x-apple-device-model": getData(KEYS.apple_device_model),
	"user-agent": getData(KEYS.user_agent),
});

// ========================
// 检查 TF 应用
// ========================
const TF_Check = async (app_id) => {
	const Key = getData(KEYS.key);
	const baseURL = `https://testflight.apple.com/v3/accounts/${Key}/ru/`;

	try {
		const { status, body } = await http.get(baseURL + app_id, {
			headers: buildHeaders(),
			timeout: 10,
		});
		if (status !== 200) {
			throw new Error(`状态码 ${status}`);
		}
		return JSON.parse(body);
	} catch (error) {
		throw new Error(`${app_id} 检查失败: ${error.message || error}`);
	}
};

// ========================
// 加入 TF 应用
// ========================
const TF_Join = async (app_id) => {
	const Key = getData(KEYS.key);
	const baseURL = `https://testflight.apple.com/v3/accounts/${Key}/ru/`;

	try {
		const { status, body } = await http.post(baseURL + app_id + "/accept", {
			headers: buildHeaders(),
			timeout: 10,
		});
		if (status !== 200) {
			throw new Error(`状态码 ${status}`);
		}
		return JSON.parse(body);
	} catch (error) {
		throw new Error(`${app_id} 加入失败: ${error.message || error}`);
	}
};

// ========================
// 主逻辑
// ========================
(async () => {
	// 请求拦截模式：只抓取参数
	if (typeof $request !== "undefined") {
		getParams();
		$done();
		return;
	}

	// 定时任务模式：检查并加入
	const requiredParams = [
		[KEYS.key, "Key"],
		[KEYS.session_id, "SessionId"],
		[KEYS.session_digest, "SessionDigest"],
		[KEYS.request_id, "RequestId"],
		[KEYS.apple_store_front, "AppleStoreFront"],
		[KEYS.apple_ta_device, "AppleTaDevice"],
		[KEYS.apple_amd_m, "AppleAMDM"],
		[KEYS.apple_device_model, "AppleDeviceModel"],
		[KEYS.user_agent, "UserAgent"],
	];

	for (const [key, name] of requiredParams) {
		if (!getData(key)) {
			notify("TestFlight", "缺少参数", `请开启脚本抓取相关参数 ${name}`);
			$done();
			return;
		}
	}

	let APP_IDS = initAppIds();
	if (!APP_IDS.length) {
		console.log("没有需要加入的 APP_ID");
		$done();
		return;
	}

	const noJoinExists = APP_IDS.some((app_id) => app_id.split("#")[1] === "0");
	if (!noJoinExists) {
		console.log("没有需要加入的 APP_ID");
		$done();
		return;
	}

	for (let app_id of APP_IDS) {
		const [appId, status] = app_id.split("#");
		if (status !== "0") continue;

		for (let i = 0; i < CONFIG.join_count; i++) {
			if (CONFIG.interval) await new Promise((r) => setTimeout(r, CONFIG.interval * 1000));
			try {
				const appData = await TF_Check(appId);
				if (!appData?.data) {
					console.log(`${appId} 无法接受邀请, 继续执行`);
					continue;
				}
				if (appData.data?.status === "OPEN") {
					console.log(`${appId}(${appData.data.app.name})`, `开放加入，正在加入...`);
					const jsonBody = await TF_Join(appId);
					console.log(`🎉加入成功`);
					notify(jsonBody.data.name, "TestFlight加入成功");
					APP_IDS[APP_IDS.indexOf(app_id)] = app_id.replace("#0", "#1");
					Storage.setItem(KEYS.app_ids, APP_IDS.join(","));
					break;
				} else {
					console.log(`${appId}(${appData.data.app.name})`, `状态: ${appData.data.status}, 暂不加入`);
				}
			} catch (error) {
				console.log(`${appId} 执行出错: ${error.message || error}`);
			}
		}
	}

	$done();
})();
