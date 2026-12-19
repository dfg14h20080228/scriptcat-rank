import fs from "node:fs";
import path from "node:path";
import { pinyin } from "pinyin-pro";
const pyOf = s => { try { return pinyin(String(s || ""), { pattern: "first", toneType: "none", type: "array" }).join("").toLowerCase(); } catch (e) { return ""; } };

const M = "https://greasyfork.icu/zh-hans/scripts?q=&sort=";
const UA = { "User-Agent": "Mozilla/5.0 Chrome/120.0" };
const OUT = "/sdcard/Download/DSH-Go";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

async function get(u, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(25000) });
      if (r.status === 429 || r.status === 1027) { log("限流", r.status, "等待15s"); await sleep(15000); continue; }
      if (!r.ok) throw new Error("HTTP " + r.status);
      return await r.text();
    } catch (e) {
      if (i === tries - 1) throw e;
      await sleep(1200);
    }
  }
}

const CATS = [
  ["学习考试", /学习通|作业|考试|网课|知到|智慧树|超星|题库|答题|educat|exam|duolingo|签到|课程/i],
  ["去广告", /广告|屏蔽|去.*弹|ad.?block|anti.?ad|block|sponsor|推广|弹窗|redirect/i],
  ["百度系", /baidu|百度|贴吧|文库|知道|百科|网盘|pan\.baidu|yun\.baidu/i],
  ["视频动漫", /bilibili|b站|youtube|youku|优酷|爱奇艺|弹幕|动漫|comic|manga|漫画|video/i],
  ["网盘资源", /网盘|迅雷|quark|夸克|pikpak|115|webber|磁力|种子|资源搜/i],
  ["AI助手", /gpt|chatgpt|claude|gemini|大模型|ai写|aigc|deepseek|豆包/i],
  ["社媒论坛", /微博|weibo|twitter|x\.com|instagram|小红书|知乎|zhihu|telegram|facebook|reddit|贴吧论坛/i],
  ["电商购物", /京东|淘宝|天猫|拼多多|taobao|jd\.com|amazon|秒杀|比价|购物车|优惠券/i],
  ["阅读书旗", /小说|阅读|书旗|微信读书|kindle|wattpad|番茄/i],
];
const classify = t => { for (const [n, rx] of CATS) if (rx.test(t)) return n; return "实用工具"; };

function parseRows(html) {
  const items = [];
  const re = /<article class="script-row">([\s\S]*?)<\/article>/g;
  let m;
  while ((m = re.exec(html))) {
    const c = m[1];
    const title = c.match(/a class="script-title" href="([^"]+)">([\s\S]*?)<\/a>/);
    if (!title) continue;
    const href = title[1];
    const name = title[2].replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;/g, "'").trim();
    const key = href.match(/key=([\w%.\-]+)/)?.[1] || "";
    const id = (key.match(/^(\d+)/) || [])[1] || "";
    const desc = (c.match(/<p class="script-description">([\s\S]*?)<\/p>/) || [])[1] || "";
    const clean = s => s.replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&amp;/g, "&").trim();
    const metaSpans = [...c.matchAll(/<span>([\s\S]*?)<\/span>/g)].map(x => clean(x[1]));
    const inst = Number((metaSpans.find(x => x.includes("总安装")) || "0").replace(/[^\d]/g, "")) || null;
    const ver = (metaSpans.find(x => x.startsWith("版本")) || "").replace(/^版本\s*/, "");
    const dt = (metaSpans.find(x => /\d{4}-\d{2}-\d{2}/.test(x)) || "").match(/(\d{4}-\d{2}-\d{2})/);
    const today = new Date().toISOString().slice(0, 10);
    items.push({
      name, desc: clean(desc).slice(0, 300), id,
      url: "https://greasyfork.icu" + href,
      dl: id ? `https://greasyfork.icu/scripts/${id}/${key}.user.js` : "",
      ver, installs: inst, date: dt ? dt[1] : "",
      cat: classify(name + " " + desc),
      fresh: dt ? dt[1] === today : false,
    });
  }
  return items;
}

const byId = new Map();
const add = it => { if (it.id && !byId.has(it.id)) byId.set(it.id, it); };

async function rank(kind, pages) {
  const out = [];
  for (let p = 1; p <= pages; p++) {
    try {
      const rows = parseRows(await get(`${M}${kind}&page=${p}`));
      const seen = new Set(out.map(x => x.id));
      rows.forEach(r => { if (!seen.has(r.id)) { out.push(r); add(r); } });
      log(kind, "page", p, "累计", out.length);
    } catch (e) { log(kind, "page", p, "失败", e.message, "停止"); break; }
    await sleep(1800);
  }
  return out;
}

