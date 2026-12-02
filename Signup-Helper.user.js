// ==UserScript==
// @name         Signup Helper
// @namespace    https://almamun157484.github.io/Signup-Helper/
// @version      1.1
// @description  GitHub সাইন আপ পেজে ইমেইল, ইউজারনেম ও র‍্যান্ডম পাসওয়ার্ড বসাতে সাহায্য করে। Sign up, CAPTCHA ও কোড আপনি নিজে করবেন।
// @homepageURL  https://almamun157484.github.io/Signup-Helper/
// @downloadURL  https://almamun157484.github.io/Signup-Helper/Signup-Helper.user.js
// @updateURL    https://almamun157484.github.io/Signup-Helper/Signup-Helper.user.js
// @match        https://github.com/signup*
// @match        https://github.com/join*
// @match        https://almamun157484.github.io/Signup-Helper/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  // Website page: only leave a marker so the site can tell the script is installed.
  if (location.hostname.endsWith("github.io")) {
    document.documentElement.setAttribute("data-signup-helper", "1");
    return;
  }
  if (window.__ghSignupHelper) return;
  window.__ghSignupHelper = true;

  const state = { email: "", user: "", pass: "", active: false };
  const filled = new WeakSet();

  function rnd(n) { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; }
  function genPass() {
    const sets = ["abcdefghijkmnopqrstuvwxyz", "ABCDEFGHJKLMNPQRSTUVWXYZ", "23456789", "!@#$%^&*-_"];
    const all = sets.join("");
    const c = sets.map(s => s[rnd(s.length)]);
    while (c.length < 18) c.push(all[rnd(all.length)]);
    for (let i = c.length - 1; i > 0; i--) { const j = rnd(i + 1); [c[i], c[j]] = [c[j], c[i]]; }
    return c.join("");
  }
  function userFromEmail(email) {
    const local = email.split("@")[0].trim();
    return local.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 39).replace(/-+$/, "");
  }

  const SEL = {
    email: 'input[name="user[email]"], input#email, input[type="email"]',
    pass: 'input[name="user[password]"], input#password, input[type="password"]',
    user: 'input[name="user[login]"], input#login, input[placeholder="Username"]'
  };

  function setValue(el, val, force) {
    if (!el || !val) return;
    if (!force && filled.has(el)) return;
    if (!force && el.value) return;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    setter.call(el, val);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    filled.add(el);
  }

  function fillAll(force) {
    if (!state.active) return;
    setValue(document.querySelector(SEL.email), state.email, force);
    setValue(document.querySelector(SEL.pass), state.pass, force);
    setValue(document.querySelector(SEL.user), state.user, force);
  }

  new MutationObserver(() => fillAll(false)).observe(document.documentElement, { childList: true, subtree: true });

  // Panel (Shadow DOM, so the page styles do not interfere)
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:2147483647;";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
  <style>
    .box{width:290px;font:14px/1.5 system-ui,"Noto Sans Bengali",sans-serif;color:#1b1633;background:#fff;border:1px solid #d9d2ff;border-radius:16px;padding:14px;box-shadow:0 10px 30px rgba(60,40,160,.25)}
    @media (prefers-color-scheme:dark){.box{background:#1c1834;color:#f0edff;border-color:#3b3566}input{background:#0e0b1f;color:#f0edff;border-color:#3b3566}}
    h3{margin:0 0 8px;font-size:15px;background:linear-gradient(90deg,#6d4aff,#00c28a);-webkit-background-clip:text;background-clip:text;color:transparent}
    label{display:block;font-size:12px;opacity:.7;margin:8px 0 3px}
    .r{display:flex;gap:6px}
    input{flex:1;min-width:0;padding:7px 9px;border:1px solid #d9d2ff;border-radius:8px;font:inherit}
    button{padding:7px 10px;border:0;border-radius:8px;cursor:pointer;font:inherit;font-weight:600;color:#fff;background:linear-gradient(135deg,#6d4aff,#00c28a)}
    button.g{background:#8883a8}
    .full{width:100%;margin-top:10px}
    .n{font-size:11.5px;opacity:.75;margin-top:8px}
    .x{float:right;background:none;color:inherit;padding:0 4px;opacity:.6}
  </style>
  <div class="box">
    <button class="x" id="close" title="বন্ধ করুন">✕</button>
    <h3>🐙 Signup Helper</h3>
    <label>ইমেইল</label>
    <div class="r"><input id="em" type="email" placeholder="you@gmail.com" autocomplete="off"></div>
    <label>ইউজারনেম (ইমেইলের @ এর আগের অংশ)</label>
    <div class="r"><input id="us"><button class="g" id="cu">কপি</button></div>
    <label>পাসওয়ার্ড (র‍্যান্ডম)</label>
    <div class="r"><input id="pw" readonly><button class="g" id="cp">কপি</button></div>
    <button class="full" id="go">ফর্মে বসান</button>
    <button class="full g" id="np">নতুন পাসওয়ার্ড</button>
    <div class="n" id="msg">ঘরগুলো বসে যাবে। Sign up, CAPTCHA আর Gmail-এর কোড আপনি নিজে করবেন। পাসওয়ার্ডটা আগে কোথাও রেখে দিন।</div>
  </div>`;
  document.documentElement.appendChild(host);
  const $ = id => root.getElementById(id);

  state.pass = genPass();
  $("pw").value = state.pass;

  function msg(t) { $("msg").textContent = t; }
  $("em").addEventListener("input", () => { $("us").value = userFromEmail($("em").value); });
  $("close").onclick = () => host.remove();
  $("np").onclick = () => {
    state.pass = genPass(); $("pw").value = state.pass;
    if (state.active) { fillAll(true); msg("নতুন পাসওয়ার্ড বসানো হয়েছে।"); }
  };
  $("go").onclick = () => {
    const email = $("em").value.trim();
    const user = $("us").value.trim();
    if (!email.includes("@")) { msg("আগে সঠিক ইমেইল দিন।"); return; }
    if (!/^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/.test(user)) { msg("ইউজারনেম সঠিক নয়।"); return; }
    state.email = email; state.user = user; state.pass = $("pw").value; state.active = true;
    fillAll(true);
    msg("বসানো হয়েছে। পরের ধাপের ঘর এলে নিজে নিজে ভরে যাবে। ইউজারনেম নেওয়া থাকলে এখানে বদলে আবার চাপুন।");
  };
  async function copy(v, ok) {
    try { await navigator.clipboard.writeText(v); msg(ok); } catch (e) { msg("কপি করা যায়নি, নিজে কপি করুন।"); }
  }
  $("cu").onclick = () => copy($("us").value, "ইউজারনেম কপি হয়েছে।");
  $("cp").onclick = () => copy($("pw").value, "পাসওয়ার্ড কপি হয়েছে।");

  // Hand-off from the website: ?user_email=...&user_login=... and #pw=...
  (function init() {
    const qs = new URLSearchParams(location.search);
    const em = qs.get("user_email") || "";
    const us = qs.get("user_login") || "";
    let pw = "";
    const m = location.hash.match(/[#&]pw=([^&]*)/);
    if (m) {
      try { pw = decodeURIComponent(m[1]); } catch (e) {}
      try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    }
    if (pw) { state.pass = pw; $("pw").value = pw; }
    if (!em) return;
    $("em").value = em;
    $("us").value = us || userFromEmail(em);
    $("go").click();
    let tries = 0;
    const t = setInterval(() => { fillAll(false); if (++tries > 24) clearInterval(t); }, 500);
    msg("সব ঘর ভরা হয়েছে। পাসওয়ার্ডটা কপি করে সেভ করে রাখুন, তারপর নিজে Continue/Sign up চাপুন।");
  })();
})();
