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
 if(b.startsWith('> '))return `<blockquote>${inline(b.slice(2))}</blockquote>`;
 if(b.startsWith('- '))return '<ul>'+b.split('\n').map(l=>`<li>${inline(l.replace(/^- /,''))}</li>`).join('')+'</ul>';
 return `<p>${inline(b)}</p>`}).join('\n')}
function parse(file){const raw=readFileSync(file,'utf8');const m=raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
 const meta={};let body=raw;if(m){m[1].split('\n').forEach(l=>{const i=l.indexOf(':');if(i>0)meta[l.slice(0,i).trim()]=l.slice(i+1).trim()});body=m[2]}
 return {meta,body,html:md(body)}}
const css=`
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','PingFang SC','Microsoft YaHei',sans-serif;color:#17171c;background:#f7f5f0;line-height:1.85;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}
.wrap{max-width:1080px;margin:0 auto;padding:0 24px}
header{position:sticky;top:0;z-index:10;background:rgba(247,245,240,.88);backdrop-filter:blur(12px);border-bottom:1px solid #e6e1d5}
nav{display:flex;align-items:center;gap:28px;height:64px;font-size:15px}
nav .brand{font-weight:700;letter-spacing:.02em;margin-right:auto;font-size:17px}
nav a{opacity:.75}nav a:hover{opacity:1}
.hero{background:#101014;color:#f5f2ea;padding:96px 0 84px}
.hero .kicker{color:#c9a86a;letter-spacing:.35em;font-size:13px;text-transform:uppercase;margin-bottom:24px}
.hero h1{font-family:Georgia,'Songti SC','STSong',serif;font-size:clamp(38px,6vw,68px);line-height:1.18;margin:0 0 24px;font-weight:600}
.hero p{max-width:640px;font-size:18px;color:#c8c4b8;margin:0}
.hero .meta{margin-top:40px;display:flex;gap:12px;flex-wrap:wrap}
.chip{border:1px solid #3a3a42;border-radius:999px;padding:6px 16px;font-size:14px;color:#e8e3d5}
section{padding:64px 0}
.sec-head{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:28px}
.sec-head h2{font-family:Georgia,'Songti SC',serif;font-size:30px;margin:0}
.sec-head a{color:#8a6d3b;font-size:15px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:24px}
.card{background:#fff;border:1px solid #e6e1d5;border-radius:18px;padding:30px;transition:transform .2s,box-shadow .2s;display:flex;flex-direction:column}
.card:hover{transform:translateY(-4px);box-shadow:0 16px 40px rgba(20,20,30,.10)}
.tag{align-self:flex-start;background:#f3ead8;color:#8a6d3b;border-radius:999px;padding:3px 12px;font-size:13px;font-weight:600;margin-bottom:16px}
.card h3{font-family:Georgia,'Songti SC',serif;font-size:23px;line-height:1.4;margin:0 0 12px}
.card p{color:#5c5c66;margin:0 0 20px;flex:1}
.card .date{color:#9a958a;font-size:14px}
.cats{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:32px}
.cats button{border:1px solid #d8d2c2;background:transparent;border-radius:999px;padding:7px 18px;font-size:15px;cursor:pointer;font-family:inherit}
.cats button.on{background:#101014;color:#f5f2ea;border-color:#101014}
article{max-width:740px;margin:0 auto;padding:64px 24px 24px}
article h1{font-family:Georgia,'Songti SC',serif;font-size:clamp(30px,5vw,44px);line-height:1.3;margin:16px 0}
article .meta{color:#9a958a;font-size:15px;margin-bottom:40px}
article h2,article h3{font-family:Georgia,'Songti SC',serif;margin:44px 0 16px;line-height:1.4}
article h3{font-size:24px}article h4{margin:32px 0 12px}
article p{font-size:17px;margin:0 0 22px;color:#26262e}
article blockquote{border-left:3px solid #c9a86a;margin:28px 0;padding:4px 0 4px 20px;color:#5c5c66}
article ul{padding-left:22px}article li{margin-bottom:8px;font-size:17px}
.back{color:#8a6d3b;font-size:15px}
footer{border-top:1px solid #e6e1d5;padding:36px 0 48px;color:#9a958a;font-size:14px;margin-top:40px}
@media(max-width:640px){.hero{padding:64px 0 56px}section{padding:44px 0}nav{gap:18px}.grid{grid-template-columns:1fr}}
`;
const shell=(title,body)=>`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="Oliver Du 的公开笔记本：投资认知、AI 与工具、行业观察、读书与人。">
<title>${esc(title)} · Oliver Du</title><style>${css}</style></head><body>
<header><div class="wrap"><nav><a class="brand" href="/">Oliver Du</a><a href="/posts/">文章</a><a href="/about/">关于我</a><a href="/now/">Now</a></nav></div></header>
${body}
<footer><div class="wrap">Oliver Du 的公开笔记本 · 内容为个人思考，不构成投资建议</div></footer></body></html>`;
rmSync(join(root,'dist'),{recursive:true,force:true});mkdirSync(join(root,'dist/posts'),{recursive:true});
const posts=readdirSync(join(root,'content/posts')).filter(f=>f.endsWith('.md')).map(f=>{
 const {meta,body,html}=parse(join(root,'content/posts',f));const slug=f.replace(/\.md$/,'');
 const mins=Math.max(1,Math.round(body.length/500));
 mkdirSync(join(root,'dist/posts',slug),{recursive:true});
 writeFileSync(join(root,'dist/posts',slug,'index.html'),shell(meta.title||slug,
  `<article><a class="back" href="/posts/">← 全部文章</a><div style="margin-top:20px"><span class="tag">${esc(meta.category||'')}</span></div>
   <h1>${esc(meta.title||slug)}</h1><div class="meta">${esc(meta.date||'')} · 约 ${mins} 分钟</div>${html}</article>`));
 return {slug,mins,...meta}}).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
