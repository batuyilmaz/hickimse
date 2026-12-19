/* hiç kimse — Anavatanlar ve göç yolları: harita, kaydırma/yakınlaştırma, aile ve hipotez seçimi, dönem şeridi, genetik izler. */
(() => {
'use strict';
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
let D;
try { D = JSON.parse($('#hlData').textContent); } catch (e) { return; }
const TR = D.lang === 'tr';
const NS = 'http://www.w3.org/2000/svg';
const svg = $('.hlmap'), layer = $('#hlLayer'), defs = $('#hlDefs'), tabs = $('#hlTabs'), det = $('#hlDet');
if (!svg || !layer || !defs) return;
const stage = $('#hlStage') || svg.parentElement;
const btnIn = $('#hlZin'), btnOut = $('#hlZout'), btnReset = $('#hlReset');
const peekEl = $('#hlPeek'), hintEl = $('#hlHint'), liveEl = $('#hlLive');
const VB = svg.viewBox.baseVal;
const W = VB.width || 1000, H = VB.height || 640, AR = W / H;
const FULL = [0, 0, W, H], MAX_Z = 8;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; };
const PER = [null, [-13000, -6000], [-6000, -3000], [-3000, -1000], [-1000, 500], [500, 1500]];
const homeOf = Object.fromEntries(D.homes.map(h => [h.id, h]));
const routeOf = Object.fromEntries(D.routes.map(r => [r.id, r]));
const S = { fam: 0, hyp: null, per: 0, gen: false };
let V = FULL.slice();

// ---- tarih biçimi ----
const num = n => (n >= 10000 ? n.toLocaleString(TR ? 'tr-TR' : 'en-GB') : String(n));
function years(a, b) {
  if (a == null) return '';
  if (b == null || b === a) b = a;
  const bc = x => x < 0, A = num(Math.abs(a)), B = num(Math.abs(b));
  if (TR) {
    if (bc(a) && bc(b)) return a === b ? 'MÖ ' + A : 'MÖ ' + A + '–' + B;
    if (!bc(a) && !bc(b)) return a === b ? 'MS ' + A : 'MS ' + A + '–' + B;
    return 'MÖ ' + A + ' – MS ' + B;
  }
  if (bc(a) && bc(b)) return a === b ? A + ' BC' : A + '–' + B + ' BC';
  if (!bc(a) && !bc(b)) return a === b ? 'AD ' + A : 'AD ' + A + '–' + B;
  return A + ' BC – AD ' + B;
}
const inPer = x => { const p = PER[S.per]; if (!p || x.y0 == null) return true; const b = x.y1 == null ? x.y0 : x.y1; return x.y0 <= p[1] && b >= p[0]; };

// ---- çizim ----
for (let f = 1; f <= 8; f++) {
  const g = el('radialGradient', { id: 'hlg' + f }, defs);
  el('stop', { offset: '0', style: 'stop-color:var(--f' + f + ');stop-opacity:.42' }, g);
  el('stop', { offset: '.65', style: 'stop-color:var(--f' + f + ');stop-opacity:.22' }, g);
  el('stop', { offset: '1', style: 'stop-color:var(--f' + f + ');stop-opacity:0' }, g);
  const mk = el('marker', { id: 'hla' + f, viewBox: '0 0 10 10', refX: '7', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' }, defs);
  el('path', { d: 'M1 1L9 5L1 9z', style: 'fill:var(--f' + f + ')' }, mk);
}
const gGhost = el('g', { class: 'hl-ghosts' }, layer), gHome = el('g', { class: 'hl-homes' }, layer);
const gRoute = el('g', { class: 'hl-routes' }, layer), gGen = el('g', { class: 'hl-gen' }, layer), gLab = el('g', { class: 'hl-labs' }, layer), gEnd = el('g', { class: 'hl-ends' }, layer);
const endName = s => s.split(' (')[0];
const playBtn = $('#hlPlay');
let playT = 0;
function stopPlay() { clearTimeout(playT); playT = 0; if (playBtn) { playBtn.setAttribute('aria-pressed', 'false'); playBtn.textContent = playBtn.dataset.play; } }
const short = y => y.split(/[;(]/)[0].trim().slice(0, 34);

const homeEls = {}, labelled = new Set();
for (const h of D.homes) {
  const name = D.fams[h.f - 1] + ': ' + h.hyp;
  if (h.site) {
    const c = el('circle', { cx: h.c[0], cy: h.c[1], r: h.r * 1.25, fill: 'url(#hlg' + h.f + ')', class: 'hl-home', 'data-fam': h.f, 'data-h': h.id, tabindex: '0', role: 'button', 'aria-label': name }, gHome);
    homeEls[h.id] = c;
    if (!labelled.has(h.f)) {
      labelled.add(h.f);
      const t = el('text', { x: h.c[0] + h.r * .9, y: h.c[1] - h.r * .9, class: 'hl-lab', 'data-fam': h.f, 'data-h': h.id }, gLab);
      t.textContent = D.fams[h.f - 1];
    }
  } else {
    homeEls[h.id] = el('circle', { cx: h.c[0], cy: h.c[1], r: h.r, class: 'hl-ghost', 'data-fam': h.f, 'data-h': h.id, tabindex: '0', role: 'button', 'aria-label': name }, gGhost);
  }
  if (h.y) { const t = el('text', { x: h.c[0], y: h.c[1] + 4, class: 'hl-gt', 'data-fam': h.f, 'data-h': h.id, 'text-anchor': 'middle' }, gGen); t.textContent = short(h.y); }
}
function curve(r) {
  const [ax, ay] = r.a, [bx, by] = r.b;
  let cx, cy;
  if (r.m) { cx = 2 * r.m[0] - (ax + bx) / 2; cy = 2 * r.m[1] - (ay + by) / 2; }
  else { const dx = bx - ax, dy = by - ay; cx = (ax + bx) / 2 - dy * .18; cy = (ay + by) / 2 + dx * .18; }
  return { d: `M${ax} ${ay}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${bx} ${by}`, mid: [(ax + 2 * cx + bx) / 4, (ay + 2 * cy + by) / 4] };
}
const routeEls = {};
for (const r of D.routes) {
  const h = homeOf[r.h], c = curve(r);
  const p = el('path', { d: c.d, class: 'hl-route', 'data-fam': h.f, 'data-h': r.h, 'data-r': r.id, 'marker-end': 'url(#hla' + h.f + ')' }, gRoute);
  routeEls[r.id] = p;
  if (r.y) { const t = el('text', { x: c.mid[0].toFixed(1), y: (c.mid[1] - 5).toFixed(1), class: 'hl-gt', 'data-fam': h.f, 'data-h': r.h, 'data-r': r.id, 'text-anchor': 'middle' }, gGen); t.textContent = short(r.y); }
}

// ---- kamera: kaydırma ve yakınlaştırma ----
let anim = 0, animTarget = null, liveTimer = 0, keyFocus = false;

// dar ekranda harita daha yüksek: viewBox yanlardan kırpılır (slice), kırpılan yan kaydırılarak görülür
const narrow = matchMedia('(max-width:600px)');
function setFit() { svg.setAttribute('preserveAspectRatio', narrow.matches ? 'xMidYMid slice' : 'xMidYMid meet'); }
setFit();
function cropK() { const r = svg.getBoundingClientRect(); if (!narrow.matches || !r.width || !r.height) return 1; return Math.min(1, (r.width / r.height) / AR); }
const canPan = b => b[2] < W - 0.5 || cropK() < 0.99;
const offFull = b => b[2] < W - 0.5 || Math.abs(b[0] - FULL[0]) > 0.5 || Math.abs(b[1] - FULL[1]) > 0.5;
function clampBox(b) {
  let w = Math.min(W, Math.max(W / MAX_Z, b[2]));
  let h = w / AR;
  if (h > H) { h = H; w = h * AR; }
  const m = w * (1 - cropK()) / 2;
  const x = Math.min(Math.max(b[0], -m), W - w + m);
  const y = Math.min(Math.max(b[1], 0), H - h);
  return [x, y, w, h];
}
function svgRect() {
  const r = svg.getBoundingClientRect();
  let w = r.width, h = r.height, x = r.left, y = r.top;
  if (w > 0 && h > 0) {
    if ((w / h > AR) !== narrow.matches) { w = h * AR; x += (r.width - w) / 2; }
    else { h = w / AR; y += (r.height - h) / 2; }
  }
  return { x, y, w, h };
}
function announceZoom() {
  if (!liveEl) return;
  clearTimeout(liveTimer);
  liveTimer = setTimeout(() => {
    const z = W / (animTarget || V)[2];
    liveEl.textContent = z <= 1.02
      ? (TR ? 'Tam harita görünümü' : 'Full map view')
      : (TR ? 'Yakınlaştırma ' + z.toFixed(1).replace('.', ',') + '×' : 'Zoom ' + z.toFixed(1) + '×');
  }, 240);
}
function applyView(box) {
  V = clampBox(box);
  svg.setAttribute('viewBox', V.map(n => n.toFixed(2)).join(' '));
  const z = W / V[2];
  const zoomed = z > 1.01;
  const maxxed = z >= MAX_Z - 0.02;
  svg.classList.toggle('is-zoomed', zoomed);
  svg.classList.toggle('show-labs', z >= 1.8);
  svg.style.setProperty('--zk', (1 / Math.pow(z, 0.85)).toFixed(3));
  svg.style.setProperty('--zkt', (1 / Math.pow(z, 0.82)).toFixed(3));
  svg.style.setProperty('--zkl', (1 / Math.pow(z, 0.9)).toFixed(3));
  const active = document.activeElement;
  if (btnIn) btnIn.disabled = maxxed;
  if (btnOut) btnOut.disabled = !zoomed;
  if (btnReset) btnReset.disabled = !offFull(V);
  if (keyFocus) {
    if (active === btnIn && btnIn && btnIn.disabled && btnOut) btnOut.focus();
    else if (active === btnOut && btnOut && btnOut.disabled && btnIn) btnIn.focus();
    else if (active === btnReset && btnReset && btnReset.disabled) svg.focus();
  }
}
function stopAnim() {
  if (anim) { cancelAnimationFrame(anim); anim = 0; }
  animTarget = null;
}
function zoomTo(box, dur = 520) {
  const target = clampBox(box);
  const from = V.slice();
  stopAnim();
  if (still.matches || (Math.abs(target[0] - from[0]) < 0.2 && Math.abs(target[1] - from[1]) < 0.2 && Math.abs(target[2] - from[2]) < 0.2)) {
    applyView(target);
    return;
  }
  animTarget = target;
  const t0 = performance.now();
  const step = now => {
    const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    applyView(from.map((v, i) => v + (target[i] - v) * e));
    if (k < 1) anim = requestAnimationFrame(step);
    else { anim = 0; animTarget = null; }
  };
  anim = requestAnimationFrame(step);
}
function zoomAround(factor, cx, cy, animate) {
  const base = (animate && cx == null && animTarget) ? animTarget : V;
  const targetW = Math.min(W, Math.max(W / MAX_Z, base[2] / factor));
  if (Math.abs(targetW - base[2]) < 0.05) return false;
  const targetH = targetW / AR;
  let fx = 0.5, fy = 0.5;
  if (cx != null && cy != null) {
    const r = svgRect();
    if (r.w > 0 && r.h > 0) {
      fx = Math.min(1, Math.max(0, (cx - r.x) / r.w));
      fy = Math.min(1, Math.max(0, (cy - r.y) / r.h));
    }
  }
  const px = base[0] + fx * base[2], py = base[1] + fy * base[3];
  const box = clampBox([px - fx * targetW, py - fy * targetH, targetW, targetH]);
  if (animate) zoomTo(box, 260); else { stopAnim(); applyView(box); }
  return true;
}
function panBy(dxFrac, dyFrac, animate) {
  const base = (animate && animTarget) ? animTarget : V;
  if (!canPan(base)) return false;
  const box = clampBox([base[0] + base[2] * dxFrac, base[1] + base[3] * dyFrac, base[2], base[3]]);
  if (Math.abs(box[0] - base[0]) < 0.1 && Math.abs(box[1] - base[1]) < 0.1) return false;
  if (animate) zoomTo(box, 220); else { stopAnim(); applyView(box); }
  return true;
}
function famBox(f) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (x, y, r = 0) => { x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); };
  D.homes.filter(h => h.f === f).forEach(h => add(h.c[0], h.c[1], h.r * 1.25));
  D.routes.filter(r => homeOf[r.h].f === f).forEach(r => { add(...r.a); add(...r.b); if (r.m) add(...r.m); });
  if (!Number.isFinite(x0)) return FULL.slice();
  const pad = 60;
  let w = Math.max(x1 - x0 + 2 * pad, 260), h = Math.max(y1 - y0 + 2 * pad, 260 / AR);
  if (w / h > AR) h = w / AR; else w = h * AR;
  w = Math.max(w, (x1 - x0 + 2 * pad) / cropK()); h = w / AR;  // dar ekranda yanlar kırpılır
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return clampBox([cx - w / 2, cy - h / 2, w, h]);
}
function hypBox(h) {
  let x0 = h.c[0] - h.r * 1.25, y0 = h.c[1] - h.r * 1.25;
  let x1 = h.c[0] + h.r * 1.25, y1 = h.c[1] + h.r * 1.25;
  D.routes.filter(r => r.h === h.id).forEach(r => {
    x0 = Math.min(x0, r.a[0], r.b[0], r.m ? r.m[0] : Infinity);
    y0 = Math.min(y0, r.a[1], r.b[1], r.m ? r.m[1] : Infinity);
    x1 = Math.max(x1, r.a[0], r.b[0], r.m ? r.m[0] : -Infinity);
    y1 = Math.max(y1, r.a[1], r.b[1], r.m ? r.m[1] : -Infinity);
  });
  const pad = 55;
  let w = Math.max(x1 - x0 + 2 * pad, 240), hgt = Math.max(y1 - y0 + 2 * pad, 240 / AR);
  if (w / hgt > AR) hgt = w / AR; else w = hgt * AR;
  w = Math.max(w, (x1 - x0 + 2 * pad) / cropK()); hgt = w / AR;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return clampBox([cx - w / 2, cy - hgt / 2, w, hgt]);
}
function ensureHypVisible(h) {
  const b = animTarget || V;
  const k = cropK(), mx = b[2] * (1 - k) / 2 + b[2] * k * 0.08, my = b[3] * 0.08;
  const inside = h.c[0] >= b[0] + mx && h.c[0] <= b[0] + b[2] - mx
    && h.c[1] >= b[1] + my && h.c[1] <= b[1] + b[3] - my;
  if (!inside) zoomTo(hypBox(h), 450);
}

// ---- anlık ad şeridi ve tekerlek ipucu ----
function showPeek(fam, text) {
  if (!peekEl || !text) return;
  peekEl.innerHTML = '<span class="hlpeek__dot" data-fam="' + fam + '" aria-hidden="true"></span><span class="hlpeek__t">' + esc(text) + '</span>';
  peekEl.hidden = false;
}
function hidePeek() {
  if (peekEl) peekEl.hidden = true;
}
function peekFor(target) {
  if (!target || typeof target.closest !== 'function') return null;
  const n = target.closest('.hl-home,.hl-ghost,.hl-route');
  if (!n) return null;
  if (n.classList.contains('hl-route')) {
    const r = routeOf[n.dataset.r], h = r && homeOf[r.h];
    if (!r || !h) return null;
    const d = years(r.y0, r.y1);
    return [h.f, r.from + ' → ' + r.to + (d ? ' — ' + d : '')];
  }
  const h = homeOf[n.dataset.h];
  if (!h) return null;
  const d = years(h.y0, h.y1);
  return [h.f, D.fams[h.f - 1] + ': ' + h.hyp + (d ? ' — ' + d : '')];
}

const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
const HINT_TXT = TR
  ? (isMac ? 'Yakınlaştırmak için ⌘ + kaydır' : 'Yakınlaştırmak için Ctrl + kaydır')
  : (isMac ? '⌘ + scroll to zoom' : 'Ctrl + scroll to zoom');
let hintTimer = 0, hintShownAt = 0;
function showHint() {
  if (!hintEl) return;
  const now = performance.now();
  if (!hintEl.hidden) {
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => { hintEl.hidden = true; }, 1600);
    return;
  }
  if (hintShownAt && now - hintShownAt < 8000) return;
  hintShownAt = now;
  hintEl.textContent = HINT_TXT;
  hintEl.hidden = false;
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => { hintEl.hidden = true; }, 1800);
}
function hideHint() {
  if (!hintEl) return;
  hintEl.hidden = true;
  clearTimeout(hintTimer);
}

