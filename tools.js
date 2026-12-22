/* 工具箱：Reddit 发帖计划器 + 发帖记录、外贸报价、开发信生成、单位经济、UTM */
(() => {
const {esc, views, toast} = App;
const P = () => App.P;
const $ = s => document.querySelector(s);
const TOOLS = [
  {id: 'reddit', n: tx('Reddit 发帖计划器'), d: tx('按每个版的推广间隔排 4 周日历；记下每次发帖，自动查同版间隔和自推比例。只排计划，不替你发。'), k: 'R'},
  {id: 'quote', n: tx('外贸报价计算器'), d: tx('面料单耗、辅料、工费、损耗、利润 → EXW / FOB / CIF / DDP，人民币、美元、日元三种，带起订量阶梯。'), k: '¥'},
  {id: 'email', n: tx('开发信生成器'), d: tx('填品牌名和你观察到的一件事，生成 4 封跟进序列（英文或日文敬语），每封带发送间隔。'), k: '@'},
  {id: 'unit', n: tx('漏斗与单位经济'), d: tx('软件：LTV、CAC、回本月数；外贸：要签几单倒推每天发多少封。'), k: '%'},
  {id: 'utm', n: tx('UTM 链接生成'), d: tx('每个渠道一条带追踪参数的链接，GA4 里才分得清流量从哪来。'), k: '?'}
];
views.tools = () => tx('<h1>工具箱</h1><p class="mute">学完就用的东西。输入会记在这台设备的浏览器里。</p><div class="tl sec">') +
  TOOLS.map(t => '<a href="#tool-' + t.id + '"><div class="card" style="height:100%"><div class="row"><span class="dot part">' + t.k + '</span><h3>' + t.n + '</h3></div><p class="small mute">' + t.d + '</p></div></a>').join('') + '</div>';
views.tool = id => {
  const t = TOOLS.find(x => x.id === id); if (!t) return views.tools();
  return tx('<div class="small mute"><a href="#tools">工具箱</a> / ') + t.n + '</div><h1 style="margin-top:8px">' + t.n + '</h1><p class="mute">' + t.d + '</p><div id="tool" class="sec"></div>';
};
views.tool.after = id => { const f = R[id]; if (f) f($('#tool')); };

/* 通用表单 */
function st(name, def) { const p = P(); p.tool = p.tool || {}; p.tool[name] = Object.assign({}, def, p.tool[name] || {}); return p.tool[name]; }
function fld(ns, k, label, v, o) {
  o = o || {}; const id = ns + '-' + k;
  if (o.opts) return '<div><label for="' + id + '">' + label + '</label><select id="' + id + '" data-k="' + k + '">' + o.opts.map(([a, b]) => '<option value="' + esc(a) + '"' + (String(v) === String(a) ? ' selected' : '') + '>' + esc(b) + '</option>').join('') + '</select></div>';
  if (o.area) return '<div style="grid-column:1/-1"><label for="' + id + '">' + label + '</label><textarea id="' + id + '" data-k="' + k + '" style="min-height:70px" placeholder="' + esc(o.ph || '') + '">' + esc(v) + '</textarea></div>';
  return '<div><label for="' + id + '">' + label + '</label><input id="' + id + '" data-k="' + k + '" ' + (o.num ? 'type="number" step="any" inputmode="decimal"' : o.date ? 'type="date"' : '') + ' value="' + esc(v) + '" placeholder="' + esc(o.ph || '') + '"' + (o.list ? ' list="' + o.list + '"' : '') + '></div>';
}
function bind(root, s, cb) {
  root.querySelectorAll('[data-k]').forEach(e => e.addEventListener('input', () => { const v = e.value; s[e.dataset.k] = e.type === 'number' ? (v === '' ? '' : +v) : v; App.save(); cb(); }));
}
function copyBtns(root) {
  root.querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => {
    const el = document.getElementById(b.dataset.copy);
    try { await navigator.clipboard.writeText(el.innerText); toast(tx('已复制')); } catch (e) { const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast(tx('已选中，按 ⌘C 复制')); }
  });
}
const fmt = (n, d) => (isFinite(n) ? n : 0).toLocaleString(LOCALE, {maximumFractionDigits: d == null ? 2 : d, minimumFractionDigits: d == null ? 2 : d});
function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function parseYmd(s) { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); }
const R = {};

