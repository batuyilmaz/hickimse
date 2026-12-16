/* hiç kimse — ortak betik: tema, arka plan, isim animasyonu, iletişim paneli, bildirim */
(() => {
'use strict';

const root = document.documentElement;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = matchMedia('(hover: hover)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* özel mod vb. */ } }
};
const EMAIL = ($('meta[name="contact"]') || {}).content || 'adaptivesubject@gmail.com';

/* ==========================================================================
   Hafif mod: zayıf cihaz / veri tasarrufu / düşük kare hızında ağır efektleri kapatır.
   Denemek için adrese ?lite=1 (zorla aç) ya da ?lite=0 (otomatik algılamayı kapat) eklenebilir.
   ========================================================================== */
(() => {
  const forced = new URLSearchParams(location.search).get('lite');
  const conn = navigator.connection || {};
  const weak = conn.saveData === true || (navigator.deviceMemory || 8) <= 2 || (navigator.hardwareConcurrency || 8) <= 2;
  if (forced === '1' || (forced !== '0' && weak)) { root.classList.add('lite'); return; }
  if (forced === '0' || reduce) return;
  const t0 = performance.now();
  let last = 0, sum = 0, n = 0;
  const tick = t => {
    if (document.hidden) { last = 0; requestAnimationFrame(tick); return; }
    if (last && t - t0 > 1500) { sum += t - last; n++; }
    last = t;
    if (n >= 90) { if (sum / n > 28) root.classList.add('lite'); return; }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();

/* ==========================================================================
   Bildirim ve kopyalama
   ========================================================================== */
let toastEl = $('#toast');
if (!toastEl) {
  toastEl = document.createElement('div');
  toastEl.id = 'toast';
  toastEl.className = 'toast';
  toastEl.setAttribute('role', 'status');
  toastEl.setAttribute('aria-live', 'polite');
  document.body.appendChild(toastEl);
}
let toastTimer = 0;
function toast(msg, ms = 2600) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* eski tarayıcı ya da izin yok */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
    (document.querySelector('dialog[open]') || document.body).appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (e) { return false; }
}
window.hk = { toast, copy, EMAIL, reduce, store };

/* ==========================================================================
   Tema
   ========================================================================== */
function applyTheme(t, persist) {
  root.dataset.theme = t;
  if (persist) store.set('hk.theme', t);
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.content = (t === 'dark' || root.dataset.page === 'outis') ? '#0d1416' : '#ffffff';
  $$('[data-theme-toggle]').forEach(b => b.setAttribute('aria-label', t === 'dark' ? hkT('Switch to light theme', 'Açık temaya geç') : hkT('Switch to dark theme', 'Koyu temaya geç')));
  window.dispatchEvent(new Event('hk:theme'));
}
$$('[data-theme-toggle]').forEach(b => b.addEventListener('click', () => applyTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true)));
applyTheme(root.dataset.theme || 'light', false);

/* Üst bilgi: kaydırınca ince çizgi + okuma ilerlemesi */
const header = $('.site-header');
if (header) {
  const bar = document.createElement('div');
  bar.className = 'progress';
  bar.setAttribute('aria-hidden', 'true');
  header.appendChild(bar);
  let tick = false;
  const onScroll = () => {
    header.classList.toggle('is-stuck', scrollY > 6);
    if (tick) return;
    tick = true;
    requestAnimationFrame(() => {
      tick = false;
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0).toFixed(4) + ')';
    });
  };
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll, { passive: true });
}

/* Dil değiştirirken mevcut #konum'u koru */
$$('.nav__lang').forEach(a => {
  const base = a.getAttribute('href') || '';
  if (!base || base.includes('#')) return;
  a.addEventListener('click', () => {
    a.setAttribute('href', location.hash.length > 1 ? base + location.hash : base);
  });
});

/* Başa dön */
$$('[data-top]').forEach(b => b.addEventListener('click', () => {
  scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  if (history.replaceState && location.hash) history.replaceState(null, '', location.pathname + location.search);
}));

/* ==========================================================================
   Arka plan: sade zemin katmanı (yalnızca çok hafif bir ışık; süs yok)
   ========================================================================== */
const amb = document.createElement('div');
amb.className = 'ambient';
amb.setAttribute('aria-hidden', 'true');
document.body.prepend(amb);

const ptr = { x: innerWidth / 2, y: innerHeight * .4, on: false };
const kineticHooks = [];
let kineticId = 0;
function stepKinetic() {
  kineticId = 0;
  let more = false;
  for (const f of kineticHooks) if (f()) more = true;
  if (more) kineticId = requestAnimationFrame(stepKinetic);
}
const kickKinetic = () => {
  if (reduce || kineticId || !kineticHooks.length) return;
  kineticId = requestAnimationFrame(stepKinetic);
};

/* ==========================================================================
   Kayan parçalar: sayı kökleri ve "hiç kimse" kavramı (yalnızca html[data-fragments])
   ========================================================================== */
if (root.dataset.fragments === 'odyssey' && !reduce) {
  const wrap = document.createElement('div');
  wrap.className = 'fragments';
  wrap.setAttribute('aria-hidden', 'true');
  document.body.prepend(wrap);
  const SETS = { odyssey: ['Οὖτις • nobody', 'Πολύφημος', 'οἶνοψ πόντος', 'hiç kimse', 'νόστος • return', 'μῆτις • cunning', 'nemo', 'Ὀδυσσεύς', 'Κύκλωψ', 'Ἰθάκη'] };
  const FRAGS = SETS[root.dataset.fragments] || ['*hoikʷ • 1', '*kʷek • 2', 'Οὖτις • nobody', '*ked • 3', '*kwadw • 4', 'nemo • nobody', '*penh • 5', '𐱅𐰇𐰼𐰜 • türük',
    '*heth • 6', 'hiç kimse • nobody', '*sept • 7', '*mi • ben', '*te • sen'];
  let k = 0;
  setInterval(() => {
    if (document.hidden || root.classList.contains('lite')) return;
    const f = document.createElement('div');
    f.className = 'frag';
    f.textContent = FRAGS[k++ % FRAGS.length];
    f.style[Math.random() > .5 ? 'left' : 'right'] = (3 + Math.random() * 12) + 'vw';
    f.style.top = (14 + Math.random() * 72) + 'vh';
    f.addEventListener('animationend', () => f.remove());
    wrap.appendChild(f);
  }, 4000);
}

/* ==========================================================================
   İsim: çözülme + imleçle kinetik tipografi ([data-cycle="a|b|c"])
   ========================================================================== */
const CIPHER = Array.from('ʔʃθχŋɣħʕɐɵɛʁ');
$$('[data-cycle]').forEach(el => {
  const words = el.dataset.cycle.split('|');
  let idx = 0, chars = [], busy = false;

  function build(text) {
    el.textContent = '';
    el.setAttribute('aria-label', text);
    if (text === 'Οὖτις') el.lang = 'grc'; else el.removeAttribute('lang');
    chars = Array.from(text).map((ch, i) => {
      const s = document.createElement('span');
      s.className = 'k';
      s.setAttribute('aria-hidden', 'true');
      s.style.setProperty('--i', i);
      s.textContent = ch;
      s._x = s._y = 0;
      el.appendChild(s);
      return s;
    });
  }
  async function show(text, quick) {
    if (busy) return;
    busy = true;
    build(text);
    if (!reduce && !quick) {
      const target = Array.from(text);
      for (let step = 0; step < 11; step++) {
        chars.forEach((s, i) => {
          if (target[i] === ' ') return;
          s.textContent = step >= 4 + i % 5 ? target[i] : CIPHER[Math.floor(Math.random() * CIPHER.length)];
        });
        await wait(40);
      }
      chars.forEach((s, i) => { s.textContent = target[i]; });
    }
    busy = false;
    kickKinetic();
  }
  const next = () => { if (busy) return; idx = (idx + 1) % words.length; show(words[idx]); };
  el.addEventListener('click', next);
  el.disabled = false;
  if (el.tagName !== 'BUTTON') el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); } });

  if (!reduce) {
    kineticHooks.push(() => {
      if (!chars.length) return false;
      const r = el.getBoundingClientRect(), R = 110;
      const near = ptr.on && ptr.x >= r.left - R && ptr.x <= r.right + R && ptr.y >= r.top - R && ptr.y <= r.bottom + R;
      const atRest = !chars.some(s => Math.abs(s._x) > .05 || Math.abs(s._y) > .05 || s.classList.contains('hot'));
      if (!near && atRest) return false;
      let moving = false;
      for (const s of chars) {
        let tx = 0, ty = 0, hot = false;
        if (near) {
          const dx = ptr.x - (r.left + s.offsetLeft + s.offsetWidth / 2);
          const dy = ptr.y - (r.top + s.offsetTop + s.offsetHeight / 2);
          const d = Math.hypot(dx, dy);
          if (d < R && d > .1) { const p = Math.pow((R - d) / R, 1.5); tx = -dx / d * p * 9; ty = -dy / d * p * 9; hot = true; }
        }
        s._x += (tx - s._x) * .18;
        s._y += (ty - s._y) * .18;
        if (Math.abs(tx - s._x) <= .05 && Math.abs(ty - s._y) <= .05) { s._x = tx; s._y = ty; }
        else moving = true;
        s.style.transform = (s._x || s._y) ? 'translate3d(' + s._x.toFixed(2) + 'px,' + s._y.toFixed(2) + 'px,0)' : '';
        s.classList.toggle('hot', hot);
      }
      return moving;
    });
  }

  build(words[0]);
});