// ---- fare, tekerlek ve dokunmatik etkileşim ----
const ptrs = new Map();
let drag = null, pinch = null, justDragged = false, dragResetTimer = 0;

function markDragged() {
  justDragged = true;
  clearTimeout(dragResetTimer);
  dragResetTimer = setTimeout(() => { justDragged = false; }, 180);
}
function startPinch() {
  const pts = [...ptrs.values()];
  if (pts.length < 2) return;
  const [a, b] = pts;
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  if (dist < 4) return;
  stopAnim();
  hidePeek();
  hideHint();
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const r = svgRect();
  const fx = r.w > 0 ? (mx - r.x) / r.w : 0.5;
  const fy = r.h > 0 ? (my - r.y) / r.h : 0.5;
  pinch = { dist, px: V[0] + fx * V[2], py: V[1] + fy * V[3], box: V.slice() };
  if (drag && drag.captured) {
    try { svg.releasePointerCapture(drag.id); } catch (e) {}
  }
  drag = null;
  svg.classList.remove('is-panning');
  markDragged();
}

svg.addEventListener('pointerdown', ev => {
  keyFocus = false;
  if (ev.pointerType === 'mouse' && ev.button !== 0) return;
  if (ptrs.size === 0) {
    justDragged = false;
    clearTimeout(dragResetTimer);
  }
  ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, type: ev.pointerType });
  if (ptrs.size === 1) {
    drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, box: V.slice(), moved: false, panning: false, captured: false };
    pinch = null;
  } else if (ptrs.size === 2) {
    startPinch();
  }
});

