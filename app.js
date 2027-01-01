/* 頁面控制：設定、播放器、編輯器、下載 */
'use strict';
{
const $ = i => document.getElementById(i), mk = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; };
const DOI = d => 'https://doi.org/' + d;
const FACTS = [
  ['練什麼，就進步什麼', '43 篇腦力訓練研究、2,636 人的分析中，練過的項目會進步，但對注意力測驗和日常功能的幫助並不明顯。', '帶法：玩完一定要連到生活，例如過馬路、找東西。', 'Nguyen 2022', '10.1007/s11065-021-09515-2'],
  ['長者：看得更快、更準', '17 篇試驗的分析顯示，練習「快速看清楚周圍」後，處理速度與注意力有進步。部分作者與訓練產品有利益關係，解讀要保留。', '帶法：先求看清楚，再慢慢加快。', 'Edwards 2018', '10.1016/j.neubiorev.2017.11.004'],
  ['幼兒：練習有機會幫助專注', '4 歲和 6 歲兒童做了 5 天的注意力練習，專注的表現和腦波變得比較成熟。', '帶法：一次短短的，天天玩比一次玩很久好。', 'Rueda 2005', '10.1073/pnas.0506897102'],
  ['過動症：不能取代治療', '36 篇隨機試驗的分析中，由不知情的人評分時，過動症整體症狀沒有改善，不專心只有小幅改善。', '帶法：當成課堂活動，治療仍要照醫療團隊的計畫。', 'Westwood 2023', '10.1038/s41380-023-02000-7'],
  ['智能或發展障礙兒童', '76 位兒童的試驗中，「從一堆東西裡找目標」有小幅進步，並維持 3 個月；長時間專注則沒有進步。', '帶法：先玩找一找、配對，時間短一點。', 'Kirk 2016', '10.1111/jcpp.12615'],
  ['智能障礙青年成人', '15 人的小型前導研究用虛擬實境做練習，工作記憶和抑制有進步，持續注意力沒有。人數少，還需要更多研究。', '帶法：用真實的日常物品，做完就實際演練。', 'Trigueiro 2024', '10.3390/healthcare12171705']];
const REFS = [
  ['Nguyen L, et al. 腦力訓練遷移效果的統合分析，43 篇研究。Neuropsychol Rev. 2022.', '10.1007/s11065-021-09515-2'],
  ['Nguyen L, et al. 高齡者執行功能訓練的統合分析，64 篇研究。Psychol Bull. 2019.', '10.1037/bul0000196'],
  ['Edwards JD, et al. 有效視野（UFOV）訓練的系統性回顧與統合分析。Neurosci Biobehav Rev. 2018.', '10.1016/j.neubiorev.2017.11.004'],
  ['Rueda MR, et al. 兒童執行注意力的訓練、發展與遺傳影響。Proc Natl Acad Sci U S A. 2005.', '10.1073/pnas.0506897102'],
  ['Westwood SJ, et al. 過動症電腦化認知訓練的統合分析，36 篇隨機試驗。Mol Psychiatry. 2023.', '10.1038/s41380-023-02000-7'],
  ['Kirk HE, et al. 智能與發展障礙兒童注意力訓練的隨機試驗。J Child Psychol Psychiatry. 2016.', '10.1111/jcpp.12615'],
  ['Trigueiro MJ, et al. 智能障礙青年成人虛擬實境認知訓練的前導研究。Healthcare (Basel). 2024.', '10.3390/healthcare12171705'],
  ['Wilkinson KM, et al. 同色圖示放在一起，對唐氏症與自閉症者搜尋的影響。Am J Speech Lang Pathol. 2019.', '10.1044/2019_AJSLP-19-0006']];
const WAYS = {
  elder:[['先看清楚，再求快', '第一輪不計時也沒關係。大家都找得到，再把作答時間縮短。'], ['位置和燈光先弄好', '螢幕不要反光，視力不好的人坐前面，戴上平常的眼鏡。'], ['說出來，全場一起對', '答案公布後，請大家一起說一次。答錯的人也跟著說對一次。'], ['最後連到生活', '問一句：「您在家找東西，都怎麼找？」讓練習跟生活有關。']],
  kid:[['一次短短的', '學齡前大約玩 5 到 8 題就休息。想再玩，下次再繼續。'], ['先動一動再開始', '原地跳 10 下、深呼吸一次，再坐下來看螢幕，比較容易專心。'], ['稱讚「怎麼做到的」', '說「你一直看著它」，比說「你好棒」更有用。'], ['輪流當小老師', '答對的人說說看，自己是用什麼方法記住的。']],
  idd:[['老師先做一次', '先示範，再一起做，最後讓學員自己試。規則一次只說一句。'], ['用真的東西一起看', '畫面出現牙刷，就拿真的牙刷出來，看一看、摸一摸、做一次。'], ['等久一點', '多等 5 到 10 秒再提示。可以用指的、點頭或拿實物回答，不一定要說話。'], ['當大人對待', '用平常說話的語氣，不用疊字。讓學員選想玩哪一種。']] };
