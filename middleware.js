// Tester lock. Until launch, every page and API route of this app needs the tester code (one code for all Vrelby apps).
// The same file is at the root of each app: gifts, concierge, discover, games, and PA Day in its own repository. Keep them identical.
//
//  - Testers enter the code once, or open the app with ?tester=CODE. The device is remembered for 180 days.
//    gifts.vrelby.com and games.vrelby.com share it; the other test addresses ask once each.
//  - The code is not stored here, only a fingerprint of it, so reading this file does not let anyone in.
//  - To change the code: put the SHA-256 (hex) of the SHA-256 (hex) of "vrelby-tester:" + the code, in lowercase without dashes,
//    into PASS_HASH in every copy. Everyone then has to enter the new one.
//  - At launch: delete this file from the app and deploy.
//  - The website (vrelby.com) has no lock, and the privacy and terms pages stay open.
const PASS_HASH = "c0d898a85597fe6d7660ac550c64e35cd262fb2f131b66cdba711425d807f59b";
const COOKIE = "vrelby_tester", DAYS = 180;
const OPEN = /^\/(privacy|privacy-fr|terms|terms-fr)(\.html)?\/?$|^\/(robots\.txt|favicon\.ico)$/;

const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");
const passFor = (code) => sha("vrelby-tester:" + String(code || "").slice(0, 100).toLowerCase().replace(/[^a-z0-9]/g, ""));
const good = async (pass) => /^[0-9a-f]{64}$/.test(pass) && (await sha(pass)) === PASS_HASH;
const cookieFor = (pass, host) => `${COOKIE}=${pass}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax${/(^|\.)vrelby\.com$/.test(host) ? "; Domain=vrelby.com" : ""}`;
const reply = (body, status, headers) => new Response(body, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", ...headers } });
const json = (data, status, headers) => reply(JSON.stringify(data), status, { "Content-Type": "application/json", ...headers });

export default async function middleware(request) {
  const url = new URL(request.url), goOn = new Response(null, { headers: { "x-middleware-next": "1" } });
  if (OPEN.test(url.pathname)) return goOn;

  if (url.pathname === "/tester-unlock" && request.method === "POST") {
    const pass = await passFor((await request.text()).slice(0, 200));
    return (await good(pass)) ? json({ ok: true }, 200, { "Set-Cookie": cookieFor(pass, url.hostname) }) : json({ ok: false }, 401);
  }
  if (url.searchParams.has("tester")) {
    const pass = await passFor(url.searchParams.get("tester"));
    if (await good(pass)) {
      url.searchParams.delete("tester");
      return reply(null, 302, { Location: url.pathname.replace(/^\/+/, "/") + url.search, "Set-Cookie": cookieFor(pass, url.hostname), "Referrer-Policy": "no-referrer" });
    }
  }
  const saved = (request.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9a-f]{64})`));
  if (saved && (await good(saved[1]))) return goOn;
  if (url.pathname.startsWith("/api/")) return json({ error: "locked" }, 401);
  return reply(PAGE, 401, { "Content-Type": "text/html; charset=utf-8",
    // replaces the app's own policy from vercel.json, which may not allow the small script in this page
    "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" });
}

const PAGE = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Vrelby · Testers only</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px;background:#F6F4EF;color:#162436;font:16px/1.55 Inter,system-ui,sans-serif}
main{width:100%;max-width:400px;background:#fff;border:1px solid #E2DDD3;border-radius:20px;padding:28px 24px}
h1{font:500 1.6rem/1.2 Fraunces,Georgia,serif;margin:0 0 8px}p{margin:0 0 18px;color:#4A5768}label{display:block;font-weight:600;margin-bottom:6px}
input,button{width:100%;min-height:50px;font:inherit;border-radius:12px}input{border:1px solid #8c8677;padding:0 14px;font-size:1.1rem;letter-spacing:.05em;color:#162436;background:#fff}
button{margin-top:12px;border:0;background:#162436;color:#fff;font-weight:600;cursor:pointer}button:disabled{opacity:.6}:focus-visible{outline:3px solid #C87D4B;outline-offset:2px}
#msg{min-height:1.5em;margin:10px 0 0;color:#A23B32;font-weight:600}small{display:block;color:#4A5768}
</style></head><body><main>
<h1 id="t"></h1><p id="p"></p>
<form id="f"><label for="c" id="l"></label><input id="c" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="40" required><button id="b"></button></form>
<p id="msg" role="alert"></p><small id="s"></small>
</main><script>
var fr = /^fr/i.test(navigator.language || ""), T = fr
  ? ["Réservé aux testeurs", "Cette application n'est pas encore lancée. Entrez votre code de testeur pour l'ouvrir.", "Code de testeur", "Ouvrir", "Ce code ne fonctionne pas. Vérifiez-le et réessayez.", "Impossible de vérifier le code. Réessayez dans un instant.", "Cet appareil s'en souviendra pendant 6 mois."]
  : ["Testers only", "This app hasn't launched yet. Enter your tester code to open it.", "Tester code", "Open", "That code doesn't work. Check it and try again.", "Couldn't check the code. Try again in a moment.", "This device will be remembered for 6 months."];
if (fr) document.documentElement.lang = "fr-CA";
["t", "p", "l", "b"].forEach(function (id, i) { document.getElementById(id).textContent = T[i]; });
document.getElementById("s").textContent = T[6];
var b = document.getElementById("b"), msg = document.getElementById("msg"), c = document.getElementById("c");
document.getElementById("f").addEventListener("submit", function (e) {
  e.preventDefault(); b.disabled = true; msg.textContent = "";
  fetch("/tester-unlock", { method: "POST", headers: { "Content-Type": "text/plain" }, body: c.value })
    .then(function (r) { if (r.ok) { location.reload(); return; } b.disabled = false; msg.textContent = r.status === 401 ? T[4] : T[5]; c.focus(); })
    .catch(function () { b.disabled = false; msg.textContent = T[5]; });
});
</script></body></html>`;