if (kineticHooks.length && !reduce) {
  const setPtr = e => {
    ptr.x = e.clientX; ptr.y = e.clientY;
    ptr.on = e.pointerType === 'mouse' || e.pointerType === 'pen' || e.type === 'pointerdown';
    kickKinetic();
  };
  addEventListener('pointermove', setPtr, { passive: true });
  addEventListener('pointerdown', setPtr, { passive: true });
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') { ptr.on = false; kickKinetic(); } }, { passive: true });
  root.addEventListener('mouseleave', () => { ptr.on = false; kickKinetic(); });
  addEventListener('scroll', () => { if (ptr.on) kickKinetic(); }, { passive: true });
}

/* ==========================================================================
   Ana sayfa haritası: listedeki bir yazının üzerine gelince ilgili dilleri göster
   ========================================================================== */
const wmap = $('.worldmap');
const homeList = $('.home .index ul');
if (wmap && homeList && canHover) {
  const showMap = a => { if (a && a.dataset.map) wmap.dataset.show = a.dataset.map; };
  const hideMap = () => { delete wmap.dataset.show; };
  $$('a[data-map]', homeList).forEach(a => {
    a.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') showMap(a); });
    a.addEventListener('focusin', () => showMap(a));
  });
  homeList.addEventListener('pointerleave', hideMap);
  homeList.addEventListener('focusout', e => { if (!homeList.contains(e.relatedTarget)) hideMap(); });
}