svg.addEventListener('pointermove', ev => {
  if (!ptrs.has(ev.pointerId)) return;
  ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, type: ev.pointerType });

  if (ptrs.size === 2) {
    if (!pinch) { startPinch(); return; }
    const [a, b] = [...ptrs.values()];
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    if (dist < 4) return;
    const scale = dist / pinch.dist;
    const nw = Math.min(W, Math.max(W / MAX_Z, pinch.box[2] / scale));
    const nh = nw / AR;
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const r = svgRect();
    const fx = r.w > 0 ? (mx - r.x) / r.w : 0.5;
    const fy = r.h > 0 ? (my - r.y) / r.h : 0.5;
    applyView([pinch.px - fx * nw, pinch.py - fy * nh, nw, nh]);
    markDragged();
    return;
  }

  if (ptrs.size === 1 && drag && drag.id === ev.pointerId) {
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) <= 5) return;
      drag.moved = true;
      markDragged();
      if (canPan(V) && (V[2] < W - 0.5 || Math.abs(dx) > Math.abs(dy))) {
        if (anim || drag.box[0] !== V[0] || drag.box[1] !== V[1] || drag.box[2] !== V[2]) {
          stopAnim();
          drag.box = V.slice();
          drag.x = ev.clientX;
          drag.y = ev.clientY;
        }
        drag.panning = true;
        try { svg.setPointerCapture(ev.pointerId); drag.captured = true; } catch (e) {}
        svg.classList.add('is-panning');
        hidePeek();
      }
    }
    if (drag.panning) {
      const r = svgRect();
      if (r.w > 0 && r.h > 0) {
        const sdx = ((ev.clientX - drag.x) / r.w) * drag.box[2];
        const sdy = ((ev.clientY - drag.y) / r.h) * drag.box[3];
        applyView([drag.box[0] - sdx, drag.box[1] - sdy, drag.box[2], drag.box[3]]);
      }
      markDragged();
    }
  }
});

