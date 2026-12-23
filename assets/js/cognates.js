/* hiç kimse — Nostratic v2.0 sayfaları (sayılar ve zamirler).
   Veri: sayfadaki <script type="application/json" id="cogData">. Bir bölümde bir ya da daha çok kök olabilir.
   Geniş ekranda soldan sağa açılan, ekrana sığan bir ağaç; telefonda yukarıdan aşağı açılan dikey ağaç çizer.
   Her dil ailesinin yanındaki "?" düğmesi olası ses yolağını gösterir. */
(() => {
'use strict';

const { toast, copy, reduce } = window.hk;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mid = (a, b) => (a + b) / 2;

let DATA = [];
try { DATA = JSON.parse($('#cogData').textContent); } catch (e) { return; }

/* ---- 1. Veri modeli ---- */
const mkLeaf = (k, fi) => ({ type: 'leaf', idx: k[2] || fi, lang: k[0], form: k[1], proto: !!k[3], cross: !!k[2], read: k[4] ? '(' + k[4] + ')' : '' });
const sections = DATA.map((d, i) => {
  const host = $('[data-tree="' + i + '"]');
  const groups = d.roots.map((r, gi) => ({
    type: 'root', gi, recon: r.recon, unknown: !!r.x,
    fams: r.fams.map(f => ({
      type: 'fam', idx: f.i, name: f.n, open: true, gi, unsure: !!f.u, label: (f.u ? '? ' : '') + f.n,
      hasPath: Object.prototype.hasOwnProperty.call(r.paths, f.i), path: r.paths[f.i],
      kids: f.k.map(k => Array.isArray(k) ? mkLeaf(k, f.i)
        : { type: 'branch', idx: f.i, name: k.b, open: true, kids: k.k.map(l => mkLeaf(l, f.i)) })
    }))
  }));
  return { ...d, groups, fams: groups.flatMap(g => g.fams), host, sec: host && host.closest('.cog'), animated: false, canvas: null };
}).filter(S => S.host);

/* ---- 2. Metin ölçümü ---- */
const meter = svgEl('svg', { class: 'tree', 'aria-hidden': 'true' });
meter.style.cssText = 'position:absolute;visibility:hidden;width:0;height:0;overflow:hidden';
document.body.appendChild(meter);
const widths = new Map();
function measure(text, cls) {
  const key = cls + '|' + text;
  if (widths.has(key)) return widths.get(key);
  const t = svgEl('text', { class: cls }, meter);
  t.textContent = text;
  const w = t.getComputedTextLength();
  t.remove();
  widths.set(key, w);
  return w;
}

// Biçim ve yanındaki okunuş
const formWidth = l => measure(l.form, 'form') + (l.read ? READ_GAP + measure(l.read, 'read') : 0);
const READ_GAP = 6;
const desktop = () => innerWidth >= 860;
const headerH = () => ($('.site-header') || { offsetHeight: 64 }).offsetHeight;
const leavesOf = S => S.fams.flatMap(f => f.kids.flatMap(k => (k.type === 'branch' ? k.kids : [k])));
const PILL_PAD = 14, PILL_H = 36;

/* ---- 3. Geniş ekran yerleşimi: soldan sağa, ekrana sığar, yatayda genişler ---- */
const PADL = 2, PADX = 14, MINLINK = 34, BTN = 30;
/* Dikey boşluklar: önce ferah olan denenir, ekrana sığmazsa sıkı olan */
const LOOSE = { PADY: 18, GAP: 14, GGAP: 40, MIN: 20 }, TIGHT = { PADY: 10, GAP: 6, GGAP: 22, MIN: 18 };

/* Bölüm tam bir ekran olsun diye ağaca kalan yükseklik (başlık, kenar payları ve üst çubuk düşülür) */
function roomFor(S) {
  const inner = S.sec && $('.cog__in', S.sec);
  if (!inner) return innerHeight - headerH() - 230;
  const cs = getComputedStyle(S.sec);
  const rest = inner.offsetHeight - (S.canvas ? S.canvas.offsetHeight : 0);
  return Math.floor(innerHeight - headerH() - rest - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - parseFloat(cs.borderTopWidth) - 1);
}

function rowsOf(S) {
  let r = 0;
  S.fams.forEach(f => {
    if (!f.open) { r++; return; }
    f.kids.forEach(k => { r += k.type === 'branch' ? (k.open ? k.kids.length : 1) : 1; });
  });
  return r;
}

function layoutWide(S, s, availH, { PADY, GAP, GGAP, MIN }) {
  const availW = Math.max(280, S.host.clientWidth);
  const ng = S.groups.length, nf = S.fams.length;
  const ROW = clamp((availH / (s || 1) - 2 * PADY - GAP * (nf - ng) - GGAP * (ng - 1)) / Math.max(rowsOf(S), 1), MIN, 38);

  let y = PADY;
  S.groups.forEach((g, gi) => {
    if (gi) y += GGAP - GAP;
    g.fams.forEach(f => {
      if (!f.open) { f.y = y; y += ROW; }
      else {
        f.kids.forEach(k => {
          if (k.type === 'branch') {
            if (!k.open) { k.y = y; y += ROW; }
            else { const a = y; k.kids.forEach(l => { l.y = y; y += ROW; }); k.y = mid(a, y - ROW); }
          } else { k.y = y; y += ROW; }
        });
        f.y = mid(f.kids[0].y, f.kids[f.kids.length - 1].y);
      }
      y += GAP;
    });
    g.y = mid(g.fams[0].y, g.fams[g.fams.length - 1].y);
  });
  S.H = y - GAP + PADY;

  const leaves = leavesOf(S);
  const hasBranch = S.fams.some(f => f.kids.some(k => k.type === 'branch'));
  S.btn = BTN / (s || 1);
  S.groups.forEach(g => { g.pw = Math.max(measure(g.recon, 'recon') + PILL_PAD * 2, g.unknown ? 56 : 0); });
  S.rootW = Math.max(...S.groups.map(g => g.pw)) + 14;
  S.famW = Math.max(...S.fams.map(f => measure(f.label, 'fam-label') + (f.hasPath ? S.btn : 0)));
  S.brW = hasBranch ? Math.max(...S.fams.flatMap(f => f.kids.filter(k => k.type === 'branch').map(k => measure(k.name, 'branch-label')))) : 0;
  S.formW = Math.max(...leaves.map(formWidth));
  S.langW = Math.max(...leaves.map(l => measure(l.lang, 'lang')));

  const links = hasBranch ? 3 : 2;
  const fixed = PADL + S.rootW + 14 + S.famW + 6 + (hasBranch ? 14 + S.brW + 6 : 0) + 14 + S.formW + 18 + S.langW + PADX;
  const natural = fixed + links * MINLINK;
  const target = availW / (s || 1);
  const link = MINLINK + (target > natural ? Math.min(190, (target - natural) / links) : 0);
  S.x0 = PADL;
  S.x1 = PADL + S.rootW + link;
  S.x2 = S.x1 + 14 + S.famW + 6 + link;
  S.x3 = hasBranch ? S.x2 + 14 + S.brW + 6 + link : S.x2;
  S.W = S.x3 + 14 + S.formW + 18 + S.langW + PADX;
  return { availW, availH };
}

/* ---- 4. Telefon yerleşimi: yukarıdan aşağı, girintili, kıvrımlı dallar ---- */
const ROWM = 30, TX = 16, FX = 40, IND = 24;

function layoutNarrow(S, rowM = ROWM) {
  const availW = Math.max(260, S.host.clientWidth);
  let y = 0;
  const leaves = [];
  S.groups.forEach((g, gi) => {
    if (gi) y += 22;
    g.pw = Math.max(measure(g.recon, 'recon') + PILL_PAD * 2, g.unknown ? 56 : 0);
    g.y = y + PILL_H / 2;
    y += PILL_H + 10;
    g.fams.forEach(f => {
      f.y = y + rowM / 2; y += rowM;
      f.x = FX;
      if (!f.open) return;
      f.kids.forEach(k => {
        k.x = FX + IND;
        k.y = y + rowM / 2; y += rowM;
        if (k.type === 'branch') {
          if (!k.open) return;
          k.kids.forEach(l => { l.x = FX + IND * 2; l.y = y + rowM / 2; y += rowM; leaves.push(l); });
        } else leaves.push(k);
      });
    });
    g.endY = y;
  });
  S.H = y + 8;
  S.rowM = rowM;
  S.btn = BTN;
  S.langX = leaves.length ? Math.max(...leaves.map(l => l.x + 12 + formWidth(l))) + 14 : FX + IND * 2;
  const famRight = Math.max(...S.fams.map(f => FX + 12 + measure(f.label, 'fam-label') + (f.hasPath ? BTN + 4 : 0)));
  S.W = Math.max(S.langX + (leaves.length ? Math.max(...leaves.map(l => measure(l.lang, 'lang'))) : 0), famRight, ...S.groups.map(g => g.pw)) + 6;
  return { availW };
}

/* ---- 5. Çizim ---- */
function render(S, opts = {}) {
  const wide = desktop();
  let s;
  if (wide) {
    const room = roomFor(S);
    for (const gaps of [LOOSE, TIGHT]) {
      const a = layoutWide(S, 1, room, gaps);
      s = Math.max(.85, Math.min(1, a.availW / S.W, room / S.H));
      if (s < .999) layoutWide(S, s, room, gaps);
      if (S.H * s <= room) break;
    }
    /* Alçak pencerelerde son çare: yazıyı biraz küçült */
    if (S.H * s > room) s = Math.max(.75, room / S.H);
  } else {
    const a = layoutNarrow(S, ROWM);
    s = Math.max(Math.min(1, a.availW / S.W), .76);
    let rowM = Math.max(ROWM, Math.ceil(32 / s));
    layoutNarrow(S, rowM);
    const sEff = Math.min(Math.round(S.W * s) / Math.round(S.W), Math.round(S.H * s) / Math.round(S.H));
    if (rowM * sEff < 32) {
      rowM = Math.ceil(32 / sEff);
      layoutNarrow(S, rowM);
    }
  }
  S.s = s;
  S.wide = wide;

  if (S.canvas) S.canvas.remove();
  const vbW = Math.round(S.W), vbH = Math.round(S.H);
  const wPx = Math.round(S.W * s), hPx = Math.round(S.H * s);
  const canvas = document.createElement('div');
  canvas.className = 'tree-canvas' + (wide ? '' : ' tree-canvas--narrow');
  canvas.style.width = wPx + 'px';
  canvas.style.height = hPx + 'px';
  S.host.appendChild(canvas);
  S.canvas = canvas;
  if (wide) {
    /* ? düğmelerinin dokunma alanları sıkı aralıkta birbirine binmesin */
    const ys = S.fams.map(f => f.y).sort((a, b) => a - b);
    const near = Math.min(34 / s, ...ys.slice(1).map((y, i) => y - ys[i]));
    canvas.style.setProperty('--hit', Math.max(18, Math.floor(near * s)) + 'px');
  }
  if (wPx > S.host.clientWidth + 2) {
    S.host.setAttribute('tabindex', '0');
    S.host.setAttribute('role', 'region');
    S.host.setAttribute('aria-label', S.title + hkT(', scrollable tree', ', kaydırılabilir ağaç'));
  } else {
    S.host.removeAttribute('tabindex');
    S.host.removeAttribute('role');
    S.host.removeAttribute('aria-label');
  }
  const svg = svgEl('svg', { class: 'tree', viewBox: '0 0 ' + vbW + ' ' + vbH, width: wPx, height: hPx, role: 'group', 'aria-label': S.title + hkT(': tree of forms by language family', ': dil ailelerine göre biçim ağacı') }, canvas);
  S.svg = svg;
  const gL = svgEl('g', {}, svg);
  const gN = svgEl('g', {}, svg);
  const links = [], nodes = [];
  S.links = links; S.nodes = nodes;

  const addLink = (d, idx, from, to, unsure) => {
    const p = svgEl('path', { class: 'link', d }, gL);
    p.dataset.fam = idx;
    if ((to && to.cross) || unsure) p.classList.add('link--cross');
    if (from && from.unknown) p.classList.add('link--unknown');
    links.push({ p, from, to });
  };
  const curve = (x1, y1, x2, y2) => { const xm = mid(x1, x2); return 'M' + x1 + ',' + y1 + ' C' + xm + ',' + y1 + ' ' + xm + ',' + y2 + ' ' + x2 + ',' + y2; };
  const elbow = (x1, y1, x2, y2) => 'M' + x1 + ',' + (y2 - 14) + ' Q' + x1 + ',' + y2 + ' ' + (x1 + 14) + ',' + y2 + ' H' + x2;
  const activate = (g, fn) => {
    g.addEventListener('click', fn);
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
  };

  const drawRoot = (g, px, py) => {
    const node = svgEl('g', { class: 'node node--root' + (g.unknown ? ' node--unknown' : '') }, gN);
    if (g.unknown) node.setAttribute('aria-label', hkT('Unknown or independent root', 'Bilinmeyen ya da bağımsız kök'));
    svgEl('rect', { class: 'root-pill', x: px, y: py - PILL_H / 2, width: g.pw, height: PILL_H, rx: PILL_H / 2 }, node);
    const t = svgEl('text', { class: 'recon', x: px + g.pw / 2, y: py, dy: '.35em', 'text-anchor': 'middle' }, node);
    t.textContent = g.recon;
    g.g = node;
    nodes.push(g);
    return node;
  };
  const hitFam = wide ? 28 : S.rowM;
  const hitRow = wide ? 26 : S.rowM;
  const drawFam = (f, x, y, labelX) => {
    const labelW = measure(f.label, 'fam-label');
    const g = svgEl('g', { class: 'node node--fam' + (f.open ? '' : ' node--collapsed') + (f.unsure ? ' node--unsure' : ''), 'data-fam': f.idx, tabindex: 0, role: 'button', 'aria-expanded': String(f.open), 'aria-label': f.name + (f.unsure ? hkT(', uncertain link', ', bağı belirsiz') : '') + (f.open ? hkT(', expanded', ', açık') : hkT(', collapsed', ', kapalı')) }, gN);
    svgEl('rect', { class: 'hit', x: x - 10, y: y - hitFam / 2, width: labelX - x + 12 + labelW, height: hitFam, rx: 8 }, g);
    svgEl('circle', { class: 'dot', cx: x, cy: y, r: 5.5 }, g);
    const ft = svgEl('text', { class: 'fam-label', x: labelX, y, dy: '.35em' }, g);
    if (f.unsure) { svgEl('tspan', { class: 'unsure-q' }, ft).textContent = '? '; }
    ft.appendChild(document.createTextNode(f.name));
    f.g = g;
    f.bx = labelX + labelW + S.btn / 2 + 2;
    nodes.push(f);
    activate(g, () => toggle(S, f));
    return labelW;
  };
  const drawBranch = (k, f, x, y) => {
    const bw = measure(k.name, 'branch-label');
    const bg = svgEl('g', { class: 'node node--branch' + (k.open ? '' : ' node--collapsed'), 'data-fam': f.idx, tabindex: 0, role: 'button', 'aria-expanded': String(k.open), 'aria-label': k.name + ' (' + f.name + ')' + (k.open ? hkT(', expanded', ', açık') : hkT(', collapsed', ', kapalı')) }, gN);
    svgEl('rect', { class: 'hit', x: x - 10, y: y - hitRow / 2, width: 24 + bw, height: hitRow, rx: 8 }, bg);
    svgEl('circle', { class: 'dot', cx: x, cy: y, r: 4.5 }, bg);
    svgEl('text', { class: 'branch-label', x: x + 13, y, dy: '.35em' }, bg).textContent = k.name;
    k.g = bg; k.lx = x + 13 + bw + 6;
    nodes.push(k);
    activate(bg, () => toggle(S, k));
  };
  const drawLeaf = (l, x, y, langX) => {
    const g = svgEl('g', { class: 'node node--leaf' + (l.proto ? ' proto' : '') + (l.cross ? ' cross' : '') + (FIND && matches(l.lang) ? ' found' : ''), 'data-fam': l.idx, tabindex: 0, role: 'button', 'aria-label': l.form + ' ' + (l.read ? l.read + ' ' : '') + l.lang + hkT(' (copy form)', ' (biçimi kopyala)') }, gN);
    svgEl('rect', { class: 'hit', x: x - 8, y: y - hitRow / 2, width: langX - x + measure(l.lang, 'lang') + 18, height: hitRow, rx: 8 }, g);
    svgEl('circle', { class: 'dot', cx: x, cy: y, r: 3.6 }, g);
    svgEl('text', { class: 'form', x: x + 12, y, dy: '.35em' }, g).textContent = l.form;
    if (l.read) svgEl('text', { class: 'read', x: x + 12 + measure(l.form, 'form') + READ_GAP, y, dy: '.35em' }, g).textContent = l.read;
    g.appendChild(document.createTextNode(' '));
    svgEl('text', { class: 'lang', x: langX, y, dy: '.35em' }, g).textContent = l.lang;
    l.g = g;
    nodes.push(l);
    activate(g, async () => {
      if (!S.wide) { highlight(l); clearTimeout(S.hlT); S.hlT = setTimeout(clearHl, 2600); }
      toast(await copy(l.form) ? hkT('Copied ', 'Kopyalandı: ') + l.form : hkT('Copy failed', 'Kopyalanamadı'));
    });
  };

  if (wide) {
    S.groups.forEach(g => {
      drawRoot(g, S.x0, g.y);
      const rx = S.x0 + g.pw;
      g.fams.forEach(f => {
        f.parent = g;
        addLink(curve(rx, g.y, S.x1, f.y), f.idx, g, f, f.unsure);
        const lw = drawFam(f, S.x1, f.y, S.x1 + 14);
        f.lx = S.x1 + 14 + lw + (f.hasPath ? S.btn : 0) + 6;
        if (!f.open) return;
        f.kids.forEach(k => {
          k.parent = f;
          if (k.type === 'branch') {
            addLink(curve(f.lx, f.y, S.x2, k.y), f.idx, f, k);
            drawBranch(k, f, S.x2, k.y);
            if (k.open) k.kids.forEach(l => { l.parent = k; addLink(curve(k.lx, k.y, S.x3, l.y), l.idx, k, l); drawLeaf(l, S.x3, l.y, S.x3 + 14 + S.formW + 18); });
          } else { addLink(curve(f.lx, f.y, S.x3, k.y), k.idx, f, k); drawLeaf(k, S.x3, k.y, S.x3 + 14 + S.formW + 18); }
        });
      });
      // kök noktası: dalların birleştiği yer
      svgEl('circle', { class: 'root-dot' + (g.unknown ? ' root-dot--unknown' : ''), cx: rx, cy: g.y, r: 5 }, g.g);
    });
  } else {
    S.groups.forEach(g => {
      drawRoot(g, 0, g.y);
      const last = g.fams[g.fams.length - 1];
      const trunk = svgEl('path', { class: 'link link--trunk', d: 'M' + TX + ',' + (g.y + PILL_H / 2) + ' V' + (last.y - 14) }, gL);
      links.push({ p: trunk, from: g, to: g });
      g.fams.forEach(f => {
        f.parent = g;
        addLink(elbow(TX, g.y, FX - 6, f.y), f.idx, g, f, f.unsure);
        drawFam(f, FX, f.y, FX + 12);
        if (!f.open) return;
        const lastK = f.kids[f.kids.length - 1];
        addLink('M' + FX + ',' + (f.y + 6) + ' V' + (lastK.y - 14), f.idx, f, f);
        f.kids.forEach(k => {
          k.parent = f;
          addLink(elbow(FX, f.y, k.x - 5, k.y), k.idx, f, k);
          if (k.type === 'branch') {
            drawBranch(k, f, k.x, k.y);
            if (!k.open) return;
            const lastL = k.kids[k.kids.length - 1];
            addLink('M' + k.x + ',' + (k.y + 5) + ' V' + (lastL.y - 14), f.idx, k, k);
            k.kids.forEach(l => { l.parent = k; addLink(elbow(k.x, k.y, l.x - 4, l.y), l.idx, k, l); drawLeaf(l, l.x, l.y, S.langX); });
          } else drawLeaf(k, k.x, k.y, S.langX);
        });
      });
      svgEl('circle', { class: 'root-dot' + (g.unknown ? ' root-dot--unknown' : ''), cx: TX, cy: g.y + PILL_H / 2, r: 4.5 }, g.g);
    });
  }

  /* "?" düğmeleri: SVG üzerinde HTML düğme (klavye ve ekran okuyucu için) */
  S.fams.forEach(f => {
    if (!f.hasPath) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'why-btn';
    b.dataset.fam = f.idx;
    b.textContent = '?';
    b.setAttribute('aria-label', hkT('Possible sound path: ', 'Olası ses yolağı: ') + f.name + (S.groups.length > 1 ? ' (' + S.groups[f.gi].recon + ')' : ''));
    b.setAttribute('aria-haspopup', 'dialog');
    b.setAttribute('aria-expanded', 'false');
    b.style.left = (f.bx * s).toFixed(1) + 'px';
    b.style.top = (f.y * s).toFixed(1) + 'px';
    b.addEventListener('click', ev => { ev.stopPropagation(); openWhy(S, f, b); });
    b.addEventListener('pointerenter', () => highlight(f));
    b.addEventListener('pointerleave', clearHl);
    canvas.appendChild(b);
  });

  /* Vurgu */
  const within = (n, anc) => { for (let c = n; c; c = c.parent) if (c === anc) return true; return false; };
  function highlight(n) {
    const on = new Set(nodes.filter(x => within(x, n) || within(n, x)));
    svg.classList.add('hl');
    links.forEach(l => l.p.classList.toggle('on', on.has(l.to) && on.has(l.from)));
    nodes.forEach(x => x.g.classList.toggle('on', on.has(x)));
  }
  function clearHl() {
    svg.classList.remove('hl');
    links.forEach(l => l.p.classList.remove('on'));
    nodes.forEach(x => x.g.classList.remove('on'));
  }
  if (wide) nodes.forEach(n => {
    n.g.addEventListener('pointerenter', () => highlight(n));
    n.g.addEventListener('pointerleave', clearHl);
    if (n.type !== 'root') { n.g.addEventListener('focus', () => highlight(n)); n.g.addEventListener('blur', clearHl); }
  });

  applyFind(S);
  if (!S.animated && !reduce && !opts.noPre) canvas.classList.add('pre');
  if (opts.focus) { const t = nodes.find(n => n.type === opts.focus.type && n.name === opts.focus.name && n.gi === opts.focus.gi); if (t) t.g.focus({ preventScroll: true }); }
}

function animateIn(S) {
  if (S.animated || !S.canvas) return;
  S.animated = true;
  if (!S.canvas.classList.contains('pre')) return;
  S.links.forEach(l => {
    l.p.style.setProperty('--len', l.p.getTotalLength().toFixed(1));
    l.p.style.setProperty('--d', '0s');
    l.p.classList.add('draw');
  });
  S.canvas.classList.remove('pre');
  S.canvas.classList.add('in');
}

function toggle(S, n) {
  closeWhy(true);
  n.open = !n.open;
  S.animated = true;
  const gi = n.type === 'fam' ? n.gi : (n.parent && n.parent.gi);
  render(S, { focus: { type: n.type, name: n.name, gi: n.type === 'fam' ? gi : undefined }, noPre: true });
}

/* ---- 6. Olası ses yolağı kutusu ---- */
const why = document.createElement('div');
why.className = 'why';
why.id = 'why';
why.setAttribute('role', 'dialog');
why.setAttribute('aria-modal', 'true');
why.setAttribute('aria-labelledby', 'whyTitle');
why.tabIndex = -1;
why.hidden = true;
why.innerHTML = '<div class="why__head"><span class="why__dot" aria-hidden="true"></span><h3 class="why__title" id="whyTitle"></h3>' +
  '<button type="button" class="why__x" aria-label="' + hkT('Close', 'Kapat') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
  '<section class="why__player" hidden aria-label="' + hkT('Sound path player', 'Ses yolağı oynatıcısı') + '">' +
  '<div class="why__form-wrap"><span class="why__form" lang="und-fonipa" aria-hidden="true"></span></div>' +
  '<div class="why__controls">' +
  '<button type="button" class="why__control" data-why-prev aria-label="' + hkT('Previous step', 'Önceki adım') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"/></svg></button>' +
  '<button type="button" class="why__control why__play" data-why-play aria-label="' + hkT('Play sound path', 'Ses yolağını oynat') + '" aria-pressed="false"><svg class="why__icon-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg><svg class="why__icon-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg></button>' +
  '<button type="button" class="why__control" data-why-next aria-label="' + hkT('Next step', 'Sonraki adım') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-7-7 7 7-7 7"/></svg></button>' +
  '<span class="why__change" lang="und-fonipa"></span></div></section>' +
  '<p class="why__k">' + hkT('Possible sound path', 'Olası ses yolağı') + '</p><ol class="deriv"></ol>' +
  '<span class="sr-only why__live" role="status" aria-live="polite" aria-atomic="true"></span>';
document.body.appendChild(why);
const whyX = $('.why__x', why);
const whyPlayer = $('.why__player', why);
const whyForm = $('.why__form', why);
const whyPrev = $('[data-why-prev]', why);
const whyPlay = $('[data-why-play]', why);
const whyNext = $('[data-why-next]', why);
const whyChange = $('.why__change', why);
const whyLive = $('.why__live', why);
const whyFocusables = () => $$('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])', why).filter(el => !el.hidden && el.getClientRects().length > 0);
let whyFrom = null, whyY = 0;
let playerPath = [], playerStep = 0, playerNodes = [], playerFormText = '', playerPlaying = false;
let playerTimer = null, morphTimer = null, morphFrame = 0, liveFrame = 0;

const soundSegmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
function soundClusters(text) {
  const raw = soundSegmenter
    ? [...soundSegmenter.segment(text)].map(x => x.segment)
    : Array.from(text).reduce((out, ch) => {
      if (/^\p{M}$/u.test(ch) && out.length) out[out.length - 1] += ch;
      else out.push(ch);
      return out;
    }, []);
  return raw.reduce((out, cluster) => {
    const first = Array.from(cluster)[0] || '';
    if (/^\p{Lm}$/u.test(first) && out.length) out[out.length - 1] += cluster;
    else out.push(cluster);
    return out;
  }, []);
}
function soundMatches(a, b) {
  const dp = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) {
    dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  }
  const pairs = [];
  let i = 0, j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { pairs.push([i++, j++]); }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}
function clearMorph() {
  if (morphTimer !== null) clearTimeout(morphTimer);
  if (morphFrame) cancelAnimationFrame(morphFrame);
  morphTimer = null;
  morphFrame = 0;
  $$('.why__sound--out', why).forEach(n => n.remove());
  playerNodes.forEach(n => {
    n.classList.remove('why__sound--new');
    n.style.transition = '';
    n.style.transform = '';
    n.style.opacity = '';
  });
}
function fitSoundLine(nodes) {
  let size = 32;
  whyForm.style.fontSize = size + 'px';
  const width = () => nodes.reduce((sum, n) => sum + n.getBoundingClientRect().width, 0);
  while (size > 12 && width() > whyForm.clientWidth) {
    size -= 1;
    whyForm.style.fontSize = size + 'px';
  }
}
function drawSound(form, animate) {
  clearMorph();
  const oldClusters = soundClusters(playerFormText);
  const nextClusters = soundClusters(form);
  const oldNodes = playerNodes.slice();
  const canMatch = animate && oldNodes.length === oldClusters.length && oldClusters.length > 0;
  const canMove = canMatch && !reduce;
  const pairs = canMatch ? soundMatches(oldClusters, nextClusters) : [];
  const byNext = new Map(pairs.map(([oldIndex, nextIndex]) => [nextIndex, oldIndex]));
  const kept = new Set(pairs.map(([oldIndex]) => oldIndex));
  const oldRects = new Map();
  if (canMove) pairs.forEach(([oldIndex]) => oldRects.set(oldIndex, oldNodes[oldIndex].getBoundingClientRect()));
  const formRect = whyForm.getBoundingClientRect();
  const nextNodes = nextClusters.map((cluster, index) => {
    const oldIndex = byNext.get(index);
    const n = oldIndex === undefined ? document.createElement('span') : oldNodes[oldIndex];
    n.className = 'why__sound' + (oldIndex === undefined && animate && playerFormText ? ' why__sound--new' : '');
    n.textContent = cluster;
    return n;
  });
  const leaving = [];
  if (canMove) oldNodes.forEach((n, index) => {
    if (kept.has(index)) return;
    const r = n.getBoundingClientRect();
    const ghost = document.createElement('span');
    ghost.className = 'why__sound why__sound--out';
    ghost.textContent = oldClusters[index];
    ghost.style.left = (r.left - formRect.left) + 'px';
    ghost.style.top = (r.top - formRect.top) + 'px';
    leaving.push(ghost);
  });
  whyForm.replaceChildren(...nextNodes, ...leaving);
  playerNodes = nextNodes;
  playerFormText = form;
  fitSoundLine(nextNodes);
  if (!canMove) return;
  const slides = [];
  pairs.forEach(([oldIndex, nextIndex]) => {
    const n = nextNodes[nextIndex], from = oldRects.get(oldIndex), to = n.getBoundingClientRect();
    const dx = from.left - to.left;
    if (Math.abs(dx) > .5) {
      n.style.transition = 'none';
      n.style.transform = 'translateX(' + dx + 'px)';
      slides.push(n);
    }
  });
  const enters = nextNodes.filter(n => n.classList.contains('why__sound--new'));
  enters.forEach(n => { n.style.transition = 'none'; n.style.opacity = '0'; });
  leaving.forEach(n => { n.style.transition = 'none'; n.style.opacity = '1'; });
  void whyForm.offsetWidth;
  morphFrame = requestAnimationFrame(() => {
    morphFrame = 0;
    slides.forEach(n => { n.style.transition = 'transform 300ms ease'; n.style.transform = ''; });
    enters.forEach(n => { n.style.transition = 'opacity 300ms ease'; n.style.opacity = '1'; });
    leaving.forEach(n => { n.style.transition = 'opacity 300ms ease'; n.style.opacity = '0'; });
  });
  morphTimer = setTimeout(clearMorph, 320);
}
function syncPlayer() {
  const last = playerPath.length - 1;
  whyPrev.disabled = playerStep <= 0;
  whyNext.disabled = playerStep >= last;
  whyPlay.disabled = last < 1;
  whyPlay.dataset.playing = String(playerPlaying);
  whyPlay.setAttribute('aria-pressed', String(playerPlaying));
  whyPlay.setAttribute('aria-label', playerPlaying
    ? hkT('Pause sound path', 'Ses yolağını duraklat')
    : playerStep >= last ? hkT('Play again', 'Yeniden oynat') : hkT('Play sound path', 'Ses yolağını oynat'));
  $$('.deriv__f[data-step]', why).forEach(n => {
    if (Number(n.dataset.step) === playerStep) n.setAttribute('aria-current', 'step');
    else n.removeAttribute('aria-current');
  });
}
function announcePlayer(form, change) {
  if (liveFrame) cancelAnimationFrame(liveFrame);
  whyLive.textContent = '';
  liveFrame = requestAnimationFrame(() => {
    liveFrame = 0;
    if (!why.hidden) whyLive.textContent = change ? form + ', ' + change : form;
  });
}
function showPlayerStep(index, announce, animate) {
  if (!playerPath.length) return;
  playerStep = clamp(index, 0, playerPath.length - 1);
  const [form, change] = playerPath[playerStep];
  drawSound(form, animate);
  whyChange.textContent = change || (playerStep === 0 ? hkT('Root', 'Kök') : '');
  syncPlayer();
  if (announce) announcePlayer(form, whyChange.textContent);
}
function stopPlayer() {
  if (playerTimer !== null) clearTimeout(playerTimer);
  playerTimer = null;
  playerPlaying = false;
  syncPlayer();
}
function schedulePlayerStep() {
  playerTimer = setTimeout(() => {
    playerTimer = null;
    if (!playerPlaying || why.hidden) { stopPlayer(); return; }
    if (playerStep >= playerPath.length - 1) { stopPlayer(); return; }
    showPlayerStep(playerStep + 1, false, true);
    if (playerStep >= playerPath.length - 1) stopPlayer();
    else schedulePlayerStep();
  }, 1100);
}
function togglePlayer() {
  if (playerPlaying) { stopPlayer(); return; }
  if (playerPath.length < 2) return;
  if (playerStep >= playerPath.length - 1) showPlayerStep(0, true, true);
  playerPlaying = true;
  syncPlayer();
  schedulePlayerStep();
}
whyPrev.addEventListener('click', () => { stopPlayer(); showPlayerStep(playerStep - 1, true, true); });
whyNext.addEventListener('click', () => { stopPlayer(); showPlayerStep(playerStep + 1, true, true); });
whyPlay.addEventListener('click', togglePlayer);

function openWhy(S, f, btn) {
  if (whyFrom === btn && !why.hidden) { closeWhy(); return; }
  closeWhy(true);
  why.dataset.fam = f.idx;
  $('.why__title', why).textContent = f.name;
  const ol = $('.deriv', why);
  ol.textContent = '';
  const hasPath = Array.isArray(f.path) && f.path.length > 0;
  playerPath = hasPath ? f.path.map(r => [String(r[0] || ''), String(r[1] || '')]) : [];
  playerStep = 0;
  playerNodes = [];
  playerFormText = '';
  playerPlaying = false;
  whyPlayer.hidden = !hasPath;
  whyLive.textContent = '';
  const row = (form, change, cls) => {
    const li = document.createElement('li');
    if (cls) li.className = cls;
    const step = hasPath ? Array.from(ol.children).length : null;
    const a = document.createElement(step === null ? 'span' : 'button');
    a.className = 'deriv__f'; a.lang = 'und-fonipa'; a.textContent = form;
    if (step !== null) {
      a.type = 'button';
      a.dataset.step = String(step);
      a.addEventListener('click', () => { stopPlayer(); showPlayerStep(step, true, true); });
    }
    li.appendChild(a);
    if (change) { const b = document.createElement('span'); b.className = 'deriv__c'; b.lang = 'und-fonipa'; b.textContent = change; li.appendChild(b); }
    ol.appendChild(li);
  };
  if (hasPath) f.path.forEach((r, i) => row(r[0], r[1], i ? '' : 'deriv__root'));
  else { row(S.groups[f.gi].recon, '', 'deriv__root'); row(hkT('No regular path', 'Düzenli yol yok'), '', 'deriv__none'); }
  if (hasPath) showPlayerStep(0, false, false);
  why.hidden = false;
  if (hasPath) fitSoundLine(playerNodes);
  const sheet = innerWidth < 640;
  why.classList.toggle('why--sheet', sheet);
  if (!sheet) {
    const r = btn.getBoundingClientRect();
    const w = why.offsetWidth, h = why.offsetHeight;
    let left = r.right + 12;
    if (left + w > innerWidth - 12) left = r.left - w - 12;
    if (left < 12) left = clamp(r.left - w / 2, 12, innerWidth - w - 12);
    why.style.left = left + 'px';
    why.style.top = clamp(r.top - 24, headerH() + 8, innerHeight - h - 12) + 'px';
  } else { why.style.left = ''; why.style.top = ''; }
  requestAnimationFrame(() => why.classList.add('open'));
  btn.setAttribute('aria-expanded', 'true');
  whyFrom = btn;
  whyY = scrollY;
  if (hasPath) announcePlayer(playerPath[0][0], whyChange.textContent);
  whyX.focus({ preventScroll: true });
}
function closeWhy(silent) {
  stopPlayer();
  clearMorph();
  if (liveFrame) cancelAnimationFrame(liveFrame);
  liveFrame = 0;
  if (why.hidden) return;
  const b = whyFrom, hadFocus = why.contains(document.activeElement);
  why.classList.remove('open');
  why.hidden = true;
  if (b) {
    b.setAttribute('aria-expanded', 'false');
    if (!silent && hadFocus) b.focus({ preventScroll: true });
  }
  whyFrom = null;
}
whyX.addEventListener('click', () => { const b = whyFrom; closeWhy(true); if (b) b.focus({ preventScroll: true }); });
document.addEventListener('keydown', e => {
  if (why.hidden) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    const b = whyFrom;
    closeWhy(true);
    if (b) b.focus({ preventScroll: true });
    return;
  }
  if (e.key === 'Tab') {
    const f = whyFocusables();
    if (!f.length) { e.preventDefault(); why.focus({ preventScroll: true }); return; }
    const first = f[0], last = f[f.length - 1];
    if (!why.contains(document.activeElement) || document.activeElement === why) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus({ preventScroll: true });
    } else if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus({ preventScroll: true });
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus({ preventScroll: true });
    }
  }
});
document.addEventListener('pointerdown', e => { if (!why.hidden && !why.contains(e.target) && !e.target.closest('.why-btn')) closeWhy(true); });
addEventListener('scroll', () => { if (!why.hidden && !why.classList.contains('why--sheet') && Math.abs(scrollY - whyY) > 60) closeWhy(true); }, { passive: true });

