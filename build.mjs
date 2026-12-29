import {readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync} from 'fs';
import {join} from 'path';
const root=new URL('.',import.meta.url).pathname;
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const inline=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>');
function md(t){return t.split(/\n\n+/).map(b=>{b=b.trim();if(!b)return'';
 if(b.startsWith('#### '))return `<h4>${inline(b.slice(5))}</h4>`;
 if(b.startsWith('### '))return `<h3>${inline(b.slice(4))}</h3>`;
 if(b.startsWith('## '))return `<h2>${inline(b.slice(3))}</h2>`;
 if(b.startsWith('# '))return `<h2>${inline(b.slice(2))}</h2>`;
 if(b.startsWith('> '))return `<div class="callout">${inline(b.replace(/^> ?/gm,''))}</div>`;
 if(b.startsWith('|')){const rows=b.split('\n').filter(l=>!/^\|[\s:|-]+\|$/.test(l.trim()))
   .map(l=>l.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim()));
   return `<div class="table-wrap"><table><thead><tr>${rows[0].map(c=>`<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(r=>`<tr>${r.map(c=>`<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
 if(b.startsWith('- '))return '<ul>'+b.split('\n').map(l=>`<li>${inline(l.replace(/^- /,''))}</li>`).join('')+'</ul>';
 return `<p>${inline(b)}</p>`}).join('\n')}
function parse(file){const raw=readFileSync(file,'utf8');const m=raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
 const meta={};let body=raw;if(m){m[1].split('\n').forEach(l=>{const i=l.indexOf(':');if(i>0)meta[l.slice(0,i).trim()]=l.slice(i+1).trim()});body=m[2]}
 return {meta,body,html:md(body)}}
// Antigravity 现代卡片体系（BEDROCK Workspace HTML Standards 的设计语言，个人站适配）
const css=`
:root{--bg:#f5f5f7;--card:#ffffff;--border:#e5e5ea;--text:#424247;--title:#1d1d1f;--muted:#6e6e73;--faint:#86868b;
--navy:#10285e;--link:#2563eb;--green:#059669;--amber:#d97706;--nav-bg:rgba(255,255,255,.92);
--hero-grad:linear-gradient(135deg,#ffffff 0%,#eef2f9 100%);--shadow:0 1px 3px rgba(16,40,94,.05)}
[data-theme="dark"]{--bg:#101014;--card:#1c1c21;--border:#2e2e35;--text:#d6d6da;--title:#f5f5f7;--muted:#a1a1a8;--faint:#86868b;
--navy:#8fb0e8;--link:#6ea8fe;--nav-bg:rgba(28,28,33,.92);--hero-grad:linear-gradient(135deg,#1c1c21 0%,#16233f 100%);--shadow:none}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','PingFang SC','Microsoft YaHei',sans-serif;
font-size:15px;line-height:1.72;color:var(--text);background:var(--bg);-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
a{color:var(--link);text-decoration:none}a:hover{text-decoration:underline}
.wrap{max-width:1080px;margin:0 auto;padding:0 24px}
.topnav{position:sticky;top:0;z-index:10;background:var(--nav-bg);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid var(--border)}
.topnav-inner{display:flex;align-items:center;gap:26px;height:58px;max-width:1080px;margin:0 auto;padding:0 24px}
.topnav .brand{font-weight:700;color:var(--title);font-size:16px;margin-right:auto}
.topnav a{color:var(--muted);font-size:15px}.topnav a:hover{color:var(--title);text-decoration:none}
.theme-btn{border:1px solid var(--border);background:var(--card);color:var(--muted);border-radius:999px;width:34px;height:34px;cursor:pointer;font-size:15px;line-height:1}
.hero{background:var(--hero-grad);border:1px solid var(--border);border-radius:20px;padding:44px 48px;margin:36px 0 28px;box-shadow:var(--shadow)}
.eyebrow{color:var(--navy);font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;margin-bottom:18px}
.hero h1{color:var(--title);font-size:29px;line-height:1.35;margin:0 0 14px;font-weight:700}
.hero-lead{font-size:16px;color:var(--text);max-width:680px;margin:0}
.hero-meta{margin-top:26px;padding-top:18px;border-top:1px solid var(--border);display:flex;gap:10px;flex-wrap:wrap;align-items:center;color:var(--faint);font-size:13px}
section.card{background:var(--card);border:1px solid var(--border);border-radius:18px;padding:26px 30px;margin:0 0 24px;box-shadow:var(--shadow)}
.sec-tag{color:var(--navy);font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;margin-bottom:8px}
.sec-head{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:20px}
.sec-head h2{color:var(--title);font-size:21px;margin:0}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:20px}
.post-card{background:var(--card);border:1px solid var(--border);border-radius:18px;padding:26px 28px;display:flex;flex-direction:column;box-shadow:var(--shadow);transition:transform .2s,box-shadow .2s;color:var(--text)}
.post-card:hover{transform:translateY(-3px);box-shadow:0 12px 32px rgba(16,40,94,.10);text-decoration:none}
.post-card h3{color:var(--title);font-size:19px;line-height:1.45;margin:0 0 10px}
.post-card p{color:var(--muted);margin:0 0 18px;flex:1}
.post-card .date{color:var(--faint);font-size:13px}
.tag{align-self:flex-start;border-radius:999px;padding:3px 12px;font-size:12px;font-weight:600;margin-bottom:14px}
.tag-投资认知{background:#e8eefb;color:#10285e}.tag-AI与工具{background:#f3ead8;color:#92600a}
.tag-行业观察{background:#ece7f7;color:#5b3ea8}.tag-读书与人{background:#e2f2ea;color:#047857}
[data-theme="dark"] .tag{filter:brightness(1.5) saturate(.8)}
.cats{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:24px}
.cats button{border:1px solid var(--border);background:var(--card);color:var(--muted);border-radius:999px;padding:7px 18px;font-size:14px;cursor:pointer;font-family:inherit}
.cats button.on{background:var(--navy);color:#fff;border-color:var(--navy)}
[data-theme="dark"] .cats button.on{color:#101014}
article{max-width:760px;margin:0 auto}
article .hero{padding:38px 44px}
article h1{color:var(--title);font-size:29px;line-height:1.4;margin:0 0 12px}
article .meta{color:var(--faint);font-size:13px}
article .body{background:var(--card);border:1px solid var(--border);border-radius:18px;padding:34px 44px;box-shadow:var(--shadow)}
article h2{color:var(--title);font-size:21px;margin:38px 0 14px}
article h3{color:var(--title);font-size:17px;margin:30px 0 12px}
article h4{color:var(--title);margin:24px 0 10px}
article p{margin:0 0 18px}
article strong{color:var(--title)}
article ul{padding-left:22px;margin:0 0 18px}article li{margin-bottom:6px}
.callout{border-left:3px solid var(--navy);background:var(--bg);border-radius:0 12px 12px 0;padding:14px 20px;margin:24px 0;color:var(--muted)}
.table-wrap{overflow-x:auto;margin:24px 0}
table{width:100%;border-collapse:collapse;background:var(--card);font-size:14px}
th{background:var(--bg);color:var(--muted);font-weight:600;text-align:left;padding:10px 14px;border-bottom:1px solid var(--border)}
td{padding:10px 14px;border-bottom:1px solid var(--border)}
.back{font-size:14px}
.footer-note{color:var(--faint);font-size:13px;font-style:italic;text-align:center;padding:36px 0 52px}
@media(max-width:640px){.wrap,.topnav-inner{padding:0 16px}.topnav{gap:16px}.hero{padding:30px 24px;margin-top:22px}
section.card{padding:22px 20px}.grid{grid-template-columns:1fr}article .body{padding:26px 22px}article .hero{padding:28px 24px}}
@media print{.topnav,.theme-btn,.cats{display:none}body{background:#fff}section.card,article .body,.hero{box-shadow:none;border:none}}
`;
const themeScript=`<script>(function(){var t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t;
window.toggleTheme=function(){var d=document.documentElement;var n=d.dataset.theme==='dark'?'light':'dark';d.dataset.theme=n;localStorage.setItem('theme',n)}})()</script>`;
const shell=(title,body)=>`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="Oliver Du 的公开笔记本：投资认知、AI 与工具、行业观察、读书与人。">
<title>${esc(title)} · Oliver Du</title><style>${css}</style>${themeScript}</head><body>
<nav class="topnav"><div class="topnav-inner"><a class="brand" href="/">Oliver Du</a><a href="/posts/">文章</a><a href="/about/">关于我</a><a href="/now/">Now</a>
<button class="theme-btn" onclick="toggleTheme()" aria-label="切换暗色模式">◐</button></div></nav>
<main class="wrap">${body}</main>
<footer class="footer-note">Oliver Du 的公开笔记本 · 内容为个人思考，不构成投资建议</footer></body></html>`;
const tag=c=>`<span class="tag tag-${esc(c||'')}">${esc(c||'')}</span>`;
rmSync(join(root,'dist'),{recursive:true,force:true});mkdirSync(join(root,'dist/posts'),{recursive:true});
const posts=readdirSync(join(root,'content/posts')).filter(f=>f.endsWith('.md')).map(f=>{
 const {meta,body,html}=parse(join(root,'content/posts',f));const slug=f.replace(/\.md$/,'');
 const mins=Math.max(1,Math.round(body.length/500));
 mkdirSync(join(root,'dist/posts',slug),{recursive:true});
 writeFileSync(join(root,'dist/posts',slug,'index.html'),shell(meta.title||slug,
  `<article><div style="margin-top:28px"><a class="back" href="/posts/">← 全部文章</a></div>
   <div class="hero">${tag(meta.category)}<h1>${esc(meta.title||slug)}</h1>
   <p class="hero-lead">${esc(meta.summary||'')}</p>
   <div class="hero-meta"><span>${esc(meta.date||'')}</span><span>·</span><span>约 ${mins} 分钟</span></div></div>
   <div class="body">${html}</div></article>`));
 return {slug,mins,...meta}}).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
const card=p=>`<a class="post-card" data-cat="${esc(p.category||'')}" href="/posts/${p.slug}/">${tag(p.category)}
<h3>${esc(p.title||p.slug)}</h3><p>${esc(p.summary||'')}</p><span class="date">${esc(p.date||'')} · 约 ${p.mins} 分钟</span></a>`;
const allCats=['投资认知','AI与工具','行业观察','读书与人'];
writeFileSync(join(root,'dist/posts/index.html'),shell('文章',`
<div class="hero"><div class="eyebrow">Oliver Du · 公开笔记本</div><h1>文章</h1>
<p class="hero-lead">投资认知、AI 与工具、行业观察、读书与人。只写框架和方法，不写具体标的。</p></div>
<div class="cats"><button class="on" data-f="all">全部</button>${allCats.map(c=>`<button data-f="${c}">${c}</button>`).join('')}</div>
<div class="grid" style="margin-bottom:24px">${posts.map(card).join('')}</div>
<script>document.querySelectorAll('.cats button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.cats button').forEach(x=>x.classList.remove('on'));b.classList.add('on');
document.querySelectorAll('.post-card').forEach(c=>c.style.display=(b.dataset.f==='all'||c.dataset.cat===b.dataset.f)?'':'none')})</script>`));
for(const name of ['about','now']){const {meta,html}=parse(join(root,'content/pages',name+'.md'));
 mkdirSync(join(root,'dist',name),{recursive:true});
 writeFileSync(join(root,'dist',name,'index.html'),shell(meta.title||name,
  `<article><div class="hero"><div class="eyebrow">Oliver Du · 公开笔记本</div><h1>${esc(meta.title||name)}</h1></div>
   <div class="body">${html}</div></article>`))}
writeFileSync(join(root,'dist/index.html'),shell('首页',`
<div class="hero"><div class="eyebrow">Oliver Du · 公开笔记本</div>
<h1>用 AI 和第一性原理放大投资认知</h1>
<p class="hero-lead">一个想自己做基金的年轻分析师的公开笔记本：记录我如何用 AI 和第一性原理，放大投资认知。这里只写框架和方法，不写具体标的。</p>
<div class="hero-meta">${allCats.map(c=>tag(c)).join('')}</div></div>
<section class="card"><div class="sec-tag">Latest · 最近文章</div>
<div class="sec-head"><h2>最近文章</h2><a href="/posts/">全部文章 →</a></div>
<div class="grid">${posts.map(card).join('')}</div></section>`));
console.log('built',posts.length,'posts');