function endPointer(ev) {
  if (!ptrs.has(ev.pointerId)) return;
  const wasMoved = (drag && drag.moved) || !!pinch;
  if (drag && drag.id === ev.pointerId && drag.captured) {
    try { svg.releasePointerCapture(ev.pointerId); } catch (e) {}
  }
  ptrs.delete(ev.pointerId);
  if (ptrs.size === 1 && pinch) {
    const [remId, rem] = [...ptrs.entries()][0];
    pinch = null;
    const pan = canPan(V);
    drag = { id: remId, x: rem.x, y: rem.y, box: V.slice(), moved: true, panning: pan, captured: false };
    if (pan) {
      try { svg.setPointerCapture(remId); drag.captured = true; } catch (e) {}
      svg.classList.add('is-panning');
    }
    markDragged();
    return;
  }
  if (ptrs.size === 0) {
    drag = null;
    pinch = null;
    svg.classList.remove('is-panning');
    if (wasMoved) markDragged();
  }
}
svg.addEventListener('pointerup', endPointer);
svg.addEventListener('pointercancel', endPointer);
window.addEventListener('pointerup', endPointer);
window.addEventListener('pointercancel', endPointer);
// odak kaybında yarım kalan işaretçiler sonraki dokunuşu yanlışlıkla kıstırmaya çevirmesin
window.addEventListener('blur', () => { ptrs.clear(); drag = null; pinch = null; svg.classList.remove('is-panning'); });

