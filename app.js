/* 出海获客训练营 — 主程序：数据加载、路由、今天、课程、课、测验、术语表 */
window.App = (() => {
const TRACKS = {
  base: {name: tx('通用营销底座'), short: tx('通用'), color: '#4fb3d9'},
  apparel: {name: tx('服装外贸获客'), short: tx('服装外贸'), color: '#ff2e7e'},
  software: {name: tx('软件产品营销'), short: tx('软件'), color: '#7a6cff'}
};
const D = {lessons: [], byId: {}, units: {}, gloss: {}, glossList: [], plans: {}, subs: [], scenes: {}, phr: {items: [], topics: {}, byGloss: {}, byWord: {}},
  alt: {en: {byId: {}, units: {}, gloss: {}, plans: {}}, ja: {byId: {}, units: {}, gloss: {}, plans: {}}}};
const KEY = 'mk1';
let P = load();

function load() {
  let p = {};
  try { p = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  return Object.assign({track: 'both', done: {}, quiz: {}, steps: {}, tasks: {}, xp: 0, days: [], wrong: [], last: '', pd: {apparel: 1, software: 1}, draft: {}, tf: 'all'}, p);
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} side(); syncPush(); }
function today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function touch() { const t = today(); if (!P.days.includes(t)) { P.days.push(t); P.days = P.days.slice(-400); } }
function xp(n) { P.xp += n; touch(); }
function streak() {
  const s = new Set(P.days); let n = 0; const d = new Date();
  if (!s.has(today())) d.setDate(d.getDate() - 1);
  for (;;) { const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); if (!s.has(k)) break; n++; d.setDate(d.getDate() - 1); }
  return n;
}
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const $ = s => document.querySelector(s);
function toast(t) { const e = document.createElement('div'); e.className = 'toast'; e.textContent = t; document.body.appendChild(e); setTimeout(() => e.remove(), 1800); }

/* ---------- 轻量 markdown ---------- */
function inline(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (m, t, u) => '<a href="' + u + '" target="_blank" rel="noopener">' + t + '</a>');
}
function md(src) {
  const lines = String(src || '').split(/\n/); let out = '', list = '';
  const close = () => { if (list) { out += '</' + list + '>'; list = ''; } };
  for (const raw of lines) {
    const l = raw.trim();
    let m;
    if (!l) { close(); continue; }
    if ((m = l.match(/^[-*•]\s+(.*)/))) { if (list !== 'ul') { close(); out += '<ul>'; list = 'ul'; } out += '<li>' + inline(m[1]) + '</li>'; continue; }
    if ((m = l.match(/^\d+[.)、]\s*(.*)/))) { if (list !== 'ol') { close(); out += '<ol>'; list = 'ol'; } out += '<li>' + inline(m[1]) + '</li>'; continue; }
    if ((m = l.match(/^#{1,4}\s+(.*)/))) { close(); out += '<h3>' + inline(m[1]) + '</h3>'; continue; }
    close(); out += '<p>' + inline(l) + '</p>';
  }
  close(); return out;
}
function markTerms(html, terms) {
  if (!terms || !terms.length) return html;
  const seen = new Set();
  const list = terms.filter(t => D.gloss[t.toLowerCase()]).sort((a, b) => b.length - a.length);
  const parts = html.split(/(<[^>]+>)/); let inA = 0;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (p.startsWith('<')) { if (/^<(a|code)\b/i.test(p)) inA++; else if (/^<\/(a|code)>/i.test(p)) inA--; continue; }
    if (inA > 0 || !p) continue;
    let s = p;
    for (const t of list) {
      if (seen.has(t)) continue;
      const ascii = /^[\x00-\x7f]+$/.test(t);
      const re = new RegExp((ascii ? '(?<![A-Za-z0-9])' : '') + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (ascii ? '(?![A-Za-z0-9])' : ''));
      const m = s.match(re);
      if (m) { seen.add(t); s = s.slice(0, m.index) + '\u0001' + t + '\u0002' + s.slice(m.index + t.length); }
    }
    parts[i] = s.replace(/\u0001([^\u0002]+)\u0002/g, (m, t) => '<span class="term" tabindex="0" data-t="' + esc(t) + '">' + t + '</span>');
  }
  return parts.join('');
}

/* ---------- 数据 ---------- */
async function getJSON(f) {
  try { const r = await fetch('data/' + f, {cache: 'no-cache'}); if (!r.ok) return null; return await r.json(); } catch (e) { return null; }
}
// 先找当前语言的版本（lessons-base.en.json），没有就退回中文
async function getLang(f) { return ((LANG === 'en' || LANG === 'ja') && await getJSON(f.replace('.json', '.' + LANG + '.json'))) || getJSON(f); }
async function loadData() {
  const files = await Promise.all(['lessons-base.json', 'lessons-apparel.json', 'lessons-software.json', 'plan-apparel.json', 'plan-software.json', 'reddit-subs.json'].map(getLang));
  for (const f of files.slice(0, 3)) {
    if (!f) continue;
    for (const u of f.units || []) D.units[f.track + ':' + u.id] = u;
    for (const l of f.lessons || []) { l.track = f.track; D.lessons.push(l); D.byId[l.id] = l; }
    for (const g of f.glossary || []) {
      const k = String(g.t).toLowerCase();
      if (!D.gloss[k]) { D.gloss[k] = g; D.glossList.push(Object.assign({track: f.track}, g)); }
    }
  }
  D.glossList.sort((a, b) => a.t.localeCompare(b.t, LOCALE));
  if (files[3]) D.plans.apparel = files[3];
  if (files[4]) D.plans.software = files[4];
  D.subs = files[5] || [];
  const sc = await Promise.all(['base', 'apparel', 'software'].map(t => getJSON('scenes-' + t + '.json')));
  sc.forEach(f => { if (f) Object.assign(D.scenes, f.scenes || {}); });
  const ph = await Promise.all(['phrases-base.json', 'phrases-apparel1.json', 'phrases-apparel2.json', 'phrases-software.json'].map(getJSON));
  ph.forEach(f => {
    if (!f) return;
    for (const t of f.topics || []) D.phr.topics[f.track + ':' + t.id] = Object.assign({track: f.track}, t);
    for (const it of f.items || []) {
      it.track = f.track; it.tkey = f.track + ':' + it.topic; D.phr.items.push(it);
      if (it.gloss) D.phr.byGloss[String(it.gloss).toLowerCase()] = it;
      // 术语表里没直接对上的词（尺寸表、长尾词…），按中 / 英 / 日 / 别名再对一次
      for (const w of [it.zh, it.en, it.ja].concat(it.also ? [].concat(it.also.en || [], it.also.ja || []) : [])) { const k = String(w || '').toLowerCase(); if (k && !D.phr.byWord[k]) D.phr.byWord[k] = it; }
    }
  });
  if (MIX) await loadAlt();
}
// 三语对照：另外把英文、日文两份也载进来，按课 id 对齐
async function loadAlt() {
  for (const lg of ['en', 'ja']) {
    const A = D.alt[lg];
    const fs = await Promise.all(['lessons-base', 'lessons-apparel', 'lessons-software', 'plan-apparel', 'plan-software'].map(n => getJSON(n + '.' + lg + '.json')));
    for (const f of fs.slice(0, 3)) {
      if (!f) continue;
      for (const u of f.units || []) A.units[f.track + ':' + u.id] = u;
      for (const l of f.lessons || []) A.byId[l.id] = l;
      for (const g of f.glossary || []) { if (g.full) A.gloss['f:' + g.full.toLowerCase()] = g; A.gloss['t:' + String(g.t).toLowerCase()] = g; }
    }
    if (fs[3]) A.plans.apparel = fs[3];
    if (fs[4]) A.plans.software = fs[4];
  }
  // 开放题：中 / 英 / 日 三种语言的关键词都算数
  for (const l of D.lessons) (l.quiz || []).forEach((q, i) => {
    if (q.type !== 'write') return;
    q.mustAll = (q.must || []).map((g, k) => [g].concat(['en', 'ja'].map(lg => { const a = D.alt[lg].byId[l.id], m = a && a.quiz && a.quiz[i] && a.quiz[i].must; return (m && m[k]) || ''; })).filter(Boolean).join('|'));
  });
}
function altGloss(lg, g) { const A = D.alt[lg].gloss; return (g.full && A['f:' + g.full.toLowerCase()]) || A['t:' + String(g.t).toLowerCase()] || null; }
/* 三语对照的渲染：roots = [中文, 英文, 日文] 三份同结构的对象，get 取同一个位置的字符串。
   非对照模式只出第一份；跟中文一样的（比如原文例句）不重复出。 */
const LGN = {zh: '中', en: 'EN', ja: '日'};
/* ---------- 朗读：英文 / 日文旁边都有 🔊。先放预生成的本地 TTS 音频（data/audio.json 索引：「语言|原文」→ 文件），
   没有就用浏览器自带语音。点同一个按钮再点一次 = 停。 ---------- */
const SPK = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M3 10v4h4l5 4V6L7 10H3zm13.5 2a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>';
function plain(s) { return String(s == null ? '' : s).replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`#>|]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function detectLang(s) { if (/[\u3040-\u30ff]/.test(s)) return 'ja'; const h = (s.match(/[\u4e00-\u9fff]/g) || []).length, a = (s.match(/[A-Za-z]/g) || []).length; return h * 2 > a ? 'zh' : 'en'; }
function spk(text, lg) { const t = plain(text); if (!t) return ''; lg = lg || detectLang(t); return '<span class="spk" role="button" tabindex="0" aria-label="' + tx('朗读') + '" data-sl="' + lg + '" data-st="' + esc(t) + '">' + SPK + '</span>'; }
const spkIf = t => (t && detectLang(plain(t)) !== 'zh' ? spk(t) : '');
const PAGES = 'https://yin02.github.io/marketing-app/';
const AUDIO_BASE = /github\.io$|railway\.app$|^localhost$|^127\./.test(location.hostname) ? 'audio/' : PAGES + 'audio/';
const Speak = (() => {
  let man = null, cur = null, token = 0;
  const au = new Audio();
  async function manifest() {
    if (man) return man; man = {};
    try { let r = await fetch('data/audio.json'); if (!r.ok) r = await fetch(PAGES + 'data/audio.json'); if (r.ok) man = await r.json(); } catch (e) {}
    return man;
  }
  function voice(lg) {
    const vs = ('speechSynthesis' in window ? speechSynthesis.getVoices() : []).filter(v => v.lang.toLowerCase().replace('_', '-').startsWith(lg));
    const pref = {ja: ['Kyoko', 'O-ren', 'Google 日本語', 'Nanami', 'Haruka'], en: ['Samantha', 'Google US English', 'Ava', 'Jenny', 'Aria'], zh: ['Tingting', 'Google 普通话', 'Xiaoxiao', 'Meijia']}[lg] || [];
    for (const n of pref) { const v = vs.find(x => x.name.includes(n)); if (v) return v; }
    return vs[0];
  }
  function parts(t) { const a = t.match(/[^。！？!?.\n]+[。！？!?.]*\s*/g) || [t], out = []; for (const x of a) { if (out.length && (out[out.length - 1] + x).length < 160) out[out.length - 1] += x; else out.push(x); } return out; }
  function tts(text, lg, my) {
    return new Promise(res => {
      if (!('speechSynthesis' in window)) return res();
      const ps = parts(text); let i = 0;
      const next = () => {
        if (my !== token || i >= ps.length) return res();
        const u = new SpeechSynthesisUtterance(ps[i++]); u.lang = {ja: 'ja-JP', en: 'en-US', zh: 'zh-CN'}[lg] || lg;
        const v = voice(lg); if (v) u.voice = v; u.rate = lg === 'zh' ? 1 : 0.92; u.onend = next; u.onerror = next; speechSynthesis.speak(u);
      };
      next();
    });
  }
  async function one(text, lg, my) {
    const m = await manifest(), f = m[lg + '|' + text];
    if (my !== token) return;
    if (!f) return tts(text, lg, my);
    return new Promise(res => {
      let done = false; const fin = () => { if (!done) { done = true; res(); } };
      au.onended = fin; au.onerror = () => { if (!done) { done = true; tts(text, lg, my).then(res); } };
      au.src = AUDIO_BASE + f; au.play().catch(() => au.onerror());
    });
  }
  function stop() { token++; au.pause(); if ('speechSynthesis' in window) speechSynthesis.cancel(); if (cur) cur.classList.remove('on'); cur = null; }
  async function play(el, items) {
    const same = cur === el; stop(); if (same) return;
    cur = el; el.classList.add('on'); const my = token;
    for (const it of items) { if (my !== token) return; await one(it.t, it.lg, my); }
    if (my === token) { el.classList.remove('on'); cur = null; }
  }
  if ('speechSynthesis' in window) speechSynthesis.getVoices();
  return {play, stop};
})();
function alts(roots, get, render, block) {
  if (!MIX) return '';
  const v = roots.map(r => { try { return r ? get(r) : ''; } catch (e) { return ''; } });
  return [['en', v[1]], ['ja', v[2]]].filter(([, x]) => x && x !== v[0]).map(([lg, x]) =>
    block ? '<div class="alt" lang="' + lg + '"><i>' + LGN[lg] + '</i>' + spk(x, lg) + render(x, lg) + '</div>' : '<span class="alt-i" lang="' + lg + '"><i>' + LGN[lg] + '</i>' + render(x, lg) + spk(x, lg) + '</span>').join('');
}
// 主语言那一份如果本身是英文 / 日文（原文例句、英文 / 日文界面），也给它配 🔊
function tri(roots, get, render, block) { let z = ''; try { z = get(roots[0]) || ''; } catch (e) {} return render(z, 'zh') + spkIf(z) + alts(roots, get, render, block); }
const LR = l => [l, MIX && D.alt.en.byId[l.id], MIX && D.alt.ja.byId[l.id]];
const PR = t => [D.plans[t], MIX && D.alt.en.plans[t], MIX && D.alt.ja.plans[t]];
function glossAlts(g) { return MIX ? ['en', 'ja'].map(lg => { const a = altGloss(lg, g); return a && a.plain ? '<span class="alt-i" lang="' + lg + '"><i>' + LGN[lg] + '</i>' + esc(a.plain) + '</span>' : ''; }).join('') : ''; }
/* 场景卡：每句按「实际说的语言 ★ → 其余两种翻译」排；对照模式标题和提示也三语 */
function scenesHtml(l) {
  const S = D.scenes[l.id]; if (!S || !S.length) return '';
  const pri = MIX ? 'zh' : LANG;
  const one = o => (o && (o[pri] || o.zh)) || '';
  const allE = o => MIX ? esc(o.zh || '') + ['en', 'ja'].filter(lg => o && o[lg]).map(lg => '<span class="alt-i" lang="' + lg + '"><i>' + LGN[lg] + '</i>' + esc(o[lg]) + spk(o[lg], lg) + '</span>').join('') : esc(one(o)) + spkIf(one(o));
  return tx('<h2 id="sc">实际场景</h2><p class="mute small">这一课的东西在真实工作里长这样。每句都有中文、English、日本語，标 ★ 的是这段对话实际用的语言。</p>') + S.map((s, n) => {
    const order = [s.orig].concat(MIX ? ['zh', 'en', 'ja'] : [pri, 'zh', 'en', 'ja']).filter((x, i, a) => x && a.indexOf(x) === i);
    return '<div class="scene"><div class="row" style="gap:8px;align-items:baseline;flex-wrap:nowrap"><span class="tag hot">' + esc(s.where || '') + '</span><b class="st">' + allE(s.title || {}) + '</b></div>' +
      '<p class="small mute" style="margin:8px 0 4px">' + allE(s.setup || {}) + '</p>' +
      '<div class="row" style="gap:6px;margin:4px 0 6px">' + ['en', 'ja'].map(lg => '<span class="spk all" role="button" tabindex="0" data-scene="' + l.id + '|' + n + '|' + lg + '">' + SPK + (lg === 'en' ? tx('英文整段连读') : tx('日文整段连读')) + '</span>').join('') + '</div>' +
      (s.lines || []).map(ln => '<div class="ln"><div class="who">' + esc(one(ln.who)) + '</div>' + order.map(lg => ln[lg] ? '<div class="say' + (lg === s.orig ? ' o' : '') + '" lang="' + lg + '"><i>' + LGN[lg] + (lg === s.orig ? ' ★' : '') + '</i><span>' + esc(ln[lg]) + (lg !== 'zh' ? spk(ln[lg], lg) : '') + '</span></div>' : '').join('') + '</div>').join('') +
      (s.tip ? '<div class="stip"><b>' + tx('抄走这一招') + '</b> ' + allE(s.tip) + '</div>' : '') + '</div>';
  }).join('');
}
const lessonsOf = t => D.lessons.filter(l => l.track === t);
function lessonState(l) {
  if (P.done[l.id]) return 'ok';
  const qs = (l.quiz || []).map((q, i) => P.quiz[l.id + '#' + i]).filter(Boolean);
  return qs.length ? 'part' : '';
}
function myTracks() { return P.track === 'both' ? ['apparel', 'software'] : [P.track]; }
function nextLesson() {
  const order = ['base'].concat(myTracks());
  // 先交替：通用底座和所选线混着推，优先上次那条线的下一课
  if (P.last && D.byId[P.last]) {
    const L = D.byId[P.last], arr = lessonsOf(L.track), i = arr.indexOf(L);
    for (let j = i + 1; j < arr.length; j++) if (!P.done[arr[j].id]) return arr[j];
  }
  for (const t of order) for (const l of lessonsOf(t)) if (!P.done[l.id]) return l;
  return null;
}

/* ---------- 侧栏 ---------- */
function side() {
  const n = D.lessons.length, d = D.lessons.filter(l => P.done[l.id]).length;
  const f = $('#sidefoot');
  if (f) f.innerHTML = '<span class="num">' + P.xp + '</span>' + tx('经验值') + ' · ' + tx('连续 {0} 天').replace('{0}', streak()) +
    '<div class="bar" style="margin-top:10px;background:#0f3a4c"><i style="width:' + (n ? d / n * 100 : 0) + '%"></i></div><div style="margin-top:6px">' + tx('课程') + ' ' + d + ' / ' + n + '</div>';
  document.querySelectorAll('[data-langbox]').forEach(lg => lg.innerHTML = [['zh', '中文'], ['en', 'English'], ['ja', '日本語'], ['mix', '三语对照']].map(([k, n2]) => '<button data-lang="' + k + '" class="' + (LANG === k ? 'on' : '') + '">' + n2 + '</button>').join(''));
}

/* ---------- 路由 ---------- */
const views = {};
function route() {
  const h = (location.hash || '#today').slice(1);
  let v = h, arg = '';
  if (h.startsWith('l-')) { v = 'lesson'; arg = h.slice(2); }
  else if (h.startsWith('tool-')) { v = 'tool'; arg = h.slice(5); }
  const nav = v === 'lesson' ? 'learn' : v === 'tool' ? 'tools' : v;
  document.querySelectorAll('[data-v]').forEach(a => a.classList.toggle('on', a.dataset.v === nav));
  const fn = views[v] || views.today;
  const m = $('#main');
  m.innerHTML = fn(arg);
  if (fn.after) fn.after(arg);
  if (!h.includes('#')) window.scrollTo(0, 0);
}

/* ---------- 今天 ---------- */
views.today = () => {
  const tr = myTracks();
  const hp = tr.includes(P.hp) ? P.hp : tr[0];
  const planHtml = (tr.length > 1 ? '<div class="row small" style="margin-top:14px;gap:6px">' + tr.map(t => '<button data-hp="' + t + '" style="min-height:36px;background:' + (t === hp ? TRACKS[t].color : '#0c3242') + ';color:#fff">' + TRACKS[t].name + tx(' · 第 ') + (P.pd[t] || 1) + tx(' 天</button>')).join('') + '</div>' : '') + planCard(hp);
  const nl = nextLesson();
  const wrong = P.wrong.slice(-3).reverse().map(id => { const [lid, i] = id.split('#'); const l = D.byId[lid]; return l && l.quiz && l.quiz[+i] ? {l, i: +i} : null; }).filter(Boolean);
  const stat = ['base', 'apparel', 'software'].map(t => {
    const ls = lessonsOf(t), d = ls.filter(l => P.done[l.id]).length, mins = ls.reduce((a, l) => a + (+l.mins || 0), 0);
    return '<div class="t"><div class="row" style="justify-content:space-between"><b>' + TRACKS[t].name + '</b><span class="small" style="color:#9cc3d1">' + (mins / 60).toFixed(1) + tx(' 小时</span></div><div class="num">') + d + '<span style="font-size:16px;color:#9cc3d1"> / ' + ls.length + tx(' 课</span></div><div class="bar" style="background:#174a5e"><i style="width:') + (ls.length ? d / ls.length * 100 : 0) + '%;background:' + TRACKS[t].color + '"></i></div></div>';
  }).join('');
  return '<section class="hero"><div>' +
    tx('<div class="row" style="justify-content:space-between"><h1>今天做什么</h1>') + trackPicker() + '</div>' +
    planHtml + '</div><div class="trk">' + stat +
    (nl ? '<a class="t" style="text-decoration:none;background:var(--hot);color:#fff" href="#l-' + nl.id + tx('"><div class="small">接着学 · ') + TRACKS[nl.track].short + ' · ' + (nl.mins || 25) + tx(' 分钟</div><div class="num" style="font-size:22px;margin-top:4px">') + esc(nl.title) + '</div></a>' : tx('<div class="t">全部课程都学完了。去沙盘里打个 S 吧。</div>')) +
    '</div></section>' +
    tx('<section class="sec grid2"><div class="card"><h2>错题复习</h2>') + (wrong.length ? wrong.map(w => '<a class="lrow" href="#l-' + w.l.id + '"><span class="dot part">!</span><span>' + esc(w.l.quiz[w.i].q).slice(0, 80) + '…<div class="tiny mute">' + esc(w.l.title) + tx('</div></span><span class="tag">重做</span></a>')).join('') : tx('<p class="mute">还没有错题。答错的题会出现在这里，答对一次就消掉。</p>')) +
    tx('</div><div class="card"><h2>动手练</h2><p class="mute small">学一课就到沙盘里试一次，比读三遍记得牢。</p>') +
    tx('<a class="lrow" href="#sim"><span class="dot">▶</span><span><b>增长沙盘 · 12 周</b><div class="tiny mute">分配时间和预算，看询盘/用户怎么来，踩坑会被封号</div></span><span></span></a>') +
    tx('<a class="lrow" href="#tool-reddit"><span class="dot">R</span><span><b>Reddit 发帖计划器</b><div class="tiny mute">按版规间隔排 4 周日历 + 发帖记录自动查比例</div></span><span></span></a>') +
    tx('<a class="lrow" href="#tool-quote"><span class="dot">¥</span><span><b>外贸报价计算器</b><div class="tiny mute">面料单耗到 EXW / FOB / CIF / DDP</div></span><span></span></a></div></section>');
};
views.today.after = () => {
  side();
  document.querySelectorAll('[data-track]').forEach(b => b.onclick = () => { P.track = b.dataset.track; save(); route(); });
  document.querySelectorAll('[data-hp]').forEach(b => b.onclick = () => { P.hp = b.dataset.hp; save(); route(); });
  document.querySelectorAll('.tasks .chk').forEach(c => c.onchange = () => {
    const k = c.dataset.k; if (c.checked) { P.tasks[k] = 1; xp(5); } else delete P.tasks[k]; save(); c.closest('li').classList.toggle('done', c.checked);
    const t = k.split(':')[0], plan = D.plans[t]; if (!plan) return;
    const day = plan.days.find(x => x.d === P.pd[t]);
    if (day && day.tasks.every((x, i) => P.tasks[t + ':' + day.d + ':' + i])) toast(tx('第 ') + day.d + tx(' 天做完了 +5'));
  });
  document.querySelectorAll('[data-day]').forEach(b => b.onclick = () => { const [t, d] = b.dataset.day.split(':'); P.pd[t] = Math.max(1, Math.min(30, +d)); save(); route(); });
};
function trackPicker() {
  const o = [['both', tx('两条都学')], ['apparel', tx('服装外贸')], ['software', tx('软件')]];
  return '<div class="pill" style="background:#0c3242">' + o.map(([k, n]) => '<button data-track="' + k + '" class="' + (P.track === k ? 'on' : '') + '" style="color:' + (P.track === k ? 'var(--ink)' : '#cfe8f1') + '">' + n + '</button>').join('') + '</div>';
}
function planCard(t) {
  const plan = D.plans[t];
  if (!plan) return '<p class="mute">' + TRACKS[t].name + tx(' 的 30 天计划还在生成。</p>');
  const d = P.pd[t] || 1, day = plan.days.find(x => x.d === d) || plan.days[0];
  const wk = (plan.weeks || []).find(w => w.w === Math.ceil(d / 7));
  const all = day.tasks.every((x, i) => P.tasks[t + ':' + day.d + ':' + i]);
  const mins = day.tasks.reduce((a, x) => a + (+x.min || 0), 0);
  const KN = {learn: tx('学'), do: tx('做'), post: tx('发'), reach: tx('联系'), review: tx('复盘')};
  return '<div style="margin-top:16px"><div class="row" style="gap:16px;align-items:flex-end"><div class="day">' + day.d + '</div><div><div class="small" style="color:#9cc3d1">' + TRACKS[t].name + tx(' · 30 天计划 · 第 ') + Math.ceil(d / 7) + tx(' 周 · 约 ') + mins + tx(' 分钟</div><div style="font-size:18px">') + (wk ? tri(PR(t), p => p.weeks.find(w => w.w === wk.w).goal, esc) : esc(plan.title)) + '</div></div></div>' +
    '<ul class="tasks">' + day.tasks.map((x, i) => {
      const k = t + ':' + day.d + ':' + i, on = !!P.tasks[k], L = x.lesson && D.byId[x.lesson];
      return '<li class="' + (on ? 'done' : '') + '"><input type="checkbox" class="chk" data-k="' + k + '" ' + (on ? 'checked' : '') + tx(' aria-label="完成"><div><div class="tt"><span class="k">') + (KN[x.kind] || tx('做')) + '</span>' + tri(PR(t), p => p.days.find(y => y.d === day.d).tasks[i].t, esc) + '</div><div class="tiny" style="color:#9cc3d1">' + (x.min || '') + tx(' 分钟') + (L ? ' · <a href="#l-' + L.id + '">' + esc(L.title) + '</a>' : '') + '</div></div></li>';
    }).join('') + '</ul>' +
    '<div class="row" style="margin-top:12px"><button class="ghost" style="color:#cfe8f1;border-color:#2b5d71" data-day="' + t + ':' + (d - 1) + '" ' + (d <= 1 ? 'disabled' : '') + tx('>← 前一天</button><button class="') + (all ? 'go' : 'ghost') + '" style="' + (all ? '' : 'color:#cfe8f1;border-color:#2b5d71') + '" data-day="' + t + ':' + (d + 1) + '" ' + (d >= 30 ? 'disabled' : '') + '>' + (all ? tx('做完了，进入第 ') + (d + 1) + tx(' 天 →') : tx('跳到下一天 →')) + '</button></div></div>';
}

/* ---------- 课程地图 ---------- */
views.learn = () => {
  const tf = P.tf || 'all';
  const show = tf === 'all' ? ['base', 'apparel', 'software'] : [tf];
  const totalMin = D.lessons.reduce((a, l) => a + (+l.mins || 0), 0);
  const quizN = D.lessons.reduce((a, l) => a + (l.quiz || []).length, 0);
  let h = tx('<div class="row" style="justify-content:space-between"><div><h1>课程</h1><p class="mute">') + D.lessons.length + tx(' 课 · ') + quizN + tx(' 道题 · 约 ') + (totalMin / 60).toFixed(1) + tx(' 小时。每课读完做题，七成答对就算过。</p></div>') +
    '<div class="pill">' + [['all', tx('全部')], ['base', tx('通用')], ['apparel', tx('服装外贸')], ['software', tx('软件')]].map(([k, n]) => '<button data-tf="' + k + '" class="' + (tf === k ? 'on' : '') + '">' + n + '</button>').join('') + '</div></div>' +
    tx('<input id="lsearch" placeholder="搜课名或内容，比如 Reddit、FOB、开发信（按 / 聚焦）" style="margin-top:14px" value="') + esc(P.ls || '') + '">' +
    '<div id="lmap"></div>';
  return h;
};
views.learn.after = () => {
  document.querySelectorAll('[data-tf]').forEach(b => b.onclick = () => { P.tf = b.dataset.tf; save(); route(); });
  const s = $('#lsearch'); s.oninput = () => { P.ls = s.value; save(); drawMap(); };
  drawMap();
};
function drawMap() {
  const tf = P.tf || 'all', q = (P.ls || '').trim().toLowerCase();
  const show = tf === 'all' ? ['base', 'apparel', 'software'] : [tf];
  const hit = l => !q || JSON.stringify([l.title, l.hook, l.sections, l.terms]).toLowerCase().includes(q);
  let h = '';
  for (const t of show) {
    const ls = lessonsOf(t).filter(hit); if (!ls.length) continue;
    const d = lessonsOf(t).filter(l => P.done[l.id]).length;
    h += '<section class="sec"><div class="row" style="justify-content:space-between"><h2 style="color:' + TRACKS[t].color + '">' + TRACKS[t].name + '</h2><span class="mute small">' + d + ' / ' + lessonsOf(t).length + tx(' 已过</span></div>');
    const units = [...new Set(ls.map(l => l.unit))];
    for (const u of units) {
      const U = D.units[t + ':' + u] || {title: u};
      h += '<div class="unit"><h3>' + esc(U.title) + '<span class="mute small" style="font-weight:400">' + esc(U.desc || '') + '</span></h3>' +
        ls.filter(l => l.unit === u).map(l => { const st = lessonState(l); return '<a class="lrow" href="#l-' + l.id + '"><span class="dot ' + st + '">' + (st === 'ok' ? '✓' : l.id.slice(-2)) + '</span>' + '<span><b>' + esc(l.title) + '</b>' + alts(LR(l), x => x.title, esc) + '<div class="tiny mute">' + esc(l.hook || '') + '</div></span><span class="tag">' + (l.mins || 25) + tx(' 分</span></a>'); }).join('') + '</div>';
    }
    h += '</section><div class="lang sec" data-langbox style="padding:0"></div>';
  }
  $('#lmap').innerHTML = h || tx('<p class="mute sec">没搜到。换个词试试。</p>');
}

/* ---------- 一课 ---------- */
views.lesson = id => {
  const l = D.byId[id];
  if (!l) return tx('<p>没找到这一课。<a href="#learn">回课程</a></p>');
  P.last = id; save();
  const arr = lessonsOf(l.track), i = arr.indexOf(l), prev = arr[i - 1], next = arr[i + 1];
  const U = D.units[l.track + ':' + l.unit] || {};
  const T = l.terms || [];
  const R = LR(l);
  const steps = P.steps[id] || [];
  const toc = (l.sections || []).map((s, k) => '<a href="#l-' + id + '" data-jump="s' + k + '">' + esc(s.h) + '</a>').join('') +
    '<a href="#l-' + id + tx('" data-jump="sx">正反例</a>') + (D.scenes[id] ? '<a href="#l-' + id + tx('" data-jump="sc">实际场景</a>') : '') + '<a href="#l-' + id + tx('" data-jump="sd">今天就做</a><a href="#l-') + id + tx('" data-jump="sq">测验 · ') + (l.quiz || []).length + tx(' 题</a>');
  return tx('<header class="lhead"><div class="small" style="color:#9cc3d1"><a href="#learn" style="color:#9cc3d1">课程</a> / ') + TRACKS[l.track].name + ' / ' + esc(U.title || '') + ' · ' + (l.mins || 25) + tx(' 分钟') + (P.done[id] ? tx(' · <span class="tag ok">已过</span>') : '') + '</div>' +
    '<h1 style="margin-top:10px">' + tri(R, x => x.title, esc) + '</h1><div class="hook">' + tri(R, x => x.hook, esc) + '</div>' +
    (l.goals && l.goals.length ? '<ul>' + l.goals.map((g, k) => '<li>' + tri(R, x => x.goals[k], esc) + '</li>').join('') + '</ul>' : '') + '</header>' +
    '<div class="body"><article>' +
    (l.numbers && l.numbers.length ? '<div class="nums">' + l.numbers.map((n, k) => '<div class="n"><div class="num">' + esc(n.v) + '</div><b>' + tri(R, x => x.numbers[k].k, esc) + '</b><div class="tiny mute">' + esc(n.note || '') + (n.src ? ' · ' + esc(n.src) : '') + alts(R, x => x.numbers[k].note, esc) + '</div></div>').join('') + '</div>' : '') +
    (l.sections || []).map((s, k) => '<h2 id="s' + k + '">' + tri(R, x => x.sections[k].h, esc) + '</h2>' + markTerms(md(s.md), T) + alts(R, x => x.sections[k].md, md, true)).join('') +
    (l.examples && l.examples.length ? tx('<h2 id="sx">正反例</h2>') + l.examples.map((e, k) => '<h3 style="margin-top:16px">' + tri(R, x => x.examples[k].title, esc) + tx('</h3><div class="ex"><div class="b"><b class="l">✗ 反例</b>') + tri(R, x => x.examples[k].bad, esc) + tx('</div><div class="g"><b class="l">✓ 正例</b>') + tri(R, x => x.examples[k].good, esc) + '</div></div><p class="small mute">' + tri(R, x => x.examples[k].why, esc) + '</p>').join('') : '') +
    scenesHtml(l) +
    (l.pitfalls && l.pitfalls.length ? tx('<h2>新手最常踩的坑</h2><ul>') + l.pitfalls.map((p, k) => '<li>' + tri(R, x => x.pitfalls[k], inline) + '</li>').join('') + '</ul>' : '') +
    tx('<h2 id="sd">今天就做</h2><ul class="steps">') + (l.steps || []).map((s, k) => '<li><input type="checkbox" class="chk" data-step="' + k + '" ' + (steps.includes(k) ? 'checked' : '') + tx(' aria-label="做完">') + '<span>' + tri(R, x => x.steps[k], inline) + '</span></li>').join('') + '</ul>' +
    (l.links && l.links.length ? tx('<p class="small">延伸：') + l.links.map(x => '<a href="' + esc(x.u) + '" target="_blank" rel="noopener">' + esc(x.t) + '</a>').join(' · ') + '</p>' : '') +
    tx('<h2 id="sq">测验</h2><p class="mute small">选择题点一下就判；开放题写完点「交卷」，按关键点判分，写出一半以上关键点就过。答错的会进首页错题复习。</p>') +
    (l.quiz || []).map((q, k) => quizHtml(l, q, k)).join('') +
    '<div id="lres"></div>' +
    '<div class="row sec" style="justify-content:space-between">' + (prev ? '<a href="#l-' + prev.id + '"><button class="ghost">← ' + esc(prev.title) + '</button></a>' : '<span></span>') + (next ? '<a href="#l-' + next.id + tx('"><button class="go">下一课：') + esc(next.title) + ' →</button></a>' : '') + '</div>' +
    '</article><aside class="toc">' + toc + (T.length ? tx('<div class="card" style="margin-top:10px;padding:14px"><b class="small">本课术语</b><div class="row" style="margin-top:8px;gap:6px">') + T.filter(t => D.gloss[t.toLowerCase()]).map(t => '<span class="tag term" tabindex="0" data-t="' + esc(t) + '">' + esc(t) + '</span>').join('') + '</div></div>' : '') + '</aside></div>';
};
views.lesson.after = id => {
  const l = D.byId[id]; if (!l) return;
  document.querySelectorAll('[data-jump]').forEach(a => a.onclick = e => { e.preventDefault(); const t = document.getElementById(a.dataset.jump); if (t) t.scrollIntoView({behavior: 'smooth'}); });
  document.querySelectorAll('[data-step]').forEach(c => c.onchange = () => {
    const k = +c.dataset.step; let s = P.steps[id] || [];
    if (c.checked) { if (!s.includes(k)) { s.push(k); xp(5); } } else s = s.filter(x => x !== k);
    P.steps[id] = s; save();
  });
  (l.quiz || []).forEach((q, k) => bindQuiz(l, q, k));
  result(l);
};
function quizHtml(l, q, k) {
  const qid = l.id + '#' + k, st = P.quiz[qid];
  const kind = {pick: tx('选择'), scene: tx('场景'), write: tx('开放题')}[q.type] || tx('题');
  let h = '<div class="q" id="q' + k + '"><div class="row" style="justify-content:space-between"><span class="tag ' + (q.type === 'write' ? 'hot' : '') + '">' + kind + ' ' + (k + 1) + '</span>' + (st ? '<span class="tag ' + (st.ok ? 'ok' : '') + '">' + (st.ok ? tx('答对') : tx('没过')) + '</span>' : '') + '</div><p style="font-weight:600;margin-top:10px">' + tri(LR(l), x => x.quiz[k].q, inline) + '</p>';
  if (q.type === 'write') {
    const v = P.draft[qid] != null ? P.draft[qid] : (st && st.text) || '';
    h += '<textarea id="w-' + l.id + '-' + k + tx('" placeholder="写你的答案和理由。别只写结论。">') + esc(v) + '</textarea><div class="row" style="margin-top:8px"><button class="go" data-sub="' + k + tx('">交卷</button><button class="ghost" data-ref="') + k + tx('">直接看参考答案</button></div><div class="fbw"></div>');
  } else {
    h += '<div class="opts">' + q.opts.map((o, j) => '<button data-o="' + j + '"><span>' + String.fromCharCode(65 + j) + '. ' + tri(LR(l), x => x.quiz[k].opts[j], inline) + '</span></button>').join('') + '</div><div class="fbw"></div>';
  }
  return h + '</div>';
}
function grade(q, text) {
  const t = text.toLowerCase();
  const res = (q.mustAll || q.must || []).map(g => ({g, hit: g.split('|').some(w => w.trim() && t.includes(w.trim().toLowerCase()))}));
  const n = res.filter(r => r.hit).length;
  const need = Math.max(1, Math.ceil(res.length / 2));
  return {res, ok: text.trim().length >= 15 && n >= need, n, need};
}
function setQuiz(l, k, ok, extra) {
  const qid = l.id + '#' + k, prev = P.quiz[qid];
  P.quiz[qid] = Object.assign({ok, t: Date.now()}, extra || {});
  if (ok) { P.wrong = P.wrong.filter(x => x !== qid); if (!prev || !prev.ok) xp(l.quiz[k].type === 'write' ? 20 : 10); }
  else if (!P.wrong.includes(qid)) P.wrong.push(qid);
  touch(); save(); result(l);
}
function bindQuiz(l, q, k) {
  const box = document.getElementById('q' + k), fbw = box.querySelector('.fbw'), qid = l.id + '#' + k, st = P.quiz[qid];
  if (q.type === 'write') {
    const ta = box.querySelector('textarea');
    ta.oninput = () => { P.draft[qid] = ta.value; save(); };
    const show = (g, text) => {
      fbw.innerHTML = '<div class="fb ' + (g ? (g.ok ? 'ok' : 'no') : '') + '">' + (g ? '<b>' + (g.ok ? tx('过了') : tx('还差一点')) + tx('</b> · 关键点命中 ') + g.n + ' / ' + g.res.length + tx('（要 ') + g.need + tx('）：') + g.res.map(r => '<span class="' + (r.hit ? 'hit' : 'miss') + '">' + (r.hit ? '✓ ' : '✗ ') + esc(r.g.split('|')[0]) + '</span>').join(tx('、')) + '<br><br>' : '') + tx('<b>参考答案</b><br>') + md(q.ref) + alts(LR(l), x => x.quiz[k].ref, md, true) + (g && !g.ok ? '<div class="row" style="margin-top:8px"><button class="ghost" data-self="' + k + tx('">我的意思其实对，算我过</button></div>') : '') + '</div>';
      const sb = fbw.querySelector('[data-self]'); if (sb) sb.onclick = () => { setQuiz(l, k, true, {text, self: 1}); show(null); toast(tx('已记为通过')); };
    };
    box.querySelector('[data-sub]').onclick = () => { const text = ta.value; const g = grade(q, text); setQuiz(l, k, g.ok, {text}); delete P.draft[qid]; save(); show(g, text); };
    box.querySelector('[data-ref]').onclick = () => show(null);
    if (st && st.text) show(grade(q, st.text), st.text);
  } else {
    const btns = box.querySelectorAll('[data-o]');
    const reveal = pick => {
      btns.forEach((b, j) => { b.classList.toggle('right', j === q.ans); b.classList.toggle('wrong', j === pick && pick !== q.ans); });
      fbw.innerHTML = '<div class="fb ' + (pick === q.ans ? 'ok' : 'no') + '"><b>' + (pick === q.ans ? tx('对') : tx('正确答案是 ') + String.fromCharCode(65 + q.ans)) + '</b> · ' + tri(LR(l), x => x.quiz[k].why, inline) + '</div>';
    };
    btns.forEach(b => b.onclick = () => { const j = +b.dataset.o; setQuiz(l, k, j === q.ans, {pick: j}); reveal(j); });
    if (st && st.pick != null) reveal(st.pick);
  }
}
function result(l) {
  const n = (l.quiz || []).length; if (!n) return;
  const sts = l.quiz.map((q, k) => P.quiz[l.id + '#' + k]);
  const ans = sts.filter(Boolean).length, ok = sts.filter(s => s && s.ok).length;
  const pass = ans === n && ok >= Math.ceil(n * 0.7);
  if (pass && !P.done[l.id]) { P.done[l.id] = Date.now(); xp(50); save(); toast(tx('这一课过了 +50')); }
  const el = $('#lres'); if (!el) return;
  el.innerHTML = '<div class="card sec" style="display:flex;gap:18px;align-items:center;flex-wrap:wrap"><div class="big">' + ok + '/' + n + '</div><div>' + (P.done[l.id] ? tx('<b>这一课过了。</b>实操那几步做完，才算真的学会。') : ans < n ? tx('还有 ') + (n - ans) + tx(' 题没做。') : tx('要答对 ') + Math.ceil(n * 0.7) + tx(' 题才过，错的可以重做。')) + '</div></div>';
}

/* ---------- 术语表 ---------- */
/* ---------- 词汇 · 表达：中文 / English / 日本語 + 用在哪 + 什么时候 + 对话，不讲白话 ---------- */
function phraseCard(it, compact) {
  const ja = esc(it.ja) + (it.kana && it.kana !== it.ja ? '<small class="kana">' + esc(it.kana) + '</small>' : '');
  const also = it.also ? [].concat(it.also.en || [], it.also.ja || []).map(esc).join(' · ') : '';
  return '<div class="phr' + (compact ? ' c' : '') + '"><div class="w3"><div><i>中</i><b>' + esc(it.zh) + '</b></div><div lang="en"><i>EN</i><b>' + esc(it.en) + '</b>' + spk(it.en, 'en') + '</div><div lang="ja"><i>日</i><b>' + ja + '</b>' + spk(it.ja, 'ja') + '</div></div>' +
    (also && !compact ? '<div class="tiny mute" style="margin-top:4px">' + tx('也叫：') + also + '</div>' : '') +
    '<div class="ww"><div><span class="k">' + tx('用在哪') + '</span>' + esc(it.where) + '</div><div><span class="k">' + tx('什么时候') + '</span>' + esc(it.when) + '</div></div>' +
    (it.lines || []).slice(0, compact ? 1 : 3).map(ln => '<div class="pl"><div class="who">' + esc(ln.who) + '</div><div class="zh">' + esc(ln.zh) + '</div><div class="say o" lang="en"><i>EN</i><span>' + esc(ln.en) + spk(ln.en, 'en') + '</span></div><div class="say o" lang="ja"><i>日</i><span>' + esc(ln.ja) + spk(ln.ja, 'ja') + '</span></div></div>').join('') + '</div>';
}
views.glossary = () => {
  if (!D.phr.items.length) return tx('<h1>词汇 · 表达</h1><p class="mute">词汇还在生成。</p>');
  const t = P.gt || 'all';
  const tps = Object.entries(D.phr.topics).filter(([, v]) => t === 'all' || v.track === t);
  return tx('<h1>词汇 · 表达</h1><p class="mute">') + D.phr.items.length + tx(' 个词。每个都有中文、English、日本語，写了用在哪、什么时候用，配几句对话；英文、日文点 🔊 就读。</p>') +
    tx('<input id="gq" placeholder="搜中文、英文或日文：辅料表、trims、付属…（按 / 聚焦）" value="') + esc(P.gq || '') + '">' +
    '<div class="pill" style="margin-top:10px" id="gt">' + [['all', tx('全部')], ['base', tx('通用')], ['apparel', tx('服装外贸')], ['software', tx('软件')]].map(([k, n]) => '<button data-gt="' + k + '" class="' + (t === k ? 'on' : '') + '">' + n + '</button>').join('') + '</div>' +
    '<div class="row small" style="margin-top:10px;gap:6px;flex-wrap:wrap" id="gtp"><button class="tp' + (!P.gtp ? ' on' : '') + '" data-tp="">' + tx('全部话题') + '</button>' + tps.map(([k, v]) => '<button class="tp' + (P.gtp === k ? ' on' : '') + '" data-tp="' + esc(k) + '">' + esc(MIX || LANG === 'zh' ? v.zh : v[LANG] || v.zh) + '</button>').join('') + '</div>' +
    '<div class="sec" id="gl"></div>';
};
views.glossary.after = () => {
  const draw = () => {
    const q = (P.gq || '').toLowerCase().trim(), t = P.gt || 'all', tp = P.gtp || '';
    const L = D.phr.items.filter(it => (t === 'all' || it.track === t) && (!tp || it.tkey === tp) && (!q || JSON.stringify([it.zh, it.en, it.ja, it.kana, it.also, it.where]).toLowerCase().includes(q)));
    $('#gl').innerHTML = L.slice(0, 120).map(it => phraseCard(it)).join('') + (L.length > 120 ? '<p class="mute">' + tx('还有 {0} 个，搜一下或选个话题缩小范围。').replace('{0}', L.length - 120) + '</p>' : '') || tx('<p class="mute">没有这个词。</p>');
  };
  const i = $('#gq'); i.oninput = () => { P.gq = i.value; save(); draw(); };
  document.querySelectorAll('[data-gt]').forEach(b => b.onclick = () => { P.gt = b.dataset.gt; P.gtp = ''; save(); route(); });
  document.querySelectorAll('[data-tp]').forEach(b => b.onclick = () => { P.gtp = b.dataset.tp; save(); route(); });
  draw();
};

/* ---------- 术语气泡 ---------- */
function popTerm(el) {
  closePop();
  const key = (el.dataset.t || '').toLowerCase(), g = D.gloss[key], ph = D.phr.byGloss[key] || D.phr.byWord[key]; if (!g && !ph) return;
  const p = document.createElement('div'); p.className = 'pop'; p.id = 'pop';
  if (ph && (LANG === 'zh' || MIX)) p.innerHTML = phraseCard(ph, true);
  else p.innerHTML = '<b>' + esc(g.t) + '</b><div style="color:#9cc3d1">' + esc(g.full || '') + (g.zh ? ' · ' + esc(g.zh) : '') + tx('</div><div style="margin-top:6px">读法：') + esc(g.say || '') + '</div><div style="margin-top:6px">' + esc(g.plain || '') + glossAlts(g) + '</div>';
  document.body.appendChild(p);
  const r = el.getBoundingClientRect(), w = p.offsetWidth, hgt = p.offsetHeight;
  let x = Math.min(window.innerWidth - w - 10, Math.max(10, r.left)), y = r.bottom + 8;
  if (y + hgt > window.innerHeight - 10) y = r.top - hgt - 8;
  p.style.left = x + 'px'; p.style.top = Math.max(10, y) + 'px';
}
function closePop() { const p = $('#pop'); if (p) p.remove(); }

/* ---------- 启动 ---------- */
/* ---------- 进度同步：只有 Railway 版有 api/state；Pages / artifact 上请求失败就只用本机 ---------- */
let syncOn = false, syncT = 0;
async function syncPull() {
  try {
    const r = await fetch('api/state', {cache: 'no-store'}); if (!r.ok) return;
    const j = await r.json(); syncOn = true;
    const doc = j.docs && j.docs[KEY];
    if (doc && doc.v && (doc.ts || 0) > (P._ts || 0)) { P = Object.assign(load(), doc.v); try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} }
  } catch (e) {}
}
function syncPush() {
  if (!syncOn) return;
  clearTimeout(syncT);
  syncT = setTimeout(() => { P._ts = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} fetch('api/put', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({key: KEY, v: P, ts: P._ts})}).catch(() => {}); }, 1500);
}

async function boot() {
  const NAV = {today: [tx('今天'), tx('今天')], learn: [tx('课程'), tx('课程')], sim: [tx('增长沙盘'), tx('沙盘')], tools: [tx('工具箱'), tx('工具')], glossary: [tx('词汇 · 表达'), tx('词汇')]};
  document.querySelectorAll('#side [data-v]').forEach(a => { a.firstChild.textContent = NAV[a.dataset.v][0]; });
  document.querySelectorAll('#tabs [data-v]').forEach(a => { a.textContent = NAV[a.dataset.v][1]; });
  document.title = tx('出海获客训练营');
  if (LANG !== 'zh') $('#brand').textContent = tx('出海获客训练营');
  $('#main').innerHTML = '<p class="mute">' + tx('正在加载课程…') + '</p>';
  document.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b && b.dataset.lang !== LANG) setLang(b.dataset.lang); });
  await Promise.all([loadData(), syncPull()]);
  side();
  window.addEventListener('hashchange', route);
  document.addEventListener('click', e => { const t = e.target.closest('.term'); if (t) { popTerm(t); e.stopPropagation(); } else if (!e.target.closest('.pop')) closePop(); });
  document.addEventListener('mouseover', e => { const t = e.target.closest('.term'); if (t && matchMedia('(hover:hover)').matches) popTerm(t); });
  document.addEventListener('mouseout', e => { if (e.target.closest('.term') && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.pop'))) closePop(); });
  document.addEventListener('mouseleave', e => { if (e.target.id === 'pop') closePop(); }, true);
  // 🔊：捕获阶段处理，免得点到选择题选项本身
  const say = el => {
    if (el.dataset.scene) { const [id, n, lg] = el.dataset.scene.split('|'), sc = (D.scenes[id] || [])[+n]; if (sc) Speak.play(el, sc.lines.filter(x => x[lg]).map(x => ({t: plain(x[lg]), lg}))); }
    else Speak.play(el, [{t: el.dataset.st, lg: el.dataset.sl}]);
  };
  document.addEventListener('click', e => { const el = e.target.closest('.spk'); if (!el) return; e.preventDefault(); e.stopPropagation(); say(el); }, true);
  document.addEventListener('keydown', e => { const el = e.target.closest && e.target.closest('.spk'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); say(el); } }, true);
  addEventListener('hashchange', () => { Speak.stop(); closePop(); });
  document.addEventListener('focusin', e => { const t = e.target.closest('.term'); if (t) popTerm(t); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closePop();
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const m = {'1': 'today', '2': 'learn', '3': 'sim', '4': 'tools', '5': 'glossary'}[e.key];
    if (m) { location.hash = m; }
    if (e.key === '/') { const s = $('#lsearch') || $('#gq'); if (s) { e.preventDefault(); s.focus(); } }
  });
  addEventListener('claude:export', e => e.detail.setRows('#main', D.lessons.map(l => ({课程线: TRACKS[l.track].name, 课: l.title, 分钟: l.mins, 状态: P.done[l.id] ? tx('已过') : '', 一句话: l.hook}))));
  route();
}
return {boot, D, get P() { return P; }, save, esc, md, inline, toast, views, route, TRACKS, xp, touch};
})();