const card=p=>`<a class="card" data-cat="${esc(p.category||'')}" href="/posts/${p.slug}/"><span class="tag">${esc(p.category||'')}</span>
<h3>${esc(p.title||p.slug)}</h3><p>${esc(p.summary||'')}</p><span class="date">${esc(p.date||'')} · 约 ${p.mins} 分钟</span></a>`;
const cats=[...new Set(posts.map(p=>p.category).filter(Boolean))];
writeFileSync(join(root,'dist/posts/index.html'),shell('文章',`<section><div class="wrap">
<div class="sec-head"><h2>文章</h2></div>
<div class="cats"><button class="on" data-f="all">全部</button>${cats.map(c=>`<button data-f="${esc(c)}">${esc(c)}</button>`).join('')}</div>
<div class="grid">${posts.map(card).join('')}</div></div></section>
<script>document.querySelectorAll('.cats button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.cats button').forEach(x=>x.classList.remove('on'));b.classList.add('on');
document.querySelectorAll('.card').forEach(c=>c.style.display=(b.dataset.f==='all'||c.dataset.cat===b.dataset.f)?'':'none')})</script>`));
for(const name of ['about','now']){const {meta,html}=parse(join(root,'content/pages',name+'.md'));
 mkdirSync(join(root,'dist',name),{recursive:true});
 writeFileSync(join(root,'dist',name,'index.html'),shell(meta.title||name,`<article><h1>${esc(meta.title||name)}</h1>${html}</article>`))}
writeFileSync(join(root,'dist/index.html'),shell('首页',`
<div class="hero"><div class="wrap"><div class="kicker">Oliver Du · Public Notebook</div>
<h1>用 AI 和第一性原理<br>放大投资认知</h1>
<p>一个想自己做基金的年轻分析师的公开笔记本。这里只写框架和方法，不写具体标的。</p>
<div class="meta"><span class="chip">投资认知</span><span class="chip">AI 与工具</span><span class="chip">行业观察</span><span class="chip">读书与人</span></div>
</div></div>
<section><div class="wrap"><div class="sec-head"><h2>最近文章</h2><a href="/posts/">全部文章 →</a></div>
<div class="grid">${posts.map(card).join('')}</div></div></section>`));
console.log('built',posts.length,'posts');
