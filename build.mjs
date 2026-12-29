// Oliver Du 个人网站构建脚本：Markdown -> dist/，零依赖。
// UI 规范见仓库根目录 DESIGN.md，改样式前先读它。
import {readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync} from 'fs';
import {join} from 'path';

const SITE = 'https://oliverdu-site.oliverduhaichuan.workers.dev'; // 绑自有域名后只改这里
const root = new URL('.', import.meta.url).pathname;
const CATS = ['投资认知', 'AI与工具', '行业观察', '读书与人'];
const CAT_DESC = {
  '投资认知': '策略、机制与决策纪律',
  'AI与工具': '用 AI 放大研究与认知的循环',
  '行业观察': '产业框架与结构变化',
  '读书与人': '书、人物与长期主义',
};
const PRINCIPLES = [
  ['期望值', '不追求每次都对，追求扣除成本后为正的期望，并以纪律执行、以证据纠错。'],
  ['复利', '认知、资本与声誉都按复利增长；先保证不被淘汰，再谈加速。'],
  ['自由', '经济、时间与地点的自由，是所有长期决策的最终度量衡。'],
  ['框架优先', '只写框架和方法，不写具体标的。框架可复用，观点会过期。'],
];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const inline = s => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
  .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" rel="noopener">$1</a>');