svg.addEventListener('touchstart', ev => { if (ev.touches.length >= 2) ev.preventDefault(); }, { passive: false });
svg.addEventListener('touchmove', ev => { if (ev.touches.length >= 2) ev.preventDefault(); }, { passive: false });

svg.addEventListener('click', ev => {
  if (justDragged) {
    ev.stopPropagation();
    ev.preventDefault();
    justDragged = false;
    clearTimeout(dragResetTimer);
  }
}, true);

svg.addEventListener('wheel', ev => {
  if (ev.ctrlKey || ev.metaKey) {
    ev.preventDefault();
    hideHint();
    let dy = ev.deltaY;
    if (ev.deltaMode === 1) dy *= 24;
    else if (ev.deltaMode === 2) dy *= 400;
    if (!dy) return;
    const clamped = Math.max(-180, Math.min(180, dy));
    zoomAround(Math.exp(-clamped * 0.0035), ev.clientX, ev.clientY, false);
    return;
  }
  if (Math.abs(ev.deltaY) > 4) showHint();
}, { passive: false });

svg.addEventListener('dblclick', ev => {
  if (justDragged) return;
  ev.preventDefault();
  const factor = ev.shiftKey ? 1 / 1.8 : 1.8;
  const mark = ev.target && typeof ev.target.closest === 'function' ? ev.target.closest('.hl-home,.hl-ghost') : null;
  const h = mark && homeOf[mark.dataset.h];
  if (h) {
    const base = animTarget || V;
    const nw = Math.min(W, Math.max(W / MAX_Z, base[2] / factor));
    if (Math.abs(nw - base[2]) >= 0.05) {
      const nh = nw / AR;
      zoomTo([h.c[0] - nw / 2, h.c[1] - nh / 2, nw, nh], 320);
      announceZoom();
    }
    return;
  }
  if (zoomAround(factor, ev.clientX, ev.clientY, true)) announceZoom();
});