for (const i of document.querySelectorAll('img[data-art]')) i.src = window.ART[i.dataset.art];
$('facts').append(...FACTS.map(([h, t, d, s, doi]) => mk('div', {}, mk('h3', { textContent:h }), mk('p', { textContent:t }), mk('p', { className:'do', textContent:d }), mk('a', { href:DOI(doi), target:'_blank', rel:'noopener', textContent:s }))));
$('refs').append(...REFS.map(([t, d]) => mk('li', {}, t + ' ', mk('a', { href:DOI(d), target:'_blank', rel:'noopener', textContent:d }))));

/* ---------- 狀態 ---------- */
const BASE = { lv:1, ramp:true, sec:10, ans:4, count:8, who:'all', teams:['A 隊', 'B 隊'], names:[], sub:'注意力團體活動', org:'', theme:'white', cover:true, info:true, rules:true, end:true, sound:true, music:'warm', mvol:50, pptAuto:true, vh:1080, manual:false, pics:[], imgs:{}, edits:{}, seed:'d1' };
const TITLE = { elder:'眼睛看仔細', kid:'專心小偵探', idd:'一起專心看' };
const defOf = k => ({ ...structuredClone(BASE), ...AUD[k].def, aud:k, types:[AUD[k].types[0]], title:TITLE[k] });
const KEY = 'attention-lesson-v1-';
/* 三種對象各自記住設定；沒有 mv 的舊設定若還是舊預設曲，就改用新的預設曲 */
const load = k => { const c = defOf(k); try { const s = JSON.parse(localStorage.getItem(KEY + k) || '{}'); if (!s.mv && s.music === { kid:'riley', idd:'warm' }[k]) delete s.music; Object.assign(c, s); } catch (_) {} c.aud = k; c.mv = 2; if (c.music !== 'off' && !musicFor(k).includes(c.music)) c.music = AUD[k].def.music; c.manual = false; c.types = c.types.filter(t => AUD[k].types.includes(t)).slice(0, 1); if (!c.types.length) c.types = [AUD[k].types[0]]; return c; };
let C = load('elder');
let saveT, warned = false; const save = () => { clearTimeout(saveT); const k = C.aud, v = JSON.stringify(C); saveT = setTimeout(() => { try { if (document.body.dataset.aud) localStorage.setItem(KEY + k, v); } catch (_) { if (!warned) { warned = true; toast('圖片太多，重新整理後可能不會保留，請先下載'); } } }, 300); };
const toast = m => { const t = $('toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 4200); };
const mmss = s => { s = Math.round(s); return `${Math.floor(s / 60)} 分 ${String(s % 60).padStart(2, '0')} 秒`; };

let deck = [], cur = 0, t = 0, playing = false, last = 0, editing = false, phase = 'q', selId = null, busy = false, hold = false;
const cx = $('cv').getContext('2d');

function rebuild(keep = true){
  const key = keep && deck[cur] ? deck[cur].key : null; deck = buildDeck(C);
  const i = key ? deck.findIndex(p => p.key === key) : 0; cur = i >= 0 ? i : Math.min(cur, deck.length - 1); if (!keep) t = 0;
  $('total').textContent = `共 ${deck.length} 頁，影片約 ${mmss(deck.reduce((a, p) => a + p.dur, 0))}`;
  film(); paint(); save();
}
/* ---------- 設定欄 ---------- */
function syncUI(){
  for (const k of ['sec', 'ans', 'count', 'title', 'sub', 'org']) $(k).value = C[k];
  for (const k of ['cover', 'info', 'rules', 'end', 'sound', 'ramp', 'pptAuto', 'manual']) $(k).checked = C[k];
  for (const k of ['lv', 'who', 'vh']) for (const b of $(k).children) b.setAttribute('aria-pressed', String(b.dataset.v === String(C[k])));
  $('secO').textContent = `${C.sec} 秒`; $('ansO').textContent = `${C.ans} 秒`; $('countO').textContent = `${C.count} 題`;
  [...$('lv').children].forEach((b, i) => b.textContent = A.lv[i]); $('lvHint').textContent = A.lvh[C.lv]; $('rampL').hidden = C.aud === 'idd' || C.lv === 0;
  for (const b of $('aud').children) b.setAttribute('aria-pressed', String(b.dataset.v === C.aud));
  $('teams').value = C.teams.join('、'); $('names').value = C.names.join('、'); $('teamsL').hidden = C.who !== 'teams'; $('namesL').hidden = C.who !== 'names';
  for (const b of $('theme').children) b.setAttribute('aria-pressed', String(b.dataset.v === C.theme));
  for (const b of document.querySelectorAll('.types button')) b.setAttribute('aria-pressed', String(C.types.includes(b.dataset.v)));
  $('tyCount').textContent = `一次玩一種，現在選的是「${nameT(C.types[0], C)}」`; score(); pics();
  const on = !!MUSIC[C.music]; for (const b of $('music').children) b.setAttribute('aria-pressed', String(b.dataset.v === C.music)); $('mvol').value = C.mvol; $('mvolO').textContent = C.mvol + '%'; $('mvolL').hidden = $('creditP').hidden = !on; $('mus').checked = on; if (on) $('credit').textContent = musicCredit(C.music);
}
const set = (o, keep = true) => { Object.assign(C, o); syncUI(); rebuild(keep); };
for (const k of ['sec', 'ans', 'count']) $(k).oninput = e => set({ [k]:+e.target.value });
for (const k of ['title', 'sub', 'org']) $(k).oninput = e => { C[k] = e.target.value; const E = C.edits[k === 'org' ? 'end' : 'cover']; rebuild(); fonts(); };
for (const k of ['cover', 'info', 'rules', 'end', 'sound', 'ramp', 'pptAuto', 'manual']) $(k).onchange = e => set({ [k]:e.target.checked });
for (const k of ['lv', 'who', 'vh']) $(k).onclick = e => { const v = e.target.dataset.v; if (!v) return; set({ [k]:k === 'who' ? v : +v }, k !== 'lv'); };
const split = v => v.split(/[、,，\n]+/).map(s => s.trim()).filter(Boolean);
$('teams').onchange = e => { set({ teams:split(e.target.value).slice(0, 4) }); if (!C.teams.length) set({ teams:[...BASE.teams] }); fonts(); };
$('names').onchange = e => { set({ names:split(e.target.value).slice(0, 60) }); fonts(); };
$('theme').append(...Object.entries(THEMES).map(([k, v]) => { const b = mk('button', { type:'button', textContent:v.name, onclick:() => set({ theme:k }) }); b.dataset.v = k; b.style.background = v.bg; b.style.color = v.ink; return b; }));
$('shuffle').onclick = () => { stop(); C.seed = 's' + Date.now().toString(36); set({}, false); toast('題目換好了'); };

/* 玩法卡：每張都是真的小動畫 */
let tiles = [];
const tileIO = new IntersectionObserver(es => es.forEach(e => { const o = tiles.find(x => x.c === e.target); if (o) o.vis = e.isIntersecting; }));
function makeTiles(){ tileIO.disconnect(); $('types').replaceChildren(); tiles = A.types.map(k => { const D = TYPES[k], c = mk('canvas', { width:480, height:200 }), b = mk('button', { type:'button', onclick:() => { if (C.types[0] === k) return; stop(); set({ types:[k] }, false); } }, c, mk('div', {}, mk('em', { textContent:D.tag }), mk('b', { textContent:nameT(k, C) }), mk('small', { textContent:val(D.rule, C) }))); b.dataset.v = k; $('types').append(b); tileIO.observe(c); return { k, c, n:0, at:-1e9, vis:true }; }); }
/* ---------- 背景音樂 ---------- */
let bg = null, bgLoad = null, trial = 0;   // bg＝目前接上喇叭的那首
const actx = () => { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); return ac; };
function bgm(){
  const k = MUSIC[C.music] ? C.music : null, want = !!k && (playing && !busy || trial > performance.now());
  if (bg && bg.k !== k) { const o = bg; bg = null; o.g.gain.setTargetAtTime(0, ac.currentTime, .08); o.s.stop(ac.currentTime + .5); }
  if (want && !bg && bgLoad !== k) { bgLoad = k; bgmBuffer(actx(), k).then(b => { if (C.music !== k) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(ac.destination); s.start(); bg = { k, s, g, v:-1 }; }).catch(() => toast('音樂沒有載入，請檢查網路')).finally(() => { if (bgLoad === k) bgLoad = null; }); }
  if (bg) { const v = want ? bgmVol(C) : 0; if (v !== bg.v) { bg.v = v; bg.g.gain.cancelScheduledValues(ac.currentTime); bg.g.gain.setTargetAtTime(v, ac.currentTime, want ? .15 : .1); } }
}
const pickMusic = k => { set({ music:k }); trial = k === 'off' || playing ? 0 : performance.now() + 8000; if (trial) actx(); };
const makeMusic = () => $('music').replaceChildren(...[...musicFor(C.aud).map(k => [k, MUSIC[k][0]]), ['off', '不要音樂']].map(([k, n]) => { const b = mk('button', { type:'button', textContent:n, onclick:() => pickMusic(k) }); b.dataset.v = k; return b; }));
$('mvol').oninput = e => set({ mvol:+e.target.value }); makeMusic(); let lastM = {}; $('mus').onchange = e => { if (!e.target.checked) lastM[C.aud] = C.music; set({ music:e.target.checked ? lastM[C.aud] || AUD[C.aud].def.music : 'off' }); };
$('copyC').onclick = async () => { try { await navigator.clipboard.writeText($('credit').textContent); toast('已複製，貼到 YouTube 說明欄就可以'); } catch (_) { const r = document.createRange(); r.selectNodeContents($('credit')); getSelection().removeAllRanges(); getSelection().addRange(r); toast('已選取這行字，請按複製'); } };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
function tileDraw(o, now, i){
  if (now - (o.at || -1e9) < 90) return; o.at = now;
  const L = 9, n = calm ? 0 : Math.floor((now / 1000 + i * .9) / L), tt = calm ? 2.9 : (now / 1000 + i * .9) % L;
  if (o.n !== n || !o.p) { o.n = n; const q = TYPES[o.k].make(rng(`tile${o.k}${n}`), { w:1740, h:655 }, { ...defOf(C.aud), types:[o.k], lv:C.aud === 'idd' ? 0 : 1, demo:true }); o.p = { kind:'x', els:q.els.filter(e => !e.ans).map(e => ({ ...e, x:e.x + 10, y:e.y + 35, idle:0, when:undefined })) }; }
  const x = o.c.getContext('2d'), s = 480 / 1760; x.setTransform(s, 0, 0, s, 0, 0); drawPage(x, o.p, tt, 'white');
}
/* ---------- 播放器 ---------- */
let ac = null; const beep = k => { if (k === 'ding' && bg?.v > 0) duck(bg.g.gain, bg.v, ac.currentTime + .01); if (!C.sound) return; try { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); sfx(ac, ac.destination, k, ac.currentTime + .01); } catch (_) {} };
function paint(){ const p = deck[cur]; if (!p) return; const still = editing ? phase : !playing && t === 0 ? 'q' : null; drawPage(cx, p, t, C.theme, still);
  $('pos').textContent = `${cur + 1} / ${deck.length}`; $('play').textContent = playing ? (hold ? (p.kind === 'q' && t < p.think ? '揭曉答案' : '繼續') : '暫停') : '播放'; selBox(); }
