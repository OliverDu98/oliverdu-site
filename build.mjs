import {readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync} from 'fs';
import {join} from 'path';
const root=new URL('.',import.meta.url).pathname;
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
function md(t){return t.split(/\n\n+/).map(b=>{b=b.trim();if(!b)return'';
 if(b.startsWith('### '))return `<h3>${esc(b.slice(4))}</h3>`;
 if(b.startsWith('## '))return `<h2>${esc(b.slice(3))}</h2>`;
 if(b.startsWith('# '))return `<h1>${esc(b.slice(2))}</h1>`;
 if(b.startsWith('- '))return '<ul>'+b.split('\n').map(l=>`<li>${esc(l.replace(/^- /,''))}</li>`).join('')+'</ul>';
 return `<p>${esc(b).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')}</p>`}).join('\n')}
function parse(file){const raw=readFileSync(file,'utf8');const m=raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
 const meta={};let body=raw;if(m){m[1].split('\n').forEach(l=>{const i=l.indexOf(':');if(i>0)meta[l.slice(0,i).trim()]=l.slice(i+1).trim()});body=m[2]}
 return {meta,html:md(body)}}
const css=`body{font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;max-width:720px;margin:0 auto;padding:48px 20px;line-height:1.8;color:#1a1a2e;background:#fafaf7}
a{color:#2b4acb;text-decoration:none}a:hover{text-decoration:underline}
nav{display:flex;gap:20px;margin-bottom:48px;font-size:15px}
h1{font-size:32px;line-height:1.3}h2{margin-top:40px}
.tag{display:inline-block;background:#eef0ff;color:#2b4acb;border-radius:12px;padding:2px 10px;font-size:13px}
.post{margin:28px 0}.date{color:#888;font-size:14px}
footer{margin-top:80px;color:#999;font-size:14px;border-top:1px solid #e5e5e0;padding-top:20px}`;
const page=(title,body)=>`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · Oliver Du</title><style>${css}</style></head><body>
<nav><a href="/"><strong>Oliver Du</strong></a><a href="/posts/">文章</a><a href="/about/">关于我</a><a href="/now/">Now</a></nav>
${body}<footer>Oliver Du 的公开笔记本 · 内容为个人思考，不构成投资建议</footer></body></html>`;
rmSync(join(root,'dist'),{recursive:true,force:true});mkdirSync(join(root,'dist/posts'),{recursive:true});
const posts=readdirSync(join(root,'content/posts')).filter(f=>f.endsWith('.md')).map(f=>{
 const {meta,html}=parse(join(root,'content/posts',f));const slug=f.replace(/\.md$/,'');
 mkdirSync(join(root,'dist/posts',slug),{recursive:true});
 writeFileSync(join(root,'dist/posts',slug,'index.html'),page(meta.title||slug,
  `<h1>${esc(meta.title||slug)}</h1><p class="date">${esc(meta.date||'')} <span class="tag">${esc(meta.category||'')}</span></p>${html}`));
 return {slug,...meta}}).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
const list=posts.map(p=>`<div class="post"><a href="/posts/${p.slug}/" style="font-size:19px;font-weight:600">${esc(p.title||p.slug)}</a>
<div class="date">${esc(p.date||'')} · ${esc(p.category||'')}</div><div>${esc(p.summary||'')}</div></div>`).join('');
writeFileSync(join(root,'dist/posts/index.html'),page('文章',`<h1>文章</h1>${list}`));
for(const name of ['about','now']){const {meta,html}=parse(join(root,'content/pages',name+'.md'));
 mkdirSync(join(root,'dist',name),{recursive:true});
 writeFileSync(join(root,'dist',name,'index.html'),page(meta.title||name,`<h1>${esc(meta.title||name)}</h1>${html}`))}
writeFileSync(join(root,'dist/index.html'),page('首页',`
<h1>Oliver Du</h1>
<p>一个想自己做基金的年轻分析师的公开笔记本：记录我如何用 AI 和第一性原理，放大投资认知。</p>
<p>这里只写框架和方法，不写具体标的。</p>
<h2>最近文章</h2>${list}`));
console.log('built',posts.length,'posts');
