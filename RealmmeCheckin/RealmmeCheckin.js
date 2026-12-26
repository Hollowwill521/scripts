// 临境 Emby 管理站 (realmme.org) 每日自动签到
// 凭据由 Loon 插件 [Argument] 通过 $argument 传入（email / password），JWT 缓存于 $persistentStore
// 依赖: Cap.js PoW (纯 JS SHA-256), Loon Script API ($httpClient, $persistentStore, $notification)
(function () {
  var BASE = "https://realmme.org";
  var TAG = "临境签到";
  var arg = $argument;
  if (typeof arg === "string") { try { arg = JSON.parse(arg); } catch (_) { arg = {}; } }
  if (!arg || typeof arg !== "object") arg = {};

  function notify(title, body) {
    try { $notification.post(title, body || "", ""); } catch (e) {}
    console.log(TAG + ": " + title + " - " + body);
  }

  function sha256(ascii) {
    function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
    var MP = Math.pow, MAXW = MP(2, 32), i, j, result = "", words = [];
    var bitLen = ascii.length * 8;
    var hash = sha256.h = sha256.h || [];
    var k = sha256.k = sha256.k || [];
    var pc = k.length;
    var comp = {};
    for (var cand = 2; pc < 64; cand++) {
      if (!comp[cand]) {
        for (i = 0; i < 313; i += cand) comp[i] = cand;
        hash[pc] = (MP(cand, 0.5) * MAXW) | 0;
        k[pc++] = (MP(cand, 1 / 3) * MAXW) | 0;
      }
    }
    ascii += "\x80";
    while (ascii.length % 64 - 56) ascii += "\x00";
    for (i = 0; i < ascii.length; i++) {
      j = ascii.charCodeAt(i);
      if (j >> 8) return "";
      words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (bitLen / MAXW) | 0;
    words[words.length] = bitLen;
    for (j = 0; j < words.length;) {
      var w = words.slice(j, j += 16);
      var old = hash;
      hash = hash.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2];
        var a = hash[0], e = hash[4];
        var t1 = hash[7]
          + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25))
          + ((e & hash[5]) ^ (~e & hash[6]))
          + k[i] + (w[i] = i < 16 ? w[i] : (
            w[i - 16]
            + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3))
            + w[i - 7]
            + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))
          ) | 0);
        var t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22))
          + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(t1 + t2) | 0].concat(hash);
        hash[4] = (hash[4] + t1) | 0;
      }
      for (i = 0; i < 8; i++) hash[i] = (hash[i] + old[i]) | 0;
    }
    for (i = 0; i < 8; i++) {
      for (j = 3; j + 1; j--) {
        var b = (hash[i] >> (j * 8)) & 255;
        result += (b < 16 ? "0" : "") + b.toString(16);
      }
    }
    return result;
  }

  // Cap.js 确定性 hex 生成器 (FNV-1a + xorshift32)
  function g(s, n) {
    var i = 2166136261;
    for (var c = 0; c < s.length; c++) {
      i ^= s.charCodeAt(c);
      i = (i + (i << 1) + (i << 4) + (i << 7) + (i << 8) + (i << 24)) >>> 0;
    }
    function nxt() {
      i ^= i << 13; i >>>= 0;
      i ^= i >>> 17;
      i ^= i << 5; i >>>= 0;
      return i;
    }
    var out = "";
    while (out.length < n) {
      out += ("00000000" + nxt().toString(16)).slice(-8);
    }
    return out.substring(0, n);
  }

  function req(method, path, body, token, cb) {
    var tries = 0;
    function once() {
      var opt = {
        url: BASE + path,
        insecure: true,
        headers: { "Content-Type": "application/json" }
      };
      if (body) opt.body = JSON.stringify(body);
      if (token) opt.headers.Authorization = "Bearer " + token;
      $httpClient[method](opt, function (e, r, d) {
        if (e && tries < 3) {
          tries++;
          console.log(TAG + ": retry " + path + " (" + tries + ")");
          return setTimeout(once, 1500);
        }
        if (e) return cb(e, 0, null);
        var j = null;
        try { j = JSON.parse(d); } catch (_) {}
        cb(null, r && r.status ? r.status : 0, j);
      });
    }
    once();
  }

  // 求解 Cap.js PoW，分片执行避免长时间阻塞主线程
  function solveCap(cb) {
    req("post", "/api/cap/challenge", {}, null, function (e, st, ch) {
      if (e || !ch || !ch.challenge || !ch.token) {
        return cb("获取 Cap 挑战失败: " + (e ? String(e) : "status=" + st));
      }
      var c = ch.challenge.c, s = ch.challenge.s, d = ch.challenge.d;
      var tok = ch.token;
      var solutions = [];
      var idx = 1;
      function nextChallenge() {
        if (idx > c) return cb(null, tok, solutions);
        var salt = g(tok + String(idx), s);
        var target = g(tok + String(idx) + "d", d);
        var nonce = 0;
        function slice() {
          var end = nonce + 6000;
          for (; nonce < end; nonce++) {
            if (sha256(salt + String(nonce)).indexOf(target) === 0) {
              solutions.push(nonce);
              idx++;
              return setTimeout(nextChallenge, 0);
            }
          }
          setTimeout(slice, 0);
        }
        slice();
      }
      nextChallenge();
    });
  }

  function getCapToken(cb) {
    solveCap(function (err, tok, solutions) {
      if (err) return cb(err);
      req("post", "/api/cap/redeem", { token: tok, solutions: solutions }, null, function (e, st, r) {
        if (e || !r || !r.success || !r.token) {
          return cb("Cap 验证失败: " + (e ? String(e) : JSON.stringify(r)));
        }
        cb(null, r.token);
      });
    });
  }

  function doLogin(capToken, email, pass, cb) {
    req("post", "/api/auth/login", {
      userName: email, password: pass, verificationToken: capToken
    }, null, function (e, st, r) {
      if (e || !r || !r.token) {
        return cb("登录失败: " + (e ? String(e) : (r && r.message) || "status=" + st));
      }
      $persistentStore.write(r.token, "realmme_jwt");
      cb(null, r.token);
    });
  }

  function doCheckin(jwt, capToken, cb) {
    req("post", "/api/checkin", capToken ? { verificationToken: capToken } : {}, jwt, function (e, st, r) {
      if (e) return cb("签到请求失败: " + String(e), false);
      if (r && r.success) {
        return cb(null, "签到成功，获得 " + (r.amount || 0) + " " + (r.currencyUnit || "奖励"), false);
      }
      if (st === 400 && r && r.hasCheckedIn) {
        return cb(null, "今日已签到，获得 " + (r.amount || 0) + " " + (r.currencyUnit || "奖励"), false);
      }
      if (st === 401) return cb("TOKEN_EXPIRED", true);
      cb("签到失败(status=" + st + "): " + (r && (r.message || r.error) ? (r.message || r.error) : JSON.stringify(r)), false);
    });
  }

  var email = arg.email || arg.userName || "";
  var pass = arg.password || arg.pass || "";
  if (!email || !pass) {
    notify("临境签到未配置凭据", "请在 Loon 插件参数中填写账号和密码");
    return $done();
  }
  var jwt = "";
  try {
    var acct = $persistentStore.read("realmme_account") || "";
    if (acct !== email) { $persistentStore.write("", "realmme_jwt"); }
    $persistentStore.write(email, "realmme_account");
    jwt = $persistentStore.read("realmme_jwt") || "";
  } catch (_) {}

  // 先查状态，已签到直接结束
  req("get", "/api/checkin/status", null, jwt, function (e, st, s) {
    if (s && s.success && s.hasCheckedInToday) {
      notify("今日已签到", "无需重复领取");
      return $done();
    }
    getCapToken(function (err, capToken) {
      if (err) { notify("签到失败", err); return $done(); }
      function attempt(token, cap, retried) {
        doCheckin(token, cap, function (err, msg) {
          if (err === "TOKEN_EXPIRED" && !retried) {
            return doLogin(cap, email, pass, function (le, newJwt) {
              if (le) { notify("签到失败", le); return $done(); }
              attempt(newJwt, cap, true);
            });
          }
          if (err && String(err).indexOf("验证") >= 0 && !retried) {
            return getCapToken(function (e2, cap2) {
              if (e2) { notify("签到失败", e2); return $done(); }
              attempt(token, cap2, true);
            });
          }
          if (err) { notify("签到失败", err); return $done(); }
          notify("签到完成", msg);
          $done();
        });
      }
      if (!jwt) {
        return doLogin(capToken, email, pass, function (le, newJwt) {
          if (le) { notify("签到失败", le); return $done(); }
          attempt(newJwt, capToken, false);
        });
      }
      attempt(jwt, capToken, false);
    });
  });
})();