function goto(i, keepPlay){ closeInl(); cur = Math.max(0, Math.min(deck.length - 1, i)); t = 0; hold = false; selId = null; phase = 'q'; if (!keepPlay) playing = false; if (editing) panel(); mark(); paint(); }
function stop(){ playing = false; hold = false; paint(); }
function toggle(){ if (editing) $('edit').click(); if (!playing) { if (cur === deck.length - 1 && t >= deck[cur].dur - .05) goto(0); playing = true; hold = false; last = performance.now(); if (t === 0) beep('soft'); }
  else if (hold) advance(); else playing = false; paint(); }
function advance(){ const p = deck[cur]; hold = false; if (p.kind === 'q' && t < p.think) { t = p.think; beep('ding'); } else if (cur < deck.length - 1) goto(cur + 1, true); else { playing = false; } paint(); }
function step(now){
  requestAnimationFrame(step); bgm(); if (!document.body.dataset.aud) return; tiles.forEach((o, i) => o.vis && tileDraw(o, now, i));
  if (!playing || busy) { last = now; return; }
  const p = deck[cur], dt = Math.min(.1, (now - last) / 1000), a = t; last = now;
  if (hold) return; t += dt; for (const [s, k] of pageSounds(p)) if (s > a && s <= t && !(C.manual && k === 'ding')) beep(k);
  if (C.manual) { if (p.kind === 'q' && a < p.think && t >= p.think) { t = p.think - .001; hold = true; } else if (t >= p.dur) { t = p.dur - .001; hold = true; } }
  else if (t >= p.dur) { if (cur < deck.length - 1) goto(cur + 1, true); else { t = p.dur; playing = false; } }
  paint();
}
$('play').onclick = toggle; $('prev').onclick = () => goto(cur - 1, playing); $('next').onclick = () => { if (playing && deck[cur].kind === 'q' && t < deck[cur].think) { hold = true; advance(); } else goto(cur + 1, playing); };
$('stage').onclick = e => { if (!editing) toggle(); };
const pl = $('player'), isMax = () => pl.classList.contains('max');
$('full').onclick = async () => { if (isMax()) { pl.classList.remove('max'); if (document.fullscreenElement) document.exitFullscreen(); } else { pl.classList.add('max'); try { await pl.requestFullscreen(); } catch (_) {} } $('full').textContent = isMax() ? '離開全螢幕' : '全螢幕'; };
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) { pl.classList.remove('max'); $('full').textContent = '全螢幕'; } });
document.addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'checkbox') return;
  if (editing && selId && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); return remove(selId); }
  if (e.key === 'Escape' && isMax()) { pl.classList.remove('max'); $('full').textContent = '全螢幕'; }
  if (e.target.tagName === 'BUTTON' && e.key === ' ' && !isMax()) return;
  if (e.key === ' ') { e.preventDefault(); toggle(); } else if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); $('next').click(); } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); $('prev').click(); } });
