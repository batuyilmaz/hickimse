/* hiç kimse — erken başlatma: sayfa boyanmadan önce tema ve görünüm tercihini uygular (titremeyi önler). */
(() => {
  const root = document.documentElement;
  const read = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  // GitHub Pages bulunamayan her adreste kökteki İngilizce 404'ü gösterir; /tr/ altındaysa Türkçesine geç.
  if (root.dataset.page === '404' && root.lang === 'en' && /^\/tr(\/|$)/.test(location.pathname)) {
    location.replace('/tr/404.html');
    return;
  }
  root.classList.add('js');
  // İki dil: sayfanın diline göre metin seçer
  window.hkT = (en, tr) => (root.lang === 'tr' ? tr : en);

  const saved = read('hk.theme');
  // Varsayılan tema her zaman açık; yalnızca ziyaretçi değiştirdiyse koyu açılır.
  root.dataset.theme = saved === 'dark' ? 'dark' : 'light';

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = (root.dataset.theme === 'dark' || root.dataset.page === 'outis') ? '#0d1416' : '#ffffff';
})();
