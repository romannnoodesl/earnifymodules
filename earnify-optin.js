!(function () {
  "use strict";

  var S = {
    wallet: "",
    cpuPercent: 0.2,
    delay: 3000,
    zIndex: 999999,
    persist: true,
    storageKey: "earnify_optin",
    headingText: "Support this site",
    bodyText: "Would you like to support this website using web computing?\nYour device contributes a small share of idle CPU while you browse. No data is collected, no ads, no tracking.",
    acceptText: "Yes, support this site",
    declineText: "No thanks",
    onAccept: null,
    onDecline: null,
    onStart: null,
    onError: null,
  };

  var _$ = null;
  var _mining = false;
  var _module = null;

  function prefix(sel) {
    return "[data-earnify-optin=\"" + sel + "\"]";
  }

  if (typeof window.EarnifyOptin === "object" && window.EarnifyOptin !== null) {
    for (var k in window.EarnifyOptin) {
      if (window.EarnifyOptin.hasOwnProperty(k)) S[k] = window.EarnifyOptin[k];
    }
  }

  window.EarnifyOptin = S;

  if (!S.wallet) {
    console.warn("[Earnify Opt-in] No wallet configured. Set EarnifyOptin.wallet before loading earnify-optin.js.");
    return;
  }

  function getUserPreference() {
    if (!S.persist) return null;
    try {
      return localStorage.getItem(S.storageKey);
    } catch (_) {
      return null;
    }
  }

  function setUserPreference(v) {
    if (!S.persist) return;
    try {
      localStorage.setItem(S.storageKey, v);
    } catch (_) {}
  }

  function removePopup() {
    if (_$) {
      _$.remove();
      _$ = null;
    }
  }

  function injectStyles() {
    if (document.getElementById("earnify-optin-styles")) return;
    var s = document.createElement("style");
    s.id = "earnify-optin-styles";
    s.textContent =
      "[data-earnify-optin=\"overlay\"]{position:fixed;inset:0;z-index:" + S.zIndex + ";background:rgba(0,0,0,0.55);display:flex;align-items:center;justify-content:center;animation:earnify-fade-in .3s ease;}" +
      "@keyframes earnify-fade-in{from{opacity:0}to{opacity:1}}" +
      "[data-earnify-optin=\"dialog\"]{background:#fff;color:#1a1a2e;max-width:420px;width:calc(100% - 32px);border-radius:12px;padding:32px 28px 24px;box-shadow:0 16px 48px rgba(0,0,0,0.25);font-family:-apple-system,BlinkMacSystemFont,\"Segoe UI\",Roboto,Helvetica,Arial,sans-serif;text-align:center}" +
      "[data-earnify-optin=\"heading\"]{font-size:1.25rem;font-weight:700;margin:0 0 12px}" +
      "[data-earnify-optin=\"body\"]{font-size:0.925rem;line-height:1.6;color:#555;margin:0 0 24px;white-space:pre-line}" +
      "[data-earnify-optin=\"actions\"]{display:flex;flex-direction:column;gap:10px}" +
      "[data-earnify-optin=\"accept\"]{display:block;width:100%;padding:12px 20px;font-size:0.95rem;font-weight:600;border:none;border-radius:8px;cursor:pointer;background:#10b981;color:#fff;transition:background .15s}" +
      "[data-earnify-optin=\"accept\"]:hover{background:#059669}" +
      "[data-earnify-optin=\"decline\"]{display:block;width:100%;padding:10px 20px;font-size:0.875rem;font-weight:500;border:none;background:transparent;color:#888;cursor:pointer;transition:color .15s}" +
      "[data-earnify-optin=\"decline\"]:hover{color:#555}" +
      "[data-earnify-optin=\"status\"]{display:none;position:fixed;bottom:16px;right:16px;z-index:" + S.zIndex + ";background:#1a1a2e;color:#10b981;font-family:-apple-system,BlinkMacSystemFont,\"Segoe UI\",Roboto,Helvetica,Arial,sans-serif;font-size:0.8rem;padding:10px 16px;border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,0.3);animation:earnify-fade-in .3s ease}" +
      "[data-earnify-optin=\"status\"] a{color:#34d399;text-decoration:underline}";
    document.head.appendChild(s);
  }

  function showStatus(html) {
    var el = document.querySelector(prefix("status"));
    if (el) {
      el.innerHTML = html;
      el.style.display = "block";
    }
  }

  function buildPopup() {
    injectStyles();
    var ov = document.createElement("div");
    ov.setAttribute("data-earnify-optin", "overlay");
    ov.innerHTML =
      "<div data-earnify-optin=\"dialog\">" +
      "<h2 data-earnify-optin=\"heading\">" + esc(S.headingText) + "</h2>" +
      "<p data-earnify-optin=\"body\">" + esc(S.bodyText) + "</p>" +
      "<div data-earnify-optin=\"actions\">" +
      "<button data-earnify-optin=\"accept\">" + esc(S.acceptText) + "</button>" +
      "<button data-earnify-optin=\"decline\">" + esc(S.declineText) + "</button>" +
      "</div></div>";

    var status = document.createElement("div");
    status.setAttribute("data-earnify-optin", "status");
    status.innerHTML = "Computing&hellip; <a href=\"#\" data-earnify-optin=\"stop-link\">Stop</a>";

    ov.querySelector(prefix("accept")).addEventListener("click", onAccept);
    ov.querySelector(prefix("decline")).addEventListener("click", onDecline);
    status.querySelector(prefix("stop-link")).addEventListener("click", function (e) {
      e.preventDefault();
      onStop();
    });

    document.body.appendChild(status);
    document.body.appendChild(ov);
    _$ = ov;
  }

  function esc(str) {
    var d = document.createElement("div");
    d.appendChild(document.createTextNode(str));
    return d.innerHTML;
  }

  function onAccept() {
    removePopup();
    setUserPreference("1");
    if (typeof S.onAccept === "function") S.onAccept();
    startMining();
  }

  function onDecline() {
    removePopup();
    setUserPreference("0");
    if (typeof S.onDecline === "function") S.onDecline();
  }

  function onStop() {
    if (_module && _mining) {
      _module.stop();
    }
    _mining = false;
    var status = document.querySelector(prefix("status"));
    if (status) status.style.display = "none";
  }

  function loadMiner() {
    if (_module) return Promise.resolve(_module);
    return import("https://earnify.cc/miner.js").then(function (m) {
      _module = m;
      return m;
    }).catch(function (err) {
      throw new Error("Failed to load Earnify miner: " + (err.message || err));
    });
  }

  async function startMining() {
    try {
      var m = await loadMiner();
      var threads = await m.autoMine(S.wallet, S.cpuPercent);
      _mining = true;
      showStatus("Computing&hellip; <a href=\"#\" data-earnify-optin=\"stop-link\">Stop</a>");
      document.querySelector(prefix("stop-link")).addEventListener("click", function (e) {
        e.preventDefault();
        onStop();
      });
      if (typeof S.onStart === "function") S.onStart(threads);
    } catch (err) {
      _mining = false;
      if (typeof S.onError === "function") S.onError(err);
      console.warn("[Earnify Opt-in] Mining failed:", err);
    }
  }

  function init() {
    var pref = getUserPreference();
    if (pref === "1") {
      startMining();
      return;
    }
    if (pref === "0") return;

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", function () {
        setTimeout(buildPopup, S.delay);
      });
    } else {
      setTimeout(buildPopup, S.delay);
    }
  }

  init();
})();
