"use strict";
(function () {
  var D = window.PADAY, KEY = "vrelby_paday_v2", $ = function (id) { return document.getElementById(id); };
  var S = { age: 1, kids: 1, low: false, inside: false, picks: {} }, MODES = ["off", "march", "summer", "weekend"], mode = null, day = null, wk = null, allDates = false, wet = true, dropped = false;
  try { var raw = JSON.parse(localStorage.getItem(KEY) || "null"); if (raw && typeof raw === "object") {
    S.age = [0, 1, 2].indexOf(raw.age) >= 0 ? raw.age : 1; S.kids = Math.min(6, Math.max(1, parseInt(raw.kids, 10) || 1)); S.low = raw.low === true; S.inside = raw.inside === true;
    if (raw.picks && typeof raw.picks === "object") Object.keys(raw.picks).forEach(function (iso) {
      if (!/^\d{4}-\d\d-\d\d$/.test(iso) || iso < today()) return;
      var p = D.plans.filter(function (q) { return q.id === raw.picks[iso]; })[0];
      if (p && p.stops.every(function (id) { return D.places[id].open(info(mk(iso))); })) S.picks[iso] = p.id; else dropped = true;   // the place has closed since they picked it
    });
  } } catch (e) { /* start fresh */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { say(L("Your choice couldn't be saved on this device.", "Votre choix n'a pas pu être enregistré sur cet appareil.")); } }
  function fr() { return !!(window.VrelbyA11y && window.VrelbyA11y.lang === "fr"); }
  function L(en, f) { return fr() ? f : en; }
  function P(pair) { return pair[fr() ? 1 : 0]; }
  function dt(iso, h, m) { var a = iso.split("-").map(Number); return new Date(a[0], a[1] - 1, a[2], h || 0, m || 0); }
  function info(d) { return { date: d.date, dow: dt(d.date).getDay(), stat: !!D.holidays[d.date] }; }
  function add(iso, n) { var a = iso.split("-").map(Number), x = new Date(a[0], a[1] - 1, a[2] + n); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); }
  function mk(iso) { var o = D.days.filter(function (d) { return d.date === iso; })[0]; return { date: iso, name: D.holidays[iso] || o && o.name || null }; }
  function range(from, to) { var out = []; for (var x = from; x <= to; x = add(x, 1)) out.push(mk(x)); return out; }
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
  function priceOf(id, d) { var p = D.places[id]; return p.price ? p.price(info(d)) : [p.adult, p.kid]; }
  function opensAt(id, d) { var f = D.places[id].opens; return f ? f(info(d)) : 10; }
  function inside() { return mode === "weekend" ? wet : S.inside; }
  function cheap(plan, d) { return plan.stops.every(function (id) { var c = priceOf(id, d); return c[1] != null && c[1] <= 15 && c[0] <= 30; }); }
  function onTime(plan, d) { return opensAt(plan.stops[0], d) <= 10.5 && (!plan.stops[1] || opensAt(plan.stops[1], d) <= 13.5); }
  function fits(plan, d) { return onTime(plan, d) && plan.stops.every(function (id) { return placeOk(id, d) && (!inside() || D.places[id].inside); }) && (!S.low || cheap(plan, d)); }
  function dayNo(d) { return Math.round(dt(d.date, 12) / 864e5); }
  function planById(id) { return D.plans.filter(function (p) { return p.id === id; })[0] || null; }
  function three(d) {
    var turn = dayNo(d), pool = D.plans.filter(function (p) { return fits(p, d); }), out = [], used = {};
    function best(list) {      // fewest repeated places first, two-stop plans before one-stop, then rotate by date so days differ
      return list.map(function (p, i) { return { p: p, s: p.stops.filter(function (x) { return used[x]; }).length * 100 + (p.stops.length === 1 && p.group !== "big" && ["kids", "beach"].indexOf(p.id) < 0 ? 20 : 0) + ((i - turn) % list.length + list.length) % list.length }; }).sort(function (a, b) { return a.s - b.s; })[0];
    }
    function take(p) { out.push(p); p.stops.forEach(function (x) { used[x] = 1; }); pool = pool.filter(function (q) { return q !== p; }); }
    [["big", "play", "free"], ["free", "big", "play"], ["play", "free", "big"]][turn % 3].forEach(function (g) { var b = best(pool.filter(function (p) { return p.group === g; })); if (b) take(b.p); });
    while (out.length < 3 && pool.length) { var b2 = best(pool); if (b2.s >= 100 && b2.p.stops.every(function (x) { return used[x]; })) break; take(b2.p); }
    return out.sort(function (a, b) { return ["free", "play", "big"].indexOf(a.group) - ["free", "play", "big"].indexOf(b.group); });
  }
  // One outing for each weekday that has no pick yet: no place twice in the week if we can help it, and no more than two big days.
  function fillWeek(list) {
    var used = {}, big = 0;
    list.forEach(function (d) { var p = planById(S.picks[d.date]); if (p) { p.stops.forEach(function (x) { used[x] = (used[x] || 0) + 1; }); if (p.group === "big") big++; } });
    list.forEach(function (d) {
      if (S.picks[d.date]) return;
      var pool = D.plans.filter(function (p) { return fits(p, d); }), turn = dayNo(d), n = pool.length;
      var b = pool.map(function (p, i) { return { p: p, s: p.stops.reduce(function (t, x) { return t + (used[x] || 0) * 100; }, 0) + (p.group === "big" && big >= 2 ? 90 : 0) + (p.stops.length === 1 && p.group === "free" && p.id !== "beach" ? 50 : 0) + ((i - turn * 5) % n + n) % n }; }).sort(function (x, y) { return x.s - y.s; })[0];
      if (!b) return;
      S.picks[d.date] = b.p.id; b.p.stops.forEach(function (x) { used[x] = (used[x] || 0) + 1; }); if (b.p.group === "big") big++;
    });
  }
  function km(a, b) { var A = D.places[a], B = D.places[b], r = Math.PI / 180, x = (B.lon - A.lon) * r * Math.cos((A.lat + B.lat) / 2 * r), y = (B.lat - A.lat) * r; return Math.sqrt(x * x + y * y) * 6371; }
  function total(plan, d) { var t = 0; return plan.stops.every(function (id) { var c = priceOf(id, d); t += (c[0] || 0) + (c[1] || 0) * S.kids; return c[0] != null; }) ? t : null; }
  function cost(plan, d) {
    var sum = 0, open = false, free = [];
    plan.stops.forEach(function (id) { var p = D.places[id], c = priceOf(id, d); if (c[0] == null) { open = true; return; } sum += c[0] + c[1] * S.kids; if (c[1] > 0 && p.free >= 3 && S.age === 0) free.push(p.free); });
    if (open) return L("Tickets: price depends on the day", "Billets : le prix varie selon le jour");
    var who = L("1 adult and " + S.kids + (S.kids === 1 ? " child" : " children"), "1 adulte et " + S.kids + (S.kids === 1 ? " enfant" : " enfants"));
    return sum === 0 ? L("Free", "Gratuit") : L("About " + money(sum) + " for " + who, "Environ " + money(sum) + " pour " + who) + (free.length ? L(" (free at " + Math.min.apply(null, free) + " and under)", " (gratuit à " + Math.min.apply(null, free) + " ans et moins)") : "");
  }
  function rainPlan(plan, d) { if (plan.stops.every(function (id) { return D.places[id].inside; })) return null; return ["allan", "ago", "osc", "hhof", "cent", "bata"].filter(function (id) { return plan.stops.indexOf(id) < 0 && placeOk(id, d) && (!S.low || priceOf(id, d)[1] <= 15); })[0] || null; }
  function steps(plan) {
    var first = plan.stops[0], t1 = first === "ago" ? L("10:30", "10 h 30") : L("10:00", "10 h"), s = [[t1, first]];
    s.push([L("12:00", "12 h"), null]);
    if (plan.stops[1]) s.push([L("1:30", "13 h 30"), plan.stops[1]]);
    s.push([plan.stops[1] ? L("3:00", "15 h") : L("2:00", "14 h"), "home"]);
    return s;
  }
  function staleDays() { return Math.max(0, Math.round((dt(today()) - dt(D.CHECKED)) / 864e5)); }

  // ---------- page ----------
  function from(list) { return list.filter(function (d) { return d.date >= today(); }); }
  function school(list) { return list.filter(function (d) { var w = info(d).dow; return w > 0 && w < 6; }); }
  function monday(iso) { return add(iso, -((dt(iso).getDay() + 6) % 7)); }
  function weeks() { var out = []; for (var m = monday(D.summer.from); m <= D.summer.to; m = add(m, 7)) if (add(m, 6) >= today()) out.push(m); return out; }
  function datesFor(m) {
    if (m === "off") return from(D.days.map(function (d) { return mk(d.date); }));
    if (m === "march") return from(range(D.march.from, D.march.to));
    if (m === "summer") { var w = weeks(); if (!w.length) return []; if (w.indexOf(wk) < 0) wk = w[0]; return from(range(wk, add(wk, 6)).filter(function (d) { return d.date >= D.summer.from && d.date <= D.summer.to; })); }
    return from(range(today(), add(today(), 27))).filter(function (d) { var x = info(d).dow; return d.date <= D.summer.to && (x === 0 || x === 6); });
  }
  function setMode(m) { mode = m; day = null; allDates = false; try { history.replaceState(null, "", "#" + m); } catch (e) { /* the link just won't change */ } render(true); }
  function short(iso) { return dt(iso).toLocaleDateString(fr() ? "fr-CA" : "en-CA", { month: "short", day: "numeric" }); }
  function pressed(b, on) { b.setAttribute("aria-pressed", String(on)); return b; }
  function render(keep) {
    var root = $("app"), y = window.scrollY, f = document.activeElement && document.activeElement.id; root.textContent = "";
    document.documentElement.lang = fr() ? "fr-CA" : "en-CA";
    document.title = L("Vrelby Days Off: ready plans for PA days, March Break and summer", "Vrelby Days Off : des sorties prêtes pour les congés d'école");
    $("sub").textContent = L("Toronto · ages 3 to 12", "Toronto · 3 à 12 ans");
    var hero = el("section", "hero"); hero.appendChild(el("h1", null, L("No school? Here are three plans.", "Pas d'école ? Voici trois plans.")));
    hero.appendChild(el("p", null, L("PA days, March Break, summer and rainy weekends. Pick a day and get three outings that are ready to go, with places that should be open.", "Journées pédagogiques, relâche, été et fins de semaine pluvieuses. Choisissez un jour et recevez trois sorties prêtes, avec des lieux qui devraient être ouverts."))); root.appendChild(hero);
    if (dropped) root.appendChild(el("p", "note", L("A place in a plan you picked has closed, so we removed that plan. Please pick another one below.", "Un lieu d'un plan que vous aviez choisi a fermé. Nous avons retiré ce plan. Choisissez-en un autre ci-dessous.")));
    var live = MODES.filter(function (m) { return datesFor(m).length; });
    if (!live.length) { var c0 = el("section", "card"); c0.appendChild(el("h2", null, L("That's the school year", "L'année scolaire est finie"))); c0.appendChild(el("p", null, L("We'll add next year's dates when the school boards publish them.", "Nous ajouterons les dates de l'an prochain quand les conseils scolaires les publieront."))); root.appendChild(c0); foot(root); return; }
    if (live.indexOf(mode) < 0) mode = live.filter(function (m) { return m !== "weekend"; }).sort(function (x, y) { var p = datesFor(x)[0].date, q = datesFor(y)[0].date; return p < q ? -1 : p > q ? 1 : x === "off" ? 1 : -1; })[0] || live[0];   // whatever comes soonest
    var up = datesFor(mode);
    day = day && up.filter(function (d) { return d.date === day.date; })[0] || up.filter(function (d) { return mode === "off" || mode === "weekend" || school([d]).length; })[0] || up[0];
    var s1 = el("section", "block"); s1.appendChild(el("h2", null, L("1. Which day?", "1. Quel jour ?")));
    var mr = el("div", "modes"), MN = { off: L("PA days and holidays", "Pédagogiques et fériés"), march: L("March Break", "Relâche de mars"), summer: L("Summer", "Été"), weekend: L("Rainy weekends", "Fins de semaine de pluie") }; mr.setAttribute("role", "group"); mr.setAttribute("aria-label", L("Kind of day off", "Type de congé"));
    live.forEach(function (m) { var b = btn(MN[m], function () { setMode(m); }, "chip"); b.id = "m" + m; mr.appendChild(pressed(b, m === mode)); }); s1.appendChild(mr);
    if (mode === "summer") {
      var wr = el("div", "row"), wl = el("label", "lab", L("Week of", "Semaine du")), sel = el("select"); sel.id = "week"; wl.htmlFor = "week";
      weeks().forEach(function (m) { var e1 = add(m, 6) > D.summer.to ? D.summer.to : add(m, 6), b1 = m < D.summer.from ? D.summer.from : m, op = el("option", null, b1 === e1 ? short(b1) : short(b1) + L(" to ", " au ") + short(e1)); op.value = m; op.selected = m === wk; sel.appendChild(op); });
      sel.addEventListener("change", function () { wk = sel.value; day = null; render(true); }); wr.append(wl, sel); s1.appendChild(wr);
    }
    var row = el("div", "days"), few = mode === "off" || mode === "weekend"; row.setAttribute("role", "group"); row.setAttribute("aria-label", L("Days", "Jours"));
    (allDates || !few ? up : up.filter(function (d, i) { return i < 4 || d === day; })).forEach(function (d) { var b = btn("", function () { day = d; render(true); }, "day"); b.id = "d" + d.date; b.appendChild(el("strong", null, fmt(d.date))); if (d.name) b.appendChild(el("span", null, P(d.name))); if (S.picks[d.date]) b.appendChild(el("span", "ok", L("✓ Plan picked", "✓ Plan choisi"))); row.appendChild(pressed(b, d === day)); });
    s1.appendChild(row);
    if (few && up.length > 4) { var mb = btn(allDates ? L("Show fewer dates", "Voir moins de dates") : L("Show all " + up.length + " dates", "Voir les " + up.length + " dates"), function () { allDates = !allDates; render(true); }, "chip"); mb.id = "all"; mb.setAttribute("aria-expanded", String(allDates)); s1.appendChild(mb); }
    if (mode !== "weekend") { var src = el("p", "fine", L("Elementary dates for the Toronto public and Catholic boards. Other schools can differ: ", "Dates du primaire des conseils public et catholique (anglophones) de Toronto. Les autres écoles peuvent différer : "));
      D.boards.forEach(function (b, i) { if (i) src.append(" · "); src.appendChild(link(b[0], b[1])); }); s1.appendChild(src); }
    root.appendChild(s1);
    var s2 = el("section", "block"); s2.appendChild(el("h2", null, L("2. Who's coming?", "2. Qui vient ?")));
    var g = el("div", "row"); g.setAttribute("role", "group"); g.setAttribute("aria-label", L("Age of your youngest", "Âge du plus jeune")); g.appendChild(el("span", "lab", L("Youngest is", "Le plus jeune a")));
    [["3–5", "3 à 5 ans"], ["6–8", "6 à 8 ans"], ["9–12", "9 à 12 ans"]].forEach(function (a, i) { var b = btn(P(a), function () { S.age = i; save(); render(true); }, "chip"); b.id = "a" + i; g.appendChild(pressed(b, S.age === i)); }); s2.appendChild(g);
    var k = el("div", "row"); k.appendChild(el("span", "lab", L("Children", "Enfants")));
    var less = btn("−", function () { S.kids = Math.max(1, S.kids - 1); save(); render(true); }, "chip sq"), more = btn("+", function () { S.kids = Math.min(6, S.kids + 1); save(); render(true); }, "chip sq"); less.id = "kl"; more.id = "km"; less.setAttribute("aria-label", L("One child fewer", "Un enfant de moins")); more.setAttribute("aria-label", L("One child more", "Un enfant de plus")); less.disabled = S.kids <= 1; more.disabled = S.kids >= 6;
    var n = el("strong", "num", String(S.kids)); n.setAttribute("aria-live", "polite"); k.append(less, n, more); s2.appendChild(k);
    var o = el("div", "row"); [["low", L("Free or low cost", "Gratuit ou peu cher")], ["inside", L("Indoors only", "À l'intérieur seulement")]].forEach(function (x) { var w = x[0] === "inside" && mode === "weekend", b = btn(x[1], function () { if (w) wet = !wet; else { S[x[0]] = !S[x[0]]; save(); } render(true); }, "chip"); b.id = "o" + x[0]; o.appendChild(pressed(b, w ? wet : S[x[0]])); }); s2.appendChild(o); root.appendChild(s2);
    if (mode === "march" || mode === "summer") week(root, school(up));
    var s3 = el("section", "block"), list = three(day), mine = planById(S.picks[day.date]), left = until(day.date), NUM = [["one", "un"], ["two", "deux"], ["three", "trois"]];
    var h3 = el("h2", null, L("3. Your plans for ", "3. Vos plans pour le ") + fmt(day.date, true)); h3.id = "plans"; s3.appendChild(h3); s3.appendChild(el("p", "fine", left === 0 ? L("That's today.", "C'est aujourd'hui.") : left === 1 ? L("That's tomorrow.", "C'est demain.") : L(left + " days from now.", "Dans " + left + " jours.")));
    if (mine && list.indexOf(mine) < 0) list = [mine].concat(list.slice(0, 2));   // their own pick always shows
    if (dt(day.date) - dt(D.CHECKED) > 75 * 864e5) s3.appendChild(el("p", "note", L("This day is a while away. These are the regular hours posted now, and some places change theirs for March Break and summer.", "Ce jour est encore loin. Voici les heures habituelles affichées en ce moment ; certains lieux les changent pour la relâche et l'été.")));
    if (list.length < 3) { var w = el("p", "note", list.length ? L("Only " + NUM[list.length - 1][0] + (list.length === 1 ? " plan fits" : " plans fit") + " those choices on this day. Turn off “Free or low cost” or “Indoors only” to see more.", "Seulement " + NUM[list.length - 1][1] + (list.length === 1 ? " plan correspond" : " plans correspondent") + " à ces choix ce jour-là. Désactivez « Gratuit ou peu cher » ou « À l'intérieur seulement » pour en voir plus.") : L("Nothing fits those choices on this day. Try turning one off.", "Rien ne correspond à ces choix ce jour-là. Essayez d'en désactiver un.")); s3.appendChild(w); }
    list.forEach(function (p, i) { s3.appendChild(card(p, i)); });
    root.appendChild(s3); foot(root);
    if (keep) { if (f && $(f)) $(f).focus({ preventScroll: true }); window.scrollTo(0, y); }
  }
  function week(root, list) {
    if (!list.length) return;
    var got = list.filter(function (d) { return S.picks[d.date]; }), c = el("section", "card week"), sum = 0, some = false;
    c.appendChild(el("h2", null, L("Your week at a glance", "Votre semaine en un coup d'œil")));
    var ul = el("ul", "wk");
    list.forEach(function (d) { var p = planById(S.picks[d.date]), li = el("li"), b = btn("", function () { day = d; render(true); var h = $("plans"); if (h) h.scrollIntoView(); }, "lnk"); b.id = "w" + d.date; b.textContent = p ? P(p.title) : L("No plan yet", "Aucun plan"); b.setAttribute("aria-label", fmt(d.date, true) + " : " + b.textContent);
      var x = el("div"); x.appendChild(b); if (p) { var t = total(p, d); if (t == null) some = true; else sum += t; x.appendChild(el("p", "fine", p.stops.map(pname).join(" · "))); } li.append(el("span", "time", fmt(d.date)), x); ul.appendChild(li); });
    c.appendChild(ul);
    if (got.length) c.appendChild(el("p", "facts", (sum ? L("Tickets for the week: about " + money(sum), "Billets pour la semaine : environ " + money(sum)) : some ? L("Tickets for the week: free", "Billets pour la semaine : gratuits") : L("Every outing this week is free", "Toutes les sorties de la semaine sont gratuites")) + (some ? L(", plus the places whose price depends on the day", ", plus les lieux dont le prix varie selon le jour") : "")));
    var a = el("div", "acts");
    if (got.length < list.length) { var f = btn(got.length ? L("Fill the other days", "Remplir les autres jours") : L("Plan the week for me", "Planifier la semaine pour moi"), function () { fillWeek(list); dropped = false; save(); render(true); var n = list.filter(function (d) { return !S.picks[d.date]; }).length; say(n ? L("Some days have nothing that fits. Try turning off a choice above.", "Rien ne convient à certains jours. Désactivez un choix ci-dessus.") : L("Done. Tap a day to see it or swap it.", "C'est fait. Touchez un jour pour le voir ou le changer.")); }, "btn main"); f.id = "fill"; a.appendChild(f); }
    if (got.length) { var cb = btn(L("Add to calendar", "Ajouter au calendrier"), function () { ics(got.map(function (d) { return [d, planById(S.picks[d.date])]; })); }), sb = btn(L("Share the week", "Partager la semaine"), function () { shareText(L("Our week", "Notre semaine"), got.map(function (d) { return text(planById(S.picks[d.date]), d); }).join("\n\n- - -\n\n")); }), xb = btn(L("Clear the week", "Effacer la semaine"), function () { list.forEach(function (d) { delete S.picks[d.date]; }); save(); render(true); }, "lnk"); cb.id = "wcal"; sb.id = "wshare"; xb.id = "wclear"; a.append(cb, sb, xb); }
    c.appendChild(a); root.appendChild(c);
  }
  function card(plan, i) {
    var picked = S.picks[day.date] === plan.id, c = el("article", "card plan" + (picked ? " picked" : "")), G = { free: [["Free or low cost", "Gratuit ou peu cher"]], play: [["Hands-on", "Pour bouger et toucher"]], big: [["Big day out", "Grande sortie"]] };
    var tag = plan.group === "free" || cheap(plan, day) && plan.group !== "play" ? G.free[0] : G[plan.group][0];
    c.appendChild(el("p", "eyebrow", L("Plan ", "Plan ") + (i + 1) + " · " + P(tag))); c.appendChild(el("h3", null, P(plan.title)));
    var facts = el("p", "facts", cost(plan, day)); if (plan.stops[1]) { var d = km(plan.stops[0], plan.stops[1]); facts.append(" · " + (d < 1 ? L("stops less than 1 km apart", "arrêts à moins de 1 km l'un de l'autre") : L("stops about " + d.toFixed(d < 9.95 ? 1 : 0) + " km apart", "arrêts à environ " + d.toFixed(d < 9.95 ? 1 : 0).replace(".", ",") + " km l'un de l'autre"))); } c.appendChild(facts);
    var ol = el("ol", "steps");
    steps(plan).forEach(function (st) {
      var li = el("li"), t = el("span", "time", st[0]), b = el("div"); li.append(t, b);
      if (st[1] === null) b.appendChild(el("p", null, L("Lunch. Pack one, or eat near where you are.", "Dîner. Apportez un lunch ou mangez tout près.")));
      else if (st[1] === "home") b.appendChild(el("p", null, L("Home before anyone melts down.", "Retour à la maison avant la crise de fatigue.")));
      else { var pl = D.places[st[1]]; b.appendChild(el("strong", null, pname(st[1]))); b.appendChild(el("p", null, P(pl.note))); b.appendChild(el("p", "fine", L("Open: ", "Ouvert : ") + hoursOf(st[1], day))); b.appendChild(el("p", "fine", pl.addr)); if (pl.tbc) b.appendChild(el("p", "note", P(pl.tbc)));
        var ls = el("p", "links"); ls.append(link(L("Official page", "Page officielle") + " ↗", pl.url), link(L("Directions", "Itinéraire") + " ↗", "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(pl.map || pl.name + ", " + pl.addr + ", Toronto, ON"))); Array.prototype.forEach.call(ls.children, function (a) { a.setAttribute("aria-label", a.textContent + " " + pname(st[1])); }); b.appendChild(ls); }
      ol.appendChild(li);
    }); c.appendChild(ol);
    var rain = rainPlan(plan, day); if (rain) c.appendChild(el("p", "note", L("If the weather is bad: go to ", "S'il fait mauvais : allez plutôt à cet endroit : ") + pname(rain) + L(" instead (", " (") + hoursOf(rain, day) + ")."));
    var a = el("div", "acts"), pb = btn(picked ? L("✓ This is our plan", "✓ C'est notre plan") : L("Pick this plan", "Choisir ce plan"), function () { if (picked) delete S.picks[day.date]; else S.picks[day.date] = plan.id; dropped = false; save(); render(true); if (!picked) say(L("Picked. Add it to your calendar so you're reminded to check hours the evening before.", "Choisi. Ajoutez-le à votre calendrier pour penser à vérifier les heures la veille.")); }, "btn main"); pb.id = "p" + plan.id; pressed(pb, picked);
    a.append(pb, btn(L("Add to calendar", "Ajouter au calendrier"), function () { ics([[day, plan]]); }), btn(L("Share", "Partager"), function () { share(plan); })); c.appendChild(a);
    return c;
  }
  function text(plan, d) { return P(plan.title) + "\n" + fmt(d.date, true) + "\n\n" + steps(plan).map(function (s) { return s[0] + "  " + (s[1] === null ? L("Lunch", "Dîner") : s[1] === "home" ? L("Home", "Retour à la maison") : pname(s[1]) + ", " + D.places[s[1]].addr + "\n       " + D.places[s[1]].url + (D.places[s[1]].tbc ? "\n       " + P(D.places[s[1]].tbc) : "")); }).join("\n") + "\n\n" + L("Check each official page before you go.", "Vérifiez chaque page officielle avant de partir."); }
  function share(plan) { shareText(P(plan.title), text(plan, day)); }
  function shareText(title, t) { if (navigator.share) { navigator.share({ title: title, text: t }).catch(function () {}); return; } var ok = function () { say(L("Copied. Paste it in a message.", "Copié. Collez-le dans un message.")); }, no = function () { say(L("Sharing isn't available in this browser.", "Le partage n'est pas offert dans ce navigateur.")); }; if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, no); else no(); }
  function ics(items) {   // items: [[day, plan], ...]
    var e = function (s) { return String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n"); };
    var fold = function (l) { var o = "", n = 0; Array.from(l).forEach(function (ch) { var b = new TextEncoder().encode(ch).length; if (n + b > 73) { o += "\r\n "; n = 1; } o += ch; n += b; }); return o; };
    var L2 = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Vrelby//Days Off//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
    items.forEach(function (x) { var d = x[0].date.replace(/-/g, ""), plan = x[1];
      L2.push("BEGIN:VEVENT", "UID:paday-" + x[0].date + "-" + plan.id + "@vrelby.com", "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""), "DTSTART:" + d + "T100000", "DTEND:" + d + "T" + (plan.stops[1] ? "150000" : "140000"), "SUMMARY:" + e(P(plan.title)), "DESCRIPTION:" + e(text(plan, x[0])), "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-PT15H", "DESCRIPTION:" + e(L("You have an outing tomorrow. Check the hours tonight.", "Vous avez une sortie demain. Vérifiez les heures ce soir.")), "END:VALARM", "END:VEVENT"); });
    L2.push("END:VCALENDAR");
    try { var a = el("a"); a.href = URL.createObjectURL(new Blob([L2.map(fold).join("\r\n") + "\r\n"], { type: "text/calendar;charset=utf-8" })); a.download = "days-off-" + items[0][0].date + ".ics"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); say(L("Open the file to add it. You'll get a reminder at 7 p.m. the evening before.", "Ouvrez le fichier pour l'ajouter. Vous aurez un rappel la veille à 19 h.")); } catch (x) { say(L("Couldn't make the calendar file in this browser.", "Impossible de créer le fichier de calendrier dans ce navigateur.")); }
  }
  function foot(root) {
    var f = el("footer", "foot"), n = staleDays(), ck = dt(D.CHECKED).toLocaleDateString(fr() ? "fr-CA" : "en-CA", { month: "long", day: "numeric", year: "numeric" });
    f.appendChild(el("p", n > 45 ? "note" : null, L("We last checked these places on their official pages on " + ck + (n > 45 ? ", which is " + n + " days ago" : "") + ". Hours and prices change, and we haven't visited them ourselves. Open the official page before you leave.", "Nous avons vérifié ces lieux sur leurs pages officielles le " + ck + (n > 45 ? ", il y a " + n + " jours" : "") + ". Les heures et les prix changent, et nous n'y sommes pas allés nous-mêmes. Consultez la page officielle avant de partir.")));
    f.appendChild(el("p", null, L("These are ideas, not childcare or a booking. You know your child best: supervise them, and check that each place suits them. Vrelby isn't connected to these places and isn't paid by them.", "Ce sont des idées, pas un service de garde ni une réservation. Vous connaissez votre enfant : surveillez-le et assurez-vous que chaque lieu lui convient. Vrelby n'est pas lié à ces lieux et n'est pas payé par eux.")));
    f.appendChild(el("p", null, L("Your choices stay on this device. We don't ask for your child's name.", "Vos choix restent sur cet appareil. Nous ne demandons pas le nom de votre enfant.")));
    var p = el("p", "links"), x = fr() ? "-fr" : "", m = el("a", null, L("Test version: tell us what you think", "Version d’essai : dites-nous ce que vous en pensez")); m.href = "mailto:info@vrelby.com?subject=" + encodeURIComponent("Days Off"); var cl = btn(L("Clear my choices", "Effacer mes choix"), function () { try { localStorage.removeItem(KEY); localStorage.removeItem("vrelby_adv_v1"); } catch (e) { /* nothing saved */ } S.age = 1; S.kids = 1; S.low = S.inside = false; S.picks = {}; dropped = false; render(); say(L("Cleared from this device.", "Effacé de cet appareil.")); }, "lnk"); p.append(cl, m, link(L("Privacy Policy", "Politique de confidentialité"), "https://www.vrelby.com/privacy" + x + ".html"), link(L("Terms of Use", "Conditions d'utilisation"), "https://www.vrelby.com/terms" + x + ".html")); f.appendChild(p); f.appendChild(el("p", null, "© 2027 Vrelby Inc."));
    root.appendChild(f);
  }
  var hash = location.hash.slice(1); if (MODES.indexOf(hash) >= 0) mode = hash;
  document.addEventListener("vrelby:langchange", function () { render(true); });
  if (document.readyState === "complete") render(); else window.addEventListener("load", function () { render(); });
  window.PADAY.three = three; window.PADAY.fillWeek = fillWeek; window.PADAY.mk = mk; window.PADAY.range = range; window.PADAY.setWet = function (v) { mode = v == null ? "off" : "weekend"; wet = !!v; }; window.PADAY.state = S;
})();