/* ==========================================================================
   Sayaçlar ([data-count]): görünür olunca sayar
   ========================================================================== */
$$('[data-count]').forEach(el => {
  const to = Number(el.dataset.count);
  if (reduce || !('IntersectionObserver' in window) || !Number.isFinite(to)) return;
  el.textContent = '0';
  const io = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return;
    io.disconnect();
    const t0 = performance.now(), dur = 1100;
    (function step(t) {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * e);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }, { threshold: .6 });
  io.observe(el);
});

/* ==========================================================================
   İletişim paneli
   ========================================================================== */
const dlg = $('#contact');
if (dlg) {
  $$('[data-contact]').forEach(a => a.addEventListener('click', e => {
    if (typeof dlg.showModal !== 'function' || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    dlg.showModal();
  }));
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  const btn = $('#contactCopy');
  if (btn) btn.addEventListener('click', async () => {
    const lbl = $('.lbl', btn);
    const ok = await copy(EMAIL);
    lbl.textContent = ok ? hkT('Copied', 'Kopyalandı') : hkT('Copy failed. Select the address above.', 'Kopyalanamadı. Yukarıdaki adresi seçin.');
    setTimeout(() => { lbl.textContent = hkT('Copy address', 'Adresi kopyala'); }, 2200);
  });
}
/* ==========================================================================
   Gizlilik ayarları (istatistik açık/kapalı)
   ========================================================================== */
const pdlg = $('#privacy');
if (pdlg) {
  // Ölçüm betiği (measure.js) bir reklam/izleme engelleyici tarafından kapatılmış olabilir; pencere yine de açılmalı.
  const HP = window.hkPrivacy;
  const sw = $('#statsSwitch'), st = $('#statsState'), note = $('#statsNote');
  const paint = v => {
    const on = v === 'granted';
    sw.setAttribute('aria-checked', String(on));
    st.textContent = on ? hkT('On', 'Açık') : hkT('Off', 'Kapalı');
    note.textContent = !HP
      ? hkT('Off. The measurement script did not load (a content blocker may be active), so nothing is being measured.', 'Kapalı. Ölçüm betiği yüklenmedi (bir içerik engelleyici açık olabilir), hiçbir şey ölçülmüyor.')
      : on
        ? hkT('Visits are being counted. Turn this off and no further measurements are sent.', 'Ziyaretler sayılıyor. Kapatırsanız artık hiçbir ölçüm gönderilmez.')
        : hkT('Off. Nothing is being measured and the analytics cookies were deleted.', 'Kapalı. Hiçbir şey ölçülmüyor; analiz çerezleri silindi.');
  };
  paint(HP ? HP.get() : 'denied');
  if (HP) {
    HP.onChange(paint);
    sw.addEventListener('click', () => { HP.set(sw.getAttribute('aria-checked') === 'true' ? 'denied' : 'granted'); });
  } else {
    sw.disabled = true;
  }
  const open = () => { if (typeof pdlg.showModal === 'function') { if (!pdlg.open) pdlg.showModal(); } else pdlg.setAttribute('open', ''); };
  // Olay yetkilendirme: sonradan eklenen düğmeler de çalışır
  document.addEventListener('click', e => { if (e.target.closest('[data-privacy-open]')) { e.preventDefault(); open(); } });
  pdlg.addEventListener('click', e => { if (e.target === pdlg) pdlg.close(); });
}
/* Eski bulmaca verisini temizle (bulmaca kaldırıldı) */
try { localStorage.removeItem('hk.marks'); } catch (e) { /* özel mod */ }

$$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

/* Kenar notları: dar ekranda düğmeyle açılır */
$$('.sn__ref').forEach(b => b.addEventListener('click', () => {
  const sn = b.closest('.sn');
  const open = !sn.classList.contains('open');
  sn.classList.toggle('open', open);
  b.setAttribute('aria-expanded', String(open));
}));

/* Terim ipuçları */
const termDataEl = $('#termData');
if (termDataEl) {
  let termData = {};
  try { termData = JSON.parse(termDataEl.textContent || '{}'); } catch (e) { /* eksik sözlük verisi */ }
  const tips = $$('.term-tip');
  if (tips.length) {
    const pop = document.createElement('div');
    pop.id = 'termTipPopover';
    pop.className = 'term-tip-pop';
    pop.setAttribute('aria-live', 'polite');
    pop.hidden = true;
    document.body.appendChild(pop);
    let active = null, openScroll = 0;

    function placeTermTip() {
      if (!active) return;
      const anchor = active.getBoundingClientRect();
      const margin = 10;
      pop.style.left = margin + 'px';
      pop.style.top = margin + 'px';
      const box = pop.getBoundingClientRect();
      const width = document.documentElement.clientWidth || innerWidth;
      const left = Math.max(margin, Math.min(anchor.left, width - box.width - margin));
      const below = anchor.bottom + 8;
      const top = below + box.height <= innerHeight - margin
        ? below
        : Math.max(margin, anchor.top - box.height - 8);
      pop.style.left = left + 'px';
      pop.style.top = top + 'px';
    }

    function closeTermTip(returnFocus = false) {
      if (!active) return;
      const previous = active;
      previous.setAttribute('aria-expanded', 'false');
      previous.removeAttribute('aria-describedby');
      active = null;
      pop.hidden = true;
      pop.replaceChildren();
      if (returnFocus && previous.isConnected) previous.focus();
    }

    function openTermTip(button) {
      const entry = termData[button.dataset.term];
      if (!Array.isArray(entry)) return;
      if (active === button) { closeTermTip(); return; }
      closeTermTip();
      const title = document.createElement('strong');
      title.textContent = entry[0];
      const definition = document.createElement('span');
      definition.textContent = entry[1];
      const link = document.createElement('a');
      const tr = document.documentElement.lang.toLowerCase().startsWith('tr');
      link.href = tr ? '/tr/sounds/#sc-terms' : '/sounds/#sc-terms';
      link.textContent = hkT('All terms', 'Bütün terimler');
      pop.replaceChildren(title, definition, link);
      active = button;
      openScroll = scrollY;
      button.setAttribute('aria-expanded', 'true');
      button.setAttribute('aria-describedby', pop.id);
      pop.hidden = false;
      placeTermTip();
    }

    tips.forEach(button => {
      button.setAttribute('aria-expanded', 'false');
      button.addEventListener('click', () => openTermTip(button));
    });
    document.addEventListener('click', event => {
      if (active && !active.contains(event.target) && !pop.contains(event.target)) closeTermTip();
    });
    document.addEventListener('keydown', event => {
      if (!active) return;
      if (event.key === 'Escape') { event.preventDefault(); closeTermTip(true); return; }
      if (event.key !== 'Tab') return;
      /* İpucu sayfanın sonunda durduğu için sırayı elle kur: terim -> bağlantı -> terimden sonrası */
      const link = pop.querySelector('a');
      if (document.activeElement === active && !event.shiftKey) { event.preventDefault(); link.focus(); }
      else if (document.activeElement === link) {
        if (event.shiftKey) { event.preventDefault(); active.focus(); }
        else closeTermTip(true);
      }
    });
    addEventListener('scroll', () => {
      if (!active) return;
      if (Math.abs(scrollY - openScroll) > 60) closeTermTip();
      else placeTermTip();
    }, { passive: true });
    addEventListener('resize', placeTermTip, { passive: true });
  }
}

/* Künye: erişim tarihi ve kopyalama (bütün sayfalar) */
const accessed = $('[data-accessed]');
if (accessed) accessed.textContent = new Date().toLocaleDateString(hkT('en-GB', 'tr-TR'), { day: 'numeric', month: 'long', year: 'numeric' });
$$('[data-cite]').forEach(b => b.addEventListener('click', async () => {
  const txt = ($('#citeText') || {}).textContent || '';
  toast(await copy(txt.trim().replace(/\s+/g, ' ')) ? hkT('Citation copied', 'Künye kopyalandı') : hkT('Copy failed', 'Kopyalanamadı'));
}));
})();
