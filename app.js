"use strict";
(function () {
  var D = window.PADAY, KEY = "vrelby_paday_v2", $ = function (id) { return document.getElementById(id); };
  var S = { age: 1, kids: 1, low: false, inside: false, picks: {} }, day = null, allDates = false;
  try { var raw = JSON.parse(localStorage.getItem(KEY) || "null"); if (raw && typeof raw === "object") {
    S.age = [0, 1, 2].indexOf(raw.age) >= 0 ? raw.age : 1; S.kids = Math.min(6, Math.max(1, parseInt(raw.kids, 10) || 1)); S.low = raw.low === true; S.inside = raw.inside === true;
    if (raw.picks && typeof raw.picks === "object") D.days.forEach(function (d) { if (D.plans.some(function (p) { return p.id === raw.picks[d.date]; })) S.picks[d.date] = raw.picks[d.date]; });
  } } catch (e) { /* start fresh */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { say(L("Your choice couldn't be saved on this device.", "Votre choix n'a pas pu être enregistré sur cet appareil.")); } }
  function fr() { return !!(window.VrelbyA11y && window.VrelbyA11y.lang === "fr"); }
  function L(en, f) { return fr() ? f : en; }
  function P(pair) { return pair[fr() ? 1 : 0]; }
  function dt(iso, h, m) { var a = iso.split("-").map(Number); return new Date(a[0], a[1] - 1, a[2], h || 0, m || 0); }
  function info(d) { return { date: d.date, dow: dt(d.date).getDay(), stat: !!d.stat }; }
  function today() { var n = new Date(); return n.getFullYear() + "-" + String(n.getMonth() + 1).padStart(2, "0") + "-" + String(n.getDate()).padStart(2, "0"); }
  function fmt(iso, long) { return dt(iso).toLocaleDateString(fr() ? "fr-CA" : "en-CA", long ? { weekday: "long", month: "long", day: "numeric" } : { weekday: "short", month: "short", day: "numeric" }); }
  function until(iso) { return Math.round((dt(iso) - dt(today())) / 864e5); }
  function money(n) { return new Intl.NumberFormat(fr() ? "fr-CA" : "en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function link(text, href, cls) { var a = el("a", cls, text); a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; }
  function btn(text, fn, cls) { var b = el("button", cls || "btn", text); b.type = "button"; b.addEventListener("click", fn); return b; }
  function say(t) { var x = $("toast"); x.textContent = t; x.classList.add("on"); clearTimeout(say.t); say.t = setTimeout(function () { x.classList.remove("on"); }, 5000); }
  function pname(id) { var p = D.places[id]; return fr() && p.fr ? p.fr : p.name; }
  function hoursOf(id, d) { var h = D.places[id].hours; return P(typeof h === "function" ? h(info(d)) : h); }

  // ---------- choosing three plans ----------
  function placeOk(id, d) { var p = D.places[id]; return S.age >= p.min && (p.max == null || S.age <= p.max) && p.open(info(d)); }
  function cheap(plan) { return plan.stops.every(function (id) { var p = D.places[id]; return p.kid != null && p.kid <= 15 && p.adult <= 30; }); }
  function fits(plan, d) { return plan.stops.every(function (id) { return placeOk(id, d) && (!S.inside || D.places[id].inside); }) && (!S.low || cheap(plan)); }
  function three(d) {
    var turn = D.days.indexOf(d), pool = D.plans.filter(function (p) { return fits(p, d); }), out = [], used = {};
    function best(list) {      // fewest repeated places first, two-stop plans before one-stop, then rotate by date so days differ
      return list.map(function (p, i) { return { p: p, s: p.stops.filter(function (x) { return used[x]; }).length * 100 + (p.stops.length === 1 && p.group !== "big" && p.id !== "kids" ? 20 : 0) + ((i - turn) % list.length + list.length) % list.length }; }).sort(function (a, b) { return a.s - b.s; })[0];
    }
    function take(p) { out.push(p); p.stops.forEach(function (x) { used[x] = 1; }); pool = pool.filter(function (q) { return q !== p; }); }
    [["big", "play", "free"], ["free", "big", "play"], ["play", "free", "big"]][turn % 3].forEach(function (g) { var b = best(pool.filter(function (p) { return p.group === g; })); if (b) take(b.p); });
    while (out.length < 3 && pool.length) { var b2 = best(pool); if (b2.s >= 100 && b2.p.stops.every(function (x) { return used[x]; })) break; take(b2.p); }
    return out.sort(function (a, b) { return ["free", "play", "big"].indexOf(a.group) - ["free", "play", "big"].indexOf(b.group); });
  }
  function km(a, b) { var A = D.places[a], B = D.places[b], r = Math.PI / 180, x = (B.lon - A.lon) * r * Math.cos((A.lat + B.lat) / 2 * r), y = (B.lat - A.lat) * r; return Math.sqrt(x * x + y * y) * 6371; }
  function cost(plan) {
    var sum = 0, open = false, free = [];
    plan.stops.forEach(function (id) { var p = D.places[id]; if (p.adult == null) { open = true; return; } sum += p.adult + p.kid * S.kids; if (p.kid > 0 && p.free >= 3 && S.age === 0) free.push(p.free); });
    if (open) return L("Tickets: price depends on the day", "Billets : le prix varie selon le jour");
    var who = L("1 adult and " + S.kids + (S.kids === 1 ? " child" : " children"), "1 adulte et " + S.kids + (S.kids === 1 ? " enfant" : " enfants"));
    return sum === 0 ? L("Free", "Gratuit") : L("About " + money(sum) + " for " + who, "Environ " + money(sum) + " pour " + who) + (free.length ? L(" (free at " + Math.min.apply(null, free) + " and under)", " (gratuit à " + Math.min.apply(null, free) + " ans et moins)") : "");
  }
  function rainPlan(plan, d) { if (plan.stops.every(function (id) { return D.places[id].inside; })) return null; return ["allan", "ago", "osc", "hhof", "cent"].filter(function (id) { return plan.stops.indexOf(id) < 0 && placeOk(id, d) && (!S.low || D.places[id].kid <= 15); })[0] || null; }
  function steps(plan) {
    var first = plan.stops[0], t1 = first === "ago" ? L("10:30", "10 h 30") : L("10:00", "10 h"), s = [[t1, first]];
    s.push([L("12:00", "12 h"), null]);
    if (plan.stops[1]) s.push([L("1:30", "13 h 30"), plan.stops[1]]);
    s.push([plan.stops[1] ? L("3:00", "15 h") : L("2:00", "14 h"), "home"]);
    return s;
  }
  function staleDays() { return Math.max(0, Math.round((dt(today()) - dt(D.CHECKED)) / 864e5)); }

  // ---------- page ----------
  function upcoming() { return D.days.filter(function (d) { return d.date >= today(); }); }
  function pressed(b, on) { b.setAttribute("aria-pressed", String(on)); return b; }
  function render(keep) {
    var root = $("app"), y = window.scrollY, f = document.activeElement && document.activeElement.id; root.textContent = "";
    document.documentElement.lang = fr() ? "fr-CA" : "en-CA";
    document.title = L("Vrelby PA Day: three ready plans for a day off school", "Vrelby PA Day : trois plans prêts pour un congé d'école");
    $("sub").textContent = L("Toronto · ages 3 to 12", "Toronto · 3 à 12 ans");
    var hero = el("section", "hero"); hero.appendChild(el("h1", null, L("No school? Here are three plans.", "Pas d'école ? Voici trois plans.")));
    hero.appendChild(el("p", null, L("Pick a day off. Get three days out that are ready to go, with places that are open that day.", "Choisissez un congé. Recevez trois sorties prêtes, avec des lieux ouverts ce jour-là."))); root.appendChild(hero);
    var up = upcoming();
    if (!up.length) { var c0 = el("section", "card"); c0.appendChild(el("h2", null, L("That's the school year", "L'année scolaire est finie"))); c0.appendChild(el("p", null, L("We'll add next year's dates when the school boards publish them.", "Nous ajouterons les dates de l'an prochain quand les conseils scolaires les publieront."))); root.appendChild(c0); foot(root); return; }
    if (!day || up.indexOf(day) < 0) day = up[0];
    var s1 = el("section", "block"); s1.appendChild(el("h2", null, L("1. Which day?", "1. Quel jour ?")));
    var row = el("div", "days"); row.setAttribute("role", "group"); row.setAttribute("aria-label", L("Days off school", "Congés scolaires"));
    (allDates ? up : up.filter(function (d, i) { return i < 4 || d === day; })).forEach(function (d) { var b = btn("", function () { day = d; render(true); }, "day"); b.id = "d" + d.date; b.appendChild(el("strong", null, fmt(d.date))); b.appendChild(el("span", null, P(d.name))); if (S.picks[d.date]) b.appendChild(el("span", "ok", L("✓ Plan picked", "✓ Plan choisi"))); row.appendChild(pressed(b, d === day)); });
    s1.appendChild(row);
    if (up.length > 4) { var mb = btn(allDates ? L("Show fewer dates", "Voir moins de dates") : L("Show all " + up.length + " dates", "Voir les " + up.length + " dates"), function () { allDates = !allDates; render(true); }, "chip"); mb.id = "all"; mb.setAttribute("aria-expanded", String(allDates)); s1.appendChild(mb); }
    var src = el("p", "fine", L("Elementary dates for the Toronto public and Catholic boards. Other schools can differ: ", "Dates du primaire des conseils public et catholique (anglophones) de Toronto. Les autres écoles peuvent différer : "));
    D.boards.forEach(function (b, i) { if (i) src.append(" · "); src.appendChild(link(b[0], b[1])); }); s1.appendChild(src); root.appendChild(s1);
    var s2 = el("section", "block"); s2.appendChild(el("h2", null, L("2. Who's coming?", "2. Qui vient ?")));
    var g = el("div", "row"); g.setAttribute("role", "group"); g.setAttribute("aria-label", L("Age of your youngest", "Âge du plus jeune")); g.appendChild(el("span", "lab", L("Youngest is", "Le plus jeune a")));
    [["3–5", "3 à 5 ans"], ["6–8", "6 à 8 ans"], ["9–12", "9 à 12 ans"]].forEach(function (a, i) { var b = btn(P(a), function () { S.age = i; save(); render(true); }, "chip"); b.id = "a" + i; g.appendChild(pressed(b, S.age === i)); }); s2.appendChild(g);
    var k = el("div", "row"); k.appendChild(el("span", "lab", L("Children", "Enfants")));
    var less = btn("−", function () { S.kids = Math.max(1, S.kids - 1); save(); render(true); }, "chip sq"), more = btn("+", function () { S.kids = Math.min(6, S.kids + 1); save(); render(true); }, "chip sq"); less.id = "kl"; more.id = "km"; less.setAttribute("aria-label", L("One child fewer", "Un enfant de moins")); more.setAttribute("aria-label", L("One child more", "Un enfant de plus")); less.disabled = S.kids <= 1; more.disabled = S.kids >= 6;
    var n = el("strong", "num", String(S.kids)); n.setAttribute("aria-live", "polite"); k.append(less, n, more); s2.appendChild(k);
    var o = el("div", "row"); [["low", L("Free or low cost", "Gratuit ou peu cher")], ["inside", L("Indoors only", "À l'intérieur seulement")]].forEach(function (x) { var b = btn(x[1], function () { S[x[0]] = !S[x[0]]; save(); render(true); }, "chip"); b.id = "o" + x[0]; o.appendChild(pressed(b, S[x[0]])); }); s2.appendChild(o); root.appendChild(s2);
    var s3 = el("section", "block"), list = three(day), left = until(day.date), NUM = [["one", "un"], ["two", "deux"], ["three", "trois"]];
    s3.appendChild(el("h2", null, L("3. Your plans for ", "3. Vos plans pour le ") + fmt(day.date, true))); s3.appendChild(el("p", "fine", left === 0 ? L("That's today.", "C'est aujourd'hui.") : left === 1 ? L("That's tomorrow.", "C'est demain.") : L(left + " days from now.", "Dans " + left + " jours.")));
    if (list.length < 3) { var w = el("p", "note", list.length ? L("Only " + NUM[list.length - 1][0] + (list.length === 1 ? " plan fits" : " plans fit") + " those choices on this day. Turn off “Free or low cost” or “Indoors only” to see more.", "Seulement " + NUM[list.length - 1][1] + (list.length === 1 ? " plan correspond" : " plans correspondent") + " à ces choix ce jour-là. Désactivez « Gratuit ou peu cher » ou « À l'intérieur seulement » pour en voir plus.") : L("Nothing fits those choices on this day. Try turning one off.", "Rien ne correspond à ces choix ce jour-là. Essayez d'en désactiver un.")); s3.appendChild(w); }
    list.forEach(function (p, i) { s3.appendChild(card(p, i)); });
    root.appendChild(s3); foot(root);
    if (keep) { if (f && $(f)) $(f).focus({ preventScroll: true }); window.scrollTo(0, y); }
  }
  function card(plan, i) {
    var picked = S.picks[day.date] === plan.id, c = el("article", "card plan" + (picked ? " picked" : "")), G = { free: [["Free or low cost", "Gratuit ou peu cher"]], play: [["Hands-on", "Pour bouger et toucher"]], big: [["Big day out", "Grande sortie"]] };
    var tag = plan.group === "free" || cheap(plan) && plan.group !== "play" ? G.free[0] : G[plan.group][0];
    c.appendChild(el("p", "eyebrow", L("Plan ", "Plan ") + (i + 1) + " · " + P(tag))); c.appendChild(el("h3", null, P(plan.title)));
    var facts = el("p", "facts", cost(plan)); if (plan.stops[1]) { var d = km(plan.stops[0], plan.stops[1]); facts.append(" · " + L("stops about " + d.toFixed(d < 9.95 ? 1 : 0) + " km apart", "arrêts à environ " + d.toFixed(d < 9.95 ? 1 : 0).replace(".", ",") + " km l'un de l'autre")); } c.appendChild(facts);
    var ol = el("ol", "steps");
    steps(plan).forEach(function (st) {
      var li = el("li"), t = el("span", "time", st[0]), b = el("div"); li.append(t, b);
      if (st[1] === null) b.appendChild(el("p", null, L("Lunch. Pack one, or eat near where you are.", "Dîner. Apportez un lunch ou mangez tout près.")));
      else if (st[1] === "home") b.appendChild(el("p", null, L("Home before anyone melts down.", "Retour à la maison avant la crise de fatigue.")));
      else { var pl = D.places[st[1]]; b.appendChild(el("strong", null, pname(st[1]))); b.appendChild(el("p", null, P(pl.note))); b.appendChild(el("p", "fine", L("Open: ", "Ouvert : ") + hoursOf(st[1], day))); b.appendChild(el("p", "fine", pl.addr));
        var ls = el("p", "links"); ls.append(link(L("Official page", "Page officielle") + " ↗", pl.url), link(L("Directions", "Itinéraire") + " ↗", "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(pl.map || pl.name + ", " + pl.addr + ", Toronto, ON"))); Array.prototype.forEach.call(ls.children, function (a) { a.setAttribute("aria-label", a.textContent + " " + pname(st[1])); }); b.appendChild(ls); }
      ol.appendChild(li);
    }); c.appendChild(ol);
    var rain = rainPlan(plan, day); if (rain) c.appendChild(el("p", "note", L("If the weather is bad: go to ", "S'il fait mauvais : allez plutôt à cet endroit : ") + pname(rain) + L(" instead (", " (") + hoursOf(rain, day) + ")."));
    var a = el("div", "acts"), pb = btn(picked ? L("✓ This is our plan", "✓ C'est notre plan") : L("Pick this plan", "Choisir ce plan"), function () { if (picked) delete S.picks[day.date]; else S.picks[day.date] = plan.id; save(); render(true); if (!picked) say(L("Picked. Add it to your calendar so you're reminded to check hours the evening before.", "Choisi. Ajoutez-le à votre calendrier pour penser à vérifier les heures la veille.")); }, "btn main"); pb.id = "p" + plan.id; pressed(pb, picked);
    a.append(pb, btn(L("Add to calendar", "Ajouter au calendrier"), function () { ics(plan); }), btn(L("Share", "Partager"), function () { share(plan); })); c.appendChild(a);
    return c;
  }
  function text(plan) { return P(plan.title) + "\n" + fmt(day.date, true) + "\n\n" + steps(plan).map(function (s) { return s[0] + "  " + (s[1] === null ? L("Lunch", "Dîner") : s[1] === "home" ? L("Home", "Retour à la maison") : pname(s[1]) + ", " + D.places[s[1]].addr + "\n       " + D.places[s[1]].url); }).join("\n") + "\n\n" + L("Check each official page before you go.", "Vérifiez chaque page officielle avant de partir."); }
  function share(plan) { var t = text(plan); if (navigator.share) { navigator.share({ title: P(plan.title), text: t }).catch(function () {}); return; } var ok = function () { say(L("Copied. Paste it in a message.", "Copié. Collez-le dans un message.")); }, no = function () { say(L("Sharing isn't available in this browser.", "Le partage n'est pas offert dans ce navigateur.")); }; if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, no); else no(); }
  function ics(plan) {
    var e = function (s) { return String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n"); }, d = day.date.replace(/-/g, ""), end = plan.stops[1] ? "150000" : "140000";
    var fold = function (l) { var o = "", n = 0; Array.from(l).forEach(function (ch) { var b = new TextEncoder().encode(ch).length; if (n + b > 73) { o += "\r\n "; n = 1; } o += ch; n += b; }); return o; };
    var L2 = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Vrelby//PA Day//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT", "UID:paday-" + day.date + "-" + plan.id + "@vrelby.com", "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""), "DTSTART:" + d + "T100000", "DTEND:" + d + "T" + end, "SUMMARY:" + e(P(plan.title)), "DESCRIPTION:" + e(text(plan)), "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-PT15H", "DESCRIPTION:" + e(L("Tomorrow is a day off. Check the hours tonight.", "Demain, c'est congé. Vérifiez les heures ce soir.")), "END:VALARM", "END:VEVENT", "END:VCALENDAR"];
    try { var a = el("a"); a.href = URL.createObjectURL(new Blob([L2.map(fold).join("\r\n") + "\r\n"], { type: "text/calendar;charset=utf-8" })); a.download = "pa-day-" + day.date + ".ics"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); say(L("Open the file to add it. You'll get a reminder at 7 p.m. the evening before.", "Ouvrez le fichier pour l'ajouter. Vous aurez un rappel la veille à 19 h.")); } catch (x) { say(L("Couldn't make the calendar file in this browser.", "Impossible de créer le fichier de calendrier dans ce navigateur.")); }
  }
  function foot(root) {
    var f = el("footer", "foot"), n = staleDays(), ck = fmt(D.CHECKED, true).replace(/^[^ ]+,? /, "");
    f.appendChild(el("p", n > 45 ? "note" : null, L("We last checked these places on their official pages on " + ck + ", 2026" + (n > 45 ? ", which is " + n + " days ago" : "") + ". Hours and prices change, and we haven't visited them ourselves. Open the official page before you leave.", "Nous avons vérifié ces lieux sur leurs pages officielles le " + ck + " 2026" + (n > 45 ? ", il y a " + n + " jours" : "") + ". Les heures et les prix changent, et nous n'y sommes pas allés nous-mêmes. Consultez la page officielle avant de partir.")));
    f.appendChild(el("p", null, L("These are ideas, not childcare or a booking. You know your child best: supervise them, and check that each place suits them. Vrelby isn't connected to these places and isn't paid by them.", "Ce sont des idées, pas un service de garde ni une réservation. Vous connaissez votre enfant : surveillez-le et assurez-vous que chaque lieu lui convient. Vrelby n'est pas lié à ces lieux et n'est pas payé par eux.")));
    f.appendChild(el("p", null, L("Your choices stay on this device. We don't ask for your child's name.", "Vos choix restent sur cet appareil. Nous ne demandons pas le nom de votre enfant.")));
    var p = el("p", "links"), x = fr() ? "-fr" : "", m = el("a", null, L("Test version: tell us what you think", "Version d’essai : dites-nous ce que vous en pensez")); m.href = "mailto:info@vrelby.com?subject=" + encodeURIComponent("PA Day"); var cl = btn(L("Clear my choices", "Effacer mes choix"), function () { try { localStorage.removeItem(KEY); localStorage.removeItem("vrelby_adv_v1"); } catch (e) { /* nothing saved */ } S.age = 1; S.kids = 1; S.low = S.inside = false; S.picks = {}; render(); say(L("Cleared from this device.", "Effacé de cet appareil.")); }, "lnk"); p.append(cl, m, link(L("Privacy Policy", "Politique de confidentialité"), "https://www.vrelby.com/privacy" + x + ".html"), link(L("Terms of Use", "Conditions d'utilisation"), "https://www.vrelby.com/terms" + x + ".html")); f.appendChild(p); f.appendChild(el("p", null, "© 2026 Vrelby Inc."));
    root.appendChild(f);
  }
  document.addEventListener("vrelby:langchange", function () { render(true); });
  if (document.readyState === "complete") render(); else window.addEventListener("load", function () { render(); });
  window.PADAY.three = three; window.PADAY.state = S;
})();
