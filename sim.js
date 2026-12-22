/* 增长沙盘：12 周，每周分配时间和预算，看漏斗怎么走；踩坑会被封、被拉黑 */
(() => {
const {esc, views, toast} = App;
const $ = s => document.querySelector(s);
const WEEKS = 12;
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const SC = {
  sw: {
    name: tx('软件：你的 SaaS 小工具，$12/月'), goal: tx('12 周内拿到 100 个付费用户'), target: 100, hours: 25, budget: 1500, cur: '$',
    kpi: 'paid', kpiName: tx('付费用户'),
    acts: [
      {id: 'int', n: tx('用户访谈'), u: tx('1 次'), h: 2, tip: tx('摸清用户原话，之后所有文案转化都更高（上限 +40%）'), l: 'bs-02'},
      {id: 'lp', n: tx('改落地页 / 新手引导'), u: tx('1 轮'), h: 5, tip: tx('注册转化率每轮 +15%，越改收益越小'), l: 'bs-06'},
      {id: 'rcom', n: tx('Reddit 有用评论'), u: tx('5 条'), h: 1, tip: tx('攒 karma、建立账号信誉；有人会点你主页'), l: 'sw-05'},
      {id: 'rlink', n: tx('评论里带自己链接'), u: tx('1 条'), h: .3, tip: tx('直接带量，但推广占比超过 20% 容易被判垃圾号'), l: 'sw-05'},
      {id: 'rpost', n: tx('Reddit 价值帖'), u: tx('1 篇'), h: 2.5, tip: tx('能带几百到几千访问；同一个版 2 周内别重复发，新号 karma 不够会被 AutoMod 拦'), l: 'sw-04'},
      {id: 'rspam', n: tx('脚本批量发帖 + 小号互赞'), u: tx('1 轮'), h: 1, tip: tx('这周流量看起来很猛……'), l: 'sw-06', trap: 1},
      {id: 'hn', n: 'Show HN', u: tx('一次'), h: 3, once: 1, tip: tx('运气好上首页几千访问，落地页不行就白费'), l: 'sw-07'},
      {id: 'phprep', n: tx('Product Hunt 准备'), u: tx('1 轮'), h: 3, tip: tx('素材、文案、提前通知支持者；准备 2 轮以上发布效果才好'), l: 'sw-08'},
      {id: 'ph', n: tx('Product Hunt 发布'), u: tx('一次'), h: 4, once: 1, tip: tx('一次性的大流量，取决于准备了几轮'), l: 'sw-08'},
      {id: 'seo', n: tx('写一篇 SEO 文章'), u: tx('1 篇'), h: 4, tip: tx('6 周后才开始有流量，之后每周都有，越积越多'), l: 'sw-11'},
      {id: 'cmp', n: tx('对比 / 替代页'), u: tx('1 页'), h: 3, tip: tx('"X alternative" 搜索的人马上要买，转化是普通流量 3 倍；3 周后起效'), l: 'sw-11'},
      {id: 'vid', n: tx('30 秒演示短视频'), u: tx('1 条'), h: 2, tip: tx('大多数几十个访问，偶尔爆一条'), l: 'sw-14'},
      {id: 'ads', n: tx('Google 搜索广告'), u: '$100', h: .3, c: 100, tip: tx('约 60 次点击，冷流量转化偏低'), l: 'bs-09'}
    ]
  },
  ap: {
    name: tx('服装厂：给日本 / 欧美小品牌做代工'), goal: tx('12 周内签下 3 个大货订单'), target: 3, hours: 30, budget: 60000, cur: '¥',
    kpi: 'orders', kpiName: tx('大货订单'),
    acts: [
      {id: 'reply', n: tx('回询盘 / 报价 / 跟进'), u: tx('1 小时'), h: 1, tip: tx('每条询盘要 1 小时；没人回的询盘每周凉掉三成'), l: 'ap-14'},
      {id: 'mail', n: tx('个性化开发信'), u: tx('10 封'), h: 2, tip: tx('回复率约 5%，信任越高越好'), l: 'ap-07'},
      {id: 'blast', n: tx('群发模板邮件'), u: tx('500 封'), h: 1, tip: tx('一次发很多，效率看起来很高……'), l: 'bs-10', trap: 1},
      {id: 'li', n: tx('LinkedIn 加人 + 私信'), u: tx('20 人'), h: 1.5, tip: tx('回复率约 4%；一周超过 60 人会被限制'), l: 'ap-08'},
      {id: 'ig', n: tx('Instagram 车间实拍'), u: tx('1 条'), h: 1.5, tip: tx('检品、面料库、真人出镜：每条信任 +2%，粉丝会带来私信询盘'), l: 'ap-11'},
      {id: 'film', n: tx('精修宣传片'), u: tx('1 支'), h: 4, c: 8000, tip: tx('看起来很专业'), l: 'ap-11'},
      {id: 'line', n: tx('开 LINE 公式账号'), u: tx('一次'), h: 2, once: 1, tip: tx('日本客户成交率 ×1.3'), l: 'ap-13'},
      {id: 'site', n: tx('独立站 SEO 页面'), u: tx('1 页'), h: 5, tip: tx('6 周后开始有高质量询盘'), l: 'ap-10'},
      {id: 'ali', n: tx('阿里国际站直通车'), u: '¥3000', h: .5, c: 3000, tip: tx('询盘多，但大多是比价的，打样率低'), l: 'ap-09'},
      {id: 'fair', n: tx('参加展会'), u: tx('一次'), h: 12, c: 40000, once: 1, tip: tx('下周带回 30–40 个名片；72 小时内没跟进就凉一大半'), l: 'ap-12'}
    ]
  }
};

function fresh(sc, seed) {
  return {sc, seed: seed || Math.floor(Math.random() * 1e9), week: 0, alloc: {}, hist: [], spent: 0,
    f: {karma: 0, fit: 1, lp: 1, seo: [], cmp: [], trials: [], paid: 0, ban: 0, sbUntil: 0, domainBan: 0, cool: [], phPrep: 0, used: {},
        trust: 1, followers: 0, queue: [], samples: [], orders: 0, rev: 0, mailRep: 1, liBlock: 0, sites: [], line: 0, blastW: 0, fairW: 0}};
}
function S() { const p = App.P; if (!p.sim || !SC[p.sim.sc]) p.sim = fresh('sw'); return p.sim; }

/* ---------- 一周的模拟 ---------- */
function step(s) {
  const sc = SC[s.sc], A = s.alloc, f = s.f, r = rng(s.seed + s.week * 7919), w = s.week + 1, ev = [];
  const n = id => +A[id] || 0;
  let cost = sc.acts.reduce((a, x) => a + n(x.id) * (x.c || 0), 0);
  const m = {};
  if (s.sc === 'sw') {
    let vis = 0, cmpVis = 0, reddit = 0;
    f.fit = Math.min(1.4, f.fit + n('int') * .05);
    for (let i = 0; i < n('lp'); i++) f.lp = Math.min(2.2, f.lp + .15 * (2.2 - f.lp) / 1.2);
    f.karma += n('rcom') * 5 * 2.2;
    const kf = Math.min(1, .2 + f.karma / 300);
    if (n('rspam')) {
      if (f.domainBan) ev.push(['bad', tx('域名早就被 Reddit 拉黑了，脚本发的帖全被秒删。')]);
      else {
        reddit += 1500 * n('rspam'); ev.push(['', tx('脚本这周在 20 个版刷了帖，小号互相点赞，流量暴涨。')]);
        if (r() < .55 + .2 * f.ban) { f.domainBan = 1; ev.push(['bad', tx('Reddit 识别出多账号操纵投票，主号小号全部封禁，你的网站域名被全站屏蔽：以后任何人发你的链接都会被拦。Reddit 这条渠道永久归零。（sw-06）')]); }
        else { f.ban++; ev.push(['bad', tx('有几个小号已被封，风险在累积。')]); }
      }
    }
    const acts = n('rcom') * 5 + n('rlink') + n('rpost'), ratio = acts ? n('rlink') / acts : 0;
    if (!(f.domainBan || w < f.sbUntil)) {
      reddit += n('rcom') * 5 * 1.5 * kf + n('rlink') * 18 * kf;
      if (n('rlink') && ratio > .2) {
        if (r() < .45) { f.sbUntil = w + 3; ev.push(['bad', tx('你带链接的评论占了 ') + Math.round(ratio * 100) + tx('%，账号被 shadowban：你看得到自己的帖子，别人看不到。接下来 3 周 Reddit 没有流量。（sw-03）')]); }
        else ev.push(['', tx('带链接的评论占比 ') + Math.round(ratio * 100) + tx('%，已经有人在评论里说你是广告号。')]);
      }
      f.cool = f.cool.filter(c => c > w);
      for (let i = 0; i < n('rpost'); i++) {
        if (f.karma < 60) { ev.push(['bad', tx('账号 karma 只有 ') + Math.round(f.karma) + tx('，价值帖被 AutoModerator 自动拦截。先多写评论养号。（sw-03）')]); continue; }
        if (f.cool.length >= 6) { f.ban += .5; ev.push(['bad', tx('适合你的 6 个版这两周都发过了，这篇只能硬发在刚发过的版，被版主删帖并警告。')]); continue; }
        f.cool.push(w + 2);
        const roll = r(), mult = roll > .93 ? 8 : roll > .7 ? 2.2 : roll > .3 ? 1 : .35;
        const v = Math.round(320 * mult * kf * f.fit);
        reddit += v; ev.push([mult >= 2 ? 'good' : '', tx('Reddit 价值帖带来 ') + v + tx(' 个访问') + (mult >= 8 ? tx('，冲上版块热门！') : mult < .5 ? tx('，没什么人看。') : tx('。'))]);
      }
    } else if (acts && !n('rspam')) ev.push(['bad', f.domainBan ? tx('域名被屏蔽，Reddit 上的动作都没有流量。') : tx('还在 shadowban 期，Reddit 上的动作别人看不到。')]);
    vis += reddit;
    if (n('hn') && !f.used.hn) {
      f.used.hn = 1; const front = r() < .12 + .1 * (f.lp - 1) + .05 * (f.fit - 1) * 4;
      const v = front ? 2500 + Math.round(r() * 3000) : 120 + Math.round(r() * 200); vis += v;
      ev.push([front ? 'good' : '', front ? tx('Show HN 上了首页，') + v + tx(' 个访问，评论区一堆尖锐问题。') : tx('Show HN 没上首页，只有 ') + v + tx(' 个访问。')]);
    }
    f.phPrep += n('phprep');
    if (n('ph') && !f.used.ph) {
      f.used.ph = 1; const v = Math.round((400 + 600 * Math.min(3, f.phPrep)) * (0.7 + r() * .6)); vis += v;
      ev.push([f.phPrep >= 2 ? 'good' : '', tx('Product Hunt 发布当天 ') + v + tx(' 个访问') + (f.phPrep < 2 ? tx('（准备不足，没进前 10）') : '') + tx('。')]);
    }
    for (let i = 0; i < n('seo'); i++) f.seo.push(w);
    for (let i = 0; i < n('cmp'); i++) f.cmp.push(w);
    const seoV = f.seo.reduce((a, s0) => { const age = w - s0; return a + (age < 6 ? 0 : Math.min(130, 35 + (age - 6) * 15)); }, 0);
    cmpVis = f.cmp.reduce((a, s0) => a + (w - s0 >= 3 ? 25 : 0), 0);
    if (seoV && !s.hist.some(h => h.m.seo)) ev.push(['good', tx('SEO 文章开始有自然搜索流量了，之后每周都会有。')]);
    vis += seoV;
    for (let i = 0; i < n('vid'); i++) { const ro = r(); const v = ro > .95 ? 3000 : ro > .75 ? 300 : 45; vis += v; if (v >= 3000) ev.push(['good', tx('一条演示视频爆了，带来 3000 个访问。')]); }
    const adsV = n('ads') * 60; vis += adsV * .7;
    const cvr = .03 * f.lp * f.fit;
    const signups = Math.round(vis * cvr + cmpVis * cvr * 3);
    f.trials.push(signups);
    const conv = Math.round((f.trials[f.trials.length - 2] || 0) * .08 * f.fit);
    const churned = Math.round(f.paid * .012 + (r() < (f.paid * .012) % 1 ? 1 : 0));
    f.paid = Math.max(0, f.paid + conv - churned);
    Object.assign(m, {vis: Math.round(vis + cmpVis + adsV * .3), signups, conv, paid: f.paid, seo: seoV, reddit: Math.round(reddit), karma: Math.round(f.karma)});
    m.kpi = f.paid;
  } else {
    // 服装厂
    if (n('film')) { f.trust = Math.min(1.5, f.trust + .02); ev.push(['', tx('宣传片很漂亮，但日本买家看到精修片第一反应是「这是贸易公司吧」，信任只涨了一点点。车间实拍更管用。（ap-11）')]); }
    f.trust = Math.min(1.35, f.trust + n('ig') * .02);
    f.followers += n('ig') * (40 + f.followers * .06);
    if (n('line') && !f.line) { f.line = 1; ev.push(['good', tx('LINE 公式账号开好了，日本客户愿意直接加你聊。')]); }
    const newLeads = [];
    // 开发信
    if (n('blast')) {
      f.blastW++;
      const rep = Math.round(n('blast') * 500 * .004 * f.mailRep);
      for (let i = 0; i < rep; i++) newLeads.push(.12);
      ev.push(['', tx('群发 ') + n('blast') * 500 + tx(' 封，回了 ') + rep + tx(' 封，一半是「请别再发了」。投诉率超过 0.3%。')]);
      if (f.blastW >= 2 && f.mailRep > .3) { f.mailRep = .2; ev.push(['bad', tx('Gmail / Outlook 把你的发件域名判成垃圾邮件源，之后连个性化开发信也进垃圾箱了，回复率只剩两成。（bs-10）')]); }
    }
    const mails = n('mail') * 10, mrep = mails * .05 * f.trust * f.mailRep;
    const mr = Math.floor(mrep) + (r() < mrep % 1 ? 1 : 0);
    for (let i = 0; i < mr; i++) newLeads.push(.35);
    if (mails && f.mailRep < .5) ev.push(['bad', tx('发件域名信誉还没恢复，开发信大多进了垃圾箱。')]);
    // LinkedIn
    if (w < f.liBlock) { if (n('li')) ev.push(['bad', tx('LinkedIn 账号还在限制期，加不了人。')]); }
    else if (n('li') > 3) { f.liBlock = w + 2; ev.push(['bad', tx('一周加了 ') + n('li') * 20 + tx(' 人，LinkedIn 限制了你的账号两周。')]); }
    else { const lr = n('li') * 20 * .04 * f.trust; const k = Math.floor(lr) + (r() < lr % 1 ? 1 : 0); for (let i = 0; i < k; i++) newLeads.push(.3); }
    // IG 私信
    const igl = f.followers / 700 * f.trust; const ik = Math.floor(igl) + (r() < igl % 1 ? 1 : 0);
    for (let i = 0; i < ik; i++) newLeads.push(.4);
    if (ik) ev.push(['good', tx('Instagram 来了 ') + ik + tx(' 条私信询盘（粉丝 ') + Math.round(f.followers) + tx('）。')]);
    // 独立站
    for (let i = 0; i < n('site'); i++) f.sites.push(w);
    const sl = f.sites.reduce((a, s0) => a + (w - s0 >= 6 ? .5 : 0), 0); const sk = Math.floor(sl) + (r() < sl % 1 ? 1 : 0);
    for (let i = 0; i < sk; i++) newLeads.push(.45);
    if (sk) ev.push(['good', tx('独立站从谷歌来了 ') + sk + tx(' 条询盘，对方已经看过你的工艺页和起订量。')]);
    // 阿里
    const al = n('ali') * 12; for (let i = 0; i < al; i++) newLeads.push(.08);
    if (al) ev.push(['', tx('阿里国际站来了 ') + al + tx(' 条询盘，多数只问「best price?」。')]);
    // 展会
    if (f.fairW && w === f.fairW + 1) { for (let i = 0; i < 34; i++) newLeads.push(.32); ev.push(['good', tx('展会带回 34 张名片，这周必须跟进完，不然就凉了。')]); }
    if (n('fair') && !f.fairW) { f.fairW = w; ev.push(['', tx('你订了展位，这周在展会现场。')]); }
    // 排队处理询盘
    f.queue.forEach(q => q.age++);
    f.queue = f.queue.filter(q => r() > .3 || q.age < 1);
    f.queue.push(...newLeads.map(q => ({q, age: 0})));
    let cap = n('reply');
    f.queue.sort((a, b) => b.q - a.q);
    let handled = 0, sampled = 0;
    const keep = [];
    for (const q of f.queue) {
      if (cap >= 1) { cap--; handled++; const p = q.q * .6 * f.trust * (f.line ? 1.15 : 1) * (q.age ? .6 : 1); if (r() < p) { f.samples.push(w); sampled++; cost += 600; } }
      else keep.push(q);
    }
    if (keep.length > 8) ev.push(['bad', keep.length + tx(' 条询盘没人回。回复慢是外贸丢单第一原因：多分点时间到「回询盘」。（ap-14）')]);
    if (f.fairW && w === f.fairW + 1 && keep.length > 15) ev.push(['bad', tx('展会名片 72 小时内没跟进完，大部分人已经被别的工厂约走了。')]);
    f.queue = keep;
    // 打样 → 大货
    let won = 0; const left = [];
    for (const s0 of f.samples) { if (w - s0 >= 3) { if (r() < .22 * f.trust * (f.line ? 1.3 : 1)) { won++; const amt = 25000 + Math.round(r() * 35000); f.rev += amt; ev.push(['good', tx('打样通过！签下大货订单 ¥') + amt.toLocaleString() + tx('。')]); } } else left.push(s0); }
    f.samples = left; f.orders += won;
    if (sampled) ev.push(['', sampled + tx(' 个客户付了样衣费开始打样（每件样衣成本约 ¥600），3 周后见分晓。')]);
    Object.assign(m, {leads: newLeads.length, handled, queue: f.queue.length, samples: f.samples.length, orders: f.orders, rev: f.rev, trust: Math.round(f.trust * 100)});
    m.kpi = f.orders;
  }
  s.spent += cost;
  s.hist.push({w, m, ev, alloc: Object.assign({}, A), cost});
  s.week = w;
}

/* ---------- 界面 ---------- */
views.sim = () => '<div id="sim"></div>';
views.sim.after = () => draw();
function used(s) { const sc = SC[s.sc]; let h = 0, c = 0; for (const x of sc.acts) { h += (+s.alloc[x.id] || 0) * x.h; c += (+s.alloc[x.id] || 0) * (x.c || 0); } return {h, c}; }
function draw() {
  const s = S(), sc = SC[s.sc], u = used(s), last = s.hist[s.hist.length - 1], done = s.week >= WEEKS;
  const kpi = last ? last.m.kpi : 0;
  const root = $('#sim'); if (!root) return;
  root.innerHTML =
    tx('<div class="row" style="justify-content:space-between"><div><h1>增长沙盘</h1><p class="mute">') + esc(sc.name) + tx(' · 目标：') + esc(sc.goal) + '</p></div><div class="pill">' + Object.entries(SC).map(([k, v]) => '<button data-sc="' + k + '" class="' + (s.sc === k ? 'on' : '') + '">' + (k === 'sw' ? tx('软件') : tx('服装厂')) + '</button>').join('') + '</div></div>' +
    tx('<section class="simtop sec"><div class="card"><div class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="mute small">第 ') + Math.min(s.week + (done ? 0 : 1), WEEKS) + ' / ' + WEEKS + tx(' 周</div><div class="big">') + kpi + '<span style="font-size:18px;color:var(--mute)"> / ' + sc.target + ' ' + sc.kpiName + tx('</span></div></div><div class="small mute" style="text-align:end">已花 ') + sc.cur + s.spent.toLocaleString() + ' / ' + sc.cur + sc.budget.toLocaleString() + (s.sc === 'ap' && last ? tx('<br>营收 ¥') + last.m.rev.toLocaleString() + tx(' · 信任 ') + last.m.trust + '%' : '') + (s.sc === 'sw' && last ? '<br>karma ' + last.m.karma : '') + tx('</div></div><svg class="chart" id="simchart" role="img" aria-label="每周数据"></svg><div class="row tiny mute" id="simleg"></div></div>') +
    tx('<div class="card"><h3>这周发生了什么</h3><div class="log" id="simlog" style="margin-top:10px">') + (s.hist.length ? s.hist.slice().reverse().map(h => tx('<div><b>第 ') + h.w + tx(' 周</b> · ') + summary(s, h) + '</div>' + h.ev.map(e => '<div class="ev-' + e[0] + '">' + esc(e[1]) + '</div>').join('')).join('') : tx('<div>每周有 ') + sc.hours + tx(' 小时和一笔预算。用下面的 +/− 分配，然后点「过一周」。有些卡看起来很划算，那往往就是坑。</div>')) + '</div></div></section>' +
    (done ? endHtml(s) :
    tx('<section class="sec"><div class="row" style="justify-content:space-between"><h2>第 ') + (s.week + 1) + tx(' 周怎么花</h2><div class="row"><span class="small">时间 <b style="color:') + (u.h > sc.hours ? 'var(--bad)' : 'inherit') + '">' + fmt1(u.h) + ' / ' + sc.hours + tx(' 小时</b> · 钱 ') + sc.cur + (s.spent + u.c).toLocaleString() + ' / ' + sc.budget.toLocaleString() + '</span><button class="ghost" id="simsame">' + (s.hist.length ? tx('照上周') : tx('清空')) + '</button><button class="go" id="simgo" ' + (u.h > sc.hours || s.spent + u.c > sc.budget ? 'disabled' : '') + tx('>▶ 过一周</button></div></div><div class="bar" style="margin:10px 0 16px"><i style="width:') + Math.min(100, u.h / sc.hours * 100) + '%;background:' + (u.h > sc.hours ? 'var(--bad)' : 'var(--hot)') + '"></i></div>' +
    '<div class="acts">' + sc.acts.map(x => {
      const v = +s.alloc[x.id] || 0, off = x.once && (s.f.used[x.id] || (x.id === 'line' && s.f.line) || (x.id === 'fair' && s.f.fairW));
      return '<div class="act ' + (x.trap ? 'trap' : '') + '" style="' + (off ? 'opacity:.45' : '') + '"><div class="row" style="justify-content:space-between"><b>' + esc(x.n) + '</b><span class="tag">' + x.u + ' · ' + x.h + 'h' + (x.c ? ' · ' + sc.cur + x.c.toLocaleString() : '') + '</span></div><div class="small mute">' + esc(x.tip) + ' <a href="#l-' + x.l + tx('">学</a></div><div class="stp"><button data-a="') + x.id + '" data-d="-1" ' + (v <= 0 || off ? 'disabled' : '') + tx(' aria-label="减">−</button><span class="num">') + v + '</span><button data-a="' + x.id + '" data-d="1" ' + (off || (x.once && v >= 1) ? 'disabled' : '') + tx(' aria-label="加">+</button></div></div>');
    }).join('') + '</div></section>') +
    tx('<p class="tiny mute sec">数字是按经验区间设的教学模型，用来体会取舍和时间差，不是预测。每局随机种子不同；「重开」换一局。<button class="ghost" id="simreset" style="margin-inline-start:10px">重开这一局</button></p>');
  root.querySelectorAll('[data-sc]').forEach(b => b.onclick = () => { if (b.dataset.sc === s.sc) return; App.P.sim = fresh(b.dataset.sc); App.save(); draw(); });
  root.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const k = b.dataset.a; s.alloc[k] = Math.max(0, (+s.alloc[k] || 0) + +b.dataset.d); App.save(); draw(); });
  const go = $('#simgo'); if (go) go.onclick = () => { step(s); if (!s.hist[s.hist.length - 1].ev.length) s.hist[s.hist.length - 1].ev.push(['', tx('平静的一周。')]); for (const x of sc.acts) if (x.once) delete s.alloc[x.id]; App.touch(); App.save(); draw(); window.scrollTo({top: 0, behavior: 'smooth'}); };
  const same = $('#simsame'); if (same) same.onclick = () => { if (!s.hist.length) s.alloc = {}; else { s.alloc = Object.assign({}, s.hist[s.hist.length - 1].alloc); for (const x of sc.acts) if (x.once) delete s.alloc[x.id]; } App.save(); draw(); };
  $('#simreset').onclick = () => { App.P.sim = fresh(s.sc); App.save(); draw(); };
  const again = $('#simagain'); if (again) again.onclick = () => { App.P.sim = fresh(s.sc); App.save(); draw(); };
  chart(s);
}
const fmt1 = n => (Math.round(n * 10) / 10).toString();
function summary(s, h) {
  const m = h.m;
  return s.sc === 'sw' ? tx('访问 ') + m.vis.toLocaleString() + tx(' · 注册 ') + m.signups + tx(' · 新付费 ') + m.conv + tx(' · 共 ') + m.paid
    : tx('新询盘 ') + m.leads + tx(' · 处理 ') + m.handled + tx(' · 在打样 ') + m.samples + tx(' · 订单 ') + m.orders;
}
function chart(s) {
  const svg = $('#simchart'); if (!svg) return;
  const draw = () => {
    const W = svg.clientWidth || 500, H = 220, pad = 28;
    const sers = s.sc === 'sw' ? [['vis', tx('访问'), 'var(--line)', 'bar'], ['paid', tx('付费用户'), 'var(--hot)', 'line']] : [['leads', tx('新询盘'), 'var(--line)', 'bar'], ['orders', tx('订单'), 'var(--hot)', 'line']];
    const hs = s.hist;
    let out = '';
    const bw = (W - pad * 2) / WEEKS;
    sers.forEach(([k, n, c, t], si) => {
      const max = Math.max(1, ...hs.map(h => h.m[k] || 0), si ? SC[s.sc].target : 0);
      if (t === 'bar') out += hs.map((h, i) => { const v = h.m[k] || 0, bh = v / max * (H - pad * 2); return '<rect x="' + (pad + i * bw + bw * .18) + '" y="' + (H - pad - bh) + '" width="' + bw * .64 + '" height="' + bh + '" rx="3" fill="' + c + '"/>'; }).join('');
      else {
        const ty = H - pad - SC[s.sc].target / max * (H - pad * 2);
        out += '<line x1="' + pad + '" x2="' + (W - pad) + '" y1="' + ty + '" y2="' + ty + '" stroke="var(--hot)" stroke-dasharray="4 4" opacity=".6"/><text x="' + (W - pad) + '" y="' + (ty - 5) + tx('" text-anchor="end" font-size="12" fill="var(--hot)">目标 ') + SC[s.sc].target + '</text>';
        if (hs.length) out += '<polyline fill="none" stroke="' + c + '" stroke-width="3" points="' + hs.map((h, i) => (pad + i * bw + bw / 2) + ',' + (H - pad - (h.m[k] || 0) / max * (H - pad * 2))).join(' ') + '"/>' + hs.map((h, i) => '<circle cx="' + (pad + i * bw + bw / 2) + '" cy="' + (H - pad - (h.m[k] || 0) / max * (H - pad * 2)) + '" r="4" fill="' + c + '"/>').join('');
      }
    });
    out += [...Array(WEEKS)].map((_, i) => '<text x="' + (pad + i * bw + bw / 2) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="12" fill="var(--mute)">' + (i + 1) + '</text>').join('');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.innerHTML = out;
    $('#simleg').innerHTML = sers.map(([, n, c]) => '<span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:' + c + ';margin-inline-end:4px"></span>' + n + '</span>').join('') + tx('<span>横轴：第几周</span>');
  };
  if (window._simRO) window._simRO.disconnect();
  window._simRO = new ResizeObserver(draw); window._simRO.observe(svg);
}
function endHtml(s) {
  const sc = SC[s.sc], last = s.hist[s.hist.length - 1], k = last.m.kpi, ratio = k / sc.target;
  const g = ratio >= 1.5 ? 'S' : ratio >= 1 ? 'A' : ratio >= .7 ? 'B' : ratio >= .4 ? 'C' : ratio > 0 ? 'D' : 'F';
  const tot = id => s.hist.reduce((a, h) => a + (+h.alloc[id] || 0), 0);
  const notes = [];
  if (s.sc === 'sw') {
    if (s.f.domainBan) notes.push(['bad', tx('用了脚本和小号，域名被 Reddit 拉黑。真实世界里这几乎不可逆。'), 'sw-06']);
    if (tot('rcom') < 6) notes.push(['', tx('评论太少，账号没养起来，价值帖带不动。先评论后发帖。'), 'sw-03']);
    if (!tot('seo') || s.hist.findIndex(h => h.alloc.seo) > 4) notes.push(['', tx('SEO 要 6 周才起效，前几周就要开始写，不然 12 周内吃不到。'), 'sw-11']);
    if (s.f.lp < 1.3) notes.push(['', tx('落地页几乎没改。流量翻倍不如转化率翻倍便宜。'), 'bs-06']);
    if (s.f.fit < 1.1) notes.push(['', tx('几乎没做用户访谈，文案和定位靠猜。'), 'bs-02']);
    if (s.f.used.ph && s.f.phPrep < 2) notes.push(['', tx('Product Hunt 准备不足就发了，一次性机会浪费。'), 'sw-08']);
  } else {
    if (s.f.mailRep < .5) notes.push(['bad', tx('群发把发件域名搞坏了，连好邮件也进垃圾箱。'), 'bs-10']);
    if (tot('reply') < s.hist.reduce((a, h) => a + h.m.leads, 0) * .6) notes.push(['bad', tx('询盘来了没时间回。外贸里回复速度就是成交率。'), 'ap-14']);
    if (tot('ig') < 4) notes.push(['', tx('车间实拍太少，信任起不来，每个环节的转化都打折。'), 'ap-11']);
    if (tot('film')) notes.push(['', tx('精修宣传片花钱多、涨信任少：日本买家信粗糙的真实画面。'), 'ap-11']);
    if (!s.f.line) notes.push(['', tx('没开 LINE，日本客户少了最顺手的联系方式。'), 'ap-13']);
    if (tot('ali') > 3) notes.push(['', tx('阿里直通车询盘多但质量低，打样率只有其它渠道的四分之一。'), 'ap-09']);
  }
  if (!notes.length) notes.push(['good', tx('几乎没踩坑。换个随机种子再来一局，看看是不是运气。'), '']);
  return '<section class="sec card" style="display:grid;grid-template-columns:auto minmax(0,1fr);gap:24px;align-items:center"><div class="big" style="font-size:110px">' + g + tx('</div><div><h2>12 周结束：') + k + ' / ' + sc.target + ' ' + sc.kpiName + tx('</h2><p class="mute">花了 ') + sc.cur + s.spent.toLocaleString() + (s.sc === 'ap' ? tx(' · 营收 ¥') + last.m.rev.toLocaleString() : '') + '</p><div class="log" style="margin-top:12px">' + notes.map(n => '<div class="ev-' + n[0] + '">' + esc(n[1]) + (n[2] ? ' <a href="#l-' + n[2] + tx('">去学</a>') : '') + '</div>').join('') + tx('</div><button class="go" id="simagain" style="margin-top:14px">再来一局</button></div></section>');
}
})();
