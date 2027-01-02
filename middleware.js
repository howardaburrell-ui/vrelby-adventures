/* Tester lock. Runs on Vercel before every file is served, so nothing here is public until launch.
   The code lives in the Vercel setting TESTER_CODE, never in this repository. If it isn't set, the app stays locked.
   Changing the code signs every tester out. To launch: delete this file. */
export const config = { matcher: "/(.*)" };
const COOKIE = "vrelby_tester";

async function sign(code) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("vrelby-tester|" + code));
  return Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
}
const clean = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, "-");

export default async function middleware(request) {
  const code = clean(process.env.TESTER_CODE), url = new URL(request.url);
  const key = code ? await sign(code) : null;
  const m = (request.headers.get("cookie") || "").match(new RegExp("(?:^|;\\s*)" + COOKIE + "=([0-9a-f]{64})(?:;|$)"));
  if (key && m && m[1] === key) return;                       // a tester: carry on to the app
  let wrong = false;
  if (request.method === "POST") {
    let typed = "";
    try { typed = clean((await request.formData()).get("code")); } catch (e) { /* not our form */ }
    if (key && typed && (await sign(typed)) === key) return new Response(null, { status: 303, headers: {
      Location: url.pathname + url.search, "Cache-Control": "no-store",
      "Set-Cookie": COOKIE + "=" + key + "; Path=/; Max-Age=15552000; HttpOnly; Secure; SameSite=Lax" } });
    wrong = true;
  }
  return new Response(page(wrong), { status: 401, headers: {
    "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "same-origin",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'" } });
}

function page(wrong) {
  return `<!DOCTYPE html><html lang="en-CA"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Vrelby Days Off: testers only</title>
<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:1rem;background:#F6F4EF;color:#162436;font:1rem/1.5 system-ui,sans-serif}main{width:100%;max-width:26rem;background:#fff;border:1px solid #E2DDD3;border-radius:1.1rem;padding:1.5rem}h1{font:600 1.6rem/1.2 Georgia,serif;margin:0 0 .6rem}p{margin:0 0 .6rem}label{display:block;font-weight:600;margin:1rem 0 .3rem}input,button{font:inherit;width:100%;min-height:2.9rem;border-radius:.8rem;padding:.5rem .85rem}input{border:1px solid #8b8577}button{margin-top:.8rem;border:0;background:#162436;color:#fff;font-weight:600;cursor:pointer}:focus-visible{outline:3px solid #C87D4B;outline-offset:2px}.fr{color:#555E6B}.bad{background:#F5E9DF;border-radius:.7rem;padding:.6rem .8rem}a{color:#8A4F27}</style></head>
<body><main><h1>Vrelby Days Off</h1><p>This app is open to testers only for now.</p><p class="fr" lang="fr-CA">Cette application est réservée aux testeurs pour l'instant.</p>${wrong ? '<p class="bad" role="alert">That code didn\'t work. Please check it and try again.<br><span lang="fr-CA">Ce code n\'a pas fonctionné. Vérifiez-le et réessayez.</span></p>' : ""}
<form method="post"><label for="code">Tester code · <span lang="fr-CA">Code de testeur</span></label><input id="code" name="code" required autocomplete="off" autocapitalize="none" spellcheck="false"><button type="submit">Open · <span lang="fr-CA">Ouvrir</span></button></form>
<p style="margin-top:1rem">No code? / <span lang="fr-CA">Pas de code ?</span> <a href="mailto:info@vrelby.com">info@vrelby.com</a></p></main></body></html>`;
}