layer.addEventListener('pointerover', ev => {
  if (ev.pointerType === 'touch' || (drag && drag.panning)) return;
  const p = peekFor(ev.target);
  if (p) showPeek(p[0], p[1]);
});
layer.addEventListener('pointerout', ev => {
  if (ev.pointerType === 'touch') return;
  const to = ev.relatedTarget;
  if (!to || !layer.contains(to) || !peekFor(to)) hidePeek();
});
layer.addEventListener('focusin', ev => {
  const p = peekFor(ev.target);
  if (p) showPeek(p[0], p[1]);
});
layer.addEventListener('focusout', ev => {
  const to = ev.relatedTarget;
  if (!to || !layer.contains(to)) hidePeek();
});

if (btnIn) btnIn.addEventListener('click', ev => {
  keyFocus = ev.detail === 0;
  if (zoomAround(1.45, null, null, true)) announceZoom();
});
if (btnOut) btnOut.addEventListener('click', ev => {
  keyFocus = ev.detail === 0;
  if (zoomAround(1 / 1.45, null, null, true)) announceZoom();
});
if (btnReset) btnReset.addEventListener('click', ev => {
  keyFocus = ev.detail === 0;
  zoomTo(FULL, 360);
  announceZoom();
  if (ev.detail === 0) svg.focus();
});

if (stage) {
  stage.addEventListener('keydown', ev => {
    keyFocus = true;
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const k = ev.key;
    const isZoomedNow = canPan(animTarget || V);
    if (k === '+' || k === '=' || k === 'Add') {
      ev.preventDefault();
      if (zoomAround(1.45, null, null, true)) announceZoom();
    } else if (k === '-' || k === '_' || k === 'Subtract') {
      ev.preventDefault();
      if (zoomAround(1 / 1.45, null, null, true)) announceZoom();
    } else if (k === '0' || k === 'Home') {
      ev.preventDefault();
      zoomTo(FULL, 360);
      announceZoom();
    } else if (k === 'ArrowLeft' && isZoomedNow) {
      ev.preventDefault(); panBy(-0.16, 0, true);
    } else if (k === 'ArrowRight' && isZoomedNow) {
      ev.preventDefault(); panBy(0.16, 0, true);
    } else if (k === 'ArrowUp' && isZoomedNow) {
      ev.preventDefault(); panBy(0, -0.16, true);
    } else if (k === 'ArrowDown' && isZoomedNow) {
      ev.preventDefault(); panBy(0, 0.16, true);
    } else if (k === 'Escape') {
      if (S.fam) {
        ev.preventDefault();
        S.fam = 0; S.hyp = null;
        draw(true);
        announceZoom();
      } else if (offFull(animTarget || V)) {
        ev.preventDefault();
        zoomTo(FULL, 360);
        announceZoom();
      }
    }
  });
}

// ---- ayrıntı ----
const L = TR
  ? { region: 'Bölge', date: 'Tarih', ling: 'Dil', arch: 'Arkeoloji', adna: 'Eski DNA', y: 'Y haplogrubu', mt: 'mtDNA haplogrubu', who: 'Savunanlar', cons: 'Görüş birliği', src: 'Kaynak', note: 'Not', routes: 'Göç yolları', cult: 'Kültür' }
  : { region: 'Region', date: 'Date', ling: 'Linguistic evidence', arch: 'Archaeology', adna: 'Ancient DNA', y: 'Y haplogroup', mt: 'mtDNA haplogroup', who: 'Proposed by', cons: 'Consensus', src: 'Source', note: 'Note', routes: 'Migration routes', cult: 'Culture' };
