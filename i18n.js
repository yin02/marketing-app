/* 语言：zh / en / ja。界面字符串用 tx('中文原文') 查 i18n-dict.js；课程数据按语言加载 *.en.json / *.ja.json。
   切换语言 = 记到 localStorage 再整页重载（所有常量在加载时就按新语言生成）。 */
(() => {
  let L = '';
  try { L = localStorage.getItem('mk-lang') || ''; } catch (e) {}
  if (!['zh', 'en', 'ja', 'mix'].includes(L)) {
    const n = (navigator.language || '').toLowerCase();
    L = n.startsWith('zh') ? 'zh' : n.startsWith('ja') ? 'ja' : 'en';
  }
  const D = window.I18N_DICT || {};
  window.LANG = L;
  window.MIX = L === 'mix';  // 三语对照：界面用中文，课程内容中 / 英 / 日 逐段并排
  window.LOCALE = {zh: 'zh-CN', en: 'en-US', ja: 'ja-JP', mix: 'zh-CN'}[L];
  window.tx = s => (L === 'zh' || L === 'mix' ? s : (D[s] && D[s][L] != null ? D[s][L] : s));
  window.setLang = l => { try { localStorage.setItem('mk-lang', l); } catch (e) {} location.reload(); };
  document.documentElement.lang = {zh: 'zh-CN', en: 'en', ja: 'ja', mix: 'zh-CN'}[L];
})();
