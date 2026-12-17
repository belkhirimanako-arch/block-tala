// Block Tala: delete an account from this page, proven by the account code (shown in the game) or by a code sent to
// the linked email. Only public values are here: the server's address and its publishable key.
(function () {
  var LIVE = { url: "https://gfxclvlkvjgnabutppkl.supabase.co", key: "sb_publishable_3_pxukWafGczlmYI5xlJRA_hmBdZXSq" };
  var TEST = { url: "https://anjlvjqvqwreuvzlulwb.supabase.co", key: "sb_publishable_g3T8DMUHvvsdTfo4OA5oRg_mHwXYKgo" };
  var test = /[?&]server=test\b/.test(location.search) || /\/test\//.test(location.pathname); // the preview copy in /test/
  var S = test ? TEST : LIVE;
  var RECOVERY_DOMAIN = "recovery.blocktala.invalid";
  var T = {
    ar: {
      test: "خادم الاختبار (block-tala-test)", byCode: "برمز الحساب", byMail: "بالبريد المربوط",
      code: "رمز الحساب (20 حرفًا)", check: "تحقّق من الرمز", mail: "بريدك المربوط بالحساب", send: "أرسل الرمز",
      otp: "الرمز من 6 أرقام الذي وصلك", verify: "تحقّق", sure: "تم التحقق. سيُحذف الحساب وكل بياناته نهائيًا، ولا يمكن التراجع.",
      del: "احذف نهائيًا", wait: "لحظة...", done: "تم حذف الحساب وكل بياناته.", badCode: "الرمز غير صحيح. تأكّد منه وحاول مجددًا.",
      short: "رمز الحساب 20 حرفًا وأرقامًا.", sent: "إن كان هذا البريد مربوطًا بحساب فسيصلك رمز خلال دقيقة. تحقّق من البريد غير المرغوب أيضًا.",
      badOtp: "الرمز غير صحيح أو انتهت مدته.", net: "تعذّر الاتصال. تحقّق من الإنترنت وحاول مجددًا.", slow: "طلبات كثيرة. انتظر دقيقة ثم حاول.",
      fail: "تعذّر الحذف. حاول مجددًا بعد قليل."
    },
    en: {
      test: "Test server (block-tala-test)", byCode: "With the account code", byMail: "With the linked email",
      code: "Account code (20 characters)", check: "Check the code", mail: "The email linked to your account", send: "Send the code",
      otp: "The 6-digit code you received", verify: "Check", sure: "Checked. The account and all its data will be deleted for good. This cannot be undone.",
      del: "Delete for good", wait: "One moment...", done: "The account and all its data have been deleted.", badCode: "The code is not right. Check it and try again.",
      short: "The account code has 20 letters and digits.", sent: "If this email is linked to an account, a code arrives within a minute. Check your spam folder too.",
      badOtp: "The code is wrong or has expired.", net: "Could not connect. Check the internet and try again.", slow: "Too many tries. Wait a minute and try again.",
      fail: "Could not delete. Try again in a moment."
    }
  };

  function post(path, body, token) {
    var h = { "content-type": "application/json", apikey: S.key };
    if (token) h.authorization = "Bearer " + token;
    return fetch(S.url + path, { method: "POST", headers: h, body: JSON.stringify(body) })
      .then(function (r) { return r.text().then(function (t) { var j = {}; try { j = JSON.parse(t); } catch (e) {} return { status: r.status, body: j }; }); });
  }

  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }

  function build(box) {
    var t = T[box.getAttribute("data-lang")] || T.en;
    box.innerHTML = "";
    if (test) box.appendChild(el("p", { "class": "testbanner" }, t.test));
    var tabs = el("div", { "class": "tabs" }), area = el("div"), msg = el("div", { "class": "msg" });
    var bCode = el("button", { type: "button" }, t.byCode), bMail = el("button", { type: "button" }, t.byMail);
    tabs.appendChild(bCode); tabs.appendChild(bMail);
    box.appendChild(tabs); box.appendChild(area); box.appendChild(msg);
    var token = null;
    function say(text, kind) { msg.textContent = text || ""; msg.className = "msg" + (kind ? " " + kind : ""); }
    function busy(btn, on, label) { btn.disabled = on; btn.textContent = on ? t.wait : label; }

    function confirmStep() {
      area.innerHTML = "";
      area.appendChild(el("p", {}, t.sure));
      var d = el("button", { type: "button", "class": "go red" }, t.del);
      area.appendChild(d);
      d.onclick = function () {
        busy(d, true, t.del); say("");
        post("/functions/v1/api/delete-account", { confirm: "DELETE" }, token).then(function (r) {
          if (r.status === 200) { token = null; area.innerHTML = ""; say(t.done, "ok"); tabs.style.display = "none"; }
          else { busy(d, false, t.del); say(t.fail, "bad"); }
        }, function () { busy(d, false, t.del); say(t.net, "bad"); });
      };
    }

    function codeForm() {
      bCode.className = "on"; bMail.className = ""; area.innerHTML = ""; say(""); token = null;
      area.appendChild(el("label", {}, t.code));
      var inp = el("input", { type: "text", autocomplete: "off", spellcheck: "false", placeholder: "XXXX-XXXX-XXXX-XXXX-XXXX", maxlength: "40" });
      var go = el("button", { type: "button", "class": "go" }, t.check);
      area.appendChild(inp); area.appendChild(go);
      go.onclick = function () {
        var c = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
        if (c.length !== 20) { say(t.short, "bad"); return; }
        busy(go, true, t.check); say("");
        post("/auth/v1/token?grant_type=password", { email: c.slice(0, 8).toLowerCase() + "@" + RECOVERY_DOMAIN, password: c.slice(8) }).then(function (r) {
          busy(go, false, t.check);
          if (r.status === 200 && r.body.access_token) { token = r.body.access_token; say(""); confirmStep(); }
          else say(r.status === 429 ? t.slow : t.badCode, "bad");
        }, function () { busy(go, false, t.check); say(t.net, "bad"); });
      };
    }

    function mailForm() {
      bMail.className = "on"; bCode.className = ""; area.innerHTML = ""; say(""); token = null;
      area.appendChild(el("label", {}, t.mail));
      var mail = el("input", { type: "email", autocomplete: "email", placeholder: "name@example.com" });
      var send = el("button", { type: "button", "class": "go" }, t.send);
      area.appendChild(mail); area.appendChild(send);
      send.onclick = function () {
        var m = mail.value.trim().toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) { mail.focus(); return; }
        busy(send, true, t.send); say("");
        post("/auth/v1/otp", { email: m, create_user: false }).then(function (r) {
          busy(send, false, t.send);
          if (r.status === 429) { say(t.slow, "bad"); return; }
          // the same answer whether or not the email has an account
          say(t.sent, "ok");
          if (area.querySelector(".otp")) return;
          area.appendChild(el("label", {}, t.otp));
          var otp = el("input", { type: "text", inputmode: "numeric", autocomplete: "one-time-code", maxlength: "10", "class": "otp" });
          var ver = el("button", { type: "button", "class": "go" }, t.verify);
          area.appendChild(otp); area.appendChild(ver);
          ver.onclick = function () {
            busy(ver, true, t.verify);
            post("/auth/v1/verify", { type: "email", email: m, token: otp.value.trim() }).then(function (v) {
              busy(ver, false, t.verify);
              if (v.status === 200 && v.body.access_token) { token = v.body.access_token; say(""); confirmStep(); }
              else say(v.status === 429 ? t.slow : t.badOtp, "bad");
            }, function () { busy(ver, false, t.verify); say(t.net, "bad"); });
          };
        }, function () { busy(send, false, t.send); say(t.net, "bad"); });
      };
    }

    bCode.onclick = codeForm; bMail.onclick = mailForm;
    codeForm();
  }

  var boxes = document.querySelectorAll(".webdel");
  for (var i = 0; i < boxes.length; i++) build(boxes[i]);
})();