/* ---- 7. Sol ray: kaydırma izleme, başa ve sona git, tablo ---- */
const rail = $('.numrail');
const railLinks = rail ? $$('.numrail__link', rail) : [];
const tableLink = rail ? $('.numrail__table', rail) : null;
function setActive(id) {
  let found = false;
  const pad = railLinks.length ? railLinks[0].offsetHeight / 2 : 17;
  railLinks.forEach(a => {
    const on = a.getAttribute('href') === '#' + id;
    if (on) {
      found = true;
      a.setAttribute('aria-current', 'location');
      $('.numrail__list', rail).style.setProperty('--spy', Math.max(0, a.offsetTop + a.offsetHeight / 2 - pad) + 'px');
      if (rail.scrollWidth > rail.clientWidth + 2) rail.scrollTo({ left: a.offsetLeft - rail.clientWidth / 2 + a.offsetWidth / 2, behavior: reduce ? 'auto' : 'smooth' });
    } else a.removeAttribute('aria-current');
  });
  if (tableLink) { if (id === 'overview') tableLink.setAttribute('aria-current', 'location'); else tableLink.removeAttribute('aria-current'); }
  if (!found && rail) {
    const list = $('.numrail__list', rail);
    list.style.setProperty('--spy', id === 'end' ? Math.max(0, list.offsetHeight - pad * 2) + 'px' : '0px');
  }
}
if (rail && 'IntersectionObserver' in window) {
  const spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setActive(e.target.id); }), { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
  $$('[data-spy], .page-head, .overview, .endzone').forEach(el => spy.observe(el));
}
$$('[data-bottom]').forEach(b => b.addEventListener('click', () => {
  scrollTo({ top: document.documentElement.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
}));

/* ---- 7b. Dil bulucu: bir dili bütün ağaçlarda vurgula ---- */
let FIND = '';
const norm = x => x.toLocaleLowerCase(hkT('en', 'tr')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0131/g, 'i').trim();
const matches = lang => { const n = norm(lang); return FIND.length > 1 && (n === FIND || n.startsWith(FIND) || n.includes(' ' + FIND)); };
function applyFind(S) {
  if (!S.svg) return;
  const on = new Set();
  if (FIND) leavesOf(S).forEach(l => { if (matches(l.lang)) for (let c = l; c; c = c.parent) on.add(c); });
  S.found = [...on].filter(n => n.type === 'leaf').length;
  S.svg.classList.toggle('finding', !!FIND && S.found > 0);
  S.nodes.forEach(n => { n.g.classList.toggle('fpath', on.has(n)); if (n.type === 'leaf') n.g.classList.toggle('found', on.has(n)); });
  S.links.forEach(l => l.p.classList.toggle('fpath', on.has(l.to) && on.has(l.from)));
}
const finder = $('#finder'), fOut = $('.finder__n'), chip = $('.findchip');
let fIdx = -1;
const hitSecs = () => sections.filter(S => S.found > 0);
function setFind(q, jump) {
  FIND = norm(q || '');
  sections.forEach(applyFind);
  const hs = hitSecs();
  const label = (q || '').trim();
  if (finder && finder.value !== label && jump !== 'typing') finder.value = label;
  if (fOut) fOut.textContent = FIND.length > 1 ? (hs.length ? hkT(hs.length + (hs.length === 1 ? ' tree' : ' trees'), hs.length + ' ağaçta') : hkT('Not found', 'Bulunamadı')) : '';
  $$('.matrix tbody tr[data-lang]').forEach(tr => tr.classList.toggle('found', FIND.length > 1 && matches(tr.dataset.lang)));
  if (chip) {
    chip.hidden = !(FIND.length > 1 && hs.length);
    $('.findchip__t', chip).innerHTML = '';
    const b = document.createElement('b'); b.textContent = label;
    $('.findchip__t', chip).append(b, hkT(': ' + hs.length + (hs.length === 1 ? ' tree' : ' trees'), ': ' + hs.length + ' ağaçta'));
  }
  fIdx = -1;
  if (jump === true && hs.length) step(1);
}
function step(d) {
  const hs = hitSecs();
  if (!hs.length) return;
  const y = scrollY + headerH() + 20;
  if (fIdx < 0) fIdx = d > 0 ? Math.max(0, hs.findIndex(S => S.sec.offsetTop >= y - 40)) : hs.length - 1;
  else fIdx = (fIdx + d + hs.length) % hs.length;
  if (fIdx < 0) fIdx = 0;
  hs[fIdx].sec.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}
if (finder) {
  finder.closest('form').addEventListener('submit', e => { e.preventDefault(); setFind(finder.value, true); });
  finder.addEventListener('input', () => {
    setFind(finder.value, 'typing');
    const exact = $$('#finderLangs option').some(o => norm(o.value) === norm(finder.value));
    if (exact && hitSecs().length) step(1);
  });
  finder.addEventListener('keydown', e => { if (e.key === 'Escape') setFind(''); });
}
if (chip) {
  $('[data-find-next]', chip).addEventListener('click', () => step(1));
  $('[data-find-prev]', chip).addEventListener('click', () => step(-1));
  $('[data-find-clear]', chip).addEventListener('click', () => { setFind(''); if (finder) finder.focus({ preventScroll: true }); });
}

/* Karşılaştırma tablosu: sütun vurgusu, hücreden ağaca, dil adından bulucuya */
const mx = $('.matrix');
if (mx) {
  const colOn = i => $$('tr', mx).forEach(tr => { const c = tr.children[i]; $$('.col-on', tr).forEach(x => x !== c && x.classList.remove('col-on')); if (c && i > 0) c.classList.add('col-on'); });
  const goCell = td => {
    const tr = td.closest('tr');
    if (tr && tr.dataset.lang && !tr.classList.contains('proto')) setFind(tr.dataset.lang, false);
    const t = document.getElementById(td.dataset.go);
    if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };
  $$('td[data-go]', mx).forEach(td => {
    td.tabIndex = 0;
    const form = td.textContent.trim();
    if (form) td.setAttribute('aria-label', form + hkT(' – show in tree', ' – ağaçta göster'));
  });
  mx.addEventListener('pointerover', e => { const c = e.target.closest('td,th'); if (c && c.parentElement) colOn([...c.parentElement.children].indexOf(c)); });
  mx.addEventListener('pointerleave', () => $$('.col-on', mx).forEach(x => x.classList.remove('col-on')));
  mx.addEventListener('click', e => {
    const b = e.target.closest('[data-find]');
    if (b) { setFind(b.dataset.find, true); return; }
    const td = e.target.closest('td[data-go]');
    if (td) goCell(td);
  });
  mx.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const td = e.target.closest('td[data-go]');
    if (!td) return;
    e.preventDefault();
    goCell(td);
  });
}


