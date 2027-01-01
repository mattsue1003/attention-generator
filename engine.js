/* 注意力動畫引擎：一份「頁面＋元件」資料，同時給畫布播放、MP4 與 PPT 使用。
   座標一律 1920×1080。元件 el：{id,type,x,y,w,h,...,from,to,when,anim} */
'use strict';
const VW = 1920, VH = 1080;
const FONT = '"Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif';
const COLORS = { 紅:'#e0262d', 黃:'#f2b600', 藍:'#1f5fd0', 綠:'#1c9a4b', 紫:'#8439b5', 橘:'#f0761b' };
const THEMES = {
  white:{ name:'白紙', bg:'#ffffff', panel:'#d9edf0', ink:'#1c1d26', soft:'#f1f1ee', line:'#d6d5cf', sub:'#5d5e69' },
  paper:{ name:'米白', bg:'#faf5e9', panel:'#efe2ca', ink:'#26211c', soft:'#fffdf7', line:'#dccfb6', sub:'#6d6253' },
  mist:{ name:'淡藍', bg:'#e9f0f8', panel:'#cfe0f1', ink:'#17233d', soft:'#ffffff', line:'#bfcfe2', sub:'#4d5f7d' },
  board:{ name:'黑板', bg:'#20262f', panel:'#38424f', ink:'#f7f5ee', soft:'#2d3541', line:'#505b6b', sub:'#c0c8d3' }
};
let ACCENT = '#0f6671', LITA = '#7fd6de';

/* ---------- 亂數（同一組種子每次結果相同） ---------- */
function rng(seed){ let h = 1779033703 ^ String(seed).length; for (const c of String(seed)) { h = Math.imul(h ^ c.codePointAt(0), 3432918353); h = h << 13 | h >>> 19; }
  h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16;
  return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];
const other = (r, a, ...no) => pick(r, a.filter(v => !no.includes(v)));

/* ---------- 圖片 ---------- */
const IMG = {};           // key → HTMLImageElement 或 canvas
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('圖片讀不到')); i.src = src; });