const dois = d => d ? ' ' + d.split(';').map(x => x.trim()).filter(Boolean).map(x => '<a href="https://doi.org/' + esc(x) + '" rel="noopener">doi:' + esc(x) + '</a>').join(' ') : '';
const row = (k, v, raw) => v ? '<div><dt>' + L[k] + '</dt><dd>' + (raw ? v : esc(v)) + '</dd></div>' : '';
function detail(h) {
  const date = [years(h.y0, h.y1), h.dn].filter(Boolean).join('. ');
  let s = '<h2 class="hldet__t" data-fam="' + h.f + '"><span class="maplegend__dot"></span>' + esc(D.fams[h.f - 1]) + ': ' + esc(h.hyp) + '</h2><dl class="hldl">'
    + row('region', h.region) + row('date', date) + row('ling', h.ling) + row('arch', h.arch) + row('adna', h.adna) + row('y', h.y) + row('mt', h.mt)
    + row('who', h.who) + row('cons', h.cons) + row('src', h.src ? esc(h.src) + dois(h.doi) : '', true) + row('note', h.note) + '</dl>';
  const rs = D.routes.filter(r => r.h === h.id).sort((a, b) => a.n - b.n);
  if (rs.length) {
    s += '<h3 class="hldet__s">' + L.routes + '</h3><ol class="hlroutes">' + rs.map(r => '<li><b>' + esc(r.from) + ' → ' + esc(r.to) + '</b>'
      + [r.name, years(r.y0, r.y1), r.cult && L.cult + ': ' + r.cult, r.y && 'Y: ' + r.y].filter(Boolean).map(x => '<span>' + esc(x) + '</span>').join('')
      + (r.src ? '<span class="hlroutes__src">' + esc(r.src) + dois(r.doi) + '</span>' : '') + (r.note ? '<span class="hlroutes__n">' + esc(r.note) + '</span>' : '') + '</li>').join('') + '</ol>';
  }
  det.innerHTML = s;
}