const pts = {}; function score(){ $('score').replaceChildren(...(C.who === 'teams' ? C.teams : []).map(n => mk('button', { type:'button', title:'按一下加 1 分，最後一關加 2 分，按右鍵扣 1 分', onclick:() => { pts[n] = (pts[n] || 0) + (deck[cur]?.last ? 2 : 1); score(); }, oncontextmenu:e => { e.preventDefault(); pts[n] = Math.max(0, (pts[n] || 0) - 1); score(); } }, n, mk('b', { textContent:pts[n] || 0 })))); }

/* 縮圖列 */
const filmIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) thumb(e.target); }), { rootMargin:'200px' });
function thumb(c){ const p = deck[+c.dataset.i]; if (!p) return; const x = c.getContext('2d'); x.setTransform(320 / VW, 0, 0, 320 / VW, 0, 0); drawPage(x, p, 0, C.theme, 'q'); filmIO.unobserve(c); }
function film(){ const f = $('film'); while (f.children.length > deck.length) f.lastChild.remove();
  deck.forEach((p, i) => { let b = f.children[i]; if (!b) { const c = mk('canvas', { width:320, height:180 }); c.dataset.i = i; b = mk('button', { type:'button', onclick:() => goto(i) }, c, mk('span')); f.append(b); } b.lastChild.textContent = `${i + 1}　${p.name}`; filmIO.unobserve(b.firstChild); filmIO.observe(b.firstChild); }); mark(false); }