/* 剪影：同一張圖塗成單色 */
function shade(k){ const i = IMG[k], [w, h] = [i.naturalWidth || i.width, i.naturalHeight || i.height], c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(i, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#3a4160'; x.fillRect(0, 0, w, h); IMG['影' + k] = c; }
async function loadAssets(){
  await Promise.all(Object.entries(window.ART).map(async ([k, s]) => { IMG[k] = await loadImg(s); }));
  for (const k of Object.keys(IMG)) if (!/^[孩友嬤]|^倒|窗板|太空|老街/.test(k)) shade(k);
}
const T = (id, text, x, y, w, h, size, o = {}) => ({ id, type:'text', text, x, y, w, h, size, ...o });
const P = (id, key, x, y, w, h, o = {}) => ({ id, type:'img', key, x, y, w, h, ...o });
const R = (id, x, y, w, h, o = {}) => ({ id, type:'rect', x, y, w, h, r:28, anim:'none', ...o });
const val = (v, c) => typeof v === 'function' ? v(c) : v;
const shuffle = (r, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const some = (r, a, n) => shuffle(r, a).slice(0, n), int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const TAG = { fill:'#ffe08a', color:'#1d1d27' };

/* ---------- 對象：人物、顏色、題材、難度名稱都不一樣 ---------- */
const AUD = {
  elder:{ n:'長者', who:'嬤', accent:'#0f6671', lit:'#7fd6de', panel:'#d9edf0', scene:'老街', pace:1, lv:['暖身', '標準', '挑戰'], lvh:['東西少、動作慢，先熟悉規則。', '一般長者團體適用。', '東西多、換得快，中途還會換規則。'],
    items:['鳳梨', '西瓜', '茶壺', '收音機', '電扇', '斗笠', '熱水瓶', '眼鏡', '鬧鐘', '腳踏車', '蘋果', '橘子', '桃子', '檸檬'], tint:['雨傘', '熱水瓶', '電扇', '帽子'], use:'過馬路、聽電話、找鑰匙，都用得到注意力', end:['今天看得真仔細', '剛剛哪一題最難？\n平常找東西的時候，\n您會用什麼方法？'],
    types:['find', 'cup', 'track', 'pass', 'go', 'change', 'light', 'switch', 'both', 'open'], def:{ lv:1, sec:12, ans:5, count:8, music:'wang' } },
  kid:{ n:'孩童', who:'孩', accent:'#c62a33', lit:'#ff9c9c', panel:'#ffe9a6', scene:'太空', pace:.86, lv:['學齡前', '低年級', '中高年級'], lvh:['約 4 到 6 歲，東西少、時間短。', '約國小一、二年級。', '約國小三年級以上，東西多、速度快。'],
    items:['小汽車', '小鴨', '恐龍', '火箭', '皮球', '小熊', '章魚', '機器人', '星星', '氣球', '蜜蜂', '禮物'], tint:['小汽車', '氣球', '星星', '雨傘'], use:'上課聽講、寫作業、過馬路，都要專心看', end:['你們好專心', '哪一題最好玩？\n想要專心的時候，\n你會怎麼做？'],
    types:['find', 'cup', 'track', 'pass', 'go', 'shadow', 'change', 'light', 'switch', 'both'], def:{ lv:1, sec:8, ans:4, count:8, music:'bee' } },
  idd:{ n:'成人智能障礙者', who:'友', accent:'#5a3ea6', lit:'#c4b0ff', panel:'#e6e0f6', scene:null, pace:1.35, label:true, lv:['一步一步', '標準', '進階'], lvh:['兩、三個選一個，慢慢來。', '三、四個選一個，每題規則都一樣。', '選項比較多，有時要選兩樣。'],
    items:['鑰匙', '錢包', '雨傘', '牙刷', '杯子', '手機', '鞋子', '背包', '毛巾', '帽子', '鬧鐘', '眼鏡', '腳踏車', '電扇'], tint:['雨傘', '帽子', '毛巾', '小汽車'], use:'過馬路、整理東西、做工作，都要專心看', end:['今天做得很好', '你最喜歡哪一題？\n出門的時候，\n你會看清楚什麼？'],
    types:['match', 'use', 'find', 'go', 'cup', 'pass', 'change', 'light', 'open', 'track'], def:{ lv:0, sec:15, ans:6, count:6, music:'joy' } }
};
let A = AUD.elder;
function setAud(k){ A = AUD[k] || AUD.elder; ACCENT = A.accent; LITA = A.lit; THEMES.white.panel = A.panel; }
const TINT = { 小汽車:'藍', 氣球:'紅', 星星:'黃', 雨傘:'藍', 帽子:'紅', 熱水瓶:'紅', 電扇:'藍', 毛巾:'黃' }, HUES = ['紅', '藍', '黃', '綠'];
const tint = (k, c) => TINT[k] === c ? k : c + k;
const colorOf = k => TINT[k] || (HUES.includes(k[0]) && TINT[k.slice(1)] ? k[0] : ''), kindOf = k => HUES.includes(k[0]) && TINT[k.slice(1)] ? k.slice(1) : k;
let OWN = {};   // 自己上傳的圖片：key → 名稱
const nm = k => OWN[k] || (k !== kindOf(k) ? k[0] + '色' + k.slice(1) : k), full = k => `${colorOf(k)}色${kindOf(k)}`;
/* 出題用的東西：上傳 4 張以上就只用自己的圖 */
const pool = (c, need = 4) => { const own = (c.pics || []).map(p => p.key); return own.length >= need ? own : [...own, ...A.items]; };
const by = (c, e, k, i) => ({ elder:e, kid:k, idd:i })[c.aud][c.lv];
const pace = c => A.pace * (c.fast || 1);

/* 格子：最後一排不滿時置中 */
const cells = (b, n, cols) => { const rows = Math.ceil(n / cols), w = b.w / cols, h = b.h / rows; return Array.from({ length:n }, (_, i) => { const q = Math.floor(i / cols), m = Math.min(cols, n - q * cols); return { x:(b.x || 0) + (b.w - m * w) / 2 + (i % cols) * w, y:(b.y || 0) + q * h, w, h }; }); };
const inCell = (q, k = .88) => { const z = Math.min(q.w, q.h) * k; return [q.x + (q.w - z) / 2, q.y + (q.h - z) / 2, z, z]; };
const ring = (id, [x, y, w, h], o = {}) => R(id, x - 8, y - 8, w + 16, h + 16, { r:34, stroke:'@accent', sw:12, anim:'pop', ...o });
const whereIs = (i, cols, n) => n > cols ? `第 ${Math.floor(i / cols) + 1} 排第 ${i % cols + 1} 個` : `第 ${i + 1} 個`;
/* 選項：一格一個，有編號；有 label 的對象再加名稱 */
function options(b, keys, hit, o = {}){
  const n = keys.length, cols = o.cols || (n > 3 && b.w / n < 300 ? Math.ceil(n / 2) : n), g = 22, el = o.el || {}, out = [], lab = A.label && !o.nolabel;
  cells(b, n, cols).forEach((q, i) => { const x = q.x + g / 2, y = q.y + g / 2, w = q.w - g, h = q.h - g, t = lab ? Math.min(74, h * .22) : 0, z = Math.min(w * .8, h - t - 26), s = Math.min(64, Math.max(60, h * .22));
    out.push(R('選項底' + (i + 1), x, y, w, h, { fill:'@soft', stroke:'@line', sw:4, anim:'fade', ...el }), P('選項' + (i + 1), keys[i], x + (w - z) / 2, y + (h - t - z) / 2, z, z, { anim:'pop', from:(el.from || 0) + .15 + i * .25, ...el.to ? { to:el.to } : {} }),
      T('選項號' + (i + 1), String(i + 1), x + 14, y + 14, s, s, s * .66, { fill:'@accent', color:'#ffffff', r:s / 2, pad:2, ...el }), ...(lab ? [T('選項名' + (i + 1), (o.full ? full : nm)(keys[i]), x + 8, y + h - t - 8, w - 16, t, t * .72, { one:true, color:'@ink', ...el })] : []));
    if (hit.includes(i)) out.push(ring('正解圈' + (i + 1), [x, y, w, h], { ans:true })); });
  return out; }
/* 平滑移動：把一段路切成小段，lift 讓路線彎一點 */
function glide(p, t, d, x0, y0, x1, y1, lift = 0, n = 6){ for (let i = 1; i <= n; i++) { const k = i / n, e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; p.push([t + d * k, x0 + (x1 - x0) * e, y0 + (y1 - y0) * e + lift * Math.sin(Math.PI * e)]); } }
const hold = (p, t) => { const l = p.at(-1); if (t > l[0]) p.push([t, l[1], l[2]]); };
/* 先給看要找的東西：大卡片出現兩秒多 */
const lead = (b, text, key, to) => [T('提示字', text, b.w * .08, b.h * .1, b.w * .84, b.h * .22, b.h * .15, { one:true, color:'@ink', anim:'pop', to }), P('提示圖', key, (b.w - b.h * .56) / 2, b.h * .36, b.h * .56, b.h * .56, { anim:'pop', from:.2, to })];
const sceneEl = (b, to) => A.scene ? [P('場景', A.scene, 0, 0, b.w, b.h, { anim:'none', ...(to ? { to } : {}) })] : [R('場景', 0, 0, b.w, b.h, { r:36, fill:'@soft', ...(to ? { to } : {}) })];

/* 盯緊它（長者標準、挑戰）：四種題型輪流，同一份教案不會連續兩題一樣 */
const TRACK = ['multi', 'color', 'swap', 'hide'];
/* 幾種題型輪流：同一份教案不會連續兩題一樣 */
function turn(r, c, name, modes){ if (c.i == null) return pick(r, modes); const q = rng(`${c.seed}/${name}/${c.lv}`); let bag = [], last; for (let k = 0; k <= c.i; k++) { if (!bag.length) bag = [...modes]; last = other(q, bag, last); bag = bag.filter(v => v !== last); } return last; }
function trackHard(r, b, c){
  const hard = c.lv === 2, mode = turn(r, c, '盯緊它', TRACK), n = mode === 'hide' ? (hard ? 7 : 6) : hard ? 8 : 6, m = mode === 'multi' || mode === 'color' ? (hard ? 3 : 2) : mode === 'hide' && hard ? 2 : 1, steps = hard ? 9 : 7, d0 = (hard ? .98 : 1.15) * pace(c), cols = 6, N = cols * 3, z = 150, key = pick(r, pool(c).filter(v => v !== '眼鏡')), reach = hard ? 1000 : 780, idle = Array(n).fill(0);
  const cov = mode === 'hide' ? (hard ? pick(r, [[1, 4], [1, 3], [2, 4]]) : [int(r, 1, 4)]) : [], cw = b.w / cols, free = [...Array(N).keys()].filter(v => !cov.includes(v % cols));
  const G = cells({ w:b.w, h:b.h - 20, x:0, y:10 }, N, cols).map(q => [q.x + (q.w - z) / 2 + (r() - .5) * 70, q.y + (q.h - z) / 2 + (r() - .5) * 24]);
  const far = (F, Z) => { for (let k = 0; k <= 20; k++) { const q = F.map((f, i) => [G[f][0] + (G[Z[i]][0] - G[f][0]) * k / 20, G[f][1] + (G[Z[i]][1] - G[f][1]) * k / 20]); for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (Math.hypot(q[i][0] - q[j][0], q[i][1] - q[j][1]) < z * .72) return false; } return true; };
  const chase = mode === 'swap' ? 2 : m, half = Math.ceil(steps / 2), st = some(r, free, n), path = st.map(() => [[0, 0, 0]]), els = [], cues = []; let at = [...st], t = 3.6, chg = null, t0 = t;
  for (let s = 0; s < steps; s++) {
    if (mode === 'swap' && s === half) { chg = { t:t + .2, to:t + 3, p:G[at[1]] }; cues.push([t + .2, 'alert']); t += 3.2; }
    let nx = null; for (let k = 0; k < 1500 && !nx; k++) { const go = shuffle(r, [...Array(n).keys()]).slice(0, Math.max(3, n - int(r, 1, 3) - Math.floor(k / 400))), q = [...at], spare = shuffle(r, free.filter(v => !at.includes(v) || go.includes(at.indexOf(v)))); go.forEach((i, j) => { q[i] = spare[j]; });
      if (![...Array(chase).keys()].some(i => q[i] !== at[i]) || [...Array(chase).keys()].some(i => q[i] === at[i] && (idle[i] || s === half && mode === 'swap')) || q.some((v, i) => Math.hypot(G[v][0] - G[at[i]][0], G[v][1] - G[at[i]][1]) > reach) || s === steps - 1 && q.slice(0, chase).some((v, i) => v === st[i]) || !far(at, q)) continue; nx = q; }
    if (!nx) continue; const d = d0 * (1.12 - .3 * s / (steps - 1));
    nx.forEach((v, i) => { idle[i] = v === at[i] ? idle[i] + 1 : 0; if (v === at[i]) return; hold(path[i], t); glide(path[i], t, d, G[at[i]][0] - G[st[i]][0], G[at[i]][1] - G[st[i]][1], G[v][0] - G[st[i]][0], G[v][1] - G[st[i]][1], 0, 5); }); at = nx; t += d; }
  t += .3; const ord = [...at.keys()].sort((i, j) => at[i] - at[j]), no = i => ord.indexOf(i) + 1, box = (g, i) => [g[i][0], g[i][1], z, z], ends = at.map(v => G[v]), from = st.map(v => G[v]), CO = ['紅', '藍', '黃'], chip = (id, k, [x, y], o) => T(id, k, x + z - 46, y - 8, 64, 64, 42, { fill:COLORS[k], color:k === '黃' ? '#1d1d27' : '#ffffff', r:32, pad:2, anim:'pop', ...o });
  els.push(R('場地', 0, 0, b.w, b.h, { r:36, fill:'@panel' }), ...st.map((s, i) => P('夥伴' + (i + 1), key, ...box(from, i), { anim:'none', path:path[i] })));
  cov.forEach((v, i) => [0, 1].forEach(j => els.push(P('遮窗' + (i * 2 + j + 1), '窗板', v * cw, j * b.h / 2, cw, b.h / 2, { stretch:true, anim:'fade', from:2.6, to:t - .25 }))));
  const who = mode === 'color' ? int(r, 0, m - 1) : 0;
  for (let i = 0; i < m; i++) { const o = { from:.5 + i * .25, to:3.4 }; els.push(ring('記住' + (i + 1), box(from, i), { ...o, ...(mode === 'color' ? { stroke:COLORS[CO[i]] } : {}) })); if (mode === 'color') els.push(chip('框色' + (i + 1), CO[i], from[i], o)); }
  if (chg) els.push(ring('換框', [...chg.p, z, z], { from:chg.t, to:chg.to }), T('換目標', '換！改盯現在有框的', 200, 675, 1540, 166, 92, { ...TAG, one:true, r:30, anim:'pop', from:chg.t, to:chg.to }));
  els.push(...at.map((_, i) => T('編號' + (i + 1), String(no(i)), ends[i][0] - 10, ends[i][1] - 8, 72, 72, 50, { fill:'@accent', color:'#ffffff', r:36, pad:2, anim:'pop', from:t })));
  const hit = mode === 'swap' ? [1] : mode === 'color' ? [who] : [...Array(m).keys()], win = hit.map(no).sort((x, y) => x - y);
  els.push(...hit.map((i, j) => ring('正解' + (j + 1), box(ends, i), { ans:true, ...(mode === 'color' ? { stroke:COLORS[CO[who]] } : {}) })));
  const cn = ['', '', '兩', '三'][m];
  return { els, show:t, cues, cue:mode === 'color' ? `分清楚${CO.slice(0, m).join('、')}框` : mode === 'swap' ? '盯緊它，中途會換目標' : mode === 'hide' ? `它會躲到窗戶後面${m > 1 ? `，盯緊${cn}個` : ''}` : `盯緊有框的${cn}個`, ask:mode === 'color' ? `${CO[who]}框的是哪一個？` : mode === 'swap' ? '後來有框的是哪一個？' : m > 1 ? `剛剛有框的是哪${cn}個？` : '剛剛有框的是哪一個？', answer:win.length > 2 ? win.join('、') + ' 號' : win.map(v => v + ' 號').join('和 '), sig:mode + key + win.join() + at.join() };
}

/* 窗戶開一下就關（長者標準、挑戰）：只開幾扇、左右兩扇、在哪扇窗、哪兩扇一樣 */
const OPEN = ['peek', 'where', 'pair', 'twin'], PX = {}, PN = 96;
function pixels(k){ if (PX[k]) return PX[k]; const c = document.createElement('canvas'); c.width = c.height = PN; const x = c.getContext('2d', { willReadFrequently:true }), [w, h] = imgSize(IMG[k]), s = PN * .84 / Math.max(w, h); x.fillStyle = '#d9edf0'; x.fillRect(0, 0, PN, PN); x.drawImage(IMG[k], (PN - w * s) / 2, (PN - h * s) / 2, w * s, h * s); return PX[k] = x.getImageData(0, 0, PN, PN).data; }
/* 兩張圖在某一扇小窗裡差多少（0–255） */
function paneDiff(a, b, v, g){ const A1 = pixels(a), B1 = b ? pixels(b) : null, s = PN / g, X = (v % g) * s, Y = Math.floor(v / g) * s, bg = [217, 237, 240]; let d = 0, n = 0; for (let y = Math.ceil(Y); y < Y + s; y++) for (let x = Math.ceil(X); x < X + s; x++) { const i = (y * PN + x) * 4; for (let q = 0; q < 3; q++) d += Math.abs(A1[i + q] - (B1 ? B1[i + q] : bg[q])); n += 3; } return d / n; }
/* 挑要打開的小窗：看得到東西，而且露出來的部分足以跟每個選項分辨 */
function panes(r, t, rest, g, k){ const all = shuffle(r, [...Array(g * g).keys()]).filter(v => paneDiff(t, null, v, g) > 12), clear = L => Math.min(...rest.map(o => Math.max(...L.map(v => paneDiff(t, o, v, g))))); let best = all.slice(0, k), top = clear(best); for (let i = 0; i < 40 && top < 22; i++) { const L = some(r, all, k), v = clear(L); if (v > top) { best = L; top = v; } } return best; }
const FRUIT = ['蘋果', '橘子', '桃子', '檸檬', '芒果', '西瓜'];
function alike(r, c, n){ const own = (c.pics || []).length >= n; if (own) return some(r, pool(c, n), n); if (r() < .6) { const [a, d] = some(r, A.tint, 2); return [...some(r, HUES, n > 4 ? 3 : 2).map(h => tint(a, h)), ...some(r, HUES, n > 4 ? 3 : 2).map(h => tint(d, h))].slice(0, n); } return some(r, FRUIT, n); }
const say = k => TINT[kindOf(k)] && !OWN[k] ? full(k) : nm(k);
function openHard(r, b, c){
  const hard = c.lv === 2, mode = c.demo ? 'where' : turn(r, c, '窗戶', OPEN), els = [], cues = [];
  const pane = (id, x, y, w, h, from, to) => P(id, '窗板', x - 2, y - 2, w + 4, h + 4, { stretch:true, anim:'none', when:'q', ...(from != null ? { from } : {}), ...(to != null ? { to } : {}) });
  const small = (id, t, L, g, X, Y, F, times) => { els.push(R('窗內' + id, X, Y, F, F, { r:16, fill:'@panel' }), P('藏' + id, t, X + F * .08, Y + F * .08, F * .84, F * .84, { anim:'none' })); const s = F / g; for (let v = 0; v < g * g; v++) { const j = L.indexOf(v), q = [X + (v % g) * s, Y + Math.floor(v / g) * s, s, s]; if (j < 0) els.push(pane(`窗${id}${v + 1}`, ...q)); else els.push(pane(`窗${id}${v + 1}`, ...q, null, times[j][0]), pane(`關${id}${v + 1}`, ...q, times[j][1])); } };
  if (mode === 'peek' || mode === 'pair') {
    const two = mode === 'pair', n = two || hard ? 6 : 4, K = alike(r, c, n), L = shuffle(r, K), g = two ? 3 : hard ? 4 : 3, k = two ? 3 : hard ? 5 : 4, d = (hard ? 1.25 : 1.6) * pace(c), T0 = some(r, K, two ? 2 : 1), F = two ? 500 : b.h, t0 = 1.6, both = two && hard, slot = i => [t0 + i * (d + .25), t0 + i * (d + .25) + d]; let m = 0;
    const PL = T0.map(t => panes(r, t, K.filter(v => v !== t), g, k)), N = both ? k : k * T0.length; for (let i = 0; i < N; i++) cues.push([slot(i)[0], 'tick']);
    T0.forEach((t, i) => { const X = two ? i * (F + 40) : 60, Y = two ? 155 : 0; small(two ? '左右'[i] : '中', t, PL[i], g, X, Y, F, PL[i].map((_, j) => slot(both ? j : j * T0.length + i))); if (two) els.push(T('窗名' + (i + 1), ['左邊', '右邊'][i], X, 20, F, 110, 76, { one:true, color:'@accent', anim:'none' })); });
    const end = slot(N - 1)[1] + .5, x = two ? F * 2 + 90 : F + 110, hit = T0.map(t => L.indexOf(t)).sort((p, q) => p - q);
    els.push(T('先記', two ? '兩邊\n都要看' : '看一眼\n就關了', x + 20, 130, b.w - x - 40, 390, 120, { color:'@accent', anim:'none', to:end }), ...options({ x, y:0, w:b.w - x, h:b.h }, L, hit, { cols:n > 4 && !two ? 3 : 2, el:{ from:end } }));
    return { els, cues, mem:1, show:end + 1, cue:two ? '左右兩扇，各藏一樣' : '只開幾扇，裡面是什麼？', ask:two ? '剛剛是哪兩個？' : '剛剛是哪一個？', answer:two ? `${T0.map(say).join('和')}（${hit.map(v => v + 1).join('、')} 號）` : `${hit[0] + 1} 號，${say(T0[0])}`, sig:mode + T0.join() + L.join() };
  }
  const n = c.demo ? 3 : hard ? 8 : 6, cols = c.demo ? 3 : n / 2, d = (c.demo ? 1.5 : hard ? 1.35 : 1.65) * pace(c), twin = mode === 'twin', ord = shuffle(r, [...Array(n).keys()]); let K = some(r, pool(c, n), n), hit;
  if (twin) { let p, q; do [p, q] = some(r, [...Array(n).keys()], 2); while (Math.abs(p - q) < 2); const own = (c.pics || []).length >= n; if (hard && !own) { const a = pick(r, A.tint), [h, h2] = some(r, HUES, 2), rest = K.filter(v => kindOf(v) !== a).slice(0, n - 3); K = Array(n); K[ord[p]] = K[ord[q]] = tint(a, h); rest.push(tint(a, h2)); const R1 = shuffle(r, rest); for (let i = 0; i < n; i++) K[i] ||= R1.pop(); } else K[ord[q]] = K[ord[p]]; hit = [ord[p], ord[q]].sort((x, y) => x - y); }
  else hit = [ord[int(r, 0, n - 2)]];
  const Q = cells(b, n, cols).map(q => ({ x:q.x + 9, y:q.y + 9, w:q.w - 18, h:q.h - 18 })), t0 = 1.4, op = ord.map((_, i) => t0 + i * (d + .3)), show = op.at(-1) + d + .5;
  Q.forEach((q, i) => { const o = op[ord.indexOf(i)], z = Math.min(q.w, q.h) * .84; els.push(R('窗框' + (i + 1), q.x, q.y, q.w, q.h, { r:16, fill:'@panel' }), P('窗裡' + (i + 1), K[i], q.x + (q.w - z) / 2, q.y + (q.h - z) / 2, z, z, { anim:'none' })); [0, 1].forEach(j => els.push(pane(`窗${i + 1}${'左右'[j]}`, q.x + j * q.w / 2, q.y, q.w / 2, q.h, null, o), pane(`關${i + 1}${'左右'[j]}`, q.x + j * q.w / 2, q.y, q.w / 2, q.h, o + d))); els.push(T('窗號' + (i + 1), String(i + 1), q.x + 8, q.y + 8, 76, 76, 52, { fill:'@accent', color:'#ffffff', r:38, pad:2, anim:'none' })); cues.push([o, 'tick']); });
  els.push(...hit.map((h, i) => ring('正解窗' + (i + 1), [Q[h].x + 8, Q[h].y + 8, Q[h].w - 16, Q[h].h - 16], { ans:true, from:.2 + i * .3 })));
  return { els, cues, mem:1, show, cue:twin ? '找出哪兩扇窗戶一樣' : '記住每扇窗戶裡的東西', ask:twin ? '哪兩扇窗戶裡一樣？' : `${say(K[hit[0]])}在幾號窗戶？`, answer:twin ? `${hit.map(v => v + 1 + ' 號').join('和 ')}，${say(K[hit[0]])}` : `${hit[0] + 1} 號窗戶`, sig:mode + hit.join() + K.join() };
}

/* ---------- 玩法 ----------
   make(r, box, cfg) → { els, show, ask, answer, sig, cue?, cues? }；show＝動畫演完、開始作答的時間，ans＝公布答案才出現 */
const TYPES = {
  find:{ tag:'選擇性注意力', name:{ elder:'找一找', kid:'玩具找一找', idd:'東西在哪裡' }, rule:'看左邊的圖，在右邊找出一樣的', steps:['看清楚要找什麼', '一排一排找', '指出來或說出來'], tip:'帶大家從左到右、一排一排找，比亂看更快。找到的人先舉手，讓別人也有時間找。',
    make(r, b, c){ const n = by(c, [10, 15, 24], [8, 15, 24], [4, 6, 9]), cols = { 4:2, 6:3, 8:4, 9:3, 10:5, 15:5, 24:8 }[n], mode = c.demo || c.aud === 'idd' && c.lv === 0 ? 'one' : pick(r, c.aud === 'idd' ? ['one', 'all'] : c.lv === 2 ? ['color', 'all'] : c.lv ? ['color', 'all', 'color', 'one'] : ['one', 'all', 'color']), B = { x:400, y:0, w:b.w - 400, h:b.h }; let t, L, k = 1;
      if (mode === 'color') { const [a, a2, a3] = some(r, A.tint, 3), [h, h2, h3] = some(r, HUES, 3); t = tint(a, h); k = c.lv ? int(r, 1, 3) : 1; const D = [tint(a, h2), tint(a2, h), ...(c.lv ? [tint(a, h3), tint(a3, h)] : [])]; L = [...Array(k).fill(t), ...Array.from({ length:n - k }, (_, i) => D[i % D.length])]; }
      else { const p = some(r, pool(c), Math.min(pool(c).length, c.lv ? 7 : 6)); t = p[0]; k = mode === 'all' ? int(r, 2, Math.min(5, Math.floor(n / 2))) : 1; L = [...Array(k).fill(t), ...Array.from({ length:n - k }, (_, i) => p[1 + i % (p.length - 1)])]; }
      L = shuffle(r, L); const jig = n > 9 ? .8 : .86, Q = cells(B, n, cols).map(q => { const [x, y, z] = inCell(q, jig), s = (1 - jig) * .42; return [x + (r() - .5) * q.w * s, y + (r() - .5) * q.h * s, z, z]; }), at = L.flatMap((v, i) => v === t ? [i] : []), name = mode === 'color' ? full(t) : nm(t);
      return { ask:k > 1 ? `${name}有幾個？` : `${name}在哪裡？`, els:[R('目標底', 0, 0, 360, b.h, { r:36, fill:'@panel' }), T('目標字', '找這個', 20, 30, 320, 110, 72, { color:'@accent', one:true, anim:'none' }), P('目標圖', t, 30, 165, 300, 300, { anim:'pop', idle:1 }), T('目標名', name, 20, 490, 320, 120, 62, { color:'@ink', anim:'none' }),
        ...L.map((v, i) => P('東西' + (i + 1), v, ...Q[i], { anim:'pop', from:.8 + i * .05, idle:1 })), ...at.map((i, j) => ring('圈' + (j + 1), Q[i], { ans:true, from:j * .25, sw:n > 15 ? 9 : 12 }))], show:1, answer:k > 1 ? `一共 ${k} 個` : whereIs(at[0], cols, n), sig:mode + t + at.join() }; } },
  cup:{ tag:'持續性注意力', name:{ elder:'錢幣在哪個碗', kid:'星星躲在哪裡', idd:'鑰匙在哪個杯子' }, rule:'東西蓋起來會換位置，眼睛要一直跟著', steps:['看它藏在哪裡', '眼睛一直跟著', '說出是第幾個'], tip:'移動時請大家先不要說話，停下來再一起比數字。跟丟了沒關係，猜一個，打開來看最有趣。',
    make(r, b, c){ const n = c.demo ? 3 : by(c, [3, 3, 4], [3, 4, 4], [2, 3, 3]), sw = c.demo ? 2 : by(c, [3, 4, 6], [3, 5, 7], [1, 2, 3]), d = [1.15, .9, .68][c.lv] * pace(c), V = c.aud === 'elder' ? '倒碗' : '倒杯', G = { elder:['金幣', '蘋果'], kid:['星星', '蜜蜂'], idd:['鑰匙', '帽子'] }[c.aud], two = !c.demo && c.aud !== 'idd' && c.lv > 0 && r() < .5;
      const z = Math.min(330, b.w / n * .8), gz = z * .56, y = b.h - z - 92, up = Math.min(190, y), slot = i => b.w / n * (i + .5), at = some(r, [...Array(n).keys()], two ? 2 : 1), ask = two && r() < .5 ? 1 : 0, paths = Array.from({ length:n }, () => [[0, 0, 0], [2.4, 0, 0], [3, 0, up]]), pos = [...Array(n).keys()];
      let t = 3.5, prev = ''; for (let k = 0; k < sw; k++) { let i, j; do { [i, j] = some(r, [...Array(n).keys()], 2).sort((x, y) => x - y); } while (n > 2 && `${i}${j}` === prev); prev = `${i}${j}`; const a = pos.indexOf(i), e = pos.indexOf(j); for (const [q, from, to, lift] of [[a, i, j, -105], [e, j, i, 70]]) { hold(paths[q], t); glide(paths[q], t, d, slot(from) - slot(q), up, slot(to) - slot(q), up, lift); } pos[a] = j; pos[e] = i; t += d + .12; }
      const fin = at.map(a => pos[a]), els = [...sceneEl(b), ...at.map((a, i) => P('寶物' + (i + 1), G[i], slot(a) - gz / 2, y + z - gz - 8, gz, gz, { anim:'pop', to:3 })), ...paths.map((p, i) => P('蓋子' + (i + 1), V, slot(i) - z / 2, y - up, z, z, { anim:'none', path:p, when:'q' })),
        ...Array.from({ length:n }, (_, i) => T('號碼' + (i + 1), String(i + 1), slot(i) - 40, b.h - 86, 80, 80, 56, { fill:'@accent', color:'#ffffff', r:40, pad:2, anim:'pop', from:t })),
        ...fin.map((f, i) => P('答案物' + (i + 1), G[i], slot(f) - gz / 2, y + z - gz - 8, gz, gz, { ans:true, anim:'pop', from:.25 })), ...Array.from({ length:n }, (_, i) => P('打開' + (i + 1), V, slot(i) - z / 2, fin.includes(i) ? y - up : y, z, z, { ans:true, anim:'none' }))];
      return { els, show:t, cue:two ? `盯緊${nm(G[0])}和${nm(G[1])}` : `盯緊${nm(G[0])}`, ask:`${nm(G[ask])}在第幾個？`, answer:`第 ${fin[ask] + 1} 個`, sig:`${fin[ask]}${prev}${two}`, cues:[[3, 'pop']] }; } },
  track:{ tag:'持續性注意力', name:{ elder:'盯緊它', kid:'跟緊小夥伴', idd:'跟著它看' }, rule:c => c.aud === 'elder' && c.lv ? '盯緊有框的，它會躲起來，也可能中途換目標' : '記住有框的那個，它會混進大家裡面', steps:['記住有框的', '眼睛一直跟著', '說出是幾號'], tip:'提醒大家身體坐正、用眼睛跟，不用手指。跟丟時先選一個，公布答案後再看一次。',
    make(r, b, c){ if (c.aud === 'elder' && c.lv && !c.demo) return trackHard(r, b, c);
      const n = c.demo ? 3 : by(c, [3, 5, 6], [4, 5, 7], [2, 3, 4]), m = c.demo ? 1 : by(c, [1, 1, 2], [1, 2, 2], [1, 1, 1]), steps = c.demo ? 2 : by(c, [3, 5, 6], [4, 5, 7], [2, 3, 4]), d = [1.5, 1.25, 1.02][c.lv] * pace(c), key = pick(r, pool(c)), z = n > 5 ? 190 : n > 4 ? 215 : 250, cols = n > 4 ? 5 : 4;
      const G = cells({ w:b.w - 60, h:b.h - 90, x:30, y:10 }, cols * 2, cols).map(q => [q.x + (q.w - z) / 2 + (r() - .5) * (q.w - z) * .5, q.y + (q.h - z) / 2 + (r() - .5) * 20]), far = (F, Z) => { for (let k = 0; k <= 20; k++) { const q = F.map((f, i) => [G[f][0] + (G[Z[i]][0] - G[f][0]) * k / 20, G[f][1] + (G[Z[i]][1] - G[f][1]) * k / 20]); for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (Math.hypot(q[i][0] - q[j][0], q[i][1] - q[j][1]) < z * .66) return false; } return true; };
      let at = some(r, [...Array(cols * 2).keys()], n); const st = [...at], path = st.map(() => [[0, 0, 0]]); let t = 3.4;
      for (let s = 0; s < steps; s++) { let nx = null; for (let k = 0; k < 400 && !nx; k++) { const q = some(r, [...Array(cols * 2).keys()], n); if (q.filter((v, i) => v !== at[i]).length >= Math.ceil(n * .6) && q.slice(0, m).some((v, i) => v !== at[i]) && (s < steps - 1 || q.slice(0, m).every((v, i) => v !== st[i])) && far(at, q)) nx = q; } if (!nx) { const free = [...Array(cols * 2).keys()].filter(v => !at.includes(v)); nx = at; for (const f of shuffle(r, free)) { const q = [f, ...at.slice(1)]; if (far(at, q)) { nx = q; break; } } }
        nx.forEach((v, i) => { hold(path[i], t); glide(path[i], t, d, G[at[i]][0] - G[st[i]][0], G[at[i]][1] - G[st[i]][1], G[v][0] - G[st[i]][0], G[v][1] - G[st[i]][1], 0, 5); }); at = nx; t += d; }
      const ord = [...at.keys()].sort((i, j) => at[i] - at[j]), no = i => ord.indexOf(i) + 1, win = [...Array(m).keys()].map(no).sort((x, y) => x - y), box = i => [G[at[i]][0], G[at[i]][1], z, z]; t += .3;
      return { els:[R('場地', 0, 0, b.w, b.h, { r:36, fill:'@panel' }), ...st.map((s, i) => P('夥伴' + (i + 1), key, G[s][0], G[s][1], z, z, { anim:'none', path:path[i] })), ...Array.from({ length:m }, (_, i) => ring('記住' + (i + 1), [G[st[i]][0], G[st[i]][1], z, z], { from:.5, to:3.2 })), ...st.map((_, i) => T('編號' + (i + 1), String(no(i)), G[at[i]][0] - 8, G[at[i]][1] - 8, 80, 80, 56, { fill:'@accent', color:'#ffffff', r:36, pad:2, anim:'pop', from:t })), ...Array.from({ length:m }, (_, i) => ring('正解' + (i + 1), box(i), { ans:true }))],
        show:t, cue:m > 1 ? `盯緊有框的 ${m} 個` : '盯緊有框的那一個', ask:m > 1 ? '剛剛有框的是哪幾個？' : '剛剛有框的是哪一個？', answer:win.map(v => v + ' 號').join('和 '), sig:key + win.join() + at.join() }; } },
  pass:{ tag:'持續性注意力', name:{ elder:'老街看熱鬧', kid:'太空大遊行', idd:'誰經過了' }, rule:'東西一個接一個經過，看完再回答', steps:['看清楚要數什麼', '從頭看到尾', '說出答案'], tip:'有時候數數量，有時候看完才問問題，所以每一個都要看。可以先全班一起小聲數一次。',
    make(r, b, c){ const n = c.demo ? 4 : by(c, [5, 7, 10], [6, 9, 12], [3, 4, 5]), count = c.demo || c.lv === 0 || r() < .6, D = [4.4, 3.5, 2.9][c.lv] * pace(c), gap = D * (c.aud === 'idd' ? .62 : [.44, .36, .31][c.lv]), K = some(r, pool(c), count ? c.lv + 3 > 4 ? 4 : 3 : Math.min(n, pool(c).length)), t = K[0], z = b.h * (A.scene === '老街' ? .42 : .46); let L, k = 0;
      if (count) { k = int(r, c.aud === 'idd' ? 1 : 2, Math.max(2, Math.ceil(n * .55))); L = shuffle(r, [...Array(k).fill(t), ...Array.from({ length:n - k }, (_, i) => K[1 + i % (K.length - 1)])]); } else L = Array.from({ length:n }, (_, i) => K[i % K.length]);
      const left = c.lv > 0 && r() < .5, x0 = c.demo ? 10 : left ? b.w + 130 : -130 - z, run = c.demo ? b.w - z - 20 : (b.w + 260 + z) * (left ? -1 : 1), t0 = count ? 3 : .8, els = L.map((v, i) => { const y = A.scene === '老街' ? b.h * .54 - (i % 2) * 24 : A.scene ? b.h * (.1 + r() * .4) : b.h * .27, dy = A.scene === '太空' ? (r() - .5) * 90 : 0, s = t0 + i * gap; return P('經過' + (i + 1), v, x0, y, z, z, { anim:'none', from:s, to:s + D, path:[[s, 0, 0], [s + D, run, dy]] }); }), show = t0 + (n - 1) * gap + D + .2;
      const back = (hit, cols = n > 7 ? Math.ceil(n / 2) : n) => cells({ x:20, y:20, w:b.w - 40, h:b.h - 40 }, n, cols).flatMap((q, i) => { const p = inCell(q, .8); return [P('回顧' + (i + 1), L[i], ...p, { ans:true, anim:'pop', from:i * .1 }), ...(hit(i) ? [ring('回顧圈' + (i + 1), p, { ans:true, from:i * .1 + .1, sw:9 })] : [])]; });
      let ask, answer, hit; if (count) { ask = `${nm(t)}經過幾次？`; answer = `${k} 次`; hit = i => L[i] === t; } else { const m = pick(r, c.lv === 2 ? ['last', 'first', 'next'] : ['last', 'first']), i = m === 'last' ? n - 1 : m === 'first' ? 0 : int(r, 1, n - 1); ask = m === 'last' ? '最後一個是什麼？' : m === 'first' ? '第一個是什麼？' : `${nm(L[i - 1])}後面是什麼？`; answer = nm(L[i]); hit = j => j === i; }
      const sc = sceneEl(b)[0]; return { els:[{ ...sc, when:'q' }, { ...R('回顧底', 0, 0, b.w, b.h, { r:36, fill:'@panel' }), ans:true }, ...(count ? [R('提示底', b.w * .22, 24, b.w * .56, b.h - 48, { r:36, fill:'@bg', to:2.7 }), ...lead(b, `數一數${nm(t)}`, t, 2.7)] : []), ...els, T('問題字', ask, b.w * .12, b.h * .3, b.w * .76, b.h * .4, b.h * .2, { ...TAG, r:36, anim:'pop', from:show, when:'q' }), ...back(hit)], show, cue:count ? `${nm(t)}經過幾次？` : '專心看，等一下才問問題', ask, answer, sig:ask + L.join() }; } },
  go:{ tag:'選擇性注意力', name:{ elder:'看到才拍手', kid:'小小反應王', idd:'看到就拍手' }, rule:c => c.aud === 'idd' ? '看到左邊的東西，拍一下手' : '該拍的拍手，不該拍的忍住', steps:['記住左邊的規則', '看到先想一下', '拍手或停住'], tip:'先一起把左邊的規則唸一遍。拍錯很正常，笑一笑，接下一個。拍手不方便的人可以點頭或舉手。',
    make(r, b, c){ const n = c.demo ? 4 : by(c, [6, 8, 10], [6, 8, 12], [4, 5, 6]), d = Math.max(1.1, (c.aud === 'idd' ? [2.3, 2, 1.8] : [2.3, 1.9, 1.5])[c.lv] * pace(c)), swap = !c.demo && c.aud !== 'idd' && c.lv === 2, not = !c.demo && c.aud !== 'idd' && c.lv > 0 && !swap && r() < .4, two = !c.demo && !not && !swap && c.lv > 0 && r() < .6, K = some(r, pool(c, 6), 6), T1 = two ? K.slice(0, 2) : [K[0]], T2 = [K[1]], rest = K.slice(2), half = n / 2;
      const good = (v, i) => { const S = swap && i >= half ? T2 : T1; return not ? !S.includes(v) : S.includes(v); }, W = []; const part = (m, S, O) => { const k = not ? Math.max(1, Math.round(m * .35)) : Math.max(1, Math.round(m * (.4 + r() * .2))); let L; do L = shuffle(r, [...Array.from({ length:k }, (_, i) => S[i % S.length]), ...Array.from({ length:m - k }, (_, i) => O[i % O.length])]); while (W.at(-1) === L[0] || L.some((v, i) => i && v === L[i - 1] && m > 3 && k <= m / 2)); W.push(...L); };
      if (swap) { part(half, T1, shuffle(r, [T2[0], ...rest])); part(half, T2, shuffle(r, [T1[0], ...rest])); } else part(n, T1, shuffle(r, two || not ? rest : [K[1], ...rest]));
      const pw = 560, B = { x:pw + 40, w:b.w - pw - 40 }, z = b.h * .6, pause = 3, t0 = c.demo ? 1 : 3, S = []; let t = t0; W.forEach((v, i) => { if (swap && i === half) t += pause; S.push(t); t += d + .3; });
      const sw = swap ? S[half] - pause : 0, h = b.h / 2, who = (id, k, y, o) => ({ id, type:'img', key:A.who + k, ...(k === '拍' ? { frames:[A.who + '開', A.who + '拍'], beat:.55 } : {}), x:10, y:y + 12, w:250, h:h - 24, anim:'none', ...o }), pics = (id, L, y, o) => L.map((v, j) => P(id + (j + 1), v, 275 + (L.length > 1 ? j * 135 : 35), y + 24, L.length > 1 ? 130 : 200, h * .58, { anim:'none', ...o }));
      const row = (y, clap, L, id, o) => [who(id + '人', clap ? '拍' : '停', y, o), ...(L ? pics(id + '圖', L, y, o) : [T(id + '其他', '其他的', 270, y + 40, 280, h * .5, 74, { color:'@ink', anim:'none', ...o })]), T(id + '做', clap ? '拍手' : '停住', 270, y + h * .68, 280, h * .24, 62, { color:'@accent', one:true, anim:'none', ...o })];
      const pan = [R('規則底', 0, 0, pw, b.h, { r:36, fill:'@panel' }), R('規則線', 30, h - 2, pw - 60, 4, { r:2, fill:'@line' }), ...row(0, true, not ? null : T1, '拍', swap ? { to:sw } : {}), ...row(h, false, not ? T1 : null, '停', {}), ...(swap ? row(0, true, T2, '換', { from:sw, anim:'pop' }) : [])];
      let lx = -1; const els = W.map((v, i) => { let x; do x = int(r, 0, 2); while (x === lx); lx = x; const px = B.x + 20 + x * (B.w - z - 40) / 2, py = int(r, 10, Math.round(b.h - z - 10)); return P('出現' + (i + 1), v, px, py, z, z, { from:S[i], to:S[i] + d, anim:'pop' }); }), cn = W.filter(good).length;
      return { els:[...pan, R('舞台', B.x, 0, B.w, b.h, { r:36, fill:'@soft' }), ...(c.demo ? [] : [T('準備', not ? `只有${nm(T1[0])}不拍手` : `看到${T1.map(nm).join('和')}，拍手`, B.x + 60, b.h * .28, B.w - 120, b.h * .44, 120, { color:'@accent', anim:'pop', to:t0 - .3 })]), ...(swap ? [T('換規則', `換！改成${nm(T2[0])}`, B.x + 60, b.h * .24, B.w - 120, b.h * .5, 130, { ...TAG, r:40, anim:'pop', from:sw, to:S[half] - .3 })] : []), ...els, ...W.map((v, i) => ring('提示框' + (i + 1), good(v, i) ? [8, 8, pw - 16, h - 16] : [8, h + 8, pw - 16, h - 16], { from:S[i] + d * .6, to:S[i] + d + .2 })),
        ...cells({ x:B.x + 10, y:10, w:B.w - 20, h:b.h - 20 }, n, n > 6 ? Math.ceil(n / 2) : Math.ceil(n / 2)).flatMap((q, i) => { const s = Math.min(q.w * .8, q.h * .66); return [P('回顧' + (i + 1), W[i], q.x + (q.w - s) / 2, q.y + 6, s, s, { ans:true, anim:'pop', from:i * .08 }), T('回顧字' + (i + 1), good(W[i], i) ? '拍手' : '停住', q.x, q.y + s + 8, q.w, q.h - s - 14, 46, { ans:true, one:true, color:good(W[i], i) ? '@accent' : '@sub', anim:'fade', from:i * .08 })]; })],
        show:t + .2, self:true, cues:[...S.map(v => [v, 'pop']), ...(swap ? [[sw, 'alert']] : [])], ask:'一共拍了幾次？', answer:`拍 ${cn} 次`, sig:W.join(), spec:{ W, T1, T2, not, swap } }; } },
  change:{ tag:'選擇性注意力', name:{ elder:'哪裡變了', kid:'眨眼變變變', idd:'哪一個不見了' }, rule:c => c.aud === 'idd' ? '先記住，窗戶關上再打開，少了哪一個' : '先記住，窗戶關上再打開，找出哪裡變了', steps:['仔細看一遍', '窗戶關上，想一想', '說出哪裡變了'], tip:'看的時候可以小聲唸出名稱，比較好記。每一題變法不一樣，先看清楚問題再找。',
    make(r, b, c){ const n = by(c, [4, 6, 8], [4, 6, 8], [2, 3, 4]), cols = n > 4 ? n / 2 : n, mode = c.demo || c.aud === 'idd' && c.lv < 2 ? 'gone' : pick(r, c.aud === 'idd' ? ['gone', 'new'] : c.lv ? ['gone', 'color', 'swap', 'other'] : ['gone', 'color', 'other']), see = c.aud === 'idd' ? 6 : [6, 6, 5.5][c.lv], t = see + 1.5, Q = cells({ x:30, y:20, w:b.w - 60, h:b.h - 40 }, n, cols).map(q => inCell(q, .8)); let p = some(r, pool(c, n + 1), n + 1), L = p.slice(0, n), N = [...L], i = int(r, 0, n - 1), hit = [i], ans, ask;
      if (mode === 'color') { const k = pick(r, A.tint), [h, h2] = some(r, HUES, 2); p = p.filter(v => kindOf(v) !== k); L = p.slice(0, n); while (L.length < n) L.push(pick(r, A.items.filter(v => !L.includes(v) && kindOf(v) !== k))); L[i] = tint(k, h); N = [...L]; N[i] = tint(k, h2); ask = '哪一個變顏色了？'; ans = `${k}，${h}色變${h2}色`; }
      else if (mode === 'swap') { let j; do j = int(r, 0, n - 1); while (j === i); [N[i], N[j]] = [N[j], N[i]]; hit = [i, j].sort((x, y) => x - y); ask = '哪兩個換位置了？'; ans = hit.map(v => nm(L[v])).join('和'); }
      else if (mode === 'other') { N[i] = p[n]; ask = '哪一個被換掉了？'; ans = `${nm(L[i])}變成${nm(N[i])}`; }
      else if (mode === 'new') { ask = '多了哪一個？'; ans = nm(L[i]); } else { ask = '哪一個不見了？'; ans = nm(L[i]); }
      const name = (k, q, id, o) => A.label ? [T(id, nm(k), q[0] - 30, q[1] + q[3] - 4, q[2] + 60, 62, 48, { one:true, color:'@ink', anim:'none', ...o })] : [], z = c => b.w / 6, wn = Math.ceil(b.w / (b.h / 2)), ww = b.w / wn;
      return { els:[R('桌面', 0, 0, b.w, b.h, { r:36, fill:'@panel' }), ...L.flatMap((k, j) => mode === 'new' && j === i ? [] : [P('前' + (j + 1), k, ...Q[j], { anim:'pop', from:j * .1, to:see + .9 }), ...name(k, Q[j], '前名' + (j + 1), { to:see + .9 })]), ...N.flatMap((k, j) => mode === 'gone' && j === i ? [] : [P('後' + (j + 1), k, ...Q[j], { anim:'none', from:see + .9 }), ...name(k, Q[j], '後名' + (j + 1), { from:see + .9 })]),
        ...Array.from({ length:wn * 2 }, (_, j) => P('窗' + (j + 1), '窗板', (j % wn) * ww, Math.floor(j / wn) * b.h / 2, ww, b.h / 2, { stretch:true, anim:'none', from:see + (j % wn) * .06, to:t - (wn - j % wn) * .05 })), ...(mode === 'gone' ? [P('答案圖', L[i], ...Q[i], { ans:true, anim:'pop' })] : []), ...hit.map((h, j) => ring('正解' + (j + 1), Q[h], { ans:true, from:.15 }))],
        show:t, cue:'先記住，等一下會變', ask, answer:ans, cues:[[see, 'soft']], sig:mode + L.join(), spec:{ L, N, mode, hit } }; } },
  light:{ tag:'持續性注意力', name:{ elder:'照順序點名', kid:'亮燈密碼', idd:'照順序說' }, rule:'看它們亮起來的順序，再照順序說', steps:['看哪個先亮', '記住順序', '照順序說出來'], tip:'亮一個就小聲唸一個，會比較好記。也可以請學員走到前面，照順序指出來。',
    make(r, b, c){ const n = by(c, [4, 5, 6], [4, 6, 8], [2, 3, 4]), m = c.demo ? 2 : by(c, [3, 4, 5], [3, 4, 6], [2, 2, 3]), cols = n > 4 ? Math.ceil(n / 2) : n, K = some(r, pool(c, n), n), d = [1.25, 1.05, .85][c.lv] * pace(c), back = !c.demo && c.aud !== 'idd' && c.lv === 2 && r() < .5, S = []; while (S.length < m) { const v = int(r, 0, n - 1); if (S.at(-1) !== v && (c.lv === 2 && c.aud !== 'idd' || !S.includes(v))) S.push(v); }
      const g = 24, Q = cells({ x:20, y:10, w:b.w - 40, h:b.h - 20 }, n, cols).map(q => [q.x + g / 2, q.y + g / 2, q.w - g, q.h - g]), inn = q => { const z = Math.min(q[2], q[3]) * .74, t = A.label ? 40 : 0; return [q[0] + (q[2] - z) / 2, q[1] + (q[3] - z) / 2 - t, z, z]; }, t0 = 1.6, O = back ? [...S].reverse() : S;
      return { els:[...Q.flatMap((q, i) => [R('燈' + (i + 1), ...q, { fill:'@soft', stroke:'@line', sw:4 }), P('物' + (i + 1), K[i], ...inn(q), { anim:'pop', from:i * .1 }), ...(A.label ? [T('物名' + (i + 1), nm(K[i]), q[0], q[1] + q[3] - 92, q[2], 76, 56, { one:true, color:'@ink', anim:'none' })] : [])]), ...S.flatMap((v, i) => { const o = { from:t0 + i * (d + .25), to:t0 + i * (d + .25) + d }; return [R('亮' + (i + 1), ...Q[v], { ...o, fill:'#ffd84d', stroke:'@accent', sw:14, anim:'pop' }), P('亮物' + (i + 1), K[v], ...inn(Q[v]), { ...o, anim:'pop' })]; }),
        ...O.map((v, i) => { const k = O.slice(0, i).filter(x => x === v).length; return T('順序' + (i + 1), String(i + 1), Q[v][0] + 16 + k * 84, Q[v][1] + 16, 78, 78, 54, { ans:true, fill:'@accent', color:'#ffffff', r:39, pad:2, anim:'pop', from:i * .5 }); })], show:t0 + m * (d + .25), cue:'看它們亮起來的順序', ask:back ? '倒過來說，從最後一個開始' : '照順序說出來', cues:S.map((_, i) => [t0 + i * (d + .25), 'pop']), answer:O.map(v => nm(K[v])).join('、'), sig:O.map(v => K[v]).join() }; } },
  switch:{ tag:'交替性注意力', name:{ elder:'說顏色，說名稱', kid:'規則換換換' }, rule:'看上面的牌子，說顏色或說名稱', steps:['先看牌子寫什麼', '再看圖', '馬上說出來'], tip:'牌子換的時候最容易說錯，這就是在練習「轉換」。全班一起說，說錯的人帶大家再說一次。',
    make(r, b, c){ const n = c.demo ? 4 : by(c, [4, 6, 8], [6, 8, 10], [4, 4, 4]), d = [3, 2.4, 1.9][c.lv] * pace(c), M = Array.from({ length:n }, (_, i) => c.demo || c.lv === 0 ? +(i >= n / 2) : c.lv === 1 ? Math.floor(i / 2) % 2 : int(r, 0, 1)), flip = r() < .5; if (c.lv === 2 && !c.demo) for (let i = 2; i < n; i++) if (M[i] === M[i - 1] && M[i] === M[i - 2]) M[i] = 1 - M[i]; if (flip && !c.demo) M.forEach((v, i) => M[i] = 1 - v);
      const K = []; while (K.length < n) { const k = pick(r, A.tint), h = pick(r, HUES), p = K.at(-1); if (p && (p[0] === k || p[1] === h)) continue; K.push([k, h]); } const say = i => M[i] ? K[i][0] : K[i][1] + '色', t0 = .8, at = i => t0 + i * d, hh = b.h * .24, z = b.h * .7, cols = n > 5 ? n / 2 : n;
      return { els:[R('牌底', 0, 0, b.w, b.h, { r:36, fill:'@panel' }), ...K.flatMap(([k, h], i) => { const o = { from:at(i), to:at(i + 1) }; return [T('牌子' + (i + 1), M[i] ? '說名稱' : '說顏色', b.w * .3, 18, b.w * .4, hh, hh * .66, { ...(M[i] ? { fill:'@ink', color:'@bg' } : { fill:'@accent', color:'#ffffff' }), r:30, one:true, anim:i && M[i] === M[i - 1] ? 'none' : 'pop', ...o }), P('圖' + (i + 1), tint(k, h), (b.w - z) / 2, hh + 24, z, z, { anim:'pop', ...o })]; }),
        ...cells({ x:20, y:16, w:b.w - 40, h:b.h - 32 }, n, cols).flatMap((q, i) => { const s = Math.min(q.w * .8, q.h * .66); return [P('回顧' + (i + 1), tint(...K[i]), q.x + (q.w - s) / 2, q.y, s, s, { ans:true, anim:'pop', from:i * .1 }), T('回顧字' + (i + 1), say(i), q.x + 10, q.y + s + 6, q.w - 20, q.h - s - 14, 56, { ans:true, one:true, ...(M[i] ? { fill:'@ink', color:'@bg' } : { fill:'@accent', color:'#ffffff' }), r:20, pad:8, anim:'fade', from:i * .1 })]; })],
        show:at(n), self:true, cues:M.map((v, i) => [at(i), i && v !== M[i - 1] ? 'alert' : 'pop']), cue:'看牌子，說顏色或說名稱', ask:'你都說對了嗎？', answer:'一起對答案，再說一次', sig:K.join() + M.join(''), spec:{ K, M } }; } },
  both:{ tag:'分配性注意力', name:{ elder:'左右一起顧', kid:'兩邊都要看' }, rule:'左右兩邊同時出現，兩邊都要數', steps:['記住兩邊要數什麼', '左右輪流看', '說出兩邊的數量'], tip:'一個人顧兩邊很難，可以先分兩組各看一邊，熟了再自己顧兩邊。',
    make(r, b, c){ const n = c.demo ? 3 : by(c, [3, 4, 6], [4, 5, 7], [3, 3, 3]), d = [2, 1.7, 1.35][c.lv] * pace(c), K = some(r, pool(c, 6), 6), same = c.lv === 0, tg = [K[0], same ? K[0] : K[1]], w = (b.w - 40) / 2, kk = [0, 1].map(() => int(r, 1, n - 1)), L = tg.map((t, s) => { const o = same ? K.slice(1, 4) : [tg[1 - s], ...K.slice(2, 4)]; return shuffle(r, [...Array(kk[s]).fill(t), ...Array.from({ length:n - kk[s] }, (_, i) => o[i % o.length])]); }), t0 = 2.6, z = b.h * .5, off = c.lv ? d * .3 : 0;
      return { els:[0, 1].flatMap(s => { const x = s * (w + 40); return [R('區' + (s + 1), x, 0, w, b.h, { r:36, fill:s ? '@soft' : '@panel' }), T('區名' + (s + 1), (s ? '右邊數' : '左邊數') + nm(tg[s]), x + 170, 20, w - 200, 120, 66, { one:true, align:'left', color:'@accent', anim:'none' }), P('區圖' + (s + 1), tg[s], x + 30, 16, 128, 128, { anim:'none' }),
          ...L[s].map((v, i) => { const a = t0 + i * (d + .25) + s * off; return P((s ? '右' : '左') + (i + 1), v, x + 30 + r() * (w - z - 60), 150 + r() * (b.h - z - 165), z, z, { anim:'pop', from:a, to:a + d }); }), ...cells({ x:x + 20, y:160, w:w - 40, h:b.h - 180 }, n, n > 3 ? Math.ceil(n / 2) : n).flatMap((q, i) => { const p = inCell(q, .82); return [P((s ? '右' : '左') + '回顧' + (i + 1), L[s][i], ...p, { ans:true, anim:'pop', from:i * .1 }), ...(L[s][i] === tg[s] ? [ring((s ? '右' : '左') + '圈' + (i + 1), p, { ans:true, sw:9, from:i * .1 + .1 })] : [])]; })]; }),
        show:t0 + n * (d + .25) + off, cue:same ? `兩邊的${nm(tg[0])}，一共幾個？` : `左邊數${nm(tg[0])}，右邊數${nm(tg[1])}`, ask:same ? `${nm(tg[0])}一共幾個？` : '左邊幾個？右邊幾個？', cues:L[0].map((_, i) => [t0 + i * (d + .25), 'pop']), answer:same ? `一共 ${kk[0] + kk[1]} 個` : `左邊 ${kk[0]} 個，右邊 ${kk[1]} 個`, sig:tg.join() + kk.join(), spec:{ L, tg, same } }; } },
  open:{ tag:'集中性注意力', name:{ elder:'窗戶慢慢開', kid:'窗戶後面是誰', idd:'窗戶後面是什麼' }, rule:c => c.aud === 'elder' && c.lv ? '窗戶開一下就關，記住裡面是什麼' : '窗戶一扇一扇打開，猜裡面是什麼', steps:c => c.aud === 'elder' && c.lv ? ['窗戶打開，看一眼', '關上了，記在心裡', '說出答案'] : ['看露出來的地方', '跟右邊比一比', '猜出是哪一個'], tip:'猜到的人先不要說，比手勢告訴帶領者。可以問：你是看到哪裡猜出來的？',
    make(r, b, c){ if (c.aud === 'elder' && c.lv) return openHard(r, b, c);
      const n = by(c, [3, 4, 6], [3, 4, 6], [2, 3, 4]), g = c.aud === 'idd' ? 2 : c.lv === 2 ? 4 : 3, near = !c.demo && c.lv > 0 && c.aud !== 'idd' && r() < .4; let K = some(r, pool(c, n), n); if (near) { const k = pick(r, A.tint); K = [...some(r, HUES, Math.min(3, n)).map(h => tint(k, h)), ...K.filter(v => kindOf(v) !== k)].slice(0, n); } const t = K[0], L = shuffle(r, K), F = b.h, step = (c.aud === 'idd' ? 1.8 : [1.5, 1.6, 1.1][c.lv]) * pace(c) * (c.demo ? .5 : 1), mid = (g - 1) / 2, O = shuffle(r, [...Array(g * g).keys()]).sort((x, y) => { const q = v => Math.hypot(v % g - mid, Math.floor(v / g) - mid) > 1 ? 0 : 1; return g === 2 ? 0 : q(x) - q(y); }), s = F / g, t0 = 1.4;
      return { els:[R('窗內', 60, 0, F, F, { r:20, fill:'@panel' }), P('藏起來', t, 60 + F * .08, F * .08, F * .84, F * .84, { anim:'none' }), ...O.map((v, i) => P('窗' + (i + 1), '窗板', 60 + (v % g) * s, Math.floor(v / g) * s, s, s, { stretch:true, anim:'none', to:t0 + i * step })), ...options({ x:F + 110, y:0, w:b.w - F - 110, h:b.h }, L, [L.indexOf(t)], { cols:n > 4 ? 3 : n > 2 ? 2 : 1 })], show:t0 + (O.length - 1) * step * .6, hide:t0 + (O.length - 1) * step, cues:O.map((_, i) => [t0 + i * step, 'tick']), cue:'窗戶後面是哪一個？', ask:'是右邊的哪一個？', answer:`${L.indexOf(t) + 1} 號，${near && TINT[kindOf(t)] ? (colorOf(t) ? full(t) : nm(t)) : nm(t)}`, sig:t + L.join() }; } },
  match:{ tag:'集中性注意力', name:{ idd:'找一樣的' }, rule:'看左邊，右邊哪一個一樣', steps:['看左邊的東西', '跟右邊比一比', '指出一樣的'], tip:'先請學員說出左邊的名稱，再去右邊找。可以準備真的東西一起比對。',
    make(r, b, c){ const n = [2, 3, 4][c.lv], col = !c.demo && c.lv > 0 && r() < .5; let K; if (col) { const k = pick(r, A.tint); K = some(r, HUES, n).map(h => tint(k, h)); } else K = some(r, pool(c), n); const t = K[0], L = shuffle(r, K), name = col ? full(t) : nm(t);
      return { els:[R('樣本底', 0, 0, 560, b.h, { r:36, fill:'@panel' }), P('樣本', t, 90, 50, 380, 380, { anim:'pop', idle:1 }), T('樣本名', name, 20, 460, 520, 150, 84, { one:true, color:'@accent', anim:'fade', from:.4 }), ...options({ x:610, y:0, w:b.w - 610, h:b.h }, L, [L.indexOf(t)], { cols:n === 4 ? 2 : n, full:col, el:{ from:1.6 } })], show:2.4, cue:'哪一個一樣？', ask:`哪一個是${name}？`, answer:`${L.indexOf(t) + 1} 號，${name}`, sig:t + L.join() }; } },
  shadow:{ tag:'集中性注意力', name:{ kid:'影子是誰', idd:'影子是什麼' }, rule:c => c.lv ? '影子等一下會消失，記住它的形狀' : '看影子的形狀，找出是哪一個', steps:['看影子的形狀', '記住特別的地方', '說出是哪一個'], tip:'可以問：影子哪裡最特別？有沒有尖尖的、圓圓的地方？',
    make(r, b, c){ const n = by(c, [3, 4, 6], [3, 4, 6], [2, 3, 4]), K = some(r, A.items, n), t = K[0], L = shuffle(r, K), hide = c.lv > 0 && !c.demo, to = hide ? 1 + [0, 4, 2.6][c.lv] * pace(c) : 0;
      return { els:[R('影子底', 0, 0, 560, b.h, { r:36, fill:'@panel' }), P('影子', '影' + t, 70, 100, 420, 420, { anim:'pop', ...(hide ? { to } : { idle:1 }) }), ...(hide ? [T('影子問', '？', 70, 100, 420, 420, 300, { color:'@accent', anim:'pop', from:to, when:'q' })] : []), P('答案圖', t, 70, 100, 420, 420, { ans:true, anim:'pop' }), ...options({ x:610, y:0, w:b.w - 610, h:b.h }, L, [L.indexOf(t)], { cols:n > 4 ? 3 : n === 4 ? 2 : n, el:{ from:hide ? to : 1.2 } })], show:(hide ? to : 1.2) + .6, cue:hide ? '記住影子的形狀' : '這是誰的影子？', ask:'影子是哪一個？', answer:`${L.indexOf(t) + 1} 號，${nm(t)}`, sig:t + L.join() }; } },
  use:{ tag:'集中性注意力', name:{ idd:'要用哪一個' }, rule:'看清楚要做什麼，選出要用的東西', steps:['聽清楚要做什麼', '看一看每一樣', '選出要用的'], tip:'選好以後，請學員做一次動作，例如假裝刷牙、撐傘。能拿真的東西練習更好。',
    make(r, b, c){ const two = c.lv === 2 && !c.demo, [q, a, no = []] = pick(r, two ? USE2 : USE1), W = [].concat(a), n = two ? 4 : [2, 3][Math.min(c.lv, 1)], L = shuffle(r, [...W, ...some(r, A.items.filter(v => !W.includes(v) && !no.includes(v)), n - W.length)]), hit = W.map(v => L.indexOf(v)).sort((x, y) => x - y);
      return { els:[T('情境', q, 0, 0, b.w, 160, 104, { fill:'@panel', color:'@ink', r:36, anim:'down', one:true }), ...options({ x:60, y:190, w:b.w - 120, h:b.h - 190 }, L, hit, { cols:n, el:{ from:1.4 } })], show:2.2, cue:two ? '選出要用的兩樣東西' : '要用哪一個？', ask:two ? '是哪兩個？' : '是哪一個？', answer:hit.map(i => `${i + 1} 號，${nm(L[i])}`).join('和 '), sig:q }; } }
};
/* 情境題：最後一欄是也說得通的東西，不拿來當干擾 */
const USE1 = [['下雨了，要帶什麼？', '雨傘', ['帽子']], ['要刷牙，用哪一個？', '牙刷', ['杯子', '毛巾']], ['要喝水，用哪一個？', '杯子'], ['出門要鎖門，用哪一個？', '鑰匙'], ['洗完臉，用什麼擦乾？', '毛巾'], ['要打電話，用哪一個？', '手機'], ['出門走路，腳上穿什麼？', '鞋子'], ['買東西要付錢，拿哪一個？', '錢包', ['手機', '背包']], ['東西很多，要裝在哪裡？', '背包', ['錢包', '腳踏車']], ['太陽很大，頭上戴什麼？', '帽子', ['雨傘']], ['想知道幾點，看哪一個？', '鬧鐘', ['手機']], ['房間很熱，要開哪一個？', '電扇'], ['字看不清楚，要戴什麼？', '眼鏡', ['手機']]];
const USE2 = [['早上刷牙洗臉，拿哪兩樣？', ['牙刷', '毛巾'], ['杯子', '眼鏡']], ['下雨天走路出門，要哪兩樣？', ['雨傘', '鞋子'], ['背包', '手機', '錢包', '鑰匙', '帽子']], ['太陽很大去跑步，穿戴哪兩樣？', ['帽子', '鞋子'], ['眼鏡', '毛巾', '杯子', '雨傘', '手機']], ['去買菜，要付錢、要裝菜？', ['錢包', '背包'], ['手機', '腳踏車']], ['出門鎖門、打電話，要哪兩樣？', ['鑰匙', '手機']], ['要喝水、要看時間，用哪兩樣？', ['杯子', '鬧鐘'], ['手機']]];
const nameT = (ty, cfg) => TYPES[ty].name[cfg.aud];

/* ---------- 組頁面 ---------- */
function whoAt(cfg, i){ if (cfg.who === 'teams') return cfg.teams[i % cfg.teams.length]; if (cfg.who === 'names' && cfg.names.length) return cfg.names[i % cfg.names.length]; return ''; }
const person = (id, L, x, y, w, h, o = {}) => ({ id, type:'img', key:A.who + L[0], ...(L.length > 1 ? { frames:L.map(k => A.who + k), beat:.55 } : {}), x, y, w, h, anim:'none', ...o });
/* 等比例縮小一組元件，示範頁用 */
const fitEl = (e, k, x, y, dt) => ({ ...e, x:x + e.x * k, y:y + e.y * k, w:e.w * k, h:e.h * k, ...(e.size ? { size:e.size * k } : {}), ...(e.r ? { r:e.r * k } : {}), ...(e.sw ? { sw:e.sw * k } : {}), ...(e.pad != null ? { pad:e.pad * k } : e.fill && e.type === 'text' ? { pad:24 * k } : {}), from:(e.from || 0) + dt, ...(e.to != null ? { to:e.to + dt } : {}), ...(e.path ? { path:e.path.map(p => [p[0] + dt, p[1] * k, p[2] * k]) } : {}) });
function buildDeck(cfg){
  setAud(cfg.aud); OWN = Object.fromEntries((cfg.pics || []).map(p => [p.key, p.name]));
  const pages = [], add = p => (pages.push(p), p), ty = cfg.types[0], D = TYPES[ty], used = [], box = { w:1740, h:655 }, name = nameT(ty, cfg);
  const gen = (tag, c) => { let q; for (let k = 0; k < 20; k++) { q = D.make(rng(`${cfg.seed}/${cfg.aud}/${ty}/${cfg.lv}/${tag}/${k}`), box, c); if (!used.slice(-6).includes(q.sig)) break; } used.push(q.sig); return q; };
  const base = `${cfg.seed}/${cfg.aud}/${ty}/${cfg.lv}`;
  if (cfg.cover) add({ key:`cover/${cfg.aud}/${ty}`, kind:'cover', name:'封面', dur:5, els:coverEls(cfg, name) });
  if (cfg.info) add(infoPage(cfg, ty, D));
  if (cfg.rules) add(rulePage(cfg, ty, D, name, gen));
  for (let i = 0; i < cfg.count; i++) {
    const last = cfg.count > 2 && i === cfg.count - 1, up = cfg.ramp && cfg.lv > 0 && cfg.aud !== 'idd' && cfg.count > 1 ? i / (cfg.count - 1) : 0, q = gen('q' + i, { ...cfg, i, fast:1 - (ty === 'track' && cfg.aud === 'elder' ? .15 : .28) * up }), who = whoAt(cfg, i), think = q.self ? q.show + 1.2 : Math.max(q.show + cfg.sec, (q.hide || 0) + 2), x0 = 90, y0 = 165;
    const els = [T('玩法', q.cue || name, 90, 32, 1190, 112, 76, { align:'left', one:true, color:'@ink', anim:'none' }), T('題號', last ? '最後一題' : `${i + 1} / ${cfg.count}`, 1590, 42, 240, 92, 46, { one:true, align:'right', color:last ? '@accent' : '@sub', anim:'none', bold:last })];
    for (const e of q.els) { const { ans, ...o } = e; els.push({ ...o, x:e.x + x0, y:e.y + y0, ...(ans ? { when:'a' } : {}) }); }
    const say = els.findIndex(e => e.id === '換目標'), late = say < 0 ? [] : els.splice(say, 1);
    if (who) els.push(T('輪到誰', who, 1290, 44, 290, 88, 48, { fill:'@accent', color:'#ffffff', r:44, anim:'pop' }));
    els.push(person('帶領人', ['看'], 90, 832, 180, 196, { when:'q' }), person('拍手人', ['開', '拍'], 90, 832, 180, 196, { when:'a' }), T('專心看', q.mem || ['change', 'light', 'shadow'].includes(ty) ? '仔細看，記下來' : ty === 'switch' ? '大聲說出來' : ty === 'go' ? '準備好你的手' : '眼睛看這裡', 290, 840, 1540, 166, 76, { when:'q', fill:'@soft', color:'@sub', bold:false, r:30, anim:'none', to:q.show }), T('問題', q.ask, 290, 840, 1540, 166, 96, { one:true, when:'q', ...TAG, r:30, anim:'pop', from:q.show }), T('答案', q.answer, 290, 840, 1540, 166, 104, { one:true, when:'a', fill:'@accent', color:'#ffffff', r:30, anim:'pop' }),
      R('倒數條底', 90, 1036, 1740, 18, { r:9, fill:'@line', when:'q' }), { id:'倒數條', type:'bar', x:90, y:1036, w:1740, h:18, r:9, fill:'@accent', when:'q', anim:'none' });
    els.push(...late);
    add({ key:`${base}/q${i}`, kind:'q', ty, name:`${name} ${i + 1}`, think, ans:Math.max(cfg.ans, q.self ? 6 : 0), dur:think + Math.max(cfg.ans, q.self ? 6 : 0), last, cues:q.cues || [], els, note:`規則：${val(D.rule, cfg)}\n問題：${q.ask}\n答案：${q.answer}\n練習重點：${D.tag}\n帶領提示：${D.tip}` });
  }
  if (cfg.end) add({ key:'end/' + cfg.aud, kind:'end', name:'結尾', dur:6, els:endEls(cfg) });
  for (const p of pages) applyEdits(p, cfg.edits);
  return pages;
}
function applyEdits(p, edits){ const E = edits && edits[p.key]; if (!E) return; p.els = p.els.filter(e => !(E.del || []).includes(e.id)).map(e => E.set && E.set[e.id] ? { ...e, ...E.set[e.id] } : e).concat((E.add || []).map(e => ({ ...e }))); }
function coverEls(cfg, name){
  const L = some(rng(cfg.types[0] + cfg.aud), A.items, 2);
  return [R('封面底', 0, 0, 800, 1080, { r:0, fill:'@panel' }), person('封面人物', ['開', '拍'], 60, 130, 680, 900, { anim:'left' }), ...L.map((k, i) => P('封面圖' + (i + 1), k, [30, 560][i], [50, 50][i], 210, 210, { anim:'pop', from:.6 + i * .25, idle:1 })),
    T('標題', cfg.title, 870, 150, 970, 340, 150, { align:'left', color:'@ink', anim:'up', from:.3 }), T('玩法名稱', name, 870, 515, 970, 150, 100, { align:'left', color:'@accent', anim:'up', from:.6 }), T('副標題', cfg.sub, 870, 690, 970, 90, 52, { align:'left', color:'@sub', bold:false, anim:'fade', from:.9 }), T('單位', cfg.org, 870, 890, 970, 80, 44, { align:'left', color:'@sub', bold:false, anim:'fade', from:1.1 })];
}
function endEls(cfg){
  return [R('結尾底', 0, 0, 800, 1080, { r:0, fill:'@panel' }), person('結尾人物', ['開', '拍'], 60, 90, 680, 940, { anim:'left' }), T('結尾標題', A.end[0], 870, 130, 970, 200, 140, { align:'left', color:'@ink', anim:'pop' }), T('結尾提問', A.end[1], 870, 380, 970, 390, 88, { align:'left', color:'@accent', anim:'up', from:.5 }), T('結尾單位', cfg.org, 870, 850, 970, 80, 44, { align:'left', color:'@sub', bold:false, anim:'fade', from:.9 }),
    ...(MUSIC[cfg.music] ? [T('音樂出處', MUSIC[cfg.music][2] ? musicCredit(cfg.music) : `音樂：${MUSIC[cfg.music][1]}，Kevin MacLeod（incompetech.com），CC BY 4.0`, 870, 985, 990, 50, 28, { align:'left', color:'@sub', bold:false, anim:'fade', from:1.2, vid:true })] : [])];
}
function infoPage(cfg, ty, D){
  return { key:`intro/${cfg.aud}/${ty}`, kind:'info', name:'怎麼玩', dur:9, note:`練習重點：${D.tag}\n這是團體活動教材，不是診斷或治療，不要承諾療效。`, els:[T('標題', '專心看，一起玩', 110, 36, 1700, 150, 116, { color:'@ink', anim:'down' }),
    ...[[['看'], '看清楚'], [['停'], '想一想'], [['開', '拍'], '再回答']].flatMap(([f, big], i) => { const x = 95 + i * 580, d = .4 + i * 1.2; return [R('圖底' + (i + 1), x + 15, 205, 540, 450, { r:36, fill:'@panel', anim:'fade', from:d }), person('插圖' + (i + 1), f, x + 35, 218, 500, 430, { anim:'pop', from:d }), T('步驟' + (i + 1), big, x, 665, 570, 125, 94, { color:'@accent', anim:'up', from:d + .2 }), T('玩法' + (i + 1), val(D.steps, cfg)[i], x, 790, 570, 80, 54, { one:true, color:'@ink', bold:false, anim:'up', from:d + .3 })]; }),
    T('好處', A.use, 110, 908, 1700, 118, 64, { one:true, fill:'@soft', color:'@ink', r:24, anim:'fade', from:4 })] };
}
function rulePage(cfg, ty, D, name, gen){
  const q = gen('demo', { ...cfg, demo:true, lv:Math.min(cfg.lv, 1) }), k = .78, x = 90 + 1740 * (1 - k), y = 285, dt = .4, t = (q.self ? q.show : Math.max(q.show + 2.5, q.hide || 0)) + dt, rule = val(D.rule, cfg), els = [T('玩法名稱', name, 90, 32, 1740, 130, 104, { align:'left', one:true, color:'@ink', anim:'left' }), T('規則', rule, 90, 165, 1740, 92, 62, { align:'left', one:true, color:'@accent', anim:'up', from:.2 }), person('示範人', ['看'], 90, 300, 340, 520, { anim:'pop' })];
  for (const e of q.els) { const { ans, when, ...o } = e, n = fitEl(o, k, x, y, ans ? t : dt); n.id = '示範' + e.id; if (when === 'q' || q.self && e.to == null && /^(問題字)/.test(e.id)) n.to = Math.min(n.to ?? 1e9, t); els.push(n); }
  els.push(T('問', q.ask, 90, 850, 850, 170, 76, { ...TAG, r:30, one:true, anim:'pop', from:q.show + dt }), T('正確示範', q.answer, 980, 850, 850, 170, 76, { one:true, color:'#ffffff', fill:'@accent', r:30, anim:'right', from:t }));
  return { key:`rule/${cfg.aud}/${ty}/${cfg.lv}`, kind:'rule', ty, name:name + '　規則', dur:t + 4.5, cues:(q.cues || []).map(([a, b]) => [a + dt, b]), els, note:`規則：${rule}\n練習重點：${D.tag}\n帶領提示：${D.tip}` };
}

/* ---------- 繪圖 ---------- */
const mcv = document.createElement('canvas').getContext('2d');
const fnt = (s, b) => `${b === false ? 500 : 900} ${s}px ${FONT}`;
const cache = new Map();
/* 自動斷行並縮到放得下，PPT 也用同一個字級 */
function fitText(e){
  const k = [e.text, e.w, e.h, e.size, e.bold, e.pad, e.one].join('|'); if (cache.has(k)) return cache.get(k);
  const pad = e.pad ?? (e.fill ? 24 : 0), mw = e.w - pad * 2, out = { size:e.size, lines:[] }, LH = 1.25;
  for (let s = e.size; ; s *= .94) {
    mcv.font = fnt(s, e.bold); const L = []; let wide = false;
    for (const para of String(e.text).split('\n')) { let cur = '';
      for (const w of para.match(/[A-Za-z0-9.,'’–-]+|\s|[^\s]/gu) || ['']) {
        if (cur && mcv.measureText(cur + w).width > mw && !/^[，。、；：？！」）]$/.test(w)) { L.push(cur.trimEnd()); cur = w.trim(); } else cur += w;
        if (mcv.measureText(w).width > mw) wide = true; }
      L.push(cur); }
    if (((!wide && !(e.one && L.length > String(e.text).split('\n').length)) && (L.length === 1 ? s * 1.0 : L.length * s * LH) <= e.h * 1.06) || s < 16) { out.size = s; out.lines = L; break; }
  }
  if (cache.size > 3000) cache.clear(); cache.set(k, out); return out;
}
const LIT = { '#e0262d':'#ff6a6a', '#1f5fd0':'#5ea2ff', '#1c9a4b':'#43cf7c', '#8439b5':'#c58bf2', '#c21f26':'#ff8585', '#f0761b':'#ff9147' };   // 黑板底用較亮的顏色
const col = (v, th) => { if (!v) return v; if (v[0] !== '@') return th === THEMES.board && LIT[v] || v; return v === '@accent' ? (th === THEMES.board ? LITA : ACCENT) : th[v.slice(1)]; };
const inkOn = (e, th) => th === THEMES.board && e.fill === '@accent' ? '#10232b' : col(e.color || '@ink', th);
const ease = t => 1 - Math.pow(1 - t, 3), back = t => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
function rr(x, e){ x.beginPath(); x.roundRect(e.x, e.y, e.w, e.h, Math.min(e.r || 0, e.w / 2, e.h / 2)); }
function imgSize(i){ return [i.naturalWidth || i.width, i.naturalHeight || i.height]; }
/* 移動：path 是 [秒, 位移x, 位移y]，點與點之間等速 */
function shift(e, t){ const p = e.path; if (!p) return [0, 0]; if (t <= p[0][0]) return [p[0][1], p[0][2]]; for (let i = 1; i < p.length; i++) if (t < p[i][0]) { const a = p[i - 1], b = p[i], k = (t - a[0]) / (b[0] - a[0] || 1); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; } return [p.at(-1)[1], p.at(-1)[2]]; }
const moved = (e, t) => { if (!e.path) return e; const [x, y] = shift(e, t); return { ...e, x:e.x + x, y:e.y + y }; };
let FT = 0;   // 這一頁的時間，決定動作做到第幾格
function contain(e){ const i = IMG[e.frames ? e.frames[Math.floor(FT / e.beat) % e.frames.length] : e.key]; if (!i) return null; if (e.stretch) return { i, x:e.x, y:e.y, w:e.w, h:e.h }; const [w, h] = imgSize(i), s = Math.min(e.w / w, e.h / h); return { i, x:e.x + (e.w - w * s) / 2, y:e.y + (e.h - h * s) / 2, w:w * s, h:h * s }; }

function drawEl(x, e, th, prog, frac){
  if (e.type === 'text') {
    if (e.fill || e.stroke) { rr(x, e); if (e.fill) { x.fillStyle = col(e.fill, th); x.fill(); } if (e.stroke) { x.lineWidth = e.sw; x.strokeStyle = col(e.stroke, th); x.stroke(); } }
    const f = fitText(e), pad = e.pad ?? (e.fill ? 24 : 0), lh = f.size * 1.25; x.font = fnt(f.size, e.bold); x.fillStyle = inkOn(e, th); x.textBaseline = 'alphabetic'; x.textAlign = e.align || 'center';
    const tx = e.align === 'left' ? e.x + pad : e.align === 'right' ? e.x + e.w - pad : e.x + e.w / 2, y0 = e.y + e.h / 2 - (f.lines.length - 1) * lh / 2 + f.size * .37;
    f.lines.forEach((l, i) => x.fillText(l, tx, y0 + i * lh));
  } else if (e.type === 'rect') { rr(x, e); if (e.fill) { x.fillStyle = col(e.fill, th); x.fill(); } if (e.stroke) { x.lineWidth = e.sw; x.strokeStyle = col(e.stroke, th); x.stroke(); }
  } else if (e.type === 'bar') { if (frac > 0) { rr(x, { ...e, w:Math.max(e.h, e.w * frac) }); x.fillStyle = frac < .25 ? '#e0262d' : col(e.fill, th); x.fill(); }
  } else if (e.type === 'img') { const c = contain(e); if (c) { const q = e.frames && e.frames.length > 1 ? .035 * Math.max(0, 1 - FT / e.beat % 1 * 3.5) : 0; x.drawImage(c.i, c.x - c.w * q / 2, c.y + c.h * q, c.w * (1 + q), c.h * (1 - q)); } else { x.strokeStyle = th.line; x.lineWidth = 4; x.strokeRect(e.x, e.y, e.w, e.h); } }
}
/* 一頁裡會換內容的時間點：編輯與縮圖用。沒有換內容就只有一段 */
function stages(p){ const end = p.kind === 'q' ? p.think : 1e6, L = [...new Set(p.els.filter(e => e.to != null && e.when !== 'a').map(e => e.to))].sort((a, b) => a - b).filter(v => v < end - .05), o = []; for (const v of L) if (!o.length || v - o.at(-1) > .3) o.push(v); return [...o, end].map(v => v - .02); }
const visAt = (p, e, T) => { const inA = p.kind === 'q' && T >= p.think; return !(e.when === 'a' && !inA || e.when === 'q' && inA || e.to != null && T >= e.to || e.when !== 'a' && (e.from || 0) > T); };
const stillT = (p, s) => s === 'a' ? p.think + 99 : typeof s === 'number' ? s : stages(p)[0];
/* t＝這一頁經過的秒數；still＝不跑動畫（縮圖、編輯用），值為 'q' 或 'a' */
function drawPage(x, p, t, theme, still){
  const th = THEMES[theme]; FT = still ? 0 : Math.max(0, t); x.fillStyle = th.bg; x.fillRect(0, 0, VW, VH);
  const inA = still ? false : p.kind === 'q' && t >= p.think;
  if (still) { const T = stillT(p, still); for (const e of p.els) if (visAt(p, e, T)) drawEl(x, moved(e, T), th, 1, 1); return; }
  for (let e of p.els) {
    if (e.when === 'a' && !inA || e.when === 'q' && inA) continue;
    const lt = (e.when === 'a' ? t - p.think : t) - (e.from || 0); if (lt < 0 || (e.to != null && t >= e.to)) continue;
    e = moved(e, t); const an = e.anim || 'fade', d = an === 'none' ? 0 : .5, k = d ? Math.min(1, lt / d) : 1, z = ease(k); x.save();
    if (k < 1) { x.globalAlpha = Math.min(1, k * 2.2); const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
      if (an === 'pop') { const s = Math.max(.01, back(k)); x.translate(cx, cy); x.scale(s, s); x.translate(-cx, -cy); }
      else if (an === 'up') x.translate(0, (1 - z) * 90); else if (an === 'down') x.translate(0, (z - 1) * 140);
      else if (an === 'left') x.translate((z - 1) * 220, 0); else if (an === 'right') x.translate((1 - z) * 220, 0);
    } else if (e.idle && !e.path) { const a = Math.min(1, lt - d), cx = e.x + e.w / 2, cy = e.y + e.h; x.translate(cx, cy + Math.sin(lt * 2.6) * 5 * a); x.rotate(Math.sin(lt * 1.9) * .018 * a); x.translate(-cx, -cy); }
    drawEl(x, e, th, k, p.kind === 'q' ? Math.max(0, 1 - t / p.think) : 1); x.restore();
  }
}
/* ---------- 音效：播放與 MP4 共用 ---------- */
function pageSounds(p){ const s = []; if (p.kind === 'q') { s.push([.05, 'pop']); for (let i = 3; i >= 1; i--) if (p.think - i > .6) s.push([p.think - i, 'tick']); s.push(...(p.cues || []), [p.think, 'ding']); } else s.push([.05, 'soft'], ...(p.cues || [])); return s.filter(v => v[1] !== 'soft2'); }
/* ---------- 背景音樂（檔案在 music/，要用時才載入；其餘為 Kevin MacLeod，CC BY 4.0） ---------- */
/* 第三欄有值＝本站自己編曲演奏（值為曲的出處；原曲皆屬公有領域，不含歌詞、不用現成錄音）；第四欄＝只出現在哪一種對象的選單 */
const DENG = '鄧雨賢作曲';
const MUSIC = {
  bee:['小蜜蜂', '小蜜蜂', '德國傳統曲調', 'kid'], star:['小星星', '小星星', '法國傳統曲調', 'kid'], tiger:['兩隻老虎', '兩隻老虎', '法國傳統曲調', 'kid'], farm:['王老先生有塊地', '王老先生有塊地', '美國傳統曲調', 'kid'],
  joy:['歡樂頌', '歡樂頌', '貝多芬作曲', 'idd'], jasmine:['茉莉花', '茉莉花', '江蘇民謠', 'idd'], train:['丟丟銅仔', '丟丟銅仔', '宜蘭民謠', 'idd'], saints:['聖者進行曲', '聖者進行曲', '美國傳統歌曲', 'idd'],
  four:['四季紅', '四季紅', DENG], moon:['月夜愁', '月夜愁', DENG], wang:['望春風', '望春風', DENG], rain:['雨夜花', '雨夜花', DENG], funk:['活潑放克', 'Funkorama'], warm:['溫暖輕快', 'Wholesome'], chill:['輕鬆自在', 'Chill Wave'], care:['無憂無慮', 'Carefree'], riley:['快樂散步', 'Life of Riley'] };
const musicFor = k => Object.keys(MUSIC).filter(m => !MUSIC[m][3] || MUSIC[m][3] === k);
const musicCredit = k => MUSIC[k][2] ? `音樂：〈${MUSIC[k][1]}〉，${MUSIC[k][2]}，注意力動畫教案生成器重新編曲（純演奏，無歌詞）` : `Music: "${MUSIC[k][1]}" by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ (edited to loop)`;
const bgmVol = c => c.mvol / 100 * .8;
async function bgmBuffer(ac, k){
  if (!window.BGM?.[k]) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = `music/${k}.js`; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('音樂沒有載入')); }; document.head.append(s); });
  const b = atob(BGM[k].split(',')[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return ac.decodeAudioData(u.buffer);
}
const duck = (g, v, at) => { g.setTargetAtTime(v * .35, at, .04); g.setTargetAtTime(v, at + .9, .25); };   // 公布答案時音樂先變小聲
function sfx(ac, out, kind, at){
  const note = (f, d, len, v, ty = 'sine') => { const o = ac.createOscillator(), g = ac.createGain(); o.type = ty; o.frequency.value = f; g.gain.setValueAtTime(0, at + d); g.gain.linearRampToValueAtTime(v, at + d + .008); g.gain.exponentialRampToValueAtTime(.0008, at + d + len); o.connect(g).connect(out); o.start(at + d); o.stop(at + d + len + .02); };
  ({ alert:() => { note(660, 0, .14, .2, 'triangle'); note(990, .12, .14, .2, 'triangle'); note(1320, .24, .3, .2, 'triangle'); }, pop:() => { note(520, 0, .12, .16, 'triangle'); note(780, .05, .12, .12, 'triangle'); }, beat:() => { note(880, 0, .09, .22, 'triangle'); }, tick:() => note(1150, 0, .05, .13, 'triangle'), ding:() => { note(784, 0, .5, .18); note(1175, .1, .7, .18); }, soft:() => { note(392, 0, .5, .1); note(587, .08, .6, .08); } })[kind]();
}
