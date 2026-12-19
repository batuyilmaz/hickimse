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
const timebar = $('#hlTimebar'), slider = $('#hlYear'), yearLabel = $('#hlYearLabel');
const playBtn = $('#hlPlay'), allDates = $('#hlAllDates');
const samplesPanel = $('#hlSamples'), sampleList = $('#hlSampleList'), sampleEmpty = $('#hlSampleEmpty');
const eventsPanel = $('#hlEvents'), eventList = $('#hlEventList');
const homeOf = Object.fromEntries(D.homes.map(h => [h.id, h]));
const routeOf = Object.fromEntries(D.routes.map(r => [r.id, r]));
const S = { fam: 0, hyp: null, year: null, gen: false };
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
const inYear = x => S.year === null || (x.y0 !== null && x.y0 <= S.year && S.year <= (x.y1 ?? x.y0));
const earlyAt = h => !!h.early && S.year !== null && h.early.y0 <= S.year && S.year < h.y0;
const homeInYear = h => inYear(h) || earlyAt(h);
function homeCenter(h) {
  if (!earlyAt(h)) return h.c;
  const route = routeOf[h.early.route];
  return routeSection(route, routeProgress(route)).end;
}
const ordinal = year => year < 0 ? year + 1 : year; // MÖ 1'in ardından doğrudan MS 1 gelir.
const firstDay = ordinal(D.timeline.start), lastStep = ordinal(D.timeline.end) - firstDay;
const yearAt = step => { const y = firstDay + step; return y <= 0 ? y - 1 : y; };
function routeProgress(r) {
  if (S.year === null) return 1;
  if (r.y0 === null || S.year < r.y0) return -1;
  const duration = ordinal(r.y1 ?? r.y0) - ordinal(r.y0);
  return duration <= 0 ? 1 : Math.min(1, (ordinal(S.year) - ordinal(r.y0)) / duration);
}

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
const gTransfer = el('g', { class: 'hl-dynamics', 'aria-hidden': 'true' }, layer);
const gRoute = el('g', { class: 'hl-routes' }, layer), gFlow = el('g', { class: 'hl-dynamics', 'aria-hidden': 'true' }, layer);
const gGen = el('g', { class: 'hl-gen' }, layer), gLab = el('g', { class: 'hl-labs', 'aria-hidden': 'true' }, layer), gEnd = el('g', { class: 'hl-ends' }, layer);
const gEvents = el('g', { class: 'hl-dynamics', 'aria-hidden': 'true' }, layer);
const gSamples = el('g', { class: 'hl-samples', 'aria-hidden': 'true' }, layer);
const sampleEls = D.samples.map(s => el('circle', { cx: s.c[0], cy: s.c[1], r: 4, class: 'hl-sample off' }, gSamples));
const endName = s => s.split(' (')[0];
let playT = 0;
function stopPlay() {
  if (!playT) return;
  clearInterval(playT);
  playT = 0;
  playBtn.setAttribute('aria-pressed', 'false');
  playBtn.textContent = playBtn.dataset.play;
}
const short = y => y.split(/[;(]/)[0].trim().slice(0, 34);

const homeEls = {}, labels = new Map();
for (const h of D.homes) {
  const name = D.fams[h.f - 1] + ': ' + h.hyp;
  if (h.site) {
    const c = el('circle', { cx: h.c[0], cy: h.c[1], r: h.r * 1.25, fill: 'url(#hlg' + h.f + ')', class: 'hl-home', 'data-fam': h.f, 'data-h': h.id, tabindex: '0', role: 'button', 'aria-label': name }, gHome);
    homeEls[h.id] = c;
    if (!labels.has(h.f)) {
      const group = el('g', { class: 'hl-labgroup off' }, gLab);
      const line = el('line', { class: 'hl-leader on', 'data-fam': h.f }, group);
      const dot = el('circle', { class: 'hl-anchor on', 'data-fam': h.f }, group);
      const text = el('text', { class: 'hl-lab', 'data-fam': h.f }, group);
      labels.set(h.f, { group, line, dot, text });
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
  return { d: `M${ax} ${ay}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${bx} ${by}`, control: [cx, cy], mid: [(ax + 2 * cx + bx) / 4, (ay + 2 * cy + by) / 4] };
}
const routeEls = {}, routeCurves = {}, flowEls = {};
for (const r of D.routes) {
  const h = homeOf[r.h], c = curve(r);
  const p = el('path', { d: c.d, class: 'hl-route', 'data-fam': h.f, 'data-h': r.h, 'data-r': r.id, 'marker-end': 'url(#hla' + h.f + ')' }, gRoute);
  routeEls[r.id] = p;
  routeCurves[r.id] = c;
  flowEls[r.id] = el('circle', { class: 'hl-flow off', 'data-fam': h.f, 'data-r': r.id }, gFlow);
  if (r.y) { const t = el('text', { x: c.mid[0].toFixed(1), y: (c.mid[1] - 5).toFixed(1), class: 'hl-gt', 'data-fam': h.f, 'data-h': r.h, 'data-r': r.id, 'text-anchor': 'middle' }, gGen); t.textContent = short(r.y); }
}

const eventEls = D.events.map(event => ({
  ring: el('circle', { cx: event.c[0], cy: event.c[1], class: 'hl-event off' + (event.kind === 'history' ? ' hl-event--history' : '') }, gEvents),
  link: event.pressure ? el('line', { class: 'hl-pressure off' }, gEvents) : null,
  contact: event.contact ? el('polyline', {
    points: [event.contact[0], event.c, event.contact[1]].map(point => point.join(',')).join(' '),
    class: 'hl-contact off',
  }, gEvents) : null,
}));
const transferEls = new Map(D.events.filter(event => event.replacement).map(event => {
  const [home, incoming] = event.replacement;
  const circles = [homeOf[home].f, homeOf[routeOf[incoming].h].f].map(fam => el('circle', { class: 'hl-transfer off', fill: 'url(#hlg' + fam + ')' }, gTransfer));
  return [event.id, circles];
}));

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
function layoutLabels() {
  const width = V[2] * cropK(), scale = V[2] / W, gap = 11 * scale;
  const left = V[0] + (V[2] - width) / 2, right = left + width;
  const top = V[1], bottom = top + V[3], placed = [];
  const anchors = new Map();
  for (const h of D.homes) {
    if (!h.site || (S.fam && S.fam !== h.f) || homeEls[h.id].classList.contains('off')) continue;
    anchors.set(h.f, { home: h, point: homeCenter(h), r: h.r });
  }
  if (S.year !== null) {
    for (const route of D.routes) {
      const home = homeOf[route.h];
      if (anchors.has(home.f) || (S.fam && S.fam !== home.f) || routeEls[route.id].classList.contains('off')) continue;
      const progress = routeProgress(route);
      if (progress <= 0 || progress >= 1) continue;
      anchors.set(home.f, { home, route, point: routeSection(route, progress).end, r: 0 });
    }
  }
  const clamp = (value, lo, hi) => Math.min(Math.max(value, lo), hi);
  for (const [f, {group, line, dot, text}] of labels) {
    const anchor = anchors.get(f);
    if (!anchor) { group.classList.add('off'); continue; }
    const { home, route, point: [x, y], r } = anchor;
    if (x < left || x > right || y < top || y > bottom) { group.classList.add('off'); continue; }
    group.classList.remove('off');
    group.dataset.h = home.id;
    group.dataset.r = route?.id || '';
    const name = earlyAt(home) ? home.early.name : D.fams[f - 1];
    if (text.textContent !== name) text.textContent = name;
    text.setAttribute('x', 0);
    text.setAttribute('y', 0);
    const box = text.getBBox(), margin = gap * .45;
    if (!box.width || box.width + 2 * margin > width) { group.classList.add('off'); continue; }
    const pad = Math.min(r * .45, gap * 2.4) + gap;
    const points = [
      [x + pad, y - box.height - gap], [x + pad, y + gap], [x - pad - box.width, y - box.height - gap],
      [x - pad - box.width, y + gap], [x - box.width / 2, y - pad - box.height], [x - box.width / 2, y + pad],
      [x + 2 * pad, y - box.height / 2], [x - 2 * pad - box.width, y - box.height / 2],
    ];
    const rect = points.map(([a, b]) => {
      const lx = clamp(a, left + margin, right - margin - box.width);
      const ly = clamp(b, top + margin, bottom - margin - box.height);
      return [lx, ly, lx + box.width, ly + box.height];
    }).find(a => !placed.some(b => a[0] < b[2] + margin && a[2] > b[0] - margin && a[1] < b[3] + margin && a[3] > b[1] - margin)
      && ![...anchors.values()].some(({point: [ox, oy]}) =>
        ox > a[0] - margin && ox < a[2] + margin && oy > a[1] - margin && oy < a[3] + margin));
    if (!rect) { group.classList.add('off'); continue; }
    placed.push(rect);
    text.setAttribute('x', rect[0] - box.x);
    text.setAttribute('y', rect[1] - box.y);
    line.setAttribute('x1', x);
    line.setAttribute('y1', y);
    line.setAttribute('x2', clamp(x, rect[0], rect[2]));
    line.setAttribute('y2', clamp(y, rect[1], rect[3]));
    dot.setAttribute('cx', x);
    dot.setAttribute('cy', y);
    dot.setAttribute('r', 2.5 * scale);
  }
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
  layoutLabels();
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
  const [x, y] = homeCenter(h);
  const inside = x >= b[0] + mx && x <= b[0] + b[2] - mx && y >= b[1] + my && y <= b[1] + b[3] - my;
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
      const [x, y] = homeCenter(h);
      zoomTo([x - nw / 2, y - nh / 2, nw, nh], 320);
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
  if (earlyAt(h)) {
    det.innerHTML = '<h2 class="hldet__t" data-fam="' + h.f + '"><span class="maplegend__dot"></span>' + esc(h.early.name)
      + '</h2><dl class="hldl">' + row('region', h.early.region) + row('date', years(h.early.y0, h.y0)) + row('note', h.early.note) + '</dl>';
    return;
  }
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
function routeSection(r, progress) {
  const c = routeCurves[r.id];
  if (progress <= 0) return { d: c.d, end: r.a };
  if (progress >= 1) return { d: c.d, end: r.b };
  // De Casteljau ile aynı eğrinin seçili tarihe kadarki parçası ve hareket ucu.
  const interpolate = (a, b) => a.map((value, i) => value + (b[i] - value) * progress);
  const control = interpolate(r.a, c.control);
  const end = interpolate(control, interpolate(c.control, r.b));
  return { d: `M${r.a.join(' ')}Q${control.join(' ')} ${end.join(' ')}`, end };
}
function positionCircle(circle, point, radius) {
  circle.setAttribute('cx', point[0]);
  circle.setAttribute('cy', point[1]);
  circle.setAttribute('r', radius);
}
const eventKind = {
  history: ['Historical event.', 'Tarihî olay.'],
  model: ['Site model.', 'Site modeli.'],
  evidence: ['Published research.', 'Yayımlanmış araştırma.'],
};
let eventKey = '';
function drawEvents(hyp) {
  const related = new Set(), causes = new Set(), displaced = new Set();
  const active = D.events.filter((event, i) => {
    const relevant = !S.fam || (hyp?.site && (event.families?.includes(S.fam) || event.routes.some(id => homeOf[routeOf[id].h].f === S.fam)));
    const show = relevant && S.year !== null && event.y0 <= S.year && (event.y1 === null || S.year <= event.y1);
    const { ring, link, contact } = eventEls[i];
    ring.classList.toggle('off', !show);
    if (contact) contact.classList.toggle('off', !show);
    if (link) {
      link.classList.toggle('off', !show);
      if (show) {
        const r = routeOf[event.pressure];
        const [x, y] = routeSection(r, routeProgress(r)).end;
        link.setAttribute('x1', x); link.setAttribute('y1', y);
        link.setAttribute('x2', event.c[0]); link.setAttribute('y2', event.c[1]);
        causes.add(event.pressure);
      }
    }
    const circles = transferEls.get(event.id);
    if (circles) {
      circles.forEach(circle => circle.classList.toggle('off', !show));
      if (show) {
        const [home, incoming, outgoing] = event.replacement;
        const start = homeOf[home], phase = routeProgress(routeOf[incoming]);
        const movement = routeSection(routeOf[outgoing], routeProgress(routeOf[outgoing]));
        positionCircle(circles[0], movement.end, start.r * 1.25 * (1 - phase));
        positionCircle(circles[1], start.c, start.r * 1.25 * phase);
        displaced.add(home);
      }
    }
    if (show) event.routes.forEach(id => related.add(id));
    return show;
  });
  eventsPanel.hidden = active.length === 0;
  const key = active.map(event => event.id).join(',');
  if (key !== eventKey) {
    eventKey = key;
    eventList.innerHTML = active.map(event => '<li><b>' + esc(event.title) + ' (' + esc(years(event.y0, event.y1)) + ')</b> '
      + esc(eventKind[event.kind][TR ? 1 : 0]) + ' '
      + esc(event.note) + (event.url ? ' <a href="' + esc(event.url) + '" rel="noopener">' + L.src + '</a>' : '') + '</li>').join('');
  }
  return { related, causes, displaced };
}
let sampleKey = '';
function drawSamples() {
  const active = D.samples.filter((s, i) => {
    const show = S.year !== null && inYear(s);
    sampleEls[i].classList.toggle('off', !show);
    return show;
  });
  samplesPanel.hidden = S.year === null;
  const key = active.map(s => s.id).join(',');
  if (key === sampleKey) return;
  sampleKey = key;
  sampleEmpty.hidden = active.length > 0;
  sampleList.innerHTML = active.map(s => '<li><b>' + esc(s.name) + ' (' + esc(years(s.y0, s.y1)) + ')</b> '
    + esc(s.note) + dois(s.doi) + '</li>').join('');
}
function draw(fromFam) {
  svg.classList.toggle('hl', !!S.fam);
  svg.classList.toggle('gen', S.gen);
  const hyp = S.hyp ? homeOf[S.hyp] : null;
  const { related, causes, displaced } = drawEvents(hyp);
  for (const h of D.homes) {
    const n = homeEls[h.id], vis = homeInYear(h) && !displaced.has(h.id);
    if (h.early) {
      positionCircle(n, homeCenter(h), h.r * 1.25);
      n.setAttribute('aria-label', earlyAt(h) ? h.early.name : D.fams[h.f - 1] + ': ' + h.hyp);
    }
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
  const shown = new Set(), reached = new Set();
  for (const r of D.routes) {
    const h = homeOf[r.h], p = routeEls[r.id];
    const progress = routeProgress(r), linked = related.has(r.id);
    const vis = progress > 0 && (linked || (hyp ? r.h === hyp.id : h.site));
    const past = S.year !== null && progress === 1 && S.year > (r.y1 ?? r.y0);
    p.classList.toggle('off', !vis);
    p.classList.toggle('on', linked || (!!S.fam && h.f === S.fam));
    p.classList.toggle('hl-route--past', past);
    p.classList.toggle('hl-route--related', linked);
    p.classList.toggle('hl-route--pressure', causes.has(r.id));
    const section = routeSection(r, vis ? progress : -1);
    if (p.getAttribute('d') !== section.d) p.setAttribute('d', section.d);
    const flow = flowEls[r.id], showFlow = S.year !== null && vis;
    flow.classList.toggle('off', !showFlow);
    flow.classList.toggle('on', linked || h.f === S.fam);
    flow.classList.toggle('hl-flow--arrived', past);
    if (showFlow) positionCircle(flow, section.end, (past ? 3.5 : 7) * Math.sqrt(V[2] / W));
    if (vis) shown.add(r.id);
    if (vis && progress === 1) reached.add(r.id);
  }
  layoutLabels();
  drawSamples();
  gEnd.textContent = '';
  if (S.fam) for (const r of D.routes) if (reached.has(r.id) && homeOf[r.h].f === S.fam && (S.year === null || S.year - (r.y1 ?? r.y0) <= 150)) {
    const t = el('text', { x: r.b[0], y: r.b[1] - 8, class: 'hl-end on', 'data-fam': S.fam, 'text-anchor': 'middle' }, gEnd);
    t.textContent = endName(r.to);
  }
  $$('.hl-gt', gGen).forEach(t => {
    const vis = t.dataset.r ? reached.has(t.dataset.r) : (homeInYear(homeOf[t.dataset.h]) && (hyp ? t.dataset.h === hyp.id : homeOf[t.dataset.h].site));
    t.classList.toggle('off', !vis);
  });
  if (fromFam === true) zoomTo(S.fam ? famBox(S.fam) : FULL, 550);
  else if (fromFam === 'hyp' && hyp) ensureHypVisible(hyp);
  // oklar yalnızca seçim ya da görünen ok kümesi değişince çizilir; gecikme görünen adımların sırasına göre
  const animKey = hyp && S.year === null ? hyp.id + ':' + [...shown].sort().join(',') : '';
  if (animKey !== lastAnim) {
    for (const id in routeEls) { const p = routeEls[id]; p.style.transition = p.style.strokeDasharray = p.style.strokeDashoffset = ''; }
    lastAnim = animKey;
    if (hyp && S.year === null && !still.matches) {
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
    const detailKey = hyp ? hyp.id + (earlyAt(hyp) ? ':early' : '') : null;
    if (hyp && detHyp !== detailKey) { detHyp = detailKey; detail(hyp); }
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
// Kaydırıcı takvim yıllarını gösterir; ilerleyen oklar tarih aralığından hareketle şematiktir.
function seek(step) {
  const next = step === null ? null : yearAt(step);
  if (step !== null) slider.value = step;
  slider.setAttribute('aria-valuetext', years(next ?? yearAt(0)));
  allDates.setAttribute('aria-pressed', String(next === null));
  yearLabel.textContent = next === null ? allDates.textContent : years(next);
  if (next !== S.year) { S.year = next; draw(); }
}
slider.max = lastStep;
$('#hlFirstYear').textContent = years(D.timeline.start);
$('#hlLastYear').textContent = years(D.timeline.end);
slider.addEventListener('input', () => { stopPlay(); seek(slider.valueAsNumber); });
allDates.addEventListener('click', () => { stopPlay(); slider.value = 0; seek(null); });
playBtn.addEventListener('click', () => {
  if (playT) { stopPlay(); return; }
  const from = S.year === null || slider.valueAsNumber >= lastStep ? 0 : slider.valueAsNumber;
  const start = performance.now();
  const pace = lastStep / 26000;
  seek(from);
  playBtn.setAttribute('aria-pressed', 'true');
  playBtn.textContent = playBtn.dataset.stop;
  playT = setInterval(() => {
    const next = Math.min(lastStep, from + Math.floor((performance.now() - start) * pace));
    seek(next);
    if (next === lastStep) stopPlay();
  }, 40);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) stopPlay(); });
seek(null);
timebar.hidden = false;
narrow.addEventListener('change', () => { setFit(); applyView(V); });
layer.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onMark(ev); } });
applyView(FULL);
draw();
if (document.fonts) document.fonts.ready.then(layoutLabels);
})();