function mark(scroll = true){ [...$('film').children].forEach((b, i) => { const on = i === cur; b.setAttribute('aria-current', String(on)); if (on && scroll) { const f = $('film'); f.scrollLeft = b.offsetLeft - f.offsetLeft - f.clientWidth / 2 + 82; } }); }

/* ---------- 編輯器 ---------- */
const hist = []; const snap = () => { hist.push(JSON.stringify(C.edits)); if (hist.length > 60) hist.shift(); };
const EB = () => { const k = deck[cur].key; return C.edits[k] ||= { set:{}, del:[], add:[] }; };
const sel = () => deck[cur]?.els.find(e => e.id === selId);
function put(o){ const E = EB(), a = E.add.find(e => e.id === selId); if (a) Object.assign(a, o); else E.set[selId] = { ...E.set[selId], ...o }; rebuild(); }
$('undo').onclick = () => { closeInl(); if (!hist.length) return toast('沒有可以復原的編輯'); C.edits = JSON.parse(hist.pop()); selId = null; rebuild(); if (editing) panel(); };
$('edit').onclick = () => { closeInl(); editing = !editing; playing = false; hold = false; selId = null; phase = 'q'; t = 0; $('edit').setAttribute('aria-pressed', String(editing)); $('edit').textContent = editing ? '完成編輯' : '編輯這一頁'; $('editor').hidden = !editing; if (editing) panel(); paint(); };
const now = e => moved(e, stillT(deck[cur], phase));
const shown = a => visAt(deck[cur], a, stillT(deck[cur], phase));
const geo = () => { const c = $('cv').getBoundingClientRect(), o = $('stage').getBoundingClientRect(); return { k:c.width / VW, l:c.left - o.left, t:c.top - o.top, W:o.width, H:o.height }; };
const place = (n, e, g) => Object.assign(n.style, { left:g.l + e.x * g.k + 'px', top:g.t + e.y * g.k + 'px', width:e.w * g.k + 'px', height:e.h * g.k + 'px' });
function selBox(){ const s = $('sel'), e = editing && sel(), g = geo(); s.hidden = !e; if (e) place(s, now(e), g); boxes(g); if (inl) inlFit(); }
/* 編輯時每個方塊都有虛線框，右上角有叉叉；太小的方塊等滑鼠移過去或點選後才出現叉叉，免得擠成一團 */
let hov = null;
function boxes(g = geo()){
  const L = $('boxes'); L.hidden = !editing; if (!editing) return L.replaceChildren();
  const sig = JSON.stringify([g, cur, phase, deck[cur].els.filter(shown).map(now).map(e => [e.id, e.x, e.y, e.w, e.h])]); if (sig === L.sig && L.firstChild) return hot(); L.sig = sig;   // 位置沒變就不重畫，叉叉才不會按到一半消失
  const used = [], out = [];
  for (const e of deck[cur].els.filter(shown).map(now)) {
    const f = mk('div', { className:'bx' }), small = e.w * g.k < 56 || e.h * g.k < 34, b = mk('button', { type:'button', className:'x' + (small ? ' small' : ''), title:'移除', onmousedown:v => v.preventDefault(), onclick:v => { v.stopPropagation(); remove(e.id); } });
    b.dataset.id = e.id; b.setAttribute('aria-label', '移除' + (e.type === 'text' ? '文字「' + e.text + '」' : e.type === 'img' ? '圖片' : '色塊')); place(f, e, g);
    let x = Math.max(0, Math.min(g.W - 32, g.l + (e.x + e.w) * g.k - 16)), y = Math.max(0, Math.min(g.H - 32, g.t + e.y * g.k - 16));
    if (!small) { while (x > 34 && used.some(u => Math.abs(u[0] - x) < 32 && Math.abs(u[1] - y) < 32)) x -= 34; used.push([x, y]); }
    b.style.left = x + 'px'; b.style.top = y + 'px'; out.push(f, b);
  }
  L.replaceChildren(...out); hot();
}
const hot = () => { for (const b of $('boxes').querySelectorAll('.x')) b.classList.toggle('on', b.dataset.id === selId || b.dataset.id === hov); };
function remove(id){ closeInl(); snap(); const E = EB(), n = E.add.findIndex(a => a.id === id); if (n >= 0) E.add.splice(n, 1); else E.del.push(id); selId = hov = null; rebuild(); panel(); toast('已移除，按「復原編輯」可以救回來'); }
/* 點文字方塊，直接在畫面上打字 */
let inl = null;
function openInl(){
  const e = sel(); if (!e || e.type !== 'text' || inl) return; snap();
  const ta = mk('textarea', { value:e.text, spellcheck:false, rows:1 }); ta.setAttribute('aria-label', '修改文字');
  inl = { ta, was:e.text, id:e.id, box:mk('div', { id:'inl' }, ta) };
  ta.oninput = () => { put({ text:ta.value }); const p = $('edText'); if (p) p.value = ta.value; clearTimeout(ta.f); ta.f = setTimeout(() => { fonts(); }, 300); };
  ta.onkeydown = v => { if (v.key === 'Escape' && !v.isComposing) { v.stopPropagation(); ta.blur(); } };
  ta.onblur = () => closeInl(); $('stage').append(inl.box); inlFit(); ta.focus(); ta.select();
}
function inlFit(){
  const e = sel(); if (!e) return; const g = geo(), th = THEMES[C.theme], f = fitText(e), pad = (e.pad ?? (e.fill ? 24 : 0)) * g.k; place(inl.box, now(e), g);
  Object.assign(inl.box.style, { background:e.fill ? col(e.fill, th) : th.bg, padding:`0 ${pad}px` });
  Object.assign(inl.ta.style, { font:fnt(f.size * g.k, e.bold), lineHeight:1.25, color:inkOn(e, th), textAlign:e.align || 'center', height:'0' }); inl.ta.style.height = inl.ta.scrollHeight + 'px';
}
function closeInl(){ if (!inl) return; const { box, ta, was, id } = inl; inl = null; box.remove(); if (ta.value === was) hist.pop(); else if (!ta.value.trim()) { C.edits = JSON.parse(hist.pop()); remove(id); } }
new ResizeObserver(selBox).observe($('cv'));
const ptr = e => { const c = $('cv').getBoundingClientRect(); return [(e.clientX - c.left) / c.width * VW, (e.clientY - c.top) / c.height * VH]; };
let drag = null;
$('stage').addEventListener('pointerdown', e => { if (!editing || e.target.closest('.x, #inl')) return; closeInl(); const [x, y] = ptr(e), s = e.target.closest('#sel');
  if (!s) { const hit = deck[cur].els.filter(shown).map(now).reverse().filter(a => x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h), next = hit.find(a => a.type !== 'rect') || hit[0]; selId = next ? next.id : null; panel(); paint(); if (!next) return; }
  const a = sel(); snap(); drag = { x, y, a:{ x:a.x, y:a.y, w:a.w, h:a.h, size:a.size }, rs:e.target.tagName === 'I', id:e.pointerId, moved:false }; $('stage').setPointerCapture(e.pointerId); });