/* ---- 8. Fare tekerleği: her dönüş bir sonraki bölüme geçer ----
   CSS yapışması az dönüşte (1–3 tık) sayfayı geri çekiyor, o yüzden kaydırmayı burada yönetiyoruz.
   Dokunmatik yüzeyde de bir hareket bir bölümdür. Ctrl+tekerlek ve kendi içinde kayan kutular tarayıcıda kalır. */
const pager = matchMedia('(min-width:860px) and (min-height:620px)');
let wheelAt = -1e4, moveAt = -1e4, lastDir = 0, peak = 0, turned = 0, goal = null;
function innerScroll(el, dir) {
  // Bölüm henüz yerine oturmadıysa (ör. kısa girişin altında görünen tablo) önce sayfa ilerler
  const sec = el.closest && el.closest('.snap, .cog');
  if (dir > 0 && sec && sec.getBoundingClientRect().top > (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || headerH()) + 8) return false;
  for (; el && el.nodeType === 1 && el !== document.body; el = el.parentElement) {
    if (el.scrollHeight <= el.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(el).overflowY)) continue;
    if (dir > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
  }
  return false;
}
function nextStop(dir) {
  const max = document.documentElement.scrollHeight - innerHeight;
  const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || headerH();
  const view = innerHeight - top;
  const y = goal === null ? scrollY : goal;
  const at = $$('.snap, .cog').map(el => Math.round(el.getBoundingClientRect().top + scrollY - top));
  at.push(max);
  const stops = at.map(v => Math.max(0, Math.min(max, v))).sort((a, b) => a - b);
  // Bölüm ekrandan uzunsa içini atlamadan, ekran ekran ilerle
  if (dir > 0) {
    const next = stops.find(v => v > y + 8);
    if (next === undefined) return null;
    return next - view > y + 40 ? Math.min(y + view * .85, next - view) : next;
  }
  const prev = stops.filter(v => v < y - 8).pop();
  if (prev === undefined) return null;
  return y - prev > view + 40 ? Math.max(y - view * .85, prev) : prev;
}
addEventListener('scrollend', () => { goal = null; });
addEventListener('wheel', e => {
  if (!pager.matches || e.defaultPrevented || e.ctrlKey || e.shiftKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  const dir = e.deltaY > 0 ? 1 : -1;
  if (e.target.closest('dialog, .why') || innerScroll(e.target, dir)) return;
  e.preventDefault();
  const now = performance.now(), gap = now - wheelAt, since = now - moveAt;
  const d = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
  wheelAt = now;
  if (gap > 150 || dir !== lastDir) peak = 0;
  if (gap > 600 || dir !== lastDir) turned = 0;
  lastDir = dir;
  peak = Math.max(peak, d);
  // Aynı dönüşün kalan tıkları ve sönen ataleti yeni bölüm saymaz
  if (since < 450 || (gap < 150 && (since < 1000 || d < peak * .6))) { turned = 0; return; }
  // Bazı fareler bir tıkı küçük adımlara böler: adımlar birikince geç
  turned += d;
  if (turned < 30) return;
  turned = 0;
  if (since > 1500) goal = null;
  const to = nextStop(dir);
  if (to === null) return;
  moveAt = now;
  goal = to;
  // CSS yapışması bu hareketi geri çekmesin
  document.documentElement.style.scrollSnapType = 'none';
  scrollTo({ top: to, behavior: reduce ? 'auto' : 'smooth' });
}, { passive: false });

/* ---- 9. Başlangıç ---- */
document.documentElement.classList.add('trees');
function renderAll(noPre) {
  closeWhy(true);
  sections.forEach(S => render(S, { noPre: noPre || S.animated }));
}
let revealIO = null;
function observeReveal() {
  if (!('IntersectionObserver' in window)) { sections.forEach(S => { S.animated = true; if (S.canvas) S.canvas.classList.remove('pre'); }); return; }
  if (revealIO) return;
  revealIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const S = sections.find(x => x.sec === e.target);
    if (S) animateIn(S);
    revealIO.unobserve(e.target);
  }), { threshold: .12 });
  sections.forEach(S => revealIO.observe(S.sec));
}
let lastW = innerWidth, lastH = innerHeight, rz = 0;
addEventListener('resize', () => {
  clearTimeout(rz);
  rz = setTimeout(() => {
    // Telefonda adres çubuğu yüksekliği değişince yeniden çizme
    if (innerWidth === lastW && (!desktop() || Math.abs(innerHeight - lastH) < 40)) return;
    lastW = innerWidth; lastH = innerHeight;
    renderAll(true);
  }, 160);
});

renderAll(false);
observeReveal();
const fontsReady = document.fonts && document.fonts.load
  ? Promise.all(['italic 600 22px "Noto Serif IPA"', '15px "Noto Serif IPA"', 'italic 15px "Noto Serif IPA"', '600 13px "IBM Plex Sans"', '12px "IBM Plex Sans"', 'italic 12px "IBM Plex Sans"'].map(f => document.fonts.load(f))).catch(() => {}).then(() => document.fonts.ready)
  : Promise.resolve();
fontsReady.then(() => {
  widths.clear();
  renderAll(false);
  if (location.hash.length > 1) { const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) t.scrollIntoView(); }
});
})();
