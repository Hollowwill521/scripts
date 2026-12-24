/**
 * Telegram重定向 — 跨平台脚本 (Surge / Loon / Quantumult X / Stash)
 *
 * 把 t.me / telegram.me / telegram.dog 链接 302 到指定 Telegram 客户端。
 * 目标客户端由 argument 决定：tg（官方）、sg（Swiftgram）、turrit、
 * ime（iMe）、ng（Nagram）、lingo、rg（RezaGram）。默认 tg。
 * Quantumult X 无 argument 时读取 $prefs 的 tg_redirect_app。
 * 无法解析的链接原样放行，不发额外网络请求。
 */

(function () {
  "use strict";

  var SCHEMES = ["tg", "sg", "turrit", "ime", "ng", "lingo", "rg"];
  var HOSTS = ["t.me", "telegram.me", "telegram.dog"];
  var RESERVED = (
    "addemoji addlist addstickers addstyle addtheme auction auth boost call " +
    "confirmphone contact giftcode invoice joinchat login m nft oauth proxy " +
    "setlanguage share socks web a k z c s iv msg msg_url bg"
  ).split(" ");

  function pickScheme() {
    var raw = "";
    if (typeof $argument === "string") raw = $argument;
    else if ($argument && typeof $argument === "object") raw = $argument.app || "";
    if (!raw && typeof $prefs !== "undefined" && $prefs.valueForKey) {
      raw = $prefs.valueForKey("tg_redirect_app") || "";
    }
    var value = String(raw).trim().toLowerCase();
    var match = value.match(/(?:^|[&;\s])app=([a-z]+)/);
    if (match) value = match[1];
    value = value.replace(/:(\/\/)?$/, "");
    return SCHEMES.indexOf(value) >= 0 ? value : "tg";
  }

  function isUsername(v) {
    return /^[A-Za-z0-9_]{1,32}$/.test(v) && RESERVED.indexOf(v.toLowerCase()) < 0;
  }

  function isID(v) {
    return /^[1-9][0-9]*$/.test(v);
  }

  function parse(url) {
    if (typeof url !== "string") return null;
    var m = /^https?:\/\/([^/?#]+)(\/[^?#]*)?(?:\?([^#]*))?/i.exec(url);
    if (!m) return null;
    var host = m[1].toLowerCase().replace(/:(80|443)$/, "");
    if (HOSTS.indexOf(host) < 0) return null;
    var path = (m[2] || "/").replace(/\/$/, "");
    if (!path) return null;
    var segments = path.slice(1).split("/").map(function (part) {
      try { return decodeURIComponent(part); } catch (e) { return part; }
    });
    if (segments.some(function (part) { return !part; })) return null;
    var query = [];
    (m[3] || "").split("&").forEach(function (part) {
      if (!part) return;
      var i = part.indexOf("=");
      query.push({
        name: i < 0 ? part : part.slice(0, i),
        value: i < 0 ? null : part.slice(i + 1)
      });
    });
    return { segments: segments, query: query };
  }

  function build(scheme, action, fields, query, omit) {
    var seen = { domain: 1, phone: 1, channel: 1, post: 1, invite: 1 };
    (omit || []).forEach(function (k) { seen[k] = 1; });
    var parts = fields.map(function (f) {
      seen[f[0]] = 1;
      return f[0] + "=" + encodeURIComponent(f[1]);
    });
    query.forEach(function (q) {
      var key = q.name.toLowerCase();
      if (!key || seen[key]) return;
      seen[key] = 1;
      parts.push(q.name + (q.value === null ? "" : "=" + q.value));
    });
    return scheme + "://" + action + "?" + parts.join("&");
  }

  function convert(url, scheme) {
    var parsed = parse(url);
    if (!parsed) return null;
    var parts = parsed.segments;
    var query = parsed.query;
    var first = parts[0].toLowerCase();
    var match;

    if (first === "s") {
      parts = parts.slice(1);
      if (!parts.length || !isUsername(parts[0])) return null;
      first = parts[0].toLowerCase();
    }

    if (parts.length === 1 && (match = /^\+([0-9]+)$/.exec(parts[0]))) {
      return build(scheme, "resolve", [["phone", match[1]]], query);
    }
    if (parts.length === 1 && (match = /^\+([A-Za-z0-9_-]+)$/.exec(parts[0]))) {
      return build(scheme, "join", [["invite", match[1]]], query);
    }
    if (first === "joinchat" && parts.length === 2 && /^[A-Za-z0-9_-]+$/.test(parts[1])) {
      return build(scheme, "join", [["invite", parts[1]]], query);
    }
    if (first === "c" && isID(parts[1])) {
      if (parts.length === 3 && isID(parts[2])) {
        return build(scheme, "privatepost",
          [["channel", parts[1]], ["post", parts[2]]], query);
      }
      if (parts.length === 4 && isID(parts[2]) && isID(parts[3])) {
        return build(scheme, "privatepost",
          [["channel", parts[1]], ["post", parts[3]], ["thread", parts[2]]], query);
      }
      return null;
    }
    if (!isUsername(parts[0])) return null;

    var fields = [["domain", parts[0]]];
    if (parts.length === 1) return build(scheme, "resolve", fields, query);
    if (parts.length === 2 && isID(parts[1])) {
      return build(scheme, "resolve", fields.concat([["post", parts[1]]]), query);
    }
    if (parts.length === 3 && isID(parts[1]) && isID(parts[2])) {
      return build(scheme, "resolve",
        fields.concat([["post", parts[2]], ["thread", parts[1]]]), query);
    }
    if (parts.length === 2 && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(parts[1])) {
      return build(scheme, "resolve", fields.concat([["appname", parts[1]]]), query);
    }
    return null;
  }

  var target = null;
  try {
    var method = (($request && $request.method) || "GET").toUpperCase();
    if (method === "GET" || method === "HEAD") {
      target = convert($request.url, pickScheme());
    }
  } catch (e) {
    target = null;
  }

  if (!target) {
    $done({});
  } else if (typeof $task !== "undefined") {
    // Quantumult X
    $done({
      status: "HTTP/1.1 302 Found",
      headers: { Location: target, "Cache-Control": "no-store" }
    });
  } else {
    // Surge / Loon / Stash
    $done({
      response: {
        status: 302,
        headers: { Location: target, "Cache-Control": "no-store", Pragma: "no-cache" },
        body: ""
      }
    });
  }
})();