$('stage').addEventListener('pointermove', e => { if (!editing || drag) return; const [x, y] = ptr(e), m = 16 / geo().k, hit = deck[cur].els.filter(shown).map(now).reverse().filter(a => x >= a.x - m && x <= a.x + a.w + m && y >= a.y - m && y <= a.y + a.h + m), id = e.target.closest('.x')?.dataset.id || (hit.find(a => a.type !== 'rect') || hit[0])?.id || null; if (id !== hov) { hov = id; hot(); } });
$('stage').addEventListener('pointermove', e => { if (!drag) return; const [x, y] = ptr(e), dx = x - drag.x, dy = y - drag.y, a = drag.a; if (!drag.moved && Math.hypot(dx, dy) < 8) return; drag.moved = true;
  if (drag.rs) { const w = Math.max(40, a.w + dx), k = w / a.w; put({ w:Math.round(w), h:Math.round(Math.max(24, sel().type === 'img' ? a.h * k : a.h + dy)), ...(a.size && dy > 0 ? { size:Math.round(a.size * Math.max(1, Math.min(k, (a.h + dy) / a.h))) } : {}) }); } else put({ x:Math.round(a.x + dx), y:Math.round(a.y + dy) }); });
for (const ev of ['pointerup', 'pointercancel']) $('stage').addEventListener(ev, () => { const d = drag; drag = null; if (d && !d.moved) { hist.pop(); if (ev === 'pointerup' && !d.rs) openInl(); } });
function shrink(file, max = 900){ return new Promise((ok, no) => { const r = new FileReader(); r.onerror = no; r.onload = async () => { try { const i = await loadImg(r.result), s = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight)), c = mk('canvas', { width:Math.max(1, Math.round(i.naturalWidth * s)), height:Math.max(1, Math.round(i.naturalHeight * s)) }); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); ok(c.toDataURL(/png|webp|svg|gif/.test(file.type) ? 'image/png' : 'image/jpeg', .86)); } catch (e) { no(e); } }; r.readAsDataURL(file); }); }
async function addImg(file){ const u = await shrink(file), k = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); C.imgs[k] = u; IMG[k] = await loadImg(u); shade(k); return k; }
const fileBtn = (txt, fn) => { const i = mk('input', { type:'file', accept:'image/*', onchange:async () => { const f = i.files[0]; if (!f) return; try { await fn(await addImg(f)); } catch (_) { toast('這個圖片檔讀不到，請改用 JPG 或 PNG'); } i.value = ''; } }); i.setAttribute('aria-label', txt); return mk('label', { className:'btn file' }, txt, i); };
function panel(){
  const p = deck[cur], e = sel(), box = $('editor'), kids = [];
  const top = mk('div', { className:'tools' });
  const sg = stages(p); if (p.kind === 'q' || sg.length > 1) { const seg = mk('div', { className:'seg stg' }, ...[...sg.map((v, i) => [i ? v : 'q', sg.length > 1 ? `畫面 ${i + 1}` : '題目']), ...(p.kind === 'q' ? [['a', '答案']] : [])].map(([v, n]) => { const b = mk('button', { type:'button', textContent:n, onclick:() => { phase = v; selId = null; panel(); paint(); } }); b.setAttribute('aria-pressed', String(phase === v)); return b; })); top.append(seg); }
  const addEl2 = o => { snap(); const id = (o.type === 'img' ? '加圖' : '加字') + Date.now().toString(36); EB().add.push({ id, ...o, ...(p.kind === 'q' && phase === 'a' ? { when:'a' } : {}) }); selId = id; rebuild(); panel(); };
  top.append(mk('button', { type:'button', className:'btn', textContent:'加文字', onclick:() => addEl2({ type:'text', text:'輸入文字', x:660, y:460, w:600, h:140, size:80, color:'@ink', anim:'pop' }) }), fileBtn('加圖片', k => addEl2({ type:'img', key:k, x:710, y:300, w:500, h:460, anim:'pop' })),
    mk('button', { type:'button', className:'btn', textContent:'這一頁還原', onclick:() => { snap(); delete C.edits[p.key]; selId = null; rebuild(); panel(); } })); kids.push(top);
  if (!e) kids.push(mk('p', { textContent:'點文字可以直接打字修改，點右上角的叉叉可以移除。拖曳可以移動，拉橘色圓點可以放大縮小。' }));
  else {
    const tools = mk('div', { className:'tools' });
    if (e.type === 'text') {
      const ta = mk('textarea', { id:'edText', rows:2, value:e.text, onfocus:() => snap(), oninput:() => { put({ text:ta.value }); clearTimeout(ta.f); ta.f = setTimeout(fonts, 300); } }); kids.push(mk('label', {}, '文字內容', ta));
      const r = mk('input', { type:'range', min:20, max:600, value:e.size, onpointerdown:() => snap(), oninput:() => put({ size:+r.value }) }); tools.append(mk('label', { className:'sz' }, '字級', r));
      tools.append(mk('div', { className:'dots' }, ...['#1c1d26', '#ffffff', ...Object.values(COLORS)].map(c => { const b = mk('button', { type:'button', onclick:() => { snap(); put({ color:c }); } }); b.setAttribute('aria-label', '文字顏色 ' + c); b.style.background = c; return b; })));
    }
    if (e.type === 'img') tools.append(fileBtn('換成我的圖片', k => { snap(); put({ key:k, frames:null }); }));
    tools.append(mk('button', { type:'button', className:'btn', textContent:'刪除', onclick:() => remove(selId) }));
    kids.push(tools);
  }
  box.replaceChildren(...kids);
}
/* 自己的圖片 */
function pics(){ if ($('pics').contains(document.activeElement)) return; $('pics').replaceChildren(...C.pics.map((p, i) => { const n = mk('input', { value:p.name, ariaLabel:'圖片名稱', autocomplete:'off', oninput:() => { C.pics[i].name = n.value.trim() || '圖片' + (i + 1); rebuild(); }, onchange:fonts }); return mk('div', {}, mk('img', { src:C.imgs[p.key], alt:p.name }), n, mk('button', { type:'button', textContent:'移除', onclick:() => { C.pics.splice(i, 1); set({}); } })); })); }
$('picF').onchange = async e => { for (const f of [...e.target.files].slice(0, 30)) try { C.pics.push({ key:await addImg(f), name:f.name.replace(/\.[^.]+$/, '').slice(0, 8) }); } catch (_) { toast(`「${f.name}」讀不到，請改用 JPG 或 PNG`); } e.target.value = ''; if (C.pics.length && ['cup', 'use', 'switch', 'shadow'].includes(C.types[0])) { C.types = ['find']; toast(`已切換到「${nameT('find', C)}」，會用您的圖出題`); } set({}); fonts(); };

