export const dynamic = "force-static";

/**
 * The sign-in page. It is one self-contained document (inline style and script, no files from /_next), so that
 * everything else on the site, including the app's own scripts, can stay locked until someone has signed in.
 */
const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0d0710">
<meta name="robots" content="noindex, nofollow">
<title>Sign in · Navyasree</title>
<style>
*{box-sizing:border-box}
html,body{height:100%;margin:0}
body{display:flex;align-items:center;justify-content:center;padding:1.25rem;color:#fff6ea;font-family:"Jost Variable",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:radial-gradient(120% 90% at 70% 15%,rgba(120,18,44,.55),rgba(13,7,16,.96) 70%),#0d0710}
main{width:100%;max-width:23rem;padding:2.2rem 1.6rem 1.8rem;border:1px solid rgba(232,195,122,.35);border-radius:1.5rem;background:rgba(20,9,20,.78);box-shadow:0 20px 60px rgba(0,0,0,.55),0 0 40px rgba(232,195,122,.08);backdrop-filter:blur(8px)}
.lock{display:flex;width:3rem;height:3rem;margin:0 auto 1rem;align-items:center;justify-content:center;border-radius:50%;border:1px solid rgba(232,195,122,.5);color:#e8c37a}
h1{margin:0;text-align:center;font:italic 400 2.5rem/1.1 "Cormorant Garamond",Georgia,"Times New Roman",serif;color:#fbe7b8}
p.sub{margin:.4rem 0 1.5rem;text-align:center;font-size:.72rem;letter-spacing:.3em;text-transform:uppercase;color:rgba(255,246,234,.65)}
label{display:block;margin:.9rem 0 .35rem;font-size:.7rem;letter-spacing:.2em;text-transform:uppercase;color:#e8c37a}
.field{position:relative}
input{width:100%;min-height:2.9rem;padding:.55rem .9rem;border-radius:.8rem;border:1px solid rgba(232,195,122,.35);background:rgba(8,3,10,.7);color:#fff6ea;font:inherit;font-size:1rem;outline:none}
input:focus{border-color:#e8c37a;box-shadow:0 0 0 3px rgba(232,195,122,.2)}
#pw{padding-right:3.4rem}
.show{position:absolute;top:50%;right:.35rem;transform:translateY(-50%);min-height:2.4rem;padding:0 .6rem;border:0;border-radius:.6rem;background:none;color:#e8c37a;font:inherit;font-size:.78rem;cursor:pointer}
button.go{width:100%;min-height:3rem;margin-top:1.4rem;border:0;border-radius:999px;font:inherit;font-weight:600;letter-spacing:.12em;color:#2a0a14;background:linear-gradient(135deg,#f6dc9c,#d9a94f);cursor:pointer}
button.go:disabled{opacity:.6;cursor:wait}
#err{min-height:1.3rem;margin:.9rem 0 0;text-align:center;font-size:.88rem;color:#ff9db0}
.note{margin:1.1rem 0 0;text-align:center;font-size:.72rem;color:rgba(255,246,234,.45)}
</style>
</head>
<body>
<main>
  <div class="lock" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></div>
  <h1>Navyasree</h1>
  <p class="sub">A private celebration</p>
  <form id="f" autocomplete="on" novalidate>
    <label for="u">Username</label>
    <input id="u" name="username" type="text" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required autofocus>
    <label for="pw">Password</label>
    <div class="field">
      <input id="pw" name="password" type="password" autocomplete="current-password" required>
      <button class="show" id="show" type="button" aria-controls="pw" aria-pressed="false">Show</button>
    </div>
    <p id="err" role="alert" aria-live="polite"></p>
    <button class="go" id="go" type="submit">SIGN IN</button>
  </form>
  <p class="note">This page is private. Please sign in to continue.</p>
</main>
<script>
(function(){
  var f=document.getElementById("f"),u=document.getElementById("u"),pw=document.getElementById("pw"),err=document.getElementById("err"),go=document.getElementById("go"),show=document.getElementById("show");
  show.addEventListener("click",function(){var on=pw.type==="password";pw.type=on?"text":"password";show.textContent=on?"Hide":"Show";show.setAttribute("aria-pressed",String(on));});
  f.addEventListener("submit",function(e){
    e.preventDefault();err.textContent="";
    if(!u.value||!pw.value){err.textContent="Please enter your username and password.";return;}
    go.disabled=true;go.textContent="SIGNING IN…";
    var next=new URLSearchParams(location.search).get("next")||"/";
    fetch("/api/login",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify({username:u.value,password:pw.value,next:next})})
      .then(function(r){return r.json().then(function(d){return{ok:r.ok,d:d};});})
      .then(function(x){
        if(x.ok){location.replace(x.d.next||"/");return;}
        err.textContent=x.d&&x.d.error?x.d.error:"Could not sign in. Please try again.";
        pw.value="";pw.focus();go.disabled=false;go.textContent="SIGN IN";
      })
      .catch(function(){err.textContent="Could not reach the site. Check your connection and try again.";go.disabled=false;go.textContent="SIGN IN";});
  });
})();
</script>
</body>
</html>`;

export function GET() {
  return new Response(page, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Frame-Options": "DENY",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    },
  });
}