// Markdown -> HTML，同时收集 h2/h3 目录
function md(t) {
  const toc = []; let n = 0;
  const html = t.split(/\n\n+/).map(raw => {
    const b = raw.trim(); if (!b) return '';
    const h = b.match(/^(#{2,4})\s+(.+)$/);
    if (h) {
      const level = h[1].length, text = h[2].trim(), id = 's' + (++n);
      if (level <= 3) toc.push({level, text, id});
      return `<h${level} id="${id}">${inline(text)}</h${level}>`;
    }
    if (/^---+$/.test(b)) return '<hr>';
    if (b.startsWith('>')) return `<blockquote>${b.split('\n').map(l => inline(l.replace(/^> ?/, ''))).join('<br>')}</blockquote>`;
    if (b.startsWith('|')) {
      const rows = b.split('\n').filter(l => !/^\|[\s:|-]+\|$/.test(l.trim()))
        .map(l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()));
      const num = c => /^[-+¥$]?[\d,.]+[%x×]?$/.test(c) ? ' class="num"' : '';
      return `<div class="table-wrap"><table><thead><tr>${rows[0].map(c => `<th${num(c)}>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(r => `<tr>${r.map(c => `<td${num(c)}>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    }
    if (/^[-*] /.test(b)) return '<ul>' + b.split('\n').filter(l => /^[-*] /.test(l.trim()))
      .map(l => `<li>${inline(l.trim().replace(/^[-*] /, ''))}</li>`).join('') + '</ul>';
    if (/^\d+[.、] /.test(b)) return '<ol>' + b.split('\n').filter(l => /^\d+[.、] /.test(l.trim()))
      .map(l => `<li>${inline(l.trim().replace(/^\d+[.、] /, ''))}</li>`).join('') + '</ol>';
    return `<p>${inline(b.split('\n').join(''))}</p>`;
  }).join('\n');
  return {html, toc};
}
function parse(file) {
  const raw = readFileSync(file, 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const meta = {}; let body = raw;
  if (m) { m[1].split('\n').forEach(l => { const i = l.indexOf(':'); if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim(); }); body = m[2]; }
  const {html, toc} = md(body);
  const plain = body.replace(/[#>*`|-]/g, ' ').replace(/\s+/g, ' ');
  const words = (body.match(/[一-鿿]/g) || []).length + (body.match(/[A-Za-z][A-Za-z'-]*/g) || []).length;
  return {meta, body, html, toc, plain, words, mins: Math.max(1, Math.round(words / 450))};
}
const fmtWords = w => w >= 10000 ? (w / 10000).toFixed(1).replace(/\.0$/, '') + ' 万字' : w + ' 字';

// ---- 样式：见 DESIGN.md（纸面米白 + 深墨蓝 + 铜金点缀，衬线标题，细线秩序，无卡片无阴影）----
const css = `
:root{--paper:#faf8f3;--surface:#fffdf8;--ink:#16181d;--body:#33373f;--muted:#6b6f78;--faint:#9a9da6;
--navy:#0e1e3a;--gold:#9a6b2f;--line:#e0dacb;--line-strong:#16181d;--hover:#f3efe4;--footer:#0e1e3a;--footer-ink:#e9e5d9;
--c1:#0e1e3a;--c2:#9a6b2f;--c3:#5b4a7a;--c4:#3f6b52;
--serif:"Noto Serif SC","Songti SC","STSong","Source Han Serif SC",Georgia,serif;
--sans:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;
--mono:ui-monospace,"SF Mono",Menlo,monospace}
[data-theme="dark"]{--paper:#0c0f14;--surface:#12161f;--ink:#e9e5d9;--body:#c9cdd6;--muted:#9aa0ab;--faint:#6d7482;
--navy:#a8bedd;--gold:#c9a45c;--line:#262c38;--line-strong:#e9e5d9;--hover:#141a24;--footer:#0a1526;
--c1:#8fb0e8;--c2:#c9a45c;--c3:#b3a1d9;--c4:#8fc7a8}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;background:var(--paper);color:var(--body);font-family:var(--sans);font-size:16px;line-height:1.75;
-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
::selection{background:var(--gold);color:#fff}
a{color:inherit;text-decoration:none}
.wrap{max-width:1120px;margin:0 auto;padding:0 28px}
.eyebrow{font-family:var(--mono);font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:var(--gold)}
/* 顶栏 */
.topnav{position:sticky;top:0;z-index:20;background:color-mix(in srgb,var(--paper) 92%,transparent);
backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-bottom:1px solid var(--line)}
.topnav-inner{max-width:1120px;margin:0 auto;padding:0 28px;height:64px;display:flex;align-items:center;gap:34px}
.brand{margin-right:auto;line-height:1.2}
.brand b{font-family:var(--serif);font-size:20px;font-weight:700;color:var(--ink);letter-spacing:.02em}
.brand span{display:block;font-family:var(--mono);font-size:9.5px;letter-spacing:.26em;color:var(--faint);text-transform:uppercase}
.topnav nav{display:flex;gap:28px}
.topnav nav a{font-size:13.5px;letter-spacing:.1em;color:var(--muted);padding:6px 0;border-bottom:2px solid transparent}
.topnav nav a:hover{color:var(--ink)}
.topnav nav a.on{color:var(--ink);border-bottom-color:var(--gold)}
.theme-btn{font-family:var(--mono);font-size:11px;letter-spacing:.14em;background:none;border:1px solid var(--line);
color:var(--muted);padding:7px 12px;cursor:pointer;border-radius:2px}
.theme-btn:hover{color:var(--ink);border-color:var(--ink)}
/* Hero */
.hero{padding:84px 0 0}
.hero h1{font-family:var(--serif);font-size:clamp(38px,6vw,62px);line-height:1.18;font-weight:700;color:var(--ink);
margin:22px 0 24px;letter-spacing:-.01em;max-width:15em}
.hero h1 em{font-style:normal;color:var(--gold)}
.lead{font-size:18px;line-height:1.8;color:var(--muted);max-width:36em;margin:0}
.stats{display:grid;grid-template-columns:repeat(4,1fr);margin:56px 0 0;border-top:2px solid var(--line-strong);border-bottom:1px solid var(--line)}
.stats div{padding:22px 24px 20px 0}
.stats div+div{border-left:1px solid var(--line);padding-left:24px}
.stats b{display:block;font-family:var(--serif);font-size:32px;font-weight:700;color:var(--ink);line-height:1.1}
.stats span{font-family:var(--mono);font-size:10.5px;letter-spacing:.18em;color:var(--faint);text-transform:uppercase}
/* 区块 */
section{padding:72px 0 8px}
.sec-head{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;
border-bottom:2px solid var(--line-strong);padding-bottom:14px;margin-bottom:8px;position:relative}
.sec-head::after{content:"";position:absolute;left:0;right:0;bottom:-5px;border-bottom:1px solid var(--line)}
.sec-head h2{font-family:var(--serif);font-size:26px;color:var(--ink);margin:6px 0 0;font-weight:700}
.more{font-family:var(--mono);font-size:12px;letter-spacing:.1em;color:var(--muted);white-space:nowrap;padding-bottom:4px}
.more:hover{color:var(--gold)}
/* 文章行 */
.post-row{display:grid;grid-template-columns:150px 1fr 110px;gap:32px;padding:30px 12px;margin:0 -12px;
border-bottom:1px solid var(--line);align-items:start;transition:background .18s}
.post-row:hover{background:var(--hover)}
.post-row .when{font-family:var(--mono);font-size:12px;color:var(--faint);line-height:1.9}
.cat{font-size:12.5px;letter-spacing:.06em;color:var(--muted)}
.cat i{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:7px;vertical-align:1px}
.cat-投资认知 i{background:var(--c1)}.cat-AI与工具 i{background:var(--c2)}
.cat-行业观察 i{background:var(--c3)}.cat-读书与人 i{background:var(--c4)}
.post-row h3{font-family:var(--serif);font-size:23px;line-height:1.4;color:var(--ink);margin:0 0 8px;font-weight:700;transition:color .18s}
.post-row:hover h3{color:var(--gold)}
.post-row p{margin:0;color:var(--muted);font-size:15px;line-height:1.75;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.post-row .meta{font-family:var(--mono);font-size:12px;color:var(--faint);text-align:right;line-height:1.9}
.post-row .arrow{display:inline-block;font-size:16px;color:var(--gold);transition:transform .18s}
.post-row:hover .arrow{transform:translateX(4px)}
/* 原则 / 分类索引 */
.principles{display:grid;grid-template-columns:repeat(4,1fr);gap:36px;padding-top:28px}
.principles article{border-top:1px solid var(--line);padding-top:18px}
.principles .no{font-family:var(--mono);font-size:12px;color:var(--gold);letter-spacing:.14em}
.principles h3{font-family:var(--serif);font-size:20px;color:var(--ink);margin:10px 0 8px}
.principles p{margin:0;font-size:14.5px;color:var(--muted);line-height:1.8}
.cat-index{display:grid;grid-template-columns:repeat(2,1fr);gap:0 64px;padding-top:12px}
.cat-index a{display:flex;align-items:baseline;gap:16px;padding:22px 4px;border-bottom:1px solid var(--line)}
.cat-index a:hover .cat-name{color:var(--gold)}
.cat-name{font-family:var(--serif);font-size:21px;font-weight:700;color:var(--ink);transition:color .18s}
.cat-desc{color:var(--muted);font-size:14px;flex:1}
.cat-count{font-family:var(--mono);font-size:12px;color:var(--faint)}
/* Now 预览 / 时间线 */
.timeline{margin:28px 0 0;padding:0;list-style:none;border-left:1px solid var(--line)}
.timeline li{position:relative;padding:0 0 30px 34px}
.timeline li::before{content:"";position:absolute;left:-4.5px;top:9px;width:8px;height:8px;border-radius:50%;background:var(--gold)}
.timeline .tag{font-family:var(--mono);font-size:11px;letter-spacing:.18em;color:var(--gold);text-transform:uppercase}
.timeline h3{font-family:var(--serif);font-size:19px;color:var(--ink);margin:5px 0 4px}
.timeline p{margin:0;color:var(--muted);font-size:15px;max-width:42em}
/* 列表页工具 */
.tools{display:flex;align-items:flex-end;justify-content:space-between;gap:32px;flex-wrap:wrap;margin:44px 0 6px}
.filters{display:flex;gap:26px;flex-wrap:wrap}
.filters button{background:none;border:none;border-bottom:2px solid transparent;padding:6px 0;cursor:pointer;
font-family:var(--sans);font-size:15px;letter-spacing:.04em;color:var(--muted)}
.filters button small{font-family:var(--mono);font-size:11px;color:var(--faint);margin-left:4px}
.filters button:hover{color:var(--ink)}
.filters button.on{color:var(--ink);border-bottom-color:var(--gold)}
.search{display:flex;align-items:center;gap:10px;border-bottom:1px solid var(--line-strong);padding-bottom:7px;min-width:260px}
.search input{flex:1;border:none;background:none;outline:none;font-family:var(--sans);font-size:16px;color:var(--ink)}
.search input::placeholder{color:var(--faint)}
kbd{font-family:var(--mono);font-size:11px;color:var(--faint);border:1px solid var(--line);border-bottom-width:2px;padding:1px 6px;border-radius:3px}
.result-note{font-family:var(--mono);font-size:12px;color:var(--faint);padding:18px 0 0}
.empty{padding:72px 0;text-align:center;color:var(--muted)}
.empty b{font-family:var(--serif);font-size:22px;color:var(--ink);display:block;margin-bottom:8px}
/* 文章页 */
.progress{position:fixed;top:0;left:0;height:2px;background:var(--gold);width:0;z-index:30}
.article-head{padding:72px 0 40px;border-bottom:2px solid var(--line-strong);position:relative;margin-bottom:56px}
.article-head::after{content:"";position:absolute;left:0;right:0;bottom:-5px;border-bottom:1px solid var(--line)}
.article-head h1{font-family:var(--serif);font-size:clamp(30px,4.6vw,44px);line-height:1.32;color:var(--ink);margin:20px 0 18px;font-weight:700;max-width:18em}
.article-head .lead{font-size:17px}
.article-meta{display:flex;gap:22px;flex-wrap:wrap;margin-top:30px;font-family:var(--mono);font-size:12px;color:var(--faint);letter-spacing:.06em}
.article-grid{display:grid;grid-template-columns:minmax(0,700px) 220px;gap:72px;justify-content:space-between;align-items:start}
.prose{font-size:16.5px;line-height:1.9;color:var(--body)}
.prose p{margin:0 0 24px}
.prose h2{font-family:var(--serif);font-size:25px;color:var(--ink);margin:52px 0 18px;line-height:1.4;scroll-margin-top:96px}
.prose h3{font-family:var(--serif);font-size:20px;color:var(--ink);margin:40px 0 14px;scroll-margin-top:96px}
.prose h4{font-size:17px;color:var(--ink);margin:32px 0 12px}
.prose strong{color:var(--ink)}
.prose a{color:var(--navy);border-bottom:1px solid var(--gold)}
.prose a:hover{color:var(--gold)}
.prose ul,.prose ol{padding-left:24px;margin:0 0 24px}
.prose li{margin-bottom:9px}
.prose li::marker{color:var(--gold)}
.prose blockquote{margin:36px 0;padding:4px 0 4px 26px;border-left:2px solid var(--gold);
font-family:var(--serif);font-size:18px;line-height:1.85;color:var(--ink)}
.prose hr{border:none;border-top:1px solid var(--line);margin:48px auto;width:72px}
.prose code{font-family:var(--mono);font-size:.88em;background:var(--surface);border:1px solid var(--line);padding:1px 6px;border-radius:3px}
.table-wrap{overflow-x:auto;margin:32px 0}
table{width:100%;border-collapse:collapse;font-size:14.5px}
th{font-family:var(--mono);font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);
text-align:left;padding:10px 14px 10px 0;border-bottom:2px solid var(--line-strong)}
td{padding:11px 14px 11px 0;border-bottom:1px solid var(--line)}
th.num,td.num{text-align:right;padding-right:0}
/* 目录 */
.toc{position:sticky;top:104px;font-size:13.5px}
.toc .eyebrow{display:block;margin-bottom:16px}
.toc a{display:block;color:var(--muted);padding:5px 0 5px 14px;border-left:1px solid var(--line);line-height:1.55}
.toc a.lv3{padding-left:28px;font-size:13px}
.toc a:hover{color:var(--ink)}
.toc a.on{color:var(--gold);border-left-color:var(--gold)}
.toc-mobile{display:none}
/* 上下篇 */
.pager{display:grid;grid-template-columns:1fr 1fr;gap:0;margin:80px 0 8px;border-top:2px solid var(--line-strong)}
.pager a{padding:28px 32px 8px 0}
.pager a.next{text-align:right;padding:28px 0 8px 32px;border-left:1px solid var(--line)}
.pager .dir{font-family:var(--mono);font-size:11px;letter-spacing:.18em;color:var(--faint);text-transform:uppercase}
.pager h3{font-family:var(--serif);font-size:19px;color:var(--ink);margin:9px 0 0;line-height:1.45;transition:color .18s}
.pager a:hover h3{color:var(--gold)}
/* 页脚 */
footer{margin-top:110px;background:var(--footer);color:var(--footer-ink)}
.footer-inner{max-width:1120px;margin:0 auto;padding:72px 28px 44px}
.footer-name{font-family:var(--serif);font-size:40px;font-weight:700;line-height:1.2}
.footer-sub{color:#a8b4c8;margin:14px 0 0;max-width:34em;font-size:15px}
.footer-grid{display:flex;justify-content:space-between;gap:40px;flex-wrap:wrap;margin-top:52px;padding-top:30px;border-top:1px solid #26355a}
.footer-grid nav{display:flex;gap:28px}
.footer-grid a{font-size:13.5px;letter-spacing:.1em;color:#c6cede}
.footer-grid a:hover{color:#fff}
.footer-note{font-size:12.5px;color:#7e8ca6;line-height:1.9}
.footer-note kbd{border-color:#26355a;color:#a8b4c8}
.to-top{position:fixed;right:26px;bottom:26px;z-index:20;background:var(--paper);color:var(--muted);
border:1px solid var(--line-strong);padding:10px 14px;font-family:var(--mono);font-size:11px;letter-spacing:.12em;
cursor:pointer;opacity:0;pointer-events:none;transition:opacity .2s;border-radius:2px}
.to-top.show{opacity:1;pointer-events:auto}
.to-top:hover{color:var(--gold);border-color:var(--gold)}
/* 响应式 */
@media(max-width:960px){.article-grid{grid-template-columns:minmax(0,1fr)}
.toc{display:none}.toc-mobile{display:block;margin-bottom:44px;border:1px solid var(--line);padding:18px 22px;background:var(--surface)}
.toc-mobile summary{cursor:pointer;font-family:var(--mono);font-size:11px;letter-spacing:.2em;color:var(--gold);text-transform:uppercase}
.toc-mobile a{display:block;color:var(--muted);padding:7px 0;border-bottom:1px solid var(--line);font-size:14.5px}
.toc-mobile a:last-child{border-bottom:none}
.principles{grid-template-columns:repeat(2,1fr)}}
@media(max-width:680px){.wrap,.topnav-inner{padding:0 20px}.topnav-inner{gap:18px}.brand span{display:none}
.topnav nav{gap:18px}.hero{padding-top:52px}.stats{grid-template-columns:repeat(2,1fr)}
.stats div{padding:18px 16px 16px 0}.stats div:nth-child(3){border-left:none;padding-left:0}
.stats div:nth-child(n+3){border-top:1px solid var(--line)}
.post-row{grid-template-columns:1fr;gap:8px;padding:24px 4px;margin:0 -4px}
.post-row .when{display:flex;gap:16px}.post-row .meta{text-align:left}
.principles,.cat-index{grid-template-columns:1fr}
.pager{grid-template-columns:1fr}.pager a.next{text-align:left;border-left:none;border-top:1px solid var(--line);padding:24px 0 8px}
section{padding-top:56px}.footer-name{font-size:32px}}
@media print{.topnav,.toc,.toc-mobile,.pager,.to-top,.progress,footer,.tools{display:none}
body{background:#fff}.article-grid{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*{transition:none!important}}
`;

const headScript = `<script>(function(){var t=localStorage.getItem('theme');
if(!t&&matchMedia('(prefers-color-scheme: dark)').matches)t='dark';
if(t)document.documentElement.dataset.theme=t;
window.toggleTheme=function(){var d=document.documentElement,n=d.dataset.theme==='dark'?'light':'dark';
d.dataset.theme=n;localStorage.setItem('theme',n);syncThemeBtn()};
window.syncThemeBtn=function(){var b=document.getElementById('themeBtn');
if(b)b.textContent=document.documentElement.dataset.theme==='dark'?'浅色':'深色'}})()</script>`;
const footScript = `<script>
syncThemeBtn();
var toTop=document.getElementById('toTop');
addEventListener('scroll',function(){toTop.classList.toggle('show',scrollY>600)},{passive:true});
toTop.onclick=function(){scrollTo({top:0,behavior:'smooth'})};
addEventListener('keydown',function(e){
 var tag=(e.target.tagName||'').toLowerCase(),typing=tag==='input'||tag==='textarea';
 if(e.key==='Escape'&&typing){e.target.blur();return}
 if(typing||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.key==='/'){e.preventDefault();var s=document.getElementById('search');
   if(s){s.focus();s.scrollIntoView({block:'center'})}else location.href='/posts/?focus=search'}
 else if(e.key==='t'||e.key==='T')scrollTo({top:0,behavior:'smooth'});
 else if(e.key==='d'||e.key==='D')toggleTheme();});
</script>`;

function shell({title, desc, path, active, body, extraScript = ''}) {
  const nav = [['/', '首页', 'home'], ['/posts/', '文章', 'posts'], ['/about/', '关于我', 'about'], ['/now/', 'Now', 'now']]
    .map(([href, label, key]) => `<a href="${href}"${key === active ? ' class="on"' : ''}>${label}</a>`).join('');
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · Oliver Du</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)} · Oliver Du">
<meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${path}">
<link rel="alternate" type="application/rss+xml" title="Oliver Du 公开笔记本" href="/feed.xml">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%230e1e3a'/%3E%3Ctext x='32' y='44' font-family='Georgia,serif' font-size='36' fill='%23c9a45c' text-anchor='middle'%3EO%3C/text%3E%3C/svg%3E">
<style>${css}</style>${headScript}</head><body>
<header class="topnav"><div class="topnav-inner">
<a class="brand" href="/"><b>Oliver Du</b><span>Public Notebook</span></a>
<nav>${nav}</nav>
<button class="theme-btn" id="themeBtn" onclick="toggleTheme()" aria-label="切换深浅色">深色</button>
</div></header>
<main class="wrap">${body}</main>
<footer><div class="footer-inner">
<div class="footer-name">Oliver Du</div>
<p class="footer-sub">公开笔记本：投资认知、AI 与工具、行业观察、读书与人。只写框架和方法，不写具体标的。</p>
<div class="footer-grid">
<nav><a href="/">首页</a><a href="/posts/">文章</a><a href="/about/">关于我</a><a href="/now/">Now</a><a href="/feed.xml">RSS</a></nav>
<div class="footer-note">内容为个人思考，不构成投资建议。<br>
快捷键 <kbd>/</kbd> 搜索 · <kbd>t</kbd> 回顶部 · <kbd>d</kbd> 深浅切换<br>
© 2026 Oliver Du · 上海</div>
</div></div></footer>
<button class="to-top" id="toTop" aria-label="返回顶部">↑ TOP</button>
${footScript}${extraScript}</body></html>`;
}

const catLabel = c => `<span class="cat cat-${esc(c || '')}"><i></i>${esc(c || '')}</span>`;
const postRow = p => `<a class="post-row" href="/posts/${p.slug}/" data-cat="${esc(p.category || '')}" data-slug="${p.slug}">
<div class="when">${esc(p.date || '')}<br>${catLabel(p.category)}</div>
<div><h3>${esc(p.title || p.slug)}</h3><p>${esc(p.summary || '')}</p></div>
<div class="meta">约 ${p.mins} 分钟<br>${fmtWords(p.words)} <span class="arrow">→</span></div></a>`;
const secHead = (no, en, zh, more) => `<div class="sec-head"><div>
<span class="eyebrow">${no} — ${en}</span><h2>${zh}</h2></div>${more || ''}</div>`;

// ---- 读取内容 ----
rmSync(join(root, 'dist'), {recursive: true, force: true});
mkdirSync(join(root, 'dist/posts'), {recursive: true});
const posts = readdirSync(join(root, 'content/posts')).filter(f => f.endsWith('.md')).map(f => {
  const slug = f.replace(/\.md$/, '');
  return {slug, ...parse(join(root, 'content/posts', f))};
}).map(p => ({...p, ...p.meta})).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
const catCount = c => posts.filter(p => p.category === c).length;
const totalWords = posts.reduce((s, p) => s + p.words, 0);
const about = parse(join(root, 'content/pages/about.md'));
const now = parse(join(root, 'content/pages/now.md'));
// Now 页条目：列表项拆「标签：内容」
const nowItems = now.body.split('\n').filter(l => /^[-*] /.test(l.trim())).map(l => {
  const t = l.trim().replace(/^[-*] /, ''), i = t.indexOf('：');
  return i > 0 ? {tag: t.slice(0, i), text: t.slice(i + 1)} : {tag: 'Now', text: t};
});
const nowUpdated = (now.body.split('\n').find(l => l.trim() && !/^[-*] /.test(l.trim())) || '').trim();
const timeline = items => `<ul class="timeline">${items.map(it =>
  `<li><span class="tag">${esc(it.tag)}</span><h3>${esc(it.title || it.text)}</h3>${it.desc ? `<p>${esc(it.desc)}</p>` : ''}</li>`).join('')}</ul>`;

// ---- 文章页 ----
posts.forEach((p, idx) => {
  mkdirSync(join(root, 'dist/posts', p.slug), {recursive: true});
  const tocLinks = p.toc.map(t => `<a href="#${t.id}" class="lv${t.level}" data-toc="${t.id}">${esc(t.text)}</a>`).join('');
  const prev = posts[idx - 1], next = posts[idx + 1];
  const pager = `<nav class="pager">
    ${prev ? `<a href="/posts/${prev.slug}/"><span class="dir">← 上一篇 · ${esc(prev.date || '')}</span><h3>${esc(prev.title)}</h3></a>` : '<span></span>'}
    ${next ? `<a class="next" href="/posts/${next.slug}/"><span class="dir">下一篇 · ${esc(next.date || '')} →</span><h3>${esc(next.title)}</h3></a>` : '<span></span>'}
  </nav>`;
  const body = `<div class="progress" id="progress"></div>
  <div class="article-head">
    <span class="eyebrow">${esc(p.category || '')} · ${esc(p.date || '')}</span>
    <h1>${esc(p.title || p.slug)}</h1>
    <p class="lead">${esc(p.summary || '')}</p>
    <div class="article-meta"><span>OLIVER DU</span><span>${fmtWords(p.words)}</span>
    <span>预计阅读 ${p.mins} 分钟</span><span><a href="/posts/?cat=${encodeURIComponent(p.category || '')}">${esc(p.category || '')}全部文章 →</a></span></div>
  </div>
  <div class="article-grid">
    <div>
      ${p.toc.length > 2 ? `<details class="toc-mobile"><summary>目录 · ${p.toc.length} 节</summary>${tocLinks}</details>` : ''}
      <article class="prose">${p.html}</article>
      ${pager}
    </div>
    ${p.toc.length > 2 ? `<aside class="toc"><span class="eyebrow">目录 · Contents</span>${tocLinks}</aside>` : '<aside></aside>'}
  </div>`;
  const script = `<script>
addEventListener('scroll',function(){var h=document.documentElement;
var max=h.scrollHeight-innerHeight;
document.getElementById('progress').style.width=(max>0?scrollY/max*100:0)+'%'},{passive:true});
var links={};document.querySelectorAll('[data-toc]').forEach(function(a){links[a.dataset.toc]=a});
var obs=new IntersectionObserver(function(es){es.forEach(function(e){
if(e.isIntersecting){document.querySelectorAll('.toc a.on').forEach(function(a){a.classList.remove('on')});
var a=links[e.target.id];if(a)a.classList.add('on')}})},{rootMargin:'-80px 0px -70% 0px'});
document.querySelectorAll('.prose h2[id],.prose h3[id]').forEach(function(h){obs.observe(h)});
</script>`;
  writeFileSync(join(root, 'dist/posts', p.slug, 'index.html'), shell({
    title: p.title || p.slug, desc: p.summary || '', path: `/posts/${p.slug}/`, active: 'posts', body, extraScript: script}));
});

// ---- 文章列表页（分类筛选 + 搜索）----
const searchIndex = Object.fromEntries(posts.map(p => [p.slug,
  (p.title + ' ' + (p.summary || '') + ' ' + (p.category || '') + ' ' + p.plain).toLowerCase()]));
writeFileSync(join(root, 'dist/posts/index.html'), shell({
  title: '文章', desc: '投资认知、AI 与工具、行业观察、读书与人。只写框架和方法，不写具体标的。',
  path: '/posts/', active: 'posts',
  body: `<div class="hero"><span class="eyebrow">Archive · 文章归档</span>
    <h1>文章</h1>
    <p class="lead">投资认知、AI 与工具、行业观察、读书与人。只写框架和方法，不写具体标的。</p></div>
  <div class="tools">
    <div class="filters">
      <button class="on" data-f="all">全部<small>${posts.length}</small></button>
      ${CATS.map(c => `<button data-f="${c}">${c}<small>${catCount(c)}</small></button>`).join('')}
    </div>
    <label class="search"><input id="search" type="search" placeholder="搜索标题、摘要、正文…" aria-label="搜索文章"><kbd>/</kbd></label>
  </div>
  <div class="result-note" id="resultNote"></div>
  <div id="postList">${posts.map(postRow).join('')}</div>
  <div class="empty" id="empty" hidden><b>没有匹配的文章</b>换个关键词，或清除筛选再看。</div>`,
  extraScript: `<script>
var INDEX=${JSON.stringify(searchIndex)};
var cat='all',q='';
var rows=[].slice.call(document.querySelectorAll('.post-row'));
function apply(){var shown=0;
 rows.forEach(function(r){var ok=(cat==='all'||r.dataset.cat===cat)&&(!q||INDEX[r.dataset.slug].indexOf(q)>-1);
  r.style.display=ok?'':'none';if(ok)shown++});
 document.getElementById('empty').hidden=shown>0;
 document.getElementById('resultNote').textContent=(cat==='all'&&!q)?'':'显示 '+shown+' / ${posts.length} 篇';}
document.querySelectorAll('.filters button').forEach(function(b){b.onclick=function(){
 document.querySelectorAll('.filters button').forEach(function(x){x.classList.remove('on')});
 b.classList.add('on');cat=b.dataset.f;apply()}});
var input=document.getElementById('search');
input.addEventListener('input',function(){q=input.value.trim().toLowerCase();apply()});
var params=new URLSearchParams(location.search);
if(params.get('cat')){var b=document.querySelector('.filters button[data-f="'+params.get('cat')+'"]');if(b)b.click()}
if(params.get('focus')==='search')input.focus();
</script>`}));

// ---- 关于我 ----
mkdirSync(join(root, 'dist/about'), {recursive: true});
writeFileSync(join(root, 'dist/about/index.html'), shell({
  title: '关于我', desc: '伯明翰大学本科，牛津大学经济学。在上海一家小型多头基金做股票分析师，长期目标是自己做基金。',
  path: '/about/', active: 'about',
  body: `<div class="hero"><span class="eyebrow">About · 关于我</span>
    <h1>分析师，<br>以及未来的<em>基金经理</em>。</h1>
    <div class="prose" style="max-width:42em;margin-top:8px">${about.html}</div></div>
  <section>${secHead('01', 'Path', '经历')}
    ${timeline([
      {tag: '本科', title: '伯明翰大学', desc: '经济学本科。'},
      {tag: '研究生', title: '牛津大学', desc: '经济学。'},
      {tag: '现在', title: '上海 · 股票分析师', desc: '在一家小型多头基金覆盖海外市场，用 AI 系统放大研究产能。'},
      {tag: '长期', title: '自己做基金', desc: '这个网站，就是为那一天提前建的公开笔记本。'},
    ])}</section>
  <section>${secHead('02', 'Principles', '信条')}
    <div class="principles">${PRINCIPLES.map(([t, d], i) =>
      `<article><span class="no">0${i + 1}</span><h3>${t}</h3><p>${d}</p></article>`).join('')}</div></section>`}));

// ---- Now ----
mkdirSync(join(root, 'dist/now'), {recursive: true});
writeFileSync(join(root, 'dist/now/index.html'), shell({
  title: 'Now', desc: '我现在在做什么：工作、阅读与训练。',
  path: '/now/', active: 'now',
  body: `<div class="hero"><span class="eyebrow">Now · 现在</span>
    <h1>我现在在做什么</h1>
    <p class="lead">${esc(nowUpdated)}这一页只记录当前阶段的重点，过期即更新，不留存档。</p></div>
  <section style="padding-top:8px">${timeline(nowItems)}</section>`}));

// ---- 首页 ----
writeFileSync(join(root, 'dist/index.html'), shell({
  title: '首页', desc: 'Oliver Du 的公开笔记本：用 AI 和第一性原理放大投资认知。投资认知、AI 与工具、行业观察、读书与人。',
  path: '/', active: 'home',
  body: `<div class="hero">
    <span class="eyebrow">Oliver Du · Public Notebook · Est. 2026</span>
    <h1>用 AI 和第一性原理，<br>放大<em>投资认知</em>。</h1>
    <p class="lead">一个想自己做基金的年轻分析师的公开笔记本：记录我如何构建框架、验证判断、并让系统持续迭代。只写框架和方法，不写具体标的。</p>
    <div class="stats">
      <div><b>${posts.length}</b><span>文章 Articles</span></div>
      <div><b>${fmtWords(totalWords)}</b><span>累计写作 Words</span></div>
      <div><b>4</b><span>分类 Categories</span></div>
      <div><b>2026</b><span>始于 Since</span></div>
    </div></div>
  <section>${secHead('01', 'Latest', '最近文章', '<a class="more" href="/posts/">全部文章 →</a>')}
    ${posts.slice(0, 5).map(postRow).join('')}</section>
  <section>${secHead('02', 'Principles', '原则与框架', '<a class="more" href="/about/">关于我 →</a>')}
    <div class="principles">${PRINCIPLES.map(([t, d], i) =>
      `<article><span class="no">0${i + 1}</span><h3>${t}</h3><p>${d}</p></article>`).join('')}</div></section>
  <section>${secHead('03', 'Categories', '分类索引')}
    <div class="cat-index">${CATS.map(c => `<a href="/posts/?cat=${encodeURIComponent(c)}">
      <span class="cat-name">${c}</span><span class="cat-desc">${CAT_DESC[c]}</span>
      <span class="cat-count">${catCount(c)} 篇 →</span></a>`).join('')}</div></section>
  <section>${secHead('04', 'Now', '现在', '<a class="more" href="/now/">Now 页 →</a>')}
    ${timeline(nowItems.slice(0, 3))}</section>`}));

// ---- 404 / RSS / Sitemap ----
writeFileSync(join(root, 'dist/404.html'), shell({
  title: '页面不存在', desc: '这个页面不存在。', path: '/404.html', active: '',
  body: `<div class="hero" style="padding-bottom:40px"><span class="eyebrow">404 · Not Found</span>
    <h1>这一页不存在。</h1>
    <p class="lead">也许链接过期了，或者文章还没写出来——后者的概率更高。</p>
    <p style="margin-top:36px"><a class="more" href="/posts/" style="font-size:14px">去看全部文章 →</a></p></div>`}));
const xmlEsc = s => esc(s).replace(/"/g, '&quot;');
writeFileSync(join(root, 'dist/feed.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>Oliver Du · 公开笔记本</title><link>${SITE}/</link>
<description>投资认知、AI 与工具、行业观察、读书与人。只写框架和方法，不写具体标的。</description>
<language>zh-CN</language>
${posts.map(p => `<item><title>${xmlEsc(p.title || p.slug)}</title>
<link>${SITE}/posts/${p.slug}/</link><guid>${SITE}/posts/${p.slug}/</guid>
<pubDate>${new Date((p.date || '2026-01-01') + 'T09:00:00+08:00').toUTCString()}</pubDate>
<category>${xmlEsc(p.category || '')}</category>
<description>${xmlEsc(p.summary || '')}</description></item>`).join('\n')}
</channel></rss>`);
writeFileSync(join(root, 'dist/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', '/posts/', '/about/', '/now/', ...posts.map(p => `/posts/${p.slug}/`)]
  .map(u => `<url><loc>${SITE}${u}</loc></url>`).join('\n')}
</urlset>`);
console.log('built', posts.length, 'posts,', fmtWords(totalWords));
