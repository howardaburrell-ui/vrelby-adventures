/*! Vrelby Accessibility & Language Bar  v1.0
 *  Drop-in, dependency-free. Add to any Vrelby page:
 *      <script src="vrelby-i18n.js"></script>   (the phrase dictionary for that app)
 *      <script src="vrelby-a11y.js"></script>
 *
 *  Provides: EN/FR toggle, 3-step font scaling, read-aloud (Web Speech API).
 *  Preferences persist in localStorage and carry across Vrelby apps via ?lang= / ?size=.
 *  No external services, no API keys, no network calls.
 */
(function () {
  "use strict";
  if (window.VrelbyA11y) return;                       // never initialise twice

  /* ------------------------------------------------------------------ config */
  var LS_KEY   = "vrelby_prefs_v1";
  var COOKIE   = "vrelby_prefs";
  var SIZES    = { 1: "100%", 2: "115%", 3: "130%" };
  var SIZENAME = { en: { 1: "Standard", 2: "Large", 3: "Extra large" },
                   fr: { 1: "Normal",   2: "Grand", 3: "Très grand" } };
  // Hosts that belong to the suite: links to these carry the user's prefs across.
  var SUITE = /(^|\.)vrelby\.(com|net|ca|store|info)$|vrelby[-a-z0-9]*\.vercel\.app$/i;

  /* Strings for the bar itself (the dictionary files cover each app's own copy). */
  var UI = {
    en: { bar:"Accessibility and language", lang:"Choose a language", langTo:"Switch to French",
          size:"Text size", smaller:"Smaller text", reset:"Standard text size", bigger:"Larger text",
          listen:"Listen to this page", pause:"Pause reading", resume:"Resume reading",
          stop:"Stop reading", speakThis:"Listen to this", reading:"Reading aloud",
          noTTS:"Read-aloud isn't available in this browser.", sizeSet:"Text size: " },
    fr: { bar:"Accessibilité et langue", lang:"Choisir une langue", langTo:"Passer à l'anglais",
          size:"Taille du texte", smaller:"Texte plus petit", reset:"Taille de texte normale",
          bigger:"Texte plus grand", listen:"Écouter cette page", pause:"Interrompre la lecture",
          resume:"Reprendre la lecture", stop:"Arrêter la lecture", speakThis:"Écouter ceci",
          reading:"Lecture en cours", noTTS:"La lecture à voix haute n'est pas offerte dans ce navigateur.",
          sizeSet:"Taille du texte : " }
  };

  /* ------------------------------------------------------------------- state */
  var prefs = { lang: "en", size: 1 };
  var origText = new WeakMap();   // text node  -> original English
  var shownFr  = new WeakMap();   // text node  -> the French we put there
  var origAttr = new WeakMap();   // element    -> { attr: original English }
  var observer = null, barEl = null, liveEl = null;

  /* ------------------------------------------------------- preference storage */
  function readPrefs() {
    var p = { lang: "en", size: 1 }, raw;
    try { raw = JSON.parse(localStorage.getItem(LS_KEY) || "null"); } catch (e) { raw = null; }
    if (!raw) { try {                                     // fall back to the shared cookie
      var m = document.cookie.match(new RegExp("(?:^|; )" + COOKIE + "=([^;]*)"));
      if (m) raw = JSON.parse(decodeURIComponent(m[1]));
    } catch (e2) { /* ignore */ } }
    if (raw && typeof raw === "object") {
      if (raw.lang === "fr" || raw.lang === "en") p.lang = raw.lang;
      if (raw.size >= 1 && raw.size <= 3) p.size = +raw.size;
    }
    try {                                                 // a ?lang=/?size= in the URL wins
      var q = new URLSearchParams(location.search);
      var l = (q.get("lang") || "").toLowerCase().slice(0, 2);
      if (l === "fr" || l === "en") p.lang = l;
      var s = parseInt(q.get("size"), 10);
      if (s >= 1 && s <= 3) p.size = s;
    } catch (e3) { /* ignore */ }
    return p;
  }
  function writePrefs() {
    var json = JSON.stringify(prefs);
    try { localStorage.setItem(LS_KEY, json); } catch (e) { /* private mode: session only */ }
    try {                                                 // share across *.vrelby.* subdomains
      var host = location.hostname, dom = "";
      var bits = host.split(".");
      if (bits.length >= 2) dom = "; domain=." + bits.slice(-2).join(".");
      document.cookie = COOKIE + "=" + encodeURIComponent(json) +
                        "; path=/; max-age=31536000; samesite=lax" + (location.protocol === "https:" ? dom + "; secure" : "");
    } catch (e2) { /* file:// and sandboxed frames: skip */ }
  }

  /* --------------------------------------------------------------- dictionary */
  function dict() {
    var d = window.VRELBY_I18N;
    return (d && d.fr) ? d.fr : {};
  }
  function patterns() {
    var d = window.VRELBY_I18N;
    return (d && d.patterns) ? d.patterns : [];
  }
  /* Apps build strings at runtime ("3 of 8", "0/5 wears before wash", "$60").
     Exact keys can't cover those, so a dictionary may also supply regex rules. */
  function byPattern(t) {
    var ps = patterns();
    for (var i = 0; i < ps.length; i++) {
      var re = ps[i][0], out = ps[i][1];
      re.lastIndex = 0;
      var m = re.exec(t);
      if (!m) continue;
      if (typeof out === "function") { var r = out(m); if (r != null) return r; continue; }
      return out.replace(/\$(\d)/g, function (_, n) {
        var part = m[+n];
        if (part == null) return "";
        // a captured chunk may itself be translatable ("Olive" in "Olive • Wool")
        return lookup(part) || part;
      });
    }
    return null;
  }
  function lookup(text) {
    var t = text.trim();
    if (!t) return null;
    var d = dict(), hit = d[t];
    if (hit) return hit;
    // tolerate stray whitespace differences in the source markup
    var flat = t.replace(/\s+/g, " ");
    hit = d[flat];
    if (hit) return hit;
    return byPattern(flat);
  }
  /* Re-apply the original spacing around a translated string. */
  function keepPad(raw, translated) {
    var lead = raw.match(/^\s*/)[0], tail = raw.match(/\s*$/)[0];
    return lead + translated + tail;
  }

  /* ------------------------------------------------------- DOM text traversal */
  var SKIP = { SCRIPT:1, STYLE:1, NOSCRIPT:1, TEXTAREA:1, CODE:1, PRE:1, SVG:1 };
  var ATTRS = ["placeholder", "aria-label", "title", "alt", "aria-placeholder"];

  /* readAll: read-aloud must include the person's own words, which translation skips. */
  function walkText(root, fn, readAll) {
    if (!root) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        var p = n.parentNode;
        while (p && p.nodeType === 1) {
          if (SKIP[p.tagName]) return NodeFilter.FILTER_REJECT;
          if (p.hasAttribute && p.hasAttribute("data-no-i18n") && !readAll) return NodeFilter.FILTER_REJECT;
          if (p.id === "vrelby-a11y-bar") return NodeFilter.FILTER_REJECT;   // bar manages itself
          p = p.parentNode;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var n; while ((n = w.nextNode())) fn(n);
  }
  /* Attributes are walked on everything with markup-authored text. A <textarea>'s
     children are user content (skipped above), but its placeholder is ours. */
  var SKIP_ATTRS = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1 };
  function walkEls(root, fn) {
    if (!root) return;
    if (root.nodeType === 1 && !SKIP_ATTRS[root.tagName]) fn(root);
    var els = root.querySelectorAll ? root.querySelectorAll("*") : [];
    for (var i = 0; i < els.length; i++) {
      if (!SKIP_ATTRS[els[i].tagName] && !els[i].closest("#vrelby-a11y-bar")) fn(els[i]);
    }
  }

  /* Remembers what it wrote, so our own French is never mistaken for new English.
     Without that, switching back to English left the page stuck in French. */
  function frenchNode(n) {
    var cur = n.nodeValue;
    if (shownFr.has(n) && shownFr.get(n) === cur) return;
    origText.set(n, cur);
    var fr = lookup(cur);
    if (fr) { var v = keepPad(cur, fr); shownFr.set(n, v); if (v !== cur) n.nodeValue = v; }
    else shownFr.delete(n);
  }
  function toFrench(root) {
    walkText(root, frenchNode);
    walkEls(root, function (el) {
      for (var i = 0; i < ATTRS.length; i++) {
        var a = ATTRS[i];
        if (!el.hasAttribute(a)) continue;
        var store = origAttr.get(el) || {};
        if (!(a in store)) { store[a] = el.getAttribute(a); origAttr.set(el, store); }
        var fr = lookup(store[a]);
        if (fr) el.setAttribute(a, fr);
      }
    });
  }
  function toEnglish(root) {
    walkText(root, function (n) {
      if (shownFr.has(n) && shownFr.get(n) === n.nodeValue) n.nodeValue = origText.get(n);
      shownFr.delete(n);
    });
    walkEls(root, function (el) {
      var store = origAttr.get(el);
      if (!store) return;
      for (var a in store) if (store[a] !== null) el.setAttribute(a, store[a]);
    });
  }

  function skipNode(n) {
    var p = n.parentElement;
    return !p || !!SKIP[p.tagName] || !!p.closest("[data-no-i18n], #vrelby-a11y-bar");
  }
  /* Apps render as you use them, so keep translating whatever appears. */
  function startObserver() {
    if (observer) return;
    observer = new MutationObserver(function (muts) {
      if (prefs.lang !== "fr") return;
      observer.disconnect();                              // don't observe our own edits
      try {
        for (var i = 0; i < muts.length; i++) {
          var m = muts[i];
          if (m.type === "childList") {
            for (var j = 0; j < m.addedNodes.length; j++) {
              var n = m.addedNodes[j];
              if (!n.isConnected) continue;
              if (n.nodeType === 1) toFrench(n);
              else if (n.nodeType === 3 && n.nodeValue && n.nodeValue.trim() && !skipNode(n)) frenchNode(n);
            }
          } else if (m.type === "characterData" && m.target.nodeValue) {
            var t = m.target;
            if (t.parentNode && t.parentNode.closest && t.parentNode.closest("#vrelby-a11y-bar")) continue;
            if (!skipNode(t)) frenchNode(t);
          }
        }
      } finally { connect(); }
    });
    connect();
    function connect() {
      observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
  }

  /* ------------------------------------------------------------------ speech */
  var speech = { on: false, paused: false, chunks: [], i: 0 };
  function ttsReady() { return "speechSynthesis" in window && "SpeechSynthesisUtterance" in window; }
  function pickVoice() {
    var vs = window.speechSynthesis.getVoices() || [];
    var want = prefs.lang === "fr" ? ["fr-CA", "fr_CA", "fr-FR", "fr"] : ["en-CA", "en_CA", "en-US", "en-GB", "en"];
    // Voices on the device first: an online voice would send the person's own words away.
    for (var pass = 0; pass < 2; pass++) {
      for (var w = 0; w < want.length; w++) {
        for (var i = 0; i < vs.length; i++) {
          if (pass === 0 && !vs[i].localService) continue;
          if ((vs[i].lang || "").toLowerCase().replace("_", "-").indexOf(want[w].toLowerCase().replace("_", "-")) === 0) return vs[i];
        }
      }
    }
    return null;
  }
  /* Collect what a sighted user can actually see, in reading order. */
  function visibleText(root) {
    var out = [];
    walkText(root, function (n) {
      var el = n.parentElement;
      if (!el) return;
      if (el.closest("[hidden], .hidden, [aria-hidden='true']")) return;
      var cs = window.getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity === 0) return;
      var r = el.getBoundingClientRect();
      if (!r.width && !r.height) return;
      var t = n.nodeValue.replace(/\s+/g, " ").trim();
      if (t) out.push(t);
    }, true);
    return out.join(". ").replace(/\.\s*\.+/g, ".").slice(0, 20000);
  }
  function chunk(text) {
    var parts = text.match(/[^.!?]+[.!?]*/g) || [text], out = [], buf = "";
    for (var i = 0; i < parts.length; i++) {
      if ((buf + parts[i]).length > 180) { if (buf) out.push(buf.trim()); buf = parts[i]; }
      else buf += parts[i];
    }
    if (buf.trim()) out.push(buf.trim());
    return out;
  }
  function speak(text) {
    if (!ttsReady()) { announce(UI[prefs.lang].noTTS); return; }
    stopSpeech();
    speech.chunks = chunk(text); speech.i = 0; speech.on = true; speech.paused = false;
    next(); paintSpeech();
    function next() {
      if (!speech.on || speech.i >= speech.chunks.length) { stopSpeech(); return; }
      var u = new SpeechSynthesisUtterance(speech.chunks[speech.i]);
      u.lang = prefs.lang === "fr" ? "fr-CA" : "en-CA";
      var v = pickVoice(); if (v) u.voice = v;
      u.rate = 0.95;
      u.onend = function () { speech.i++; next(); };
      u.onerror = function () { speech.i++; next(); };
      try { window.speechSynthesis.speak(u); } catch (e) { stopSpeech(); }
    }
  }
  function stopSpeech() {
    speech.on = false; speech.paused = false; speech.chunks = []; speech.i = 0;
    try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    paintSpeech();
  }
  function togglePause() {
    if (!speech.on) return;
    try {
      if (speech.paused) { window.speechSynthesis.resume(); speech.paused = false; }
      else { window.speechSynthesis.pause(); speech.paused = true; }
    } catch (e) { /* ignore */ }
    paintSpeech();
  }
  function speakRoot() {
    var sel = document.querySelector("[data-speak-root]:not([hidden])");
    if (!sel) {
      // the apps swap views in and out: read the one on screen
      var views = document.querySelectorAll("main, [role='main'], .card-view:not(.hidden), .view.on, section:not(.hidden)");
      sel = views.length ? views[views.length - 1] : document.body;
    }
    speak(visibleText(sel));
  }

  /* ---------------------------------------------------------------- the bar */
  var CSS = [
    /* The bar must never widen the page: it shrinks, then wraps to its own row. */
    "#vrelby-a11y-bar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;max-width:100%;",
      "font-family:inherit;font-size:.8125rem;line-height:1;vertical-align:middle;box-sizing:border-box}",
    "#vrelby-a11y-bar *{box-sizing:border-box}",
    ".vrelby-a11y-slot{display:flex;justify-content:flex-end;max-width:100%;min-width:0}",
    "#vrelby-a11y-bar .va-grp{display:inline-flex;align-items:center;border:1px solid #C9C2B4;",
      "border-radius:999px;background:#fff;overflow:hidden}",
    "#vrelby-a11y-bar button{font:inherit;font-weight:700;color:#162436;background:#fff;border:0;",
      "cursor:pointer;padding:0 .625rem;height:2rem;min-width:2rem;display:inline-flex;align-items:center;",
      "justify-content:center;gap:.25rem;white-space:nowrap}",
    "#vrelby-a11y-bar .va-grp button+button{border-left:1px solid #E2DDD3}",
    "#vrelby-a11y-bar button:hover{background:#F0ECE4}",
    "#vrelby-a11y-bar button[aria-pressed='true']{background:#162436;color:#fff}",
    "#vrelby-a11y-bar button:focus-visible{outline:3px solid #9A5A2E;outline-offset:2px;z-index:2}",
    "#vrelby-a11y-bar .va-ico{font-size:1em;line-height:1}",
    "#vrelby-a11y-bar .va-a1{font-size:.75em}#vrelby-a11y-bar .va-a3{font-size:1.05em}",
    "#vrelby-a11y-bar .va-live{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
    "#vrelby-a11y-bar .va-stop{display:none}#vrelby-a11y-bar.va-speaking .va-stop{display:inline-flex}",
    /* Narrow screens: drop the word labels, tighten, and let the bar take its own row. */
    "@media (max-width:34rem){#vrelby-a11y-bar{gap:4px}#vrelby-a11y-bar button{padding:0 .4375rem;min-width:1.875rem}",
      "#vrelby-a11y-bar .va-txt{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}",
      ".vrelby-a11y-slot{flex:1 0 100%;margin-top:.375rem}}",
    /* Last resort (very long translations at 130%): scroll inside the bar, not the page. */
    "#vrelby-a11y-bar{overflow-x:auto;overflow-y:hidden;scrollbar-width:none}",
    "#vrelby-a11y-bar::-webkit-scrollbar{display:none}",
    ".va-speak-btn{background:none;border:0;cursor:pointer;color:#9A5A2E;font-size:1em;padding:.125rem .25rem;",
      "line-height:1;border-radius:.25rem}",
    ".va-speak-btn:focus-visible{outline:2px solid #9A5A2E;outline-offset:2px}",
    "@media print{#vrelby-a11y-bar{display:none}}"
  ].join("");

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (html != null) e.innerHTML = html;
    return e;
  }
  function buildBar() {
    var t = UI[prefs.lang];
    var bar = el("div", { id: "vrelby-a11y-bar", role: "group", "aria-label": t.bar, "data-no-i18n": "" });

    var lang = el("div", { "class": "va-grp" });
    ["en", "fr"].forEach(function (code) {
      var b = el("button", { type: "button", "data-va": "lang", "data-code": code,
                             "aria-pressed": prefs.lang === code ? "true" : "false",
                             lang: code,
                             "aria-label": code === "en" ? "English" : "Français" },
                 code.toUpperCase());
      b.onclick = function () { setLang(code); };
      lang.appendChild(b);
    });

    var size = el("div", { "class": "va-grp", role: "group", "aria-label": t.size });
    [["-", "va-a1", "smaller", -1], ["A", "", "reset", 0], ["+", "va-a3", "bigger", 1]].forEach(function (s) {
      var label = s[0] === "A" ? "A" : "A" + s[0];
      var b = el("button", { type: "button", "class": s[1], "data-va": "size", "data-step": s[3],
                             "aria-label": t[s[2]] }, label);
      b.onclick = function () { s[3] === 0 ? setSize(1) : setSize(prefs.size + s[3]); };
      size.appendChild(b);
    });

    var play = el("div", { "class": "va-grp" });
    var bListen = el("button", { type: "button", "data-va": "listen", "aria-label": t.listen },
                     '<span class="va-ico" aria-hidden="true">🔊</span><span class="va-txt">' + "Listen" + "</span>");
    bListen.onclick = function () { speech.on ? togglePause() : speakRoot(); };
    var bStop = el("button", { type: "button", "class": "va-stop", "data-va": "stop", "aria-label": t.stop },
                   '<span class="va-ico" aria-hidden="true">⏹</span>');
    bStop.onclick = stopSpeech;
    play.appendChild(bListen); play.appendChild(bStop);

    liveEl = el("span", { "class": "va-live", role: "status", "aria-live": "polite" });
    bar.appendChild(lang); bar.appendChild(size); bar.appendChild(play); bar.appendChild(liveEl);
    return bar;
  }
  function paintBar() {
    if (!barEl) return;
    var t = UI[prefs.lang];
    barEl.setAttribute("aria-label", t.bar);
    barEl.querySelectorAll("[data-va='lang']").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-code") === prefs.lang ? "true" : "false");
    });
    var map = { "-1": "smaller", "0": "reset", "1": "bigger" };
    barEl.querySelectorAll("[data-va='size']").forEach(function (b) {
      b.setAttribute("aria-label", t[map[b.getAttribute("data-step")]]);
      var st = b.getAttribute("data-step");
      b.setAttribute("aria-pressed", (st === "0" && prefs.size === 1) ? "true" : "false");
      b.disabled = (st === "-1" && prefs.size === 1) || (st === "1" && prefs.size === 3);
      b.style.opacity = b.disabled ? ".45" : "";
      b.style.cursor = b.disabled ? "default" : "pointer";
    });
    var txt = barEl.querySelector("[data-va='listen'] .va-txt");
    if (txt) txt.textContent = prefs.lang === "fr" ? "Écouter" : "Listen";
    paintSpeech();
  }
  function paintSpeech() {
    if (!barEl) return;
    var t = UI[prefs.lang], b = barEl.querySelector("[data-va='listen']"), s = barEl.querySelector("[data-va='stop']");
    if (!b) return;
    barEl.classList.toggle("va-speaking", !!speech.on);
    var ico = b.querySelector(".va-ico");
    if (speech.on && !speech.paused) { b.setAttribute("aria-label", t.pause); if (ico) ico.textContent = "⏸"; }
    else if (speech.on && speech.paused) { b.setAttribute("aria-label", t.resume); if (ico) ico.textContent = "▶"; }
    else { b.setAttribute("aria-label", t.listen); if (ico) ico.textContent = "🔊"; }
    if (s) s.setAttribute("aria-label", t.stop);
  }
  function announce(msg) { if (liveEl) { liveEl.textContent = ""; setTimeout(function () { liveEl.textContent = msg; }, 50); } }

  /* ------------------------------------------------------------- the actions */
  function setLang(code, quiet) {
    if (code !== "en" && code !== "fr") return;
    var changed = prefs.lang !== code;
    prefs.lang = code; writePrefs();
    document.documentElement.setAttribute("lang", code === "fr" ? "fr-CA" : "en");
    if (code === "fr") { toFrench(document.body); startObserver(); } else { toEnglish(document.body); }
    retagLinks(); paintBar();
    if (changed) {
      // Apps re-render their own generated copy (dates, currency, lists) on this.
      try {
        document.dispatchEvent(new CustomEvent("vrelby:langchange", { detail: { lang: code } }));
      } catch (e) { /* ignore */ }
    }
    if (changed && !quiet) { stopSpeech(); announce(code === "fr" ? "Français" : "English"); }
  }
  function setSize(step, quiet) {
    step = Math.max(1, Math.min(3, +step || 1));
    prefs.size = step; writePrefs();
    document.documentElement.style.fontSize = SIZES[step];
    document.documentElement.setAttribute("data-va-size", step);
    paintBar();
    if (!quiet) announce(UI[prefs.lang].sizeSet + SIZENAME[prefs.lang][step]);
  }
  /* Carry the choice to the next Vrelby app the user opens. */
  function retagLinks() {
    var as = document.getElementsByTagName("a");
    for (var i = 0; i < as.length; i++) {
      var a = as[i], href = a.getAttribute("href");
      if (!href || /^(#|javascript:|mailto:|tel:)/i.test(href)) continue;
      // Privacy and Terms have a separate French page: point to the one that matches the language.
      var legal = href.match(/^(.*?\/?)(privacy|terms)(-fr)?\.html([?#].*)?$/);
      if (legal && (legal[1] === "" || legal[1] === "/" || /^https?:\/\/[^\/]*vrelby\.[a-z]+\/$/i.test(legal[1]))) {
        href = legal[1] + legal[2] + (prefs.lang === "fr" ? "-fr" : "") + ".html" + (legal[4] || "");
        a.setAttribute("href", href);
      }
      var u;
      try { u = new URL(a.href, location.href); } catch (e) { continue; }
      if (!SUITE.test(u.hostname)) continue;
      u.searchParams.set("lang", prefs.lang);
      if (prefs.size !== 1) u.searchParams.set("size", prefs.size); else u.searchParams.delete("size");
      a.setAttribute("href", u.toString());
    }
  }

  /* Small speaker button beside a prompt:
   *   <h2 data-speak>…</h2>                      reads the heading
   *   <h2 data-speak data-speak-scope="#card">   reads that element instead,
   *                                              so one button covers a question
   *                                              AND its answer options.
   */
  function wireSpeakButtons(root) {
    (root || document).querySelectorAll("[data-speak]").forEach(function (host) {
      // An app that rewrites a heading's innerHTML drops our button but keeps the
      // marker, so re-wire whenever the button is actually gone.
      if (host.querySelector(":scope > .va-speak-btn")) return;
      host.setAttribute("data-speak-wired", "");
      var b = el("button", { type: "button", "class": "va-speak-btn", "data-no-i18n": "",
                             "aria-label": UI[prefs.lang].speakThis },
                 '<span aria-hidden="true">🔊</span>');
      b.onclick = function (ev) {
        ev.stopPropagation(); ev.preventDefault();
        var sel = host.getAttribute("data-speak-scope");
        var target = sel ? (document.querySelector(sel) || host) : host;
        if (speech.on) { stopSpeech(); return; }      // second tap stops
        speak(visibleText(target));
      };
      host.appendChild(document.createTextNode(" "));
      host.appendChild(b);
    });
  }
  /* Views are swapped in and out, so re-wire whenever the DOM changes. */
  function watchForSpeakHosts() {
    var pending = false;
    new MutationObserver(function () {
      if (pending) return;
      pending = true;
      window.setTimeout(function () { pending = false; wireSpeakButtons(document); }, 150);
    }).observe(document.body, { childList: true, subtree: true });
  }

  /* ------------------------------------------------------------------- mount */
  function mount() {
    if (document.getElementById("vrelby-a11y-bar")) return;
    var style = document.createElement("style");
    style.id = "vrelby-a11y-css"; style.textContent = CSS;
    document.head.appendChild(style);

    barEl = buildBar();
    // Preferred slot, else the page header, else a floating corner.
    var slot = document.querySelector("[data-vrelby-a11y-slot]");
    if (slot) {
      slot.appendChild(barEl);
      // Let the host header wrap so the bar can drop to its own row instead of
      // pushing the page wider (which would cause horizontal scrolling at 130%).
      var host = slot.parentElement;
      if (host) {
        var disp = window.getComputedStyle(host).display;
        if (disp === "flex" || disp === "inline-flex") host.style.flexWrap = "wrap";
      }
    }
    else {
      var head = document.querySelector("header .nav-bar, header .container, header .topbar, header, [role='banner']");
      if (head) {
        barEl.style.marginLeft = "auto";
        head.appendChild(barEl);
      } else {
        barEl.style.cssText += ";position:fixed;top:.5rem;right:.5rem;z-index:2147483000;" +
                               "background:#F6F4EF;padding:.25rem;border-radius:999px;box-shadow:0 2px 10px rgba(22,36,54,.18)";
        document.body.appendChild(barEl);
      }
    }
    setSize(prefs.size, true);
    setLang(prefs.lang, true);
    wireSpeakButtons(document);
    watchForSpeakHosts();
    if (ttsReady() && window.speechSynthesis.onvoiceschanged === null) {
      window.speechSynthesis.onvoiceschanged = function () { /* voices arrive late in Chrome */ };
    }
    window.addEventListener("beforeunload", stopSpeech);
  }

  prefs = readPrefs();
  // Apply the font size before paint so the page doesn't visibly jump.
  try {
    document.documentElement.style.fontSize = SIZES[prefs.size];
    document.documentElement.setAttribute("data-va-size", prefs.size);
    if (prefs.lang === "fr") document.documentElement.setAttribute("lang", "fr-CA");
  } catch (e) { /* ignore */ }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();

  /* ------------------------------------------------------------------- API */
  /* Formatting helpers so apps can render numbers/dates in the active language. */
  function locale() { return prefs.lang === "fr" ? "fr-CA" : "en-CA"; }
  function money(n, cur) {
    cur = cur || "CAD";
    try {
      return new Intl.NumberFormat(locale(), { style: "currency", currency: cur,
        minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n);
    } catch (e) { return "$" + Math.round(n); }
  }

  window.VrelbyA11y = {
    setLang: setLang, setSize: setSize, speak: speak, stop: stopSpeech,
    locale: locale, money: money,
    get lang() { return prefs.lang; },
    get size() { return prefs.size; },
    t: function (en) { return prefs.lang === "fr" ? (lookup(en) || en) : en; },
    refresh: function (root) { if (prefs.lang === "fr") toFrench(root || document.body); wireSpeakButtons(root); }
  };
})();
