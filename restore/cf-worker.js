// 脚本猫榜 Cloudflare Worker —— 静态页 + 搜索中转桥
// 部署：dash.cloudflare.com → Workers & Pages → Create Worker → 粘贴本文件 → Deploy
// 加固：Workers 设置里加变量 ALLOW_KEY=随机串；/proxy 需带 ?k=串（可选）
const ALLOW=["greasyfork.icu","greasyfork.org.cn","greasyfork.org","update.greasyfork.org","scriptcat.org","userscript.zone","search.userscript.zone","openuserjs.org","sleazyfork.org","update.sleazyfork.org","api.github.com","github.com","api.allorigins.win","api.codetabs.com","cdn.jsdelivr.net","raw.githubusercontent.com"];
const PAGE=`<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>脚本猫榜 · ScriptHub</title>
<style>
:root{--bg:#0f1216;--card:#171c23;--card2:#1d232c;--line:#2a323d;--tx:#dfe6ee;--tx2:#8b98a9;--acc:#4da3ff;--good:#38c172;--warn:#e6a23c;--bad:#f56c6c;--violet:#9a6bff}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--tx);font:15px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans SC",sans-serif}
.wrap{max-width:900px;margin:0 auto;padding:12px 12px 60px}
header.top{position:sticky;top:0;z-index:9;background:linear-gradient(var(--bg) 85%,transparent);padding:8px 0 6px}
.brand{display:flex;align-items:center;gap:8px;font-size:18px;font-weight:700;margin:2px 2px 8px}
.brand .logo{width:26px;height:26px;border-radius:7px;background:linear-gradient(135deg,var(--acc),var(--violet));display:inline-flex;align-items:center;justify-content:center;font-size:15px}
.tabs{display:flex;gap:6px;flex-wrap:wrap}
button.tab{margin:0;padding:7px 14px;font-family:inherit;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--tx2);cursor:pointer;font-size:14px}
button.tab.on{border-color:var(--acc);color:var(--acc);background:#12202e}
.searchbar{display:none;gap:8px;margin-top:9px}
.searchbar.show{display:flex}
#q{flex:1;min-width:0;background:var(--card);border:1px solid var(--line);color:var(--tx);border-radius:10px;padding:10px 12px;font-size:15px;outline:none}
#q:focus{border-color:var(--acc)}
button{background:var(--card2);border:1px solid var(--line);color:var(--tx);border-radius:10px;padding:9px 13px;font-size:14px;cursor:pointer}
button.primary{background:var(--acc);border-color:var(--acc);color:#06121f;font-weight:600}
button:active{transform:scale(.97)}
.opts{display:none;gap:12px;flex-wrap:wrap;margin:9px 2px 2px;color:var(--tx2);font-size:13.5px;align-items:center}
.opts.show{display:flex}
.opts label{display:inline-flex;gap:5px;align-items:center;cursor:pointer}
.catbar{display:flex;gap:7px;flex-wrap:wrap;margin:11px 2px 3px}
.cat{font-size:12.5px;padding:3px 11px;border-radius:999px;border:1px solid var(--line);color:var(--tx2);cursor:pointer;background:var(--card)}
.cat.on{border-color:var(--violet);color:var(--violet)}
.grid{display:grid;grid-template-columns:1fr;gap:9px;margin-top:9px}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:11px 12px;display:flex;gap:11px}
.card img.ico{width:40px;height:40px;border-radius:9px;background:var(--card2);object-fit:contain;flex:none}
.card .ph{width:40px;height:40px;border-radius:9px;background:var(--card2);flex:none;display:flex;align-items:center;justify-content:center;color:var(--tx2);font-size:18px}
.card .bd{min-width:0;flex:1}
.card a.n{color:var(--tx);font-weight:600;text-decoration:none;font-size:15px;word-break:break-all}
.card a.n:hover{color:var(--acc)}
.card .d{color:var(--tx2);font-size:13px;margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.card .m{margin-top:6px;font-size:12px;color:var(--tx2);display:flex;gap:9px;flex-wrap:wrap;align-items:center}
.card .m span{white-space:nowrap}
.tag{font-size:11px;padding:1px 8px;border-radius:999px;background:#20242e;border:1px solid var(--line);color:var(--violet)}
.tag.new{color:var(--good);border-color:#1f4a32}
.dl{margin-left:auto;text-decoration:none;font-size:12.5px;padding:4px 12px;border-radius:8px;background:#12202e;border:1px solid var(--acc);color:var(--acc);white-space:nowrap}
.dl:hover{background:var(--acc);color:#06121f}
.badge{font-size:11px;padding:1px 8px;border-radius:999px;background:var(--card2);border:1px solid var(--line)}
.badge.ok{color:var(--good);border-color:#1f4a32}.badge.err{color:var(--bad);border-color:#5a2626}.badge.load{color:var(--warn)}
.pager{display:flex;gap:8px;justify-content:center;align-items:center;margin:14px 2px;color:var(--tx2);font-size:13.5px}
.pager button:disabled{opacity:.35;cursor:default}
.msg{color:var(--tx2);font-size:13px;margin:6px 2px;padding:9px 11px;background:var(--card);border:1px dashed var(--line);border-radius:10px}
.msg.err{border-style:solid;border-color:#5a2626;color:#f2a6a6}
.spin{width:14px;height:14px;border:2px solid var(--line);border-top-color:var(--acc);border-radius:50%;display:inline-block;animation:r 1s linear infinite;vertical-align:-2px}
@keyframes r{to{transform:rotate(360deg)}}
.sec-h{display:flex;align-items:center;gap:8px;margin:14px 2px 2px;font-size:14px;color:var(--tx2)}
.sec-h b{color:var(--tx);font-size:15px}.sec-h .sp{flex:1}
.sec-h a{color:var(--acc);text-decoration:none;font-size:13px}
#proxyBox{display:none;margin:8px 2px}
#proxy{width:100%;background:var(--card);border:1px solid var(--line);color:var(--tx);border-radius:8px;padding:8px 10px;font-size:13px}
footer{margin-top:26px;color:#59667a;font-size:12px;text-align:center}
@media(min-width:720px){.wrap{max-width:1120px}.grid{grid-template-columns:1fr 1fr}.card .d{-webkit-line-clamp:3}}
</style>
</head>
<body>
<div class="wrap">
  <header class="top">
    <div class="brand"><span class="logo">🐱</span>脚本猫榜 <span style="font-size:12px;color:var(--tx2);font-weight:400">聚合 · 榜单 · 直装</span>
      <span style="flex:1"></span><button id="gear" style="padding:5px 10px">⚙️</button></div>
    <div class="tabs" id="tabs">
      <button class="tab on" data-tab="search">🔍 搜索</button>
      <button class="tab" data-tab="hot">🔥 今日榜</button>
      <button class="tab" data-tab="top">⬇️ 下载总榜</button>
      <button class="tab" data-tab="new">🆕 最新上架</button>
    </div>
    <div class="searchbar show" id="sbar">
      <input id="q" type="search" placeholder="关键词，如：去广告、baidu、学习通" autocomplete="off">
      <button class="primary" id="go">搜索</button>
    </div>
    <div class="opts show" id="srcBox">
      <label><input type="checkbox" data-src="gcn" checked>镜像GF</label>
      <label><input type="checkbox" data-src="gh" checked>GitHub</label>
      <label><input type="checkbox" data-src="cat">ScriptCat(线不穩)</label>
      <label><input type="checkbox" data-src="uz">Zone(需代理)</label>
      <label><input type="checkbox" data-src="gf">GF官方(需代理)</label>
    </div>
  </header>
  <div id="proxyBox"><input id="proxy" placeholder="中转模板可选：https://xxx.workers.dev/?key=..&url={url}　本地服务版自动用内置桥"></div>

  <div class="catbar" id="catbar"></div>
  <div id="view"></div>
  <div class="pager" id="pager" style="display:none">
    <button id="pgPrev">‹ 上一页</button><span id="pgTxt"></span><button id="pgNext">下一页 ›</button>
  </div>
  <div id="results"></div>
  <footer>数据源 GreasyFork 国内镜像(greasyfork.icu)等 · 镜像为社区临时站，装前审源码 · GF#编号可回官方站核对</footer>
</div>

<script>
"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const MIRROR="https://greasyfork.icu";
const PAGE=20;

/* ---------- 网络：直连→本地桥→自定义→公共代理 ---------- */
async function tryFetch(url,timeoutMs=15000){
  const doFetch=async(u,to)=>{const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),to||timeoutMs);
    try{const r=await fetch(u,{signal:ctl.signal,headers:{Accept:"*/*"}});if(!r.ok)throw new Error("HTTP "+r.status);return await r.text()}finally{clearTimeout(t)}};
  const chain=[];const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  for(let i=0;i<2;i++){try{return{text:await doFetch(url),via:false}}catch(e){chain.push("直连"+(i+1)+": "+e.message);await sleep(400)}}
  const custom=(localStorage.getItem("ss_proxy")||"").trim();
  const bridge=location.protocol.startsWith("http")?[u=>location.origin+"/proxy?url="+encodeURIComponent(u)]:[];
  const list=[...bridge,...(custom?[u=>custom.replace("{url}",encodeURIComponent(u))]:[])];
  const pubs=localStorage.getItem("ss_autoproxy")==="0"?[]:[
    u=>\`https://api.allorigins.win/raw?url=\${encodeURIComponent(u)}\`,
    u=>\`https://api.codetabs.com/v1/proxy?quest=\${encodeURIComponent(u)}\`];
  for(const mk of [...list,...pubs]){
    try{return{text:await doFetch(mk(url),18000),via:true}}catch(e){chain.push("代理: "+e.message)}
  }
  throw new Error(new URL(url).host+" → "+chain.slice(-4).join("; "));
}

/* ---------- 自动分类 ---------- */
const CATS=[
 ["学习考试",/学习通|作业|考试|网课|知到|智慧树|超星|题库|答题|educat|exam|duolingo|签到|课程/i],
 ["去广告",/广告|屏蔽|去.*弹|ad.?block|anti.?ad|block|sponsor|推广|弹窗|redirect/i],
 ["百度系",/baidu|百度|贴吧|文库|知道|百科|网盘|pan\\.baidu|yun\\.baidu/i],
 ["视频动漫",/bilibili|b站|youtube|youku|优酷|爱奇艺|弹幕|动漫|comic|manga|漫画|video/i],
 ["网盘资源",/网盘|迅雷|quark|夸克|pikpak|115|webber|磁力|种子|资源搜/i],
 ["AI助手",/gpt|chatgpt|claude|gemini|大模型|ai写|aigc|deepseek|豆包/i],
 ["社媒论坛",/微博|weibo|twitter|x\\.com|instagram|小红书|知乎|zhihu|telegram|facebook|reddit|贴吧论坛/i],
 ["电商购物",/京东|淘宝|天猫|拼多多|taobao|jd\\.com|amazon|秒杀|比价|购物车|优惠券/i],
 ["阅读书旗",/小说|阅读|书旗|微信读书|kindle|wattpad|番茄/i],
];
function classify(r){const s=(r.name||"")+" "+(r.desc||"");for(const[n,rx]of CATS)if(rx.test(s))return n;return "实用工具";}

/* ---------- 卡片与分页渲染 ---------- */
const state={tab:"search",cat:"全部",page:1,rank:{},search:{}};
function fmtNum(n){if(n===null||n===undefined||isNaN(n))return"";return n>=10000?(n/10000).toFixed(1)+"万":String(n)}
function cardHtml(r){
  const cat=classify(r);
  const meta=[r.ver&&\`<span>v\${esc(r.ver)}</span>\`,fmtNum(r.installs)&&\`<span>⬇ \${fmtNum(r.installs)}</span>\`,
    r.rating&&\`<span>\${esc(r.rating)}</span>\`,r.date&&\`<span>\${esc(r.date)}</span>\`,
    r.author&&\`<span>👤 \${esc(r.author)}</span>\`].filter(Boolean).join("");
  const dl=r.dl?\`<a class="dl" href="\${esc(r.dl)}" target="_blank" rel="noopener">⬇ 下载</a>\`:"";
  return \`<div class="card"><img class="ico" src="\${esc(r.icon||"")}" onerror="this.outerHTML='<div class=&quot;ph&quot;>📜</div>'">
   <div class="bd"><a class="n" href="\${esc(r.url)}" target="_blank" rel="noopener">\${esc(r.name)}</a>
   <div class="d">\${esc(r.desc)}</div>
   <div class="m"><span class="tag">\${cat}</span>\${r.fresh?'<span class="tag new">今日</span>':""}<span style="color:#59667a">\${esc(r.src||"")}</span>\${meta}\${dl}</div></div></div>\`;
}
function renderGrid(list){
  const v=$("#view");
  const cat=state.cat;
  const items=cat==="全部"?list:list.filter(r=>classify(r)===cat);
  const pages=Math.max(1,Math.ceil(items.length/PAGE));
  state.page=Math.min(state.page,pages);
  const slice=items.slice((state.page-1)*PAGE,state.page*PAGE);
  v.innerHTML=slice.length?\`<div class="grid">\${slice.map(cardHtml).join("")}</div>\`:\`<div class="msg">本页没有「\${esc(cat)}」分类的结果</div>\`;
  const pg=$("#pager");
  if(items.length>PAGE){pg.style.display="flex";$("#pgTxt").textContent=\`\${state.page} / \${pages} 页 · 共 \${items.length} 条\`;
    $("#pgPrev").disabled=state.page<=1;$("#pgNext").disabled=state.page>=pages;}
  else{pg.style.display=items.length?"flex":"none";if(items.length)$("#pgTxt").textContent=\`共 \${items.length} 条\`;$("#pgPrev").disabled=true;$("#pgNext").disabled=true;}
  buildCatbar(list);
}
function buildCatbar(list){
  const counts={};list.forEach(r=>{const c=classify(r);counts[c]=(counts[c]||0)+1});
  const order=["全部",...CATS.map(x=>x[0]),"实用工具"].filter((v,i,a)=>a.indexOf(v)===i&&(v==="全部"||counts[v]));
  $("#catbar").innerHTML=order.map(c=>\`<button class="cat \${state.cat===c?"on":""}" data-cat="\${c}">\${c}\${c!=="全部"?" "+counts[c]:""}</button>\`).join("");
}

/* ---------- 镜像解析 ---------- */
function parseMirrorRows(t,src){
  const doc=new DOMParser().parseFromString(t,"text/html");
  const today=new Date().toISOString().slice(0,10);
  return [...doc.querySelectorAll("article.script-row")].map(c=>{
    const a=c.querySelector("a.script-title")||c.querySelector("h2 a");if(!a)return null;
    const href=a.getAttribute("href")||"";
    const key=(href.match(/key=([\\w%.\\-\\[\\]一-龥]+)/)||[])[1]||"";
    const id=key.split("-")[0]||"";
    const desc=(c.querySelector(".script-description")||{}).textContent||"";
    const meta=[...c.querySelectorAll(".meta-line span")].map(s=>s.textContent.trim());
    const inst=(meta.find(x=>x.includes("总安装"))||"").replace(/[^\\d]/g,"");
    const ver=(meta.find(x=>x.startsWith("版本"))||"").replace(/^版本\\s*/,"");
    const dt=(meta.find(x=>x.includes("更新 "))||"").match(/(\\d{4}-\\d{2}-\\d{2})/);
    return {name:a.textContent.trim(),desc:desc.trim(),src,url:MIRROR+href,
      dl:id?\`\${MIRROR}/scripts/\${id}/\${encodeURIComponent(key)}.user.js\`:"",
      icon:"",ver,installs:Number(inst)||null,author:id?"GF#"+id:"",
      date:dt?dt[1]:"",fresh:!!dt&&dt[1]===today};
  }).filter(x=>x.name);
}
async function loadRank(kind){
  const v=$("#view");state.page=1;
  if(!state.rank[kind]){
    v.innerHTML=\`<div class="msg"><span class="spin"></span> 加载榜单中…（镜像偶尔限流，稍等）</div>\`;
    $("#catbar").innerHTML="";
    const qs={hot:"sort=daily_installs",top:"sort=total_installs",new:"sort=created"}[kind];
    try{const {text}=await tryFetch(\`\${MIRROR}/zh-hans/scripts?q=&\${qs}\`);
      const items=parseMirrorRows(text,{hot:"今日榜",top:"下载总榜",new:"最新上架"}[kind]);
      if(!items.length)throw new Error("解析 0 条，镜像可能改版");
      if(kind==="hot"||kind==="top")items.forEach(x=>x.fresh=false);
      state.rank[kind]=items;
    }catch(e){v.innerHTML=\`<div class="msg err">榜单加载失败：\${esc(e.message)}<br>镜像站有每日流量墙（429/1027），错峰或稍后重试；也可挂代理用搜索页的「GF官方」源。</div>\`;
      $("#pager").style.display="none";return;}
  }
  renderGrid(state.rank[kind]);
}

/* ---------- 搜索（原多源逻辑，加分页/分类/下载） ---------- */
const SOURCES={
  gcn:{name:"镜像GF",site:q=>\`\${MIRROR}/zh-hans/scripts?q=\${encodeURIComponent(q)}\`,
    api:(q)=>\`\${MIRROR}/zh-hans/scripts?q=\${encodeURIComponent(q)}\`,
    parse:t=>parseMirrorRows(t,"镜像GF")},
  gh:{name:"GitHub",site:q=>\`https://github.com/search?q=\${encodeURIComponent(q+" userscript")}&type=repositories\`,
    api:q=>\`https://api.github.com/search/repositories?q=\${encodeURIComponent(q+" userscript")}&per_page=20\`,
    parse:t=>{const j=JSON.parse(t);return (j.items||[]).map(it=>({name:it.full_name,desc:it.description||"",src:"GitHub",
      icon:(it.owner||{}).avatar_url||"",url:it.html_url,dl:"",ver:"",installs:null,author:(it.owner||{}).login||"",
      rating:it.stargazers_count?"⭐ "+it.stargazers_count:""}))}},
  cat:{name:"ScriptCat",site:q=>\`https://scriptcat.org/search?keyword=\${encodeURIComponent(q)}\`,
    api:(q)=>\`https://scriptcat.org/api/v1/script/open-search?keyword=\${encodeURIComponent(q)}&pageNum=1&pageSize=20&sort=\`,
    parse:t=>{const j=JSON.parse(t);const a=(j.data&&(j.data.list||j.data.records))||j.list||(Array.isArray(j.data)?j.data:[]);
      return a.map(it=>{const s=(it&&it.script)||it||{};const id=s.id||s.scriptId||"";
      return {name:s.name||"未命名",desc:s.intro||s.description||"",src:"ScriptCat",icon:s.iconUrl||"",
        url:id?\`https://scriptcat.org/script-show-page/\${id}\`:"https://scriptcat.org/",
        dl:id?"https://scriptcat.org/api/v1/script/download?filetype=user.js&id="+id:"",
        ver:s.version?"v"+s.version:"",installs:s.downloads||s.views||null,author:s.namespace||"",
        rating:s.averageScore?"★ "+Number(s.averageScore).toFixed(1):""}})}},
  uz:{name:"Zone",site:q=>\`https://userscript.zone/search?q=\${encodeURIComponent(q)}\`,
    api:q=>\`https://search.userscript.zone/search?format=json&q=\${encodeURIComponent(q)}&categories[]=userscripts\`,
    parse:t=>{const j=JSON.parse(t);return (j.items||j.results||[]).map(it=>({name:it.title,desc:it.content||"",src:"Zone",
      icon:it.img||"",url:it.url,dl:"",ver:"",installs:null,author:(it.namespace||"").replace(/^https?:\\/\\//,""),rating:""}))}},
  gf:{name:"GF官方",site:q=>\`https://greasyfork.org/zh-CN/scripts?q=\${encodeURIComponent(q)}\`,
    api:q=>\`https://greasyfork.org/zh-CN/scripts?q=\${encodeURIComponent(q)}\`,
    parse:t=>{const doc=new DOMParser().parseFromString(t,"text/html");
      let cs=doc.querySelectorAll("section.script-card");if(!cs.length)cs=doc.querySelectorAll(".data-list > li");
      return [...cs].map(c=>{const a=c.querySelector("h2 a")||c.querySelector("a[href*='/scripts/']");if(!a)return null;
      const href=a.getAttribute("href")||"";const m=href.match(/scripts\\/(\\d+)/);const id=m?m[1]:"";
      const slug=(a.textContent||"").trim();
      return {name:slug,desc:(c.querySelector(".description")||{}).textContent?.trim()||"",src:"GF官方",icon:"",url:"https://greasyfork.org"+href,
        dl:id?\`https://update.greasyfork.org/scripts/\${id}/\${encodeURIComponent(slug)}.user.js\`:"",
        ver:"",installs:null,author:id?"GF#"+id:"",rating:""}}).filter(Boolean)}},
};
const sState={};
async function searchAll(){
  const q=$("#q").value.trim();if(!q){$("#q").focus();return}
  localStorage.setItem("ss_q",q);
  $("#results").innerHTML="";$("#view").innerHTML="";$("#pager").style.display="none";$("#catbar").innerHTML="";
  const keys=$$("#srcBox input[data-src]").filter(i=>i.checked).map(i=>i.dataset.src);
  if(!keys.length){$("#results").innerHTML=\`<div class="msg">先勾选至少一个数据源</div>\`;return}
  $("#results").insertAdjacentHTML("beforeend",keys.map(k=>\`<div class="sec"><div class="sec-h"><b>\${SOURCES[k].name}</b>
    <span class="badge" id="badge-\${k}">搜索中</span><span class="sp"></span>
    <a href="\${esc(SOURCES[k].site(q))}" target="_blank" rel="noopener">站点全部 ›</a></div>
    <div class="grid" id="list-\${k}"></div><div class="pager" id="pg-\${k}"></div></div>\`).join(""));
  keys.forEach(k=>searchOne(k,q));
}
async function searchOne(key,q){
  const st=sState[key]={items:[],page:1};
  try{
    const {text,via}=await tryFetch(SOURCES[key].api(q,1));
    const items=(SOURCES[key].parse(text)||[]).filter(x=>x.name&&x.url);
    items.forEach(x=>x.src=x.src||SOURCES[key].name);
    st.items=items;
    const b=$("#badge-"+key);b.className="badge ok";b.textContent=\`\${items.length} 条\${via?" · 经桥":""}\`;
    renderSection(key);
  }catch(e){const b=$("#badge-"+key);b.className="badge err";b.textContent="失败";
    $("#list-"+key).outerHTML=\`<div class="msg err" id="list-\${key}">抓取失败：\${esc(e.message)}</div>\`}
}
function renderSection(key){
  const st=sState[key];if(!st||!st.items.length){$("#pg-"+key).innerHTML="";return}
  const pages=Math.max(1,Math.ceil(st.items.length/PAGE));st.page=Math.min(st.page,pages);
  $("#list-"+key).innerHTML=st.items.slice((st.page-1)*PAGE,st.page*PAGE).map(cardHtml).join("");
  $("#pg-"+key).innerHTML=pages>1?[1..pages].map(p=>\`<button data-pg="\${key}:\${p}" class="\${p===st.page?"primary":""}">\${p}</button>\`).join(" "):"";
}
document.addEventListener("click",e=>{
  const pg=e.target.closest("[data-pg]");
  if(pg){const[k,p]=pg.dataset.pg.split(":");sState[k].page=+p;renderSection(k);return}
  const cat=e.target.closest("[data-cat]");
  if(cat){state.cat=cat.dataset.cat;state.page=1;
    if(state.tab==="search"){ /* 搜索页分类仅视觉 */ $$(".cat").forEach(c=>c.classList.toggle("on",c.dataset.cat===state.cat)); }
    else if(state.rank[state.tab])renderGrid(state.rank[state.tab]);return}
  const tab=e.target.closest("[data-tab]");
  if(tab&&tab.classList.contains("tab")){switchTab(tab.dataset.tab)}
});
function switchTab(t){
  state.tab=t;state.page=1;
  $$(".tab").forEach(x=>x.classList.toggle("on",x.dataset.tab===t));
  const isS=t==="search";
  $("#sbar").classList.toggle("show",isS);$("#srcBox").classList.toggle("show",isS);
  $("#results").style.display=isS?"":"none";
  if(isS){$("#view").innerHTML="";$("#pager").style.display="none";$("#catbar").innerHTML="";}
  else{$("#results").innerHTML="";loadRank(t)}
}

/* ---------- 事件 ---------- */
$("#go").onclick=searchAll;
$("#q").addEventListener("keydown",e=>{if(e.key==="Enter")searchAll()});
$("#gear").onclick=()=>{const b=$("#proxyBox");b.style.display=b.style.display==="none"?"":"none"};
$("#proxy").addEventListener("change",()=>localStorage.setItem("ss_proxy",$("#proxy").value.trim()));
$("#pgPrev").onclick=()=>{state.page--;renderGrid(state.rank[state.tab]||[])};
$("#pgNext").onclick=()=>{state.page++;renderGrid(state.rank[state.tab]||[])};
$("#q").value=localStorage.getItem("ss_q")||"";
$("#proxy").value=localStorage.getItem("ss_proxy")||"";
</script>
</body>
</html>
`;
export default {
  async fetch(req,env){
    const u=new URL(req.url);
    if(u.pathname==="/"||u.pathname==="/index.html"||u.pathname==="/script-search.html"){
      return new Response(PAGE,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}});
    }
    if(u.pathname==="/proxy"){
      if(env.ALLOW_KEY&&u.searchParams.get("k")!==env.ALLOW_KEY)return new Response("denied",{status:403});
      const t=u.searchParams.get("url")||"";let host=null;
      try{host=new URL(t).hostname}catch{}
      if(!host)return new Response("bad url",{status:400});
      if(!ALLOW.some(a=>host===a||host.endsWith("."+a)))return new Response("host denied",{status:403});
      try{
        const r=await fetch(t,{headers:{"User-Agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0","Accept":"*/*"},redirect:"follow"});
        return new Response(r.body,{status:r.status,headers:{"Content-Type":r.headers.get("content-type")||"text/plain; charset=utf-8","Access-Control-Allow-Origin":"*","Cache-Control":"no-store"}});
      }catch(e){return Response.json({error:String((e&&e.message)||e)},{status:502})}
    }
    return new Response("not found",{status:404});
  }
};
