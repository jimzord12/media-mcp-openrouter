# Writes the front page each build publishes. The page host wraps the front page in its own
# light skeleton, so the generated front pages of mdBook and Starlight lose their dark theme;
# this page carries its own light and dark colours. Usage: make.py <tool name> <out file> [build folder]
# The book itself sits in a folder named after its build, so a reader's app can never serve a stale page.
import sys
tool, out = sys.argv[1], sys.argv[2]
folder = (sys.argv[3].rstrip('/') + '/') if len(sys.argv) > 3 else ''
page = """<title>Factory Book</title>
<style>
:root{--bg:#f7f7f5;--card:#ffffff;--fg:#1d1d1b;--muted:#5d5d58;--line:#dcdcd6;--accent:#2f5fd0;--accent-fg:#ffffff;color-scheme:light}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#15171c;--card:#1e2128;--fg:#e8e8e3;--muted:#a3a39b;--line:#33363f;--accent:#7ea2ff;--accent-fg:#0d1020;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#15171c;--card:#1e2128;--fg:#e8e8e3;--muted:#a3a39b;--line:#33363f;--accent:#7ea2ff;--accent-fg:#0d1020;color-scheme:dark}
html,body{background:var(--bg)!important;color:var(--fg)!important}
body{margin:0;font:17px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:680px;margin:0 auto;padding:40px 16px 64px}
.kicker{color:var(--muted);font-size:14px;letter-spacing:.06em;text-transform:uppercase;margin:0 0 8px}
h1{font-size:30px;line-height:1.2;margin:0 0 20px}
p{margin:0 0 14px}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:18px 18px 8px;margin:22px 0}
.card h2{font-size:19px;margin:0 0 10px}
ol{margin:0 0 12px;padding-left:22px}li{margin:6px 0}
a.go{display:block;text-align:center;background:var(--accent);color:var(--accent-fg);text-decoration:none;font-weight:650;border-radius:12px;padding:14px 16px;margin:10px 0}
a.link{color:var(--accent)}
.small{color:var(--muted);font-size:14px}
</style>
<main>
<p class="kicker">The JZ Factory Book · teaching edition · TOOLNAME</p>
<h1>Learn the factory, one chapter at a time</h1>
<p>Four chapters so far: "The concepts", "The components", "How the components talk" and "The key flows".</p>
<p>Plus the reference part: the interface catalogue and three sample component cards.</p>
<a class="go" href="FOLDER01-concepts/01-intro.html">Start: 1. The concepts →</a>
<p class="small">Or jump to <a class="link" href="FOLDER03-talk/01-intro.html">3. How the components talk</a> or <a class="link" href="FOLDER04-flows/01-intro.html">4. The key flows</a>.</p>
<div class="card">
<h2>How to read it</h2>
<ol>
<li>Read the chapters in order, slowly, one page per section. Tap a diagram to open it full screen.</li>
<li>Take the quiz at the end of each chapter.</li>
<li>Look things up in the interface catalogue and the component cards.</li>
<li>Tell the consolidation session what works and what doesn't.</li>
</ol>
</div>
<div class="card">
<h2>Reference</h2>
<ol>
<li><a class="link" href="FOLDERinterfaces/01-jzf.html">Interface catalogue</a></li>
<li><a class="link" href="FOLDERcatalogue/factory-hq.html">Factory HQ</a></li>
<li><a class="link" href="FOLDERcatalogue/git-keeper.html">Git keeper</a></li>
<li><a class="link" href="FOLDERcatalogue/mailbox.html">The mailbox</a></li>
</ol>
</div>
<p class="small">Build BUILD.</p>
<p class="small">It teaches the book's decisions D1 to D64 and adds no new design. Nothing here is in force until written into the factory itself.</p>
</main>
""".replace("TOOLNAME", tool).replace("FOLDER", folder).replace("BUILD", folder.strip("/") or "local")
open(out, "w").write(page)