// ---- durum ----
function draw(fromFam) {
  svg.classList.toggle('hl', !!S.fam);
  svg.classList.toggle('gen', S.gen);
  const hyp = S.hyp ? homeOf[S.hyp] : null;
  for (const h of D.homes) {
    const n = homeEls[h.id], vis = inPer(h);
    n.classList.toggle('off', !vis);
    n.classList.toggle('on', !!S.fam && h.f === S.fam);
    n.classList.toggle('sel', !!hyp && h.id === hyp.id);
  }
  if (hyp && homeEls[hyp.id]) {
    const node = homeEls[hyp.id], p = node.parentNode;
    if (p && p.lastElementChild !== node) {
      const hadFocus = document.activeElement === node;
      p.appendChild(node);
      if (hadFocus) node.focus({ preventScroll: true });
    }
  }
  $$('.hl-lab', gLab).forEach(t => {
    // ailenin birden çok site anavatanı olabilir (Moğol): etiket dönemde görünen ilkine gider
    const h = D.homes.find(x => x.site && x.f === +t.dataset.fam && inPer(x));
    if (h) { t.setAttribute('x', h.c[0] + h.r * .9); t.setAttribute('y', h.c[1] - h.r * .9); t.dataset.h = h.id; }
    t.classList.toggle('off', !h || (!!S.fam && +t.dataset.fam !== S.fam));
  });
  const shown = new Set();
  for (const r of D.routes) {
    const h = homeOf[r.h], p = routeEls[r.id];
    const vis = inPer(r) && (hyp ? r.h === hyp.id : h.site);
    p.classList.toggle('off', !vis);
    p.classList.toggle('on', !!S.fam && h.f === S.fam);
    if (vis) shown.add(r.id);
  }
  gEnd.textContent = '';
  if (S.fam) for (const r of D.routes) if (shown.has(r.id) && homeOf[r.h].f === S.fam) {
    const t = el('text', { x: r.b[0], y: r.b[1] - 8, class: 'hl-end on', 'data-fam': S.fam, 'text-anchor': 'middle' }, gEnd);
    t.textContent = endName(r.to);
  }
  $$('.hl-gt', gGen).forEach(t => {
    const vis = t.dataset.r ? shown.has(t.dataset.r) : (inPer(homeOf[t.dataset.h]) && (hyp ? t.dataset.h === hyp.id : homeOf[t.dataset.h].site));
    t.classList.toggle('off', !vis);
  });
  if (fromFam === true) zoomTo(S.fam ? famBox(S.fam) : FULL, 550);
  else if (fromFam === 'hyp' && hyp) ensureHypVisible(hyp);
  // oklar yalnızca seçim ya da görünen ok kümesi değişince çizilir; gecikme görünen adımların sırasına göre
  const animKey = hyp ? hyp.id + ':' + [...shown].sort().join(',') : '';
  if (animKey !== lastAnim) {
    for (const id in routeEls) { const p = routeEls[id]; p.style.transition = p.style.strokeDasharray = p.style.strokeDashoffset = ''; }
    lastAnim = animKey;
    if (hyp && !still.matches) {
      const rs = D.routes.filter(r => r.h === hyp.id && shown.has(r.id));
      const steps = [...new Set(rs.map(r => r.n))].sort((a, b) => a - b);
      rs.forEach(r => {
        const p = routeEls[r.id], len = p.getTotalLength();
        p.style.transition = 'none'; p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
        p.getBoundingClientRect();
        p.style.transition = 'stroke-dashoffset 700ms ease ' + (steps.indexOf(r.n) * 380) + 'ms'; p.style.strokeDashoffset = '0';
      });
    }
  }
  $$('.maplegend__b').forEach(b => { const on = +b.dataset.fam === S.fam; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  if (S.fam) {
    const hs = D.homes.filter(h => h.f === S.fam).sort((a, b) => b.site - a.site);
    tabs.hidden = false;
    // düğmeler yalnızca aile değişince yeniden kurulur (klavye odağı korunur); ayrıntı yalnızca hipotez değişince
    if (tabsFam !== S.fam) {
      tabsFam = S.fam;
      tabs.innerHTML = hs.map(h => '<button type="button" class="hltab' + (h.site ? ' hltab--site' : '') + '" data-h="' + esc(h.id) + '" aria-pressed="false"><span class="hltab__k" aria-hidden="true"></span>' + esc(h.hyp) + '</button>').join('');
    }
    $$('.hltab', tabs).forEach(b => b.setAttribute('aria-pressed', String(!!hyp && b.dataset.h === hyp.id)));
    if (hyp && detHyp !== hyp.id) { detHyp = hyp.id; detail(hyp); }
  } else { tabs.hidden = true; tabs.innerHTML = ''; det.innerHTML = ''; tabsFam = 0; detHyp = null; }
}
let tabsFam = 0, detHyp = null, lastAnim = '';
function pickFam(f) {
  S.fam = S.fam === f ? 0 : f;
  const h0 = S.fam ? (D.homes.find(h => h.f === S.fam && h.site) || D.homes.find(h => h.f === S.fam)) : null;
  S.hyp = h0 ? h0.id : null;
  draw(true);
}
function pickHyp(id) {
  const h = homeOf[id]; if (!h) return;
  const famChanged = S.fam !== h.f;
  S.fam = h.f; S.hyp = id;
  draw(famChanged ? true : 'hyp');
}
$$('.maplegend__b').forEach(b => b.addEventListener('click', () => pickFam(+b.dataset.fam)));
tabs.addEventListener('click', ev => { const b = ev.target.closest('.hltab'); if (b) pickHyp(b.dataset.h); });
$$('.hlseg__b[data-per]').forEach(b => b.addEventListener('click', () => {
  stopPlay();
  S.per = +b.dataset.per;
  $$('.hlseg__b[data-per]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  draw();
}));
const genBtn = $('#hlGen');
if (genBtn) genBtn.addEventListener('click', ev => { S.gen = !S.gen; ev.currentTarget.setAttribute('aria-pressed', String(S.gen)); draw(); });
const onMark = ev => {
  const n = ev.target.closest('.hl-home,.hl-ghost,.hl-route');
  if (!n) return;
  if (n.dataset.h) pickHyp(n.dataset.h);
};
layer.addEventListener('click', onMark);
// boş haritaya tıklamak seçimi kaldırır (sürükleme sonrası tıklama yukarıda yakalanır)
svg.addEventListener('click', ev => { if (S.fam && !ev.target.closest('.hl-home,.hl-ghost,.hl-route')) pickFam(S.fam); });
// dönemleri sırayla oynat
function setPer(i) { S.per = i; $$('.hlseg__b[data-per]').forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.per === i))); draw(); }
function stepPlay(i) { if (i >= PER.length) { setPer(0); stopPlay(); return; } setPer(i); playT = setTimeout(() => stepPlay(i + 1), 2200); }
if (playBtn) playBtn.addEventListener('click', () => { if (playT) { stopPlay(); return; } playBtn.setAttribute('aria-pressed', 'true'); playBtn.textContent = playBtn.dataset.stop; stepPlay(1); });
narrow.addEventListener('change', () => { setFit(); applyView(V); });
layer.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onMark(ev); } });
applyView(FULL);
draw();
})();