/* ---------- 下載 ---------- */
async function saveFile(blob, name){
  const embedded = window.claude && window.claude.use; if (embedded) { const d = await Promise.race([window.claude.use('downloads'), new Promise(r => setTimeout(r, 8000, null))]);
    if (d) { try { await d.save({ filename:name, data:blob }); return true; } catch (e) { if (e.code === 'declined') { toast('已取消儲存'); return false; } throw new Error('這個預覽頁無法存檔（' + e.code + '）'); } } }
  const u = URL.createObjectURL(blob); mk('a', { href:u, download:name }).click(); setTimeout(() => URL.revokeObjectURL(u), 60000); return true;
}
let ctl = null; const prog = (v, m) => { $('prog').querySelector('i').style.width = v * 100 + '%'; $('prog').querySelector('span').textContent = m; };
async function run(kind){
  if (busy) return; stop(); busy = true; ctl = { cancel:false }; $('dlP').disabled = $('dlV').disabled = true; $('prog').hidden = false; $('cancel').hidden = kind === 'ppt'; prog(0, '準備中');
  try { await fonts(); const cfg = structuredClone(C), d = buildDeck(cfg), blob = kind === 'ppt' ? await makePPTX(d, cfg, prog) : await makeMP4(d, cfg, prog, ctl);
    prog(1, '完成，正在存檔'); const nm = (C.title.replace(/[\\/:*?"<>|\n]/g, '') || '注意力') + '_' + nameT(C.types[0], C); if (await saveFile(blob, nm + (kind === 'ppt' ? '.pptx' : '.mp4'))) toast(`${kind === 'ppt' ? 'PPT' : 'MP4'} 做好了，${(blob.size / 1048576).toFixed(1)} MB${blob.noAudio ? '。這個瀏覽器不能加入音效，影片沒有聲音' : ''}`); return blob; }
  catch (e) { console.error(e); toast(e.message === 'cancel' ? '已取消製作' : '沒有做成：' + e.message); }
  finally { busy = false; $('dlP').disabled = $('dlV').disabled = false; $('prog').hidden = true; }
}
$('dlP').onclick = () => run('ppt'); $('dlV').onclick = () => run('mp4'); $('cancel').onclick = () => { if (ctl) ctl.cancel = true; };

/* ---------- 啟動 ---------- */
/* 中文網頁字型是分段載入的，畫到畫布前要先把用到的字載好 */
async function fonts(){ const s = new Set('0123456789秒題個隊ABCD'); for (const p of buildDeck(C)) for (const e of p.els) if (e.text) for (const c of e.text) s.add(c); for (const c of JSON.stringify([AUD, USE1, USE2]) + Object.keys(ART).join('') + Object.values(TYPES).map(D => JSON.stringify(D) + D.make + D.rule).join('')) if (c > '\u2fff') s.add(c); const a = [...s].join('');
  try { await Promise.race([Promise.all([document.fonts.load(`900 80px "Noto Sans TC"`, a), document.fonts.load(`500 40px "Noto Sans TC"`, a)]), new Promise(r => setTimeout(r, 6000))]); } catch (_) {} cache.clear(); tiles.forEach(o => { o.p = null; }); film(); paint(); }
/* 選對象 */
function choose(k, push = true){
  stop(); closeInl(); clearTimeout(saveT); if (editing) $('edit').click();
  if (!k) { delete document.body.dataset.aud; if (push) history.pushState(null, '', location.pathname + location.search); scrollTo(0, 0); return; }
  const c = load(k); for (const q of Object.keys(C)) delete C[q]; Object.assign(C, c); setAud(k); document.body.dataset.aud = k; hist.length = 0; selId = null; cur = 0; t = 0;
  const R = document.documentElement.style; R.setProperty('--navy', A.accent); R.setProperty('--tint', A.panel); $('nowWho').src = ART[A.who + '開'];
  $('way').replaceChildren(...WAYS[k].map(([h, p]) => mk('div', {}, mk('h3', { textContent:h }), mk('p', { textContent:p })))); $('wayT').textContent = `帶${A.n}的方法`;
  if (push && location.hash !== '#' + k) history.pushState(null, '', '#' + k);
  trial = 0; makeTiles(); makeMusic(); pics0().then(() => { rebuild(false); syncUI(); mark(false); fonts(); }); scrollTo(0, 0);
}
async function pics0(){ for (const [k, u] of Object.entries(C.imgs)) if (!IMG[k]) try { IMG[k] = await loadImg(u); shade(k); } catch (_) { delete C.imgs[k]; } C.pics = C.pics.filter(p => IMG[p.key]); }
const fromHash = () => { const k = location.hash.slice(1); choose(AUD[k] ? k : null, false); };
for (const b of document.querySelectorAll('[data-pick]')) b.onclick = () => choose(b.dataset.pick);
$('aud').append(...Object.entries(AUD).map(([k, a]) => { const b = mk('button', { type:'button', textContent:k === 'idd' ? '智能障礙者' : a.n, onclick:() => { if (C.aud !== k) choose(k); } }); b.dataset.v = k; return b; }));
addEventListener('popstate', fromHash);
(async () => {
  try { await loadAssets(); } catch (e) { toast('有插圖沒有載入，請重新整理'); }
  requestAnimationFrame(step); fromHash();
  let f = 0; if (!calm) setInterval(() => { f++; for (const i of document.querySelectorAll('img[data-f]')) i.src = ART[i.dataset.f.split(',')[f % 2]]; }, 620);
  window.ATT = { get deck(){ return deck; }, C, run, goto, buildDeck, set, choose, defOf, makePPTX, makeMP4 };
})();
}