log("开始生成…");
const TODAY8 = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const TODAYU = new Date().toISOString().slice(0, 10);
const isToday = d => d === TODAY8 || d === TODAYU;

// 今日列表：只收日期为今天的，没有就是空（不用旧的凑数）
async function todayRank(kind, maxPages = 6) {
  const out = [];
  for (let p = 1; p <= maxPages; p++) {
    try {
      const rows = parseRows(await get(`${M}${kind}&page=${p}`));
      let fresh = 0;
      for (const r of rows) {
        if (isToday(r.date) && !out.find(x => x.id === r.id)) { out.push(r); add(r); fresh++; }
      }
      log(kind, "page", p, "今日:", fresh, "累计:", out.length);
      if (fresh === 0) break;   // 已排到旧日期，后面不可能有今日的
    } catch (e) { log(kind, "page", p, "失败", e.message, "停止"); break; }
    await sleep(1800);
  }
  return out;
}

const hot = await rank("daily_installs", 1);
const top = await rank("total_installs", 20);
const todayNew = await todayRank("created");
const neu = await rank("created", 10);   // 最近上架（仅用于充实离线索引，不进今日榜）
const todayUpd = await todayRank("updated");

/* ================= OpenUserJS（openuserjs.org）今日更新 + 充实索引 ================= */
const OUI_MON = { Jan:1, Feb:2, Mar:3, Apr:4, May:5, Jun:6, Jul:7, Aug:8, Sep:9, Oct:10, Nov:11, Dec:12 };
function ouiDate(txt, now) {
  const s = (txt || "").replace(/<[^>]+>/g, " ").trim();
  const pad = n => String(n).padStart(2, "0");
  const local = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  if (/just now/i.test(s)) return local(now);
  let m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[1] + "-" + pad(+m[2]) + "-" + pad(+m[3]);
  m = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (m) return (+m[3] < 100 ? 2000 + +m[3] : +m[3]) + "-" + pad(+m[1]) + "-" + pad(+m[2]);
  m = s.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?\s*,?\s+(\d{4})/);
  if (m) return m[3] + "-" + pad(OUI_MON[m[1].slice(0, 3)]) + "-" + pad(+m[2]);
  m = s.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s*(\d{4}|\d{1,2})/);
  if (m) {
    const mon = OUI_MON[m[1].slice(0, 3)];
    if (/^\d{4}$/.test(m[2])) return m[2] + "-" + pad(mon) + "-01";
    const d = +m[2];
    let y = now.getFullYear();
    if (now.getMonth() + 1 < mon || (now.getMonth() + 1 === mon && now.getDate() < d)) y--;
    return y + "-" + pad(mon) + "-" + pad(d);
  }
  m = s.match(/(\d+)\s*(minute|hour|day|week|month|year)s?\s*ago/i);
  if (m) {
    const n = +m[1];
    const d = new Date(now);
    const u = m[2].toLowerCase();
    if (u.startsWith("min")) d.setMinutes(d.getMinutes() - n);
    else if (u === "hour") d.setHours(d.getHours() - n);
    else if (u === "day") d.setDate(d.getDate() - n);
    else if (u === "week") d.setDate(d.getDate() - n * 7);
    else if (u === "month") d.setMonth(d.getMonth() - n);
    else d.setFullYear(d.getFullYear() - n);
    return local(d);
  }
  return "";
}
function ouiFetch(u, tries = 3) {
  return (async () => {
    for (let i = 0; i < tries; i++) {
      try {
        const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(30000) });
        if (r.status === 429 || r.status === 503) { log("oui 限流", r.status, "等20s"); await sleep(20000); continue; }
        if (!r.ok) throw new Error("HTTP " + r.status);
        const t = await r.text();
        if (/We are very busy|<title>404/i.test(t)) throw new Error("OUI 繁忙/404 页");
        return t;
      } catch (e) {
        if (i === tries - 1) throw e;
        await sleep(8000);
      }
    }
  })();
}
function parseOui(t) {
  const items = []; const seen = new Set();
  const strip = s => (s || "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
  const now = new Date();
  const reA = /<a[^>]+href="(\/scripts\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
  let m;
  while ((m = reA.exec(t))) {
    const um = m[1].match(/^\/scripts\/([^/]+)\/(.+)$/);
    if (!um) continue;
    const user = um[1];
    let script = um[2];
    try { script = decodeURIComponent(script); } catch (e) {}
    const url = "https://openuserjs.org" + m[1];
    if (seen.has(url)) continue;
    seen.add(url);
    const name = strip(m[2]);
    const trStart = t.lastIndexOf("<tr", m.index);
    const trEnd = t.indexOf("</tr>", m.index);
    const row = (trStart >= 0 && trEnd > m.index) ? t.slice(trStart, trEnd + 5) : t.slice(Math.max(0, m.index - 100), m.index + 900);
    const after = t.slice(m.index + m[0].length, m.index + m[0].length + 300);
    const ver = (after.match(/v?(\d+(?:\.\d+)+)/) || [])[1] || "";
    const author = strip((row.match(/href="\/users\/([^"/]+)"/) || [])[1] || "");
    const tds = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)];
    const rawTds = tds.map(x => x[1]);
    const cells = rawTds.map(strip);
    const num = v => { const x = (v || "").match(/\d+/); return x ? Number(x[0]) : null; };
    let installs = null, rating = null, date = "";
    if (rawTds.length >= 4) {
      installs = num(cells[1]); rating = num(cells[2]);
      const tm = rawTds[3].match(/datetime="(\d{4}-\d{2}-\d{2})/);
      date = tm ? tm[1] : ouiDate(cells[3], now);
    } else if (rawTds.length >= 2) installs = num(cells[1]);
    let desc = "";
    const nameCell = cells[0] || strip(row);
    const bi = author ? nameCell.indexOf("by " + author) : -1;
    desc = (bi >= 0 ? nameCell.slice(bi + 3 + author.length) : nameCell.replace(name, ""))
      .replace(/^\s*v?\d+(?:\.\d+)+\s*/, "").replace(/^\s*\d+\s*/, "").trim().slice(0, 200);
    items.push({
      name, desc, id: "ouj:" + user + "/" + script,
      url, dl: `https://openuserjs.org/install/${encodeURIComponent(user)}/${encodeURIComponent(script)}.user.js`,
      ver, installs, author, date,
      site: "OpenUserJS", cat: classify(name + " " + desc), fresh: false,
      rating: rating != null ? "👍 " + rating : "",
    });
  }
  return items;
}
let ouiItems = [];
try {
  const html = await ouiFetch("https://openuserjs.org/?q=&orderBy=updated&orderDir=desc");
  ouiItems = parseOui(html);
  log("oui 最近更新", ouiItems.length);
} catch (e) { log("oui 失败，跳过:", e.message); }
for (const it of ouiItems) {
  if (it.date && isToday(it.date)) { it.fresh = true; todayUpd.push(it); }
  if (!byId.has(it.id)) byId.set(it.id, it);
}
if (ouiItems.length) log("oui 今日更新并入", todayUpd.length, "索引并入");

/* OUI 今日上架（按创建时间排序，补 GF 镜像新建数据少的空缺） */
try {
  const htmlNew = await ouiFetch("https://openuserjs.org/?q=&orderBy=created&orderDir=desc");
  const ouiNew = parseOui(htmlNew);
  log("oui 最新创建", ouiNew.length);
  for (const it of ouiNew) {
    if (it.date && isToday(it.date) && !todayNew.find(x => x.id === it.id)) { it.fresh = true; todayNew.push(it); }
    if (!byId.has(it.id)) byId.set(it.id, it);
  }
  log("oui 今日上架并入后", todayNew.length);
} catch (e) { log("oui created 失败，跳过:", e.message); }

const now = new Date().toISOString();
const stamp = { generatedAt: now, mirror: "https://greasyfork.icu", today: TODAY8 };

fs.writeFileSync(path.join(OUT, "data", "hot.json"), JSON.stringify({ ...stamp, items: hot }));
fs.writeFileSync(path.join(OUT, "data", "top.json"), JSON.stringify({ ...stamp, items: top.slice(0, 500) }));   // 榜单只留 Top500（体积 -80%），完整 2000 条仍在离线索引里可搜
fs.writeFileSync(path.join(OUT, "data", "today-new.json"), JSON.stringify({ ...stamp, items: todayNew }));
fs.writeFileSync(path.join(OUT, "data", "today-updated.json"), JSON.stringify({ ...stamp, items: todayUpd }));
const idxItems = [...byId.values()].map(it => ({ ...it, py: pyOf(it.name), desc: (it.desc || "").slice(0, 120) }));   // 搜索索引：带拼音首字母、简介瘦身
fs.writeFileSync(path.join(OUT, "data", "index.json"), JSON.stringify({ ...stamp, items: idxItems }));
{
  const counts = {};
  for (const it of byId.values()) { const c = it.cat || "实用工具"; counts[c] = (counts[c] || 0) + 1; }
  fs.writeFileSync(path.join(OUT, "data", "cats.json"), JSON.stringify({ ...stamp, total: byId.size, counts }));
}
log("完成: hot", hot.length, "top", top.length, "今日上架", todayNew.length, "今日更新", todayUpd.length, "index", byId.size);

/* ================= Zone（userscript.zone）热门搜索预取 ================= */
const ZONE_KW = ["去广告","baidu","bilibili","哔哩哔哩","优酷","爱奇艺","腾讯视频","芒果tv","网易云","qq音乐","youtube","抖音","快手","直播","字幕","去水印","下载器","学习通","网课","网课签到","网盘","github","gpt","chatgpt","claude","豆包","deepseek","知乎","微博","小红书","豆瓣","qq","微信","支付宝","闲鱼","京东","淘宝","拼多多","1688","12306","高德","地图","邮箱","日历","小说","微信读书","番茄小说","起点","晋江","漫画","追剧","签到","翻译"];
const ZONE = "https://userscript.zone/search?q=";
function zoneLink(origin, id, name) {
  try {
    if (origin === "gf" && /^\d+$/.test(id)) return `https://greasyfork.org/zh-CN/scripts/${id}`;
    if (origin === "ouj" && id.includes("/")) return `https://openuserjs.org/${id}`;
    if (origin === "gh" && id.includes("/")) return `https://github.com/${id}`;
    if (origin === "gst") return `https://gist.github.com/${id}`;
    if (origin === "web" && /^https?:\/\//.test(id)) return id;
  } catch (e) {}
  return ZONE + encodeURIComponent(name);
}
function zoneDL(origin, id) {
  try {
    if (origin === "ouj" && id.includes("/")) {
      const [u, s] = id.split("/");
      return `https://openuserjs.org/install/${u}/${s}.user.js`;
    }
  } catch (e) {}
  return "";
}
function parseZone(html, q) {
  const items = [];
  const blocks = html.split(/<div class="row script">/).slice(1);
  for (const b of blocks) {
    const name = (b.match(/<h3 class="name"><a[^>]*>([^<]+)/) || [])[1]?.trim() || "";
    if (!name) continue;
    const ver = (b.match(/class="version">([^<]*)</) || [])[1]?.replace(/^v/, "").trim();
    const desc = (b.match(/class="col-12 description">([\s\S]*?)<\/div>/) || [])[1] || "";
    const clean = desc.replace(/<[^>]+>/g, "").replace(/&quot;/g,'"').replace(/&amp;/g,"&").trim().slice(0,200);
    const origin = (b.match(/class="col-12 origins (\w+)"/) || [])[1] || "";
    const id = (b.match(/origin_item_id" title="([^"]+)"/) || [])[1] || "";
    const url = zoneLink(origin, id, name);
    items.push({
      q, name, desc: clean, version: ver, origin, id,
      url, dl: zoneDL(origin, id), icon: "", author: origin ? origin + (id ? "#" + (id.split("/").pop()||id).slice(0,20) : "") : "",
      rating: "", installs: null,
      cat: classify(name + " " + clean),
      py: pyOf(name),
    });
  }
  return items;
}
const zoneSeen = new Map();
const zoneItems = [];
const zoneKwDone = [];
for (const kw of ZONE_KW) {
  try {
    const html = await get(ZONE + encodeURIComponent(kw));
    const items = parseZone(html, kw);
    if (items.length) { zoneKwDone.push(kw); items.forEach(it => { const k = it.origin + "#" + it.id + "#" + it.name; if (!zoneSeen.has(k)) { zoneSeen.set(k, it); zoneItems.push(it); } }); }
    log("zone", kw, items.length, "累计", zoneItems.length);
  } catch (e) { log("zone", kw, "失败", e.message); }
  await sleep(900);
}
// 与旧 zone.json 合并：限流失败时不丢失已有数据
const zoneFile = path.join(OUT, "data", "zone.json");
let oldZone = { items: [], keywords: [] };
try { oldZone = JSON.parse(fs.readFileSync(zoneFile, "utf8")); } catch (e) {}
const mergeMap = new Map();
for (const it of oldZone.items || []) mergeMap.set(it.origin + "#" + it.id + "#" + it.name, it);
let added = 0;
for (const it of zoneItems) { const k = it.origin + "#" + it.id + "#" + it.name; if (!mergeMap.has(k)) added++; mergeMap.set(k, it); }
const merged = [...mergeMap.values()];
const mergedKw = [...new Set([...(oldZone.keywords || []), ...zoneKwDone])];
fs.writeFileSync(zoneFile, JSON.stringify({ ...stamp, source: "userscript.zone", keywords: mergedKw, items: merged }));
log("zone 完成: 本次", zoneItems.length, "新增", added, "合并后", merged.length);