/* ================= Reddit ================= */
const FITS = [['saas', 'B2B SaaS'], ['devtool', tx('开发者工具')], ['consumer', tx('消费 App / 网站')], ['edu', tx('学习类')], ['creator', tx('创作者 / 社媒工具')], ['apparel', tx('服装品牌 / 代工')], ['ecom', tx('电商卖家工具')]];
R.reddit = root => {
  const s = st('reddit', {fit: 'creator', name: '', weeks: 4, vpw: 2, ppw: 1, cpd: 4, start: ymd(new Date())});
  const p = P(); p.rlog = p.rlog || []; p.rdone = p.rdone || {}; p.rcom = p.rcom || {};
  const subs = App.D.subs;
  root.innerHTML =
    '<div class="card"><div class="grid3">' +
    fld('rd', 'fit', tx('你推的是什么'), s.fit, {opts: FITS}) + fld('rd', 'name', tx('产品名（用来生成标题）'), s.name, {ph: tx('比如 postall')}) + fld('rd', 'start', tx('从哪天开始'), s.start, {date: 1}) +
    fld('rd', 'vpw', tx('每周价值帖（不带链接）'), s.vpw, {opts: [[1, tx('1 篇')], [2, tx('2 篇')], [3, tx('3 篇')]]}) + fld('rd', 'ppw', tx('每周推广帖（带链接）'), s.ppw, {opts: [[0, tx('0 篇（只养号）')], [1, tx('1 篇')], [2, tx('2 篇')]]}) + fld('rd', 'cpd', tx('每天有用评论'), s.cpd, {opts: [[3, tx('3 条')], [4, tx('4 条')], [5, tx('5 条')], [8, tx('8 条')]]}) +
    tx('</div><p class="tiny mute" style="margin-top:10px">规则：同一个版两次推广帖至少隔它的「间隔天数」；「严格」的版只排评论和价值帖；推广帖不超过全部动作的 10%。各版规则会变，发之前点开侧栏 / wiki 再看一遍。</p></div>') +
    tx('<section class="sec"><div class="row" style="justify-content:space-between"><h2>4 周日历</h2><div class="row small"><span class="tag hot">推广帖</span><span class="tag" style="background:light-dark(#c8ecdc,#14513d)">价值帖</span><span class="tag">评论</span><span class="mute">点一下标记做完</span></div></div><div id="rstat" class="small" style="margin:8px 0"></div><div id="rcal" class="cal"></div></section>') +
    tx('<section class="sec grid2"><div class="card"><h2>发帖记录</h2><p class="small mute">每发一次记一笔。它会告诉你每个版下一次能发推广帖的日子，以及最近 30 天自推比例。</p><div class="grid2">') +
    fld('rl', 'date', tx('日期'), ymd(new Date()), {date: 1}) + fld('rl', 'sub', tx('版（不带 r/）'), '', {list: 'sublist', ph: 'SideProject'}) +
    fld('rl', 'type', tx('类型'), 'value', {opts: [['value', tx('价值帖（无链接）')], ['promo', tx('推广帖（带链接）')], ['clink', tx('评论里带了链接')]]}) + fld('rl', 'res', tx('结果'), 'live', {opts: [['live', tx('活着')], ['removed', tx('被删 / 被 AutoMod 拦')], ['unknown', tx('不确定（登出看一下）')]]}) +
    fld('rl', 'url', tx('帖子链接'), '', {ph: 'https://www.reddit.com/r/...'}) + fld('rl', 'up', tx('赞数（可空）'), '', {num: 1}) +
    '</div><datalist id="sublist">' + subs.map(x => '<option value="' + esc(x.name) + '">').join('') + '</datalist>' +
    tx('<div class="row" style="margin-top:12px"><button class="go" id="rladd">记一笔</button><span class="mute small">今天评论了</span><div class="stp"><button id="rcm">−</button><span class="num" id="rcn">0</span><button id="rcp">+</button></div></div><div id="rwarn"></div></div>') +
    tx('<div class="card"><h2>发之前过一遍</h2><ul class="steps" id="rchk">') + [tx('读过这个版的侧栏规则和置顶帖，确认允许这种帖子'), tx('标题说的是对读者有什么用，不是「看看我的产品」'), tx('正文本身就有价值：不点链接也能学到东西'), tx('链接放在正文末尾或评论里，并写明「我是作者」'), tx('这个版上次推广帖已经过了间隔天数'), tx('过去一周里我在这个版有过几条有用评论'), tx('准备好前 2 小时守在评论区回复每一条')].map((t, i) => tx('<li><input type="checkbox" class="chk" aria-label="检查项"><span>') + t + '</span></li>').join('') + '</ul></div></section>' +
    tx('<section class="sec"><h2>记录</h2><div id="rlog"></div></section>') +
    tx('<section class="sec"><h2>标题模板</h2><div id="rtitles"></div></section>') +
    tx('<section class="sec"><h2>版块库 · ') + subs.length + tx(' 个</h2><div class="pill" id="rsf">') + [['mine', tx('适合我的')], ['all', tx('全部')]].map(([k, n]) => '<button data-sf="' + k + '" class="' + ((s.sf || 'mine') === k ? 'on' : '') + '">' + n + '</button>').join('') + '</div><div id="rsubs" class="sec" style="margin-top:12px"></div></section>' +
    tx('<p class="tiny mute sec">别做：多个账号互相点赞、找人刷票、同一条内容一天发十个版、用脚本批量发帖。Reddit 会按账号、IP、域名一起识别，轻则删帖，重则账号和你的网站域名被全站屏蔽，这时候所有人发你的链接都会被拦。</p>');
  const draw = () => { plan(); logView(); titles(); subsView(); };
  bind(root.querySelector('.card'), s, draw);
  root.querySelectorAll('[data-sf]').forEach(b => b.onclick = () => { s.sf = b.dataset.sf; App.save(); root.querySelectorAll('[data-sf]').forEach(x => x.classList.toggle('on', x === b)); subsView(); });
  const cn = $('#rcn'), tk = ymd(new Date());
  const setC = v => { p.rcom[tk] = Math.max(0, v); cn.textContent = p.rcom[tk]; App.save(); logView(); };
  cn.textContent = p.rcom[tk] || 0;
  $('#rcp').onclick = () => setC((p.rcom[tk] || 0) + 1); $('#rcm').onclick = () => setC((p.rcom[tk] || 0) - 1);
  $('#rladd').onclick = () => {
    const g = k => document.getElementById('rl-' + k).value.trim();
    const sub = g('sub').replace(/^\/?r\//i, '');
    if (!sub) { toast(tx('先填版名')); return; }
    const e = {date: g('date'), sub, type: g('type'), res: g('res'), url: g('url'), up: g('up'), id: Date.now()};
    const w = checkPost(e); p.rlog.push(e); App.save(); App.xp(3); App.save();
    document.getElementById('rl-url').value = ''; document.getElementById('rl-up').value = '';
    toast(w ? tx('记下了，但注意：') + w : tx('记下了')); logView();
  };
  function subFor(fit) { return subs.filter(x => x.fit.includes(fit)).concat(subs.filter(x => !x.fit.includes(fit) && x.fit.includes('general'))); }
  function plan() {
    const pool = subFor(s.fit), promoPool = pool.filter(x => x.promo !== '严格');
    const start = parseYmd(s.start), weeks = 4, days = weeks * 7;
    const nextOk = {}; // 版 -> 最早可发推广日序号
    // 记录里已有的推广帖也算进间隔
    for (const e of p.rlog) if (e.type === 'promo') { const sub = subs.find(x => x.name.toLowerCase() === e.sub.toLowerCase()); const di = Math.round((parseYmd(e.date) - start) / 864e5); nextOk[e.sub.toLowerCase()] = Math.max(nextOk[e.sub.toLowerCase()] || -999, di + (sub ? sub.gap : 14)); }
    const cells = [...Array(days)].map(() => []);
    const vDays = [[2], [1, 4], [1, 3, 5]][(+s.vpw || 1) - 1], pDays = [[], [3], [2, 5]][+s.ppw || 0];
    let vi = 0, promoN = 0, actN = 0, short = 0;
    for (let w = 0; w < weeks; w++) {
      for (const dd of vDays) { const sub = pool[vi++ % pool.length]; cells[w * 7 + dd].push({t: 'value', sub: sub.name, fmt: sub.fmt}); actN++; }
      for (const dd of pDays) {
        const di = w * 7 + dd;
        const cand = promoPool.filter(x => (nextOk[x.name.toLowerCase()] || -999) <= di).sort((a, b) => (b.promo === '宽松') - (a.promo === '宽松'));
        if (!cand.length) { short++; continue; }
        const sub = cand[0]; nextOk[sub.name.toLowerCase()] = di + sub.gap;
        cells[di].push({t: 'promo', sub: sub.name, fmt: sub.fmt}); promoN++; actN++;
      }
    }
    for (let d = 0; d < days; d++) { const a = pool[(d * 2) % pool.length], b = pool[(d * 2 + 1) % pool.length]; cells[d].unshift({t: 'com', sub: a.name + tx('、') + b.name, n: +s.cpd}); actN += +s.cpd; }
    const ratio = promoN / Math.max(1, actN);
    $('#rstat').innerHTML = tx('4 周共 <b>') + actN + tx('</b> 个动作，其中推广帖 <b>') + promoN + tx('</b> 篇，自推比例 <b style="color:') + (ratio > .1 ? 'var(--bad)' : 'var(--ok)') + '">' + (ratio * 100).toFixed(1) + tx('%</b>（上限 10%）') + (short ? tx(' · <span class="miss">有 ') + short + tx(' 篇推广帖排不下：可发的版都还在间隔期，说明你推得太勤了</span>') : '') + (+s.ppw && pool.length < 6 ? tx(' · 这个类型适合的版不多，多靠评论区') : '');
    const W = [tx('周一'), tx('周二'), tx('周三'), tx('周四'), tx('周五'), tx('周六'), tx('周日')];
    $('#rcal').innerHTML = cells.map((c, d) => {
      const dt = new Date(start); dt.setDate(dt.getDate() + d);
      return '<div class="c"><div class="d">' + (dt.getMonth() + 1) + '/' + dt.getDate() + ' ' + W[(dt.getDay() + 6) % 7] + '</div>' + c.map((x, j) => {
        const key = ymd(dt) + ':' + x.t + ':' + j, on = p.rdone[key];
        const label = x.t === 'com' ? tx('评论 ') + x.n + tx(' 条 · r/') + x.sub : (x.t === 'promo' ? tx('推广 · ') : tx('价值帖 · ')) + 'r/' + x.sub;
        return '<span class="it ' + (x.t === 'com' ? '' : x.t) + (on ? ' done' : '') + '" role="button" tabindex="0" data-rd="' + key + '" title="' + esc(x.fmt || tx('在这两个版找新帖，回答问题，不带链接')) + '">' + esc(label) + '</span>';
      }).join('') + '</div>';
    }).join('');
    $('#rcal').querySelectorAll('[data-rd]').forEach(el => el.onclick = el.onkeydown = ev => { if (ev.type === 'keydown' && ev.key !== 'Enter') return; const k = el.dataset.rd; if (p.rdone[k]) delete p.rdone[k]; else { p.rdone[k] = 1; App.xp(2); } App.save(); el.classList.toggle('done'); });
  }
  function checkPost(e) {
    const sub = subs.find(x => x.name.toLowerCase() === e.sub.toLowerCase());
    if (sub && sub.promo === '严格' && e.type === 'promo') return 'r/' + sub.name + tx(' 基本禁止自推');
    if (e.type !== 'promo') return '';
    const last = p.rlog.filter(x => x.type === 'promo' && x.sub.toLowerCase() === e.sub.toLowerCase()).map(x => parseYmd(x.date)).sort((a, b) => b - a)[0];
    const gap = sub ? sub.gap : 14;
    if (last && (parseYmd(e.date) - last) / 864e5 < gap) return tx('距上次在这个版推广不到 {0} 天').replace('{0}', gap);
    return '';
  }
  function logView() {
    const now = new Date(), since = new Date(now); since.setDate(since.getDate() - 30);
    const recent = p.rlog.filter(e => parseYmd(e.date) >= since);
    const com = Object.entries(p.rcom).filter(([d]) => parseYmd(d) >= since).reduce((a, [, n]) => a + n, 0);
    const self = recent.filter(e => e.type !== 'value').length, total = recent.length + com;
    const ratio = self / Math.max(1, total);
    const removed = recent.filter(e => e.res === 'removed').length;
    const bySub = {};
    for (const e of p.rlog) if (e.type === 'promo') { const k = e.sub.toLowerCase(); if (!bySub[k] || parseYmd(e.date) > parseYmd(bySub[k].date)) bySub[k] = e; }
    const nexts = Object.values(bySub).map(e => { const sub = subs.find(x => x.name.toLowerCase() === e.sub.toLowerCase()); const d = parseYmd(e.date); d.setDate(d.getDate() + (sub ? sub.gap : 14)); return {sub: e.sub, d}; }).sort((a, b) => a.d - b.d);
    $('#rwarn').innerHTML = '<div class="fb ' + (ratio > .1 ? 'no' : 'ok') + tx('" style="margin-top:12px">最近 30 天：') + recent.length + tx(' 篇帖子 + ') + com + tx(' 条评论，自推 ') + self + tx(' 次 = <b>') + (ratio * 100).toFixed(0) + '%</b>' + (ratio > .1 ? tx('，超过 10%，先多做几天纯评论。') : tx('。')) + (removed ? tx('<br>被删 ') + removed + tx(' 次：去对应版看删帖原因，连续两次被删就停发那个版 2 周。') : '') + (nexts.length ? tx('<br>下一次能推广：') + nexts.slice(0, 6).map(n => 'r/' + esc(n.sub) + ' ' + (n.d <= now ? tx('<span class="hit">现在可以</span>') : (n.d.getMonth() + 1) + '/' + n.d.getDate())).join(tx('，')) : '') + '</div>';
    const T = {value: tx('价值帖'), promo: tx('推广帖'), clink: tx('评论带链接')}, RS = {live: tx('活着'), removed: tx('被删'), unknown: tx('不确定')};
    $('#rlog').innerHTML = p.rlog.length ? tx('<table class="stack"><thead><tr><th>日期</th><th>版</th><th>类型</th><th>结果</th><th>赞</th><th>链接</th><th></th></tr></thead><tbody>') + p.rlog.slice().reverse().map(e => '<tr><td>' + esc(e.date) + '</td><td>r/' + esc(e.sub) + '</td><td>' + T[e.type] + '</td><td class="' + (e.res === 'removed' ? 'miss' : '') + '">' + RS[e.res] + '</td><td>' + esc(e.up) + '</td><td>' + (/^https?:\/\//.test(e.url) ? '<a href="' + esc(e.url) + tx('" target="_blank" rel="noopener">打开</a>') : '') + '</td><td><button class="ghost" data-del="' + e.id + tx('" style="min-height:34px">删</button></td></tr>')).join('') + '</tbody></table>' : tx('<p class="mute">还没有记录。发了第一篇就记下来。</p>');
    $('#rlog').querySelectorAll('[data-del]').forEach(b => b.onclick = () => { p.rlog = p.rlog.filter(e => String(e.id) !== b.dataset.del); App.save(); logView(); plan(); });
  }
  function titles() {
    const n = s.name || tx('我的工具');
    const T = {
      saas: ['I spent 6 months building a B2B tool nobody wanted. Here is what I changed to get the first 10 paying customers', 'We cut onboarding from 9 steps to 3 — activation went from X% to Y% (numbers inside)', tx('What I learned from 40 customer interviews about how small teams handle [问题]')],
      devtool: ['I built ' + n + tx(' because [具体痛点] kept wasting my time — open to feedback on the CLI design'), 'Show-and-tell: how ' + n + tx(' works under the hood ([技术点], no cloud, runs locally)'), tx('Benchmarks: [做法 A] vs [做法 B] for [任务], tested on 3 machines')],
      consumer: [tx('I made a free site that [一句话结果] — would love brutal feedback'), 'After 3 months of nights and weekends, ' + n + ' got its first 100 users. What worked and what flopped', tx('Is it just me or is [常见问题] still painful in 2026? Here is my attempt at fixing it')],
      edu: [tx('I studied [科目] for 180 days and tracked everything. Here is what actually moved the needle'), tx('I built a free tool that turns [材料] into daily drills — feedback welcome'), tx('The 20 [主题] questions I kept getting wrong, with explanations')],
      creator: ['I post the same video to 6 platforms every day. Here is my exact workflow (and the tool I built to stop copy-pasting)', 'What 90 days of cross-posting taught me about which platform actually brings followers', 'I built ' + n + ': one click, six platforms, runs on your own computer. $10/year. Roast it'],
      apparel: ['I run a small clothing factory. Here is what a 30-piece production run actually costs, line by line', 'Things first-time brand owners get wrong in their tech pack (from the factory side)', 'AMA: we sew for small labels with low minimums. Ask me anything about sampling, MOQ and lead times'],
      ecom: ['I analyzed 50 of my own product pages — the 5 changes that lifted conversion', tx('Free calculator I made for [电商计算问题] — no signup'), 'What I wish I knew before my first 1,000 orders']
    }[s.fit] || [];
    $('#rtitles').innerHTML = '<div class="grid3">' + T.map((t, i) => '<div class="card"><div class="out" id="rt' + i + '" style="border:0;padding:0;background:none">' + esc(t) + '</div><button class="ghost" data-copy="rt' + i + tx('" style="margin-top:10px">复制</button></div>')).join('') + tx('</div><p class="tiny mute" style="margin-top:8px">方括号里换成你的真实数字和问题。标题写读者得到什么；有数字就放数字。</p>');
    copyBtns($('#rtitles'));
  }
  function subsView() {
    const L = (s.sf || 'mine') === 'mine' ? subFor(s.fit) : subs;
    $('#rsubs').innerHTML = tx('<table class="stack"><thead><tr><th>版</th><th>规模</th><th>自推</th><th>间隔</th><th>允许什么</th><th>最适合</th><th>注意</th></tr></thead><tbody>') + L.map(x => '<tr><td><a href="https://www.reddit.com/r/' + encodeURIComponent(x.name) + '/" target="_blank" rel="noopener">r/' + esc(x.name) + '</a></td><td>' + esc(tx(x.size)) + '</td><td class="' + (x.promo === '严格' ? 'miss' : x.promo === '宽松' ? 'hit' : '') + '">' + esc(tx(x.promo)) + '</td><td>' + x.gap + tx(' 天</td><td>') + esc(x.rule) + '</td><td>' + esc(x.fmt) + '</td><td class="small">' + esc(x.note || '') + '</td></tr>').join('') + tx('</tbody></table><p class="tiny mute">规则是整理时的大致情况，以各版侧栏和 wiki 为准。</p>');
  }
  draw();
};

/* ================= 报价 ================= */
const QP = {
  tee: {name: tx('纯棉圆领 T 恤'), cons: 1.1, fab: 28, loss: 5, trim: 2.5, cmt: 9, wash: 3, pack: 1.5, setup: 1500},
  shirt: {name: tx('梭织长袖衬衫'), cons: 1.7, fab: 32, loss: 6, trim: 6, cmt: 22, wash: 2, pack: 2.5, setup: 2500},
  dress: {name: tx('连衣裙（雪纺带里布）'), cons: 2.6, fab: 26, loss: 8, trim: 8, cmt: 38, wash: 0, pack: 3, setup: 3500}
};
R.quote = root => {
  const s = st('quote', Object.assign({preset: 'tee', qty: 300, oh: 8, profit: 15, test: 1200, port: 1800, frt: 2.2, ins: 0.3, duty: 16.5, clear: 1500, last: 1.5, usd: 7.2, jpy: 0.048}, QP.tee));
  const F = (k, l, o) => fld('q', k, l, s[k], Object.assign({num: 1}, o || {}));
  root.innerHTML = tx('<div class="row"><span class="mute small">套一个样板：</span>') + Object.entries(QP).map(([k, v]) => '<button class="ghost" data-pre="' + k + '">' + v.name + '</button>').join('') + '</div>' +
    tx('<div class="grid2 sec"><div class="card"><h3>单件成本（人民币）</h3><div class="grid2">') + F('cons', tx('面料单耗（米/件）')) + F('fab', tx('面料单价（元/米）')) + F('loss', tx('裁剪损耗 %')) + F('trim', tx('辅料（线、标、扣、吊牌）')) + F('cmt', tx('工费 CMT（裁剪+车缝+整烫）')) + F('wash', tx('印花 / 水洗 / 绣花')) + F('pack', tx('包装（袋、纸箱分摊）')) + F('qty', tx('这一单件数')) + F('setup', tx('开单固定费（纸样、裁床、产前样）')) + F('test', tx('检测 / 验货费（整单）')) + F('oh', tx('管理费 %')) + F('profit', tx('利润 %')) + '</div></div>' +
    tx('<div class="card"><h3>运到哪、怎么收</h3><div class="grid2">') + F('port', tx('内陆运输 + 报关 + 港杂（整单，FOB 用）')) + F('frt', tx('海运费分摊（元/件，CIF 用）')) + F('ins', tx('保险费率 %（按 CIF×110%）')) + F('duty', tx('进口关税 %（DDP 用，按目的国查）')) + F('clear', tx('目的港清关 + 杂费（整单）')) + F('last', tx('目的国派送（元/件）')) + F('usd', tx('1 美元 = 多少人民币')) + F('jpy', tx('1 日元 = 多少人民币')) + '</div></div></div>' +
    '<div id="qout" class="sec"></div>';
  root.querySelectorAll('[data-pre]').forEach(b => b.onclick = () => { Object.assign(s, QP[b.dataset.pre], {preset: b.dataset.pre}); App.save(); R.quote(root); });
  const calc = q => {
    const fabric = s.cons * s.fab * (1 + s.loss / 100);
    const direct = fabric + (+s.trim) + (+s.cmt) + (+s.wash) + (+s.pack) + (s.setup + s.test) / q;
    const exw = direct * (1 + s.oh / 100) * (1 + s.profit / 100);
    const fob = exw + s.port / q;
    const cfr = fob + (+s.frt);
    const cif = cfr / (1 - 1.1 * s.ins / 100);
    const ddp = cif * (1 + s.duty / 100) + s.clear / q + (+s.last);
    return {fabric, direct, exw, fob, cif, ddp};
  };
  const draw = () => {
    const q = Math.max(1, +s.qty || 1), r = calc(q);
    const rows = [[tx('EXW 工厂交货'), r.exw, tx('买家自己来厂提货，后面全归他')], [tx('FOB 船上交货'), r.fob, tx('最常用：你负责到装上船')], [tx('CIF 到港'), r.cif, tx('你付海运和保险到对方港口')], [tx('DDP 完税送到'), r.ddp, tx('你包关税清关送到门，风险最大')]];
    const tiers = [30, 50, 100, 300, 500, 1000].map(n => [n, calc(n).fob]);
    const maxT = Math.max(...tiers.map(t => t[1]));
    $('#qout').innerHTML = tx('<div class="grid2"><div class="card"><h3>每件报价 · ') + q + tx(' 件</h3><p class="small mute">面料 ¥') + fmt(r.fabric) + tx(' · 直接成本 ¥') + fmt(r.direct) + tx('（含开单和检测分摊）</p><table class="stack"><thead><tr><th>条款</th><th>人民币</th><th>美元</th><th>日元</th></tr></thead><tbody>') +
      rows.map(([n, v, d]) => '<tr><td><b>' + n + '</b><div class="tiny mute">' + d + '</div></td><td>¥' + fmt(v) + '</td><td>$' + fmt(v / s.usd) + '</td><td>¥' + fmt(v / s.jpy, 0) + tx('円</td></tr>')).join('') + tx('</tbody></table><p class="small">整单 FOB：<b>¥') + fmt(r.fob * q, 0) + '</b> ≈ $' + fmt(r.fob * q / s.usd, 0) + tx('。常见付款：30% 定金开裁，70% 出货前付清（T/T）。</p></div>') +
      tx('<div class="card"><h3>起订量阶梯（FOB 每件）</h3><p class="small mute">件数越少，开单费摊得越重。这就是小单要加价的原因，也是你给日本小品牌报「30 件起」时要算清的账。</p>') +
      tiers.map(([n, v]) => '<div style="margin:8px 0"><div class="row" style="justify-content:space-between"><span>' + n + tx(' 件</span><b>¥') + fmt(v) + ' · $' + fmt(v / s.usd) + '</b></div><div class="bar"><i style="width:' + (v / maxT * 100) + '%"></i></div></div>').join('') +
      tx('<p class="tiny mute">样板数字是举例，换成你厂里的真实单价。汇率按当天的改；报价单上写有效期（通常 15–30 天）。</p></div></div>');
  };
  bind(root, s, draw); draw();
};

/* ================= 开发信 ================= */
R.email = root => {
  const s = st('email', {lang: 'en', brand: 'Kumo Studio', who: 'Aya', obs: 'your new linen shirt drop last month', cat: 'woven shirts and light outerwear', moq: '30', sample: '7', usp: 'we keep 200+ fabrics in stock, so you can pick from swatches instead of sourcing', me: 'Lin', fac: 'Hangzhou Linen Works', contact: 'LINE: @yourfactory', addr: 'No. 1 Example Road, Hangzhou, China'});
  root.innerHTML = '<div class="card"><div class="grid3">' +
    fld('em', 'lang', tx('语言'), s.lang, {opts: [['en', tx('英文（欧美品牌）')], ['ja', tx('日文敬语（日本品牌）')]]}) + fld('em', 'brand', tx('对方品牌名'), s.brand) + fld('em', 'who', tx('对方名字'), s.who) +
    fld('em', 'obs', tx('你观察到的一件具体的事（第一句个性化）'), s.obs, {area: 1, ph: tx('他们最近上新的系列 / Instagram 一条帖子 / 招聘信息')}) +
    fld('em', 'cat', tx('你能做的品类'), s.cat) + fld('em', 'moq', tx('最小起订量（每款件数）'), s.moq) + fld('em', 'sample', tx('打样天数'), s.sample) +
    fld('em', 'usp', tx('核心卖点（一句）'), s.usp, {area: 1}) + fld('em', 'me', tx('你的名字'), s.me) + fld('em', 'fac', tx('工厂名'), s.fac) + fld('em', 'contact', tx('联系方式'), s.contact) + fld('em', 'addr', tx('公司地址（冷邮件按法规要写）'), s.addr) +
    tx('</div><p class="tiny mute" style="margin-top:8px">样例内容是虚构的，换成你的。日本客户联系方式写 LINE，不写 WhatsApp。</p></div><div id="emout" class="sec grid2"></div>');
  const seq = () => s.lang === 'ja' ? [
    {day: 0, sub: [tx('【') + s.brand + tx('様】小ロット') + s.moq + tx('枚からの縫製のご相談'), s.brand + tx('様の新作を拝見してご連絡しました')], body: s.who + tx('様\n\n突然のご連絡失礼いたします。中国・') + s.fac + tx('の') + s.me + tx('と申します。\n\n') + s.obs + tx('を拝見し、ぜひ一度ご挨拶させていただきたくご連絡いたしました。\n\n弊社は') + s.cat + tx('を中心に、1型') + s.moq + tx('枚から生産を承っております。サンプルは最短') + s.sample + tx('日でお作りいたします。\n') + s.usp + tx('\n\n仕様書をお送りいただければ、概算のお見積りを2営業日以内にお出しいたします。\nご興味がございましたら、生地見本の写真をお送りしてもよろしいでしょうか。\n\nどうぞよろしくお願い申し上げます。\n\n') + s.fac + '\n' + s.me + '\n' + s.contact + '\n' + s.addr + tx('\n\n※今後のご連絡が不要な場合は、その旨ご返信ください。')},
    {day: 4, sub: [tx('Re: 小ロット') + s.moq + tx('枚からの縫製のご相談')], body: s.who + tx('様\n\n先日はご連絡失礼いたしました。') + s.fac + tx('の') + s.me + tx('です。\n\n検品の様子を短い動画にまとめましたので、ご参考までにお送りいたします。\n（不良品を抜き取る工程もそのままお見せしています）\n\nお忙しいところ恐縮ですが、ご覧いただけますと幸いです。\n\n') + s.me},
    {day: 10, sub: [tx('生地見本のご案内（') + s.brand + tx('様向け）')], body: s.who + tx('様\n\n') + s.brand + tx('様の雰囲気に合いそうな在庫生地を3点選んでみました。\n写真を添付いたします。現物のスワッチ郵送も可能です。\n\n') + s.me},
    {day: 20, sub: [tx('最後のご連絡です')], body: s.who + tx('様\n\nこれまで何度かご連絡し、失礼いたしました。\n今は生産先をお探しでないようでしたら、これで最後にいたします。\n来季以降、小ロットでのご相談がございましたら、いつでもお声がけください。\n\n') + s.fac + ' ' + s.me + '\n' + s.contact}
  ] : [
    {day: 0, sub: [s.brand + ' x small-batch production (' + s.moq + ' pcs/style)', 'Question about ' + s.brand + '\'s next drop'], body: 'Hi ' + s.who + ',\n\nSaw ' + s.obs + ' — really clean work.\n\nI run production at ' + s.fac + '. We make ' + s.cat + ' for small labels, from ' + s.moq + ' pieces per style, with samples in ' + s.sample + ' days. ' + s.usp.charAt(0).toUpperCase() + s.usp.slice(1) + '.\n\nIf you send a tech pack (even a rough one), I can come back with a price within 2 business days.\n\nWorth a quick look?\n\n' + s.me + '\n' + s.fac + '\n' + s.contact + '\n' + s.addr + '\n\nNot the right person? Just reply "no" and I will not follow up.'},
    {day: 3, sub: ['Re: ' + s.brand + ' x small-batch production'], body: 'Hi ' + s.who + ',\n\nQuick follow-up with something useful: a 40-second video of our QC line, including the rejects we pull. Most small brands tell us quality consistency is their biggest worry with a new factory.\n\n[link]\n\n' + s.me},
    {day: 8, sub: ['3 fabrics that would fit ' + s.brand], body: 'Hi ' + s.who + ',\n\nI picked three in-stock fabrics that match your current line — photos attached. Happy to mail physical swatches, no charge.\n\n' + s.me},
    {day: 16, sub: ['Close the loop?'], body: 'Hi ' + s.who + ',\n\nI have reached out a few times, so I will stop here. If small-batch production becomes a priority next season, my inbox is open.\n\nAll the best,\n' + s.me}
  ];
  const draw = () => {
    $('#emout').innerHTML = seq().map((e, i) => tx('<div class="card"><div class="row" style="justify-content:space-between"><b>第 ') + (i + 1) + tx(' 封 · ') + (e.day ? tx('第 ') + e.day + tx(' 天') : tx('当天')) + '</b><button class="ghost" data-copy="em' + i + tx('">复制</button></div><div class="small mute" style="margin:6px 0">主题：') + e.sub.map(esc).join(tx(' ／ ')) + '</div><div class="out" id="em' + i + '">' + esc(e.body) + '</div></div>').join('') +
      tx('<div class="card"><h3>发之前</h3><ul class="small"><li>第一句必须是对方真实的事，不能套「I hope this email finds you well」。</li><li>新域名先预热 2–4 周，每个邮箱一天从 20 封往上加，别超过 50。</li><li>写清地址和退出方式（美国 CAN-SPAM 要求）；欧盟对象只发跟业务直接相关的公司邮箱。</li><li>对方回复了就停掉后面的跟进。</li><li>周二到周四、对方时区上午发。</li></ul></div>');
    copyBtns($('#emout'));
  };
  bind(root, s, draw); draw();
};

/* ================= 单位经济 ================= */
R.unit = root => {
  const s = st('unit', {mode: 'sw', price: 12, gm: 85, churn: 6, spend: 300, hours: 40, rate: 100, newc: 15, target: 50, v2s: 3, s2p: 8, ao: 2, rep: 5, inq: 40, smp: 35, ord: 30, aov: 30000});
  const draw0 = () => {
    root.innerHTML = '<div class="pill">' + [['sw', tx('软件订阅')], ['ap', tx('服装外贸')]].map(([k, n]) => '<button data-m="' + k + '" class="' + (s.mode === k ? 'on' : '') + '">' + n + '</button>').join('') + '</div><div class="grid2 sec"><div class="card" id="uin"></div><div id="uout"></div></div>';
    root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { s.mode = b.dataset.m; App.save(); draw0(); });
    const F = (k, l) => fld('u', k, l, s[k], {num: 1});
    $('#uin').innerHTML = s.mode === 'sw' ? tx('<h3>你的数字</h3><div class="grid2">') + F('price', tx('每月价格 $')) + F('gm', tx('毛利率 %')) + F('churn', tx('月流失率 %')) + F('spend', tx('这个月广告等花费 $')) + F('hours', tx('这个月花在获客的小时')) + F('rate', tx('你一小时值多少 $')) + F('newc', tx('这个月新增付费用户')) + F('target', tx('目标：每月新增付费')) + F('v2s', tx('访客 → 注册 %')) + F('s2p', tx('注册 → 付费 %')) + '</div>'
      : tx('<h3>你的数字</h3><div class="grid2">') + F('target', tx('目标：一个季度签几个大货单')) + F('aov', tx('平均一单金额 ¥')) + F('ord', tx('样衣 → 大货 %')) + F('smp', tx('询盘 → 打样 %')) + F('inq', tx('回复 → 询盘 %')) + F('rep', tx('开发信回复率 %')) + F('ao', tx('每封开发信花几分钟')) + '</div>';
    bind($('#uin'), s, draw); draw();
  };
  const draw = () => {
    let h;
    if (s.mode === 'sw') {
      const ltv = s.price * s.gm / 100 / Math.max(.1, s.churn / 100);
      const cac = (s.spend + s.hours * s.rate) / Math.max(1, s.newc);
      const cacCash = s.spend / Math.max(1, s.newc);
      const pay = cac / Math.max(.01, s.price * s.gm / 100);
      const ratio = ltv / Math.max(.01, cac);
      const signups = s.target / (s.s2p / 100), visits = signups / (s.v2s / 100);
      const big = (n, l, c) => '<div class="card"><div class="big" style="color:' + (c || 'var(--hot)') + '">' + n + '</div><div class="small">' + l + '</div></div>';
      h = '<div class="grid2">' + big('$' + fmt(ltv, 0), tx('LTV 一个用户一辈子带来的毛利（价格×毛利率÷流失率）')) + big('$' + fmt(cac, 0), tx('CAC 获客成本（含你的时间）；只算现金 $') + fmt(cacCash, 0)) + big(fmt(ratio, 1) + ' : 1', tx('LTV : CAC，经验上 3:1 以上才健康'), ratio >= 3 ? 'var(--ok)' : 'var(--bad)') + big(fmt(pay, 1) + tx(' 个月'), tx('回本周期，经验上 12 个月内'), pay <= 12 ? 'var(--ok)' : 'var(--bad)') + '</div>' +
        tx('<div class="card sec"><h3>要每月新增 ') + s.target + tx(' 个付费，倒推</h3>') + [[tx('访客'), visits], [tx('注册'), signups], [tx('付费'), s.target]].map(([n, v]) => '<div style="margin:8px 0"><div class="row" style="justify-content:space-between"><span>' + n + '</span><b>' + fmt(v, 0) + tx(' / 月 · ') + fmt(v / 30, 0) + tx(' / 天</b></div><div class="bar"><i style="width:') + Math.max(2, v / visits * 100) + '%"></i></div></div>').join('') + tx('<p class="small mute">转化率提高一倍，等于流量翻倍；先改落地页往往比找新流量便宜。流失率从 6% 降到 3%，LTV 直接翻倍。</p></div>');
    } else {
      const smp = s.target / (s.ord / 100), inq = smp / (s.smp / 100), rep = inq / (s.inq / 100), mails = rep / (s.rep / 100);
      const perDay = mails / 60, hrs = mails * s.ao / 60;
      h = '<div class="card"><div class="big">' + fmt(perDay, 0) + tx(' 封 / 工作日</div><div class="small">一个季度（约 60 个工作日）要签 ') + s.target + tx(' 单，按你的转化率要发 ') + fmt(mails, 0) + tx(' 封个性化开发信，约 ') + fmt(hrs, 0) + tx(' 小时。季度营收约 ¥') + fmt(s.target * s.aov, 0) + tx('。</div></div><div class="card sec"><h3>漏斗</h3>') +
        [[tx('开发信'), mails], [tx('回复'), rep], [tx('询盘（给出款式/数量）'), inq], [tx('打样'), smp], [tx('大货单'), s.target]].map(([n, v]) => '<div style="margin:8px 0"><div class="row" style="justify-content:space-between"><span>' + n + '</span><b>' + fmt(v, 0) + '</b></div><div class="bar"><i style="width:' + Math.max(2, v / mails * 100) + '%"></i></div></div>').join('') + tx('<p class="small mute">回复率从 2% 提到 5%，要发的信直接少六成。个性化第一句和精准名单比多发更值钱。展会、老客户转介绍的询盘转化通常比冷邮件高得多。</p></div>');
    }
    $('#uout').innerHTML = h;
  };
  draw0();
};

/* ================= UTM ================= */
R.utm = root => {
  const s = st('utm', {url: 'https://example.com/', camp: 'launch-dec', rows: 'reddit|social|sideproject\nreddit|social|saas\nhn|referral|show-hn\nproducthunt|referral|launch\nnewsletter|email|issue-12\ninstagram|social|bio'});
  root.innerHTML = '<div class="card"><div class="grid2">' + fld('ut', 'url', tx('落地页地址'), s.url) + fld('ut', 'camp', tx('utm_campaign（这次活动名）'), s.camp) + fld('ut', 'rows', tx('每行一个：source|medium|content'), s.rows, {area: 1}) + tx('</div></div><div class="card sec"><div class="row" style="justify-content:space-between"><h3>链接</h3><button class="ghost" data-copy="utmo">全部复制</button></div><div class="out" id="utmo" style="margin-top:10px"></div><p class="tiny mute">全用小写、用连字符；同一个渠道永远用同一个 source 名，不然 GA4 里会拆成两行。Reddit 有的版会把带长参数的链接当垃圾，可以只留 utm_source。</p></div>');
  const draw = () => {
    let base; try { base = new URL(s.url); } catch (e) { $('#utmo').textContent = tx('地址不对，要以 https:// 开头'); return; }
    $('#utmo').textContent = s.rows.split('\n').map(r => r.trim()).filter(Boolean).map(r => {
      const [src, med, con] = r.split('|').map(x => (x || '').trim().toLowerCase().replace(/\s+/g, '-'));
      const u = new URL(base.href); u.searchParams.set('utm_source', src); if (med) u.searchParams.set('utm_medium', med); u.searchParams.set('utm_campaign', s.camp.toLowerCase().replace(/\s+/g, '-')); if (con) u.searchParams.set('utm_content', con);
      return u.href;
    }).join('\n');
  };
  bind(root, s, draw); draw(); copyBtns(root);
};
})();
