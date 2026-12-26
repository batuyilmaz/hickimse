/* hiç kimse — Sav JS v2: iki algoritma (köksüz + ortak kök varsayımı), 30 kavram, fişli satır ayrıntısı, toplu tutarlılık */
(() => {
'use strict';
const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
let D; try { D = JSON.parse($('#dtData').textContent); } catch (e) { return; }
const TR = document.documentElement.lang === 'tr', U = D.ui, T = D.items, CON = D.concepts;
const CAT_SLOTS = { all: [...Array(30).keys()], sayi: [0, 1, 2, 3, 4, 5], zamir: [6, 7, 8, 9, 10, 11, 12, 13], temel: [...Array(16).keys()].map(i => i + 14) };
const CAT_IDX = { all: 0, sayi: 1, zamir: 2, temel: 3 };
const ALGS = {
  koksuz: { ...D.algs.koksuz, R: null, Y: null, C: new Set(), bR: false, bY: false, hata: false },
  koklu: { ...D.algs.koklu, R: null, Y: null, C: new Set(), bR: false, bY: false, hata: false }
};

const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const kucuk = x => x.toLocaleLowerCase(TR ? 'tr' : 'en');
const num = v => { if (v === null || v === undefined || !Number.isFinite(v)) return '–'; const s = (v / 1000).toFixed(3); return TR ? s.replace('.', ',') : s; };
const renk = v => 'hsl(' + Math.round(120 - 190 * Math.max(0, Math.min(1, (v / 1000 - S.g0) / Math.max(.01, S.g1 - S.g0)))) + ' 88% 56%)';
const chipTint = v => 'hsl(' + Math.round(125 - 145 * Math.max(0, Math.min(1, (v / 1000 - .15) / .85))) + ' 70% 42%)';
const tur = w => T.map((o, i) => i).filter(i => T[i].t === w);
const ilk = () => ({ src: { dil: tur('dil'), aile: tur('aile') }, tgt: { dil: tur('dil').filter(i => T[i].f), aile: tur('aile').filter(i => T[i].f) } });

const S = {
  alg: 'koklu', sel: 'all', cat: 'all',
  ...ilk(), w: 'dil', lim: 100, h: 'F', col: true, g0: .2, g1: 1,
  run: [], open: null, chip: null, q: '', tab: 'dist', mode: 'tek',
  ilk: null, cift: [], tek: [], own: false, out: false, agg: true, proto: false, sira: null
};
let R = null, Y = null, CAP = new Set();

const isWordSel = () => S.sel.startsWith('w');
const selSlot = () => isWordSel() ? +S.sel.slice(1) : -1;
const selCat = () => {
  if (!isWordSel()) return S.sel;
  const i = selSlot();
  return i < 6 ? 'sayi' : i < 14 ? 'zamir' : 'temel';
};
const pair = (a, b) => R && R[Math.min(a, b) + '-' + Math.max(a, b)];
const slotScore = (p, idx) => p ? p[17 + idx] : null;
const catScore = (p, cat, ch = S.h) => {
  if (!p) return null;
  const off = ch === 'R' ? 4 : ch === 'A' ? 8 : ch === 'B' ? 12 : 0;
  return p[off + (CAT_IDX[cat] ?? 0)];
};
const tekpay = (d, Dcat) => (d === null || Dcat === null) ? d : Math.round(((3 - D.pay) * d + D.pay * Dcat) / 3);
const wordVal = (p, idx) => {
  if (!p) return null;
  if (idx === 12) {
    const a = slotScore(p, 12), b = slotScore(p, 13);
    if (a === null && b === null) return null;
    return a === null ? b : b === null ? a : Math.round((a + b) / 2);
  }
  return slotScore(p, idx);
};
const val = (a, b) => {
  const p = pair(a, b); if (!p) return null;
  if (!isWordSel()) return catScore(p, S.sel, S.h);
  const idx = selSlot(), wv = wordVal(p, idx);
  if (wv === null) return null;
  const dCat = catScore(p, selCat(), 'F');
  return tekpay(wv, dCat);
};

const members = o => T.filter(x => x.t === 'dil' && x.f === o.f && x.g === o.g && !x.p);
const alinti = (o, idx) => !!o.x && o.x.includes(idx);
const isCrossPair = (a, b) => CAP.has(Math.min(a, b) + '-' + Math.max(a, b));
const wordAt = (a, b, idx) => {
  const o = T[a]; if (!o.w) return null;
  const realIdx = (idx === 12 || idx === 13) && a > b && isCrossPair(a, b) ? 25 - idx : idx;
  return o.w[realIdx] || null;
};
const singleLabel = idx => idx === 12 ? U.kn_both : CON[idx];
const pairSlotLabel = (a, b, idx) => {
  if (idx !== 12 && idx !== 13) return CON[idx];
  const mA = T[a].m ? T[a].m[idx - 12] : idx - 12;
  const idxB = a > b && isCrossPair(a, b) ? 25 - idx : (a < b && isCrossPair(a, b) ? 25 - idx : idx);
  const mB = T[b].m ? T[b].m[idxB - 12] : idxB - 12;
  return mA === mB ? U.kn[mA] : U.kn[mA] + ' – ' + U.kn[mB];
};
const displayWord = (o, idx) => {
  if (!o.w) return '';
  if (idx === 12) {
    const a = o.w[12]?.[0], b = o.w[13]?.[0];
    return [...new Set([a, b].filter(Boolean))].join(', ') || '–';
  }
  return o.w[idx]?.[0] || '–';
};
const dot = o => '<i class="dt-dot"' + (o.f ? ' data-fam="' + o.f + '"' : '') + '></i>';
const satir = o => {
  if (o.t === 'aile') return o.a + ': ' + (o.f ? members(o).map(x => x.a).join(', ') : (o.o || ''));
  const slots = CAT_SLOTS[S.cat] || CAT_SLOTS.all;
  const preview = slots.slice(0, 8).map(i => {
    const w = o.w[i]?.[0]; if (!w) return '–';
    return alinti(o, i) ? '(' + w + ')' : w;
  }).join(', ');
  const cnt = o.w.filter(Boolean).length;
  return o.a + ' (' + cnt + '/30): ' + preview + (slots.length > 8 ? '…' : '');
};
const ilkler = (a, b) => [a || (b ? '(h)' : '∅'), b || (a ? '(h)' : '∅')].join(' ~ ');
const ceza = (z, ters, A) => {
  const li = (x, v) => '<li><span lang="und-fonipa">' + x + '</span> <b>' + num(v) + '</b></li>';
  return '<div class="dt-ce"><span class="dt-w__k">' + U.cost + '</span><ul>' +
    (z && z.length ? z.map(([s, t, v]) => li(esc(ters ? t : s) + ' ~ ' + esc(ters ? s : t), Math.max(0, v))).join('') : '<li>' + U.same + '</li>') +
    '<li class="dt-ce__k">' + U.sum + ' <b>' + num(A) + '</b></li></ul></div>';
};

// Compact expandable detail: 3 rows of color-coded chips (Numerals / Pronouns / Core) + 1 selected-word card
function detail(a, b) {
  if (T[a].t === 'aile') {
    const mA = T[a].f ? members(T[a]) : T.filter(x => x.t === 'dil' && x.g === T[a].g);
    const mB = T[b].f ? members(T[b]) : T.filter(x => x.t === 'dil' && x.g === T[b].g);
    const rows = mA.flatMap(x => mB.map(y => {
      const ix = T.indexOf(x), iy = T.indexOf(y);
      return [x, y, val(ix, iy)];
    })).filter(r => r[2] !== null).sort((x, y) => x[2] - y[2]);
    return '<div class="dt-d"><ol class="dt-lp">' + rows.map(([x, y, v]) => '<li><b>' + num(v) + '</b><span>' + esc(x.a) + ' – ' + esc(y.a) + '</span></li>').join('') + '</ol></div>';
  }
  const A = T[a], B = T[b], p = pair(a, b), key = Math.min(a, b) + '-' + Math.max(a, b), ters = a > b;
  const y = Y && Y[key];
  const avail = [];
  for (let i = 0; i < 30; i++) if (slotScore(p, i) !== null) avail.push(i);
  let active = S.chip;
  if (active === null || active === undefined || slotScore(p, active) === null) {
    const pref = isWordSel() ? selSlot() : (S.cat === 'zamir' ? 6 : S.cat === 'temel' ? 14 : 0);
    active = slotScore(p, pref) !== null ? pref : (avail[0] ?? 0);
    S.chip = active;
  }

  const rootCount = y ? y.filter(q => q && q[8] === 1).length : 0;
  const sumBar = '<div class="dt-dsum">' +
    '<span>' + U.counted + ' <b>' + p[16] + '/30</b></span>' +
    '<span>' + U.cat_sayi + ' <b>' + num(p[S.h === 'R' ? 5 : 1]) + '</b></span>' +
    '<span>' + U.cat_zamir + ' <b>' + num(p[S.h === 'R' ? 6 : 2]) + '</b></span>' +
    '<span>' + U.cat_temel + ' <b>' + num(p[S.h === 'R' ? 7 : 3]) + '</b></span>' +
    (S.h === 'F' && T[a].g !== T[b].g ? '<span>' + U.raw_all + ' <b>' + num(p[4 + (CAT_IDX[selCat()] ?? 0)]) + '</b></span>' : '') +
    (S.alg === 'koklu' && y ? '<span class="dt-dsum__r">' + U.via_root + ' <b>' + rootCount + '</b></span>' : '') +
    '</div>';

  const chipRow = (label, slots) => {
    const btns = slots.map(i => {
      const v = slotScore(p, i), q = y && y[i], has = v !== null;
      const on = i === active;
      const rootMark = q && q[8] === 1 ? '<i class="dt-chip__rt" title="' + esc(U.root_tag) + '">*</i>' : '';
      return '<button type="button" class="dt-chip' + (has ? '' : ' is-na') + '" data-chip="' + i + '" aria-pressed="' + on + '"' +
        (has && S.col ? ' data-ct="' + chipTint(v) + '"' : '') + '>' +
        '<span class="dt-chip__k">' + esc(CON[i]) + rootMark + '</span>' +
        '<span class="dt-chip__v">' + (has ? num(v) : '–') + '</span></button>';
    }).join('');
    return '<div class="dt-chipgrp"><span class="dt-chipgrp__l">' + label + '</span><div class="dt-chips">' + btns + '</div></div>';
  };

  let card = '';
  const vSel = slotScore(p, active), q = y && y[active];
  const wA = wordAt(a, b, active), wB = wordAt(b, a, active);
  const side = (o, w, ch, bos, al) => '<div class="dt-w"><span class="dt-w__k">' + esc(o.a) + '</span>' +
    '<span class="dt-w__f" lang="und-fonipa">' + esc(w ? w[0] : '–') + '</span>' +
    (w && w[1] ? ' <span class="rd">(' + esc(w[1]) + ')</span>' : '') +
    (al ? ' <span class="dt-w__s">' + U.loan + '</span>' : '') +
    (ch == null ? '' : '<span class="dt-w__c" lang="und-fonipa">' + (ch ? ch.split(', ').map(esc).join('<br>') : '<i lang="' + (TR ? 'tr' : 'en') + '">' + U.same + '</i>') + '</span>') +
    (bos ? '<span class="dt-w__c"><i>' + U.left + '</i> ' + esc(bos.split(' ').join(', ')) + '</span>' : '') + '</div>';

  if (vSel === null) {
    card = '<div class="dt-card"><div class="dt-r"><span class="dt-r__n">' + esc(CON[active]) + '</span>' +
      side(A, wA, null, '', alinti(A, active)) + side(B, wB, null, '', alinti(B, active)) +
      '<div class="dt-r__v"><span>' + U.notc + '</span></div></div></div>';
  } else if (!y) {
    card = '<div class="dt-card"><p class="dt-out__n">' + (ALGS[S.alg].hata ? U.fail : U.load) + '</p></div>';
  } else if (!q) {
    card = '<div class="dt-card"><p class="dt-out__n">' + U.no_trace + '</p></div>';
  } else {
    const isPro = active >= 6 && active <= 13;
    const fStr = isPro && A.i && B.i ? ilkler(A.i[active - 6], B.i[(active === 12 || active === 13) && isCrossPair(a, b) ? 19 - active : active - 6]) : '';
    const dCat = catScore(p, active < 6 ? 'sayi' : active < 14 ? 'zamir' : 'temel', 'F');
    const ancLbl = q[8] === 1 ? U.root_anc : U.anc;
    const pStr = (q[12] / 10).toFixed(1).replace(/\.0$/, '');
    card = '<div class="dt-card"><div class="dt-r is-on">' +
      '<span class="dt-r__n">' + esc(pairSlotLabel(a, b, active)) + '</span>' +
      side(A, wA, q[ters ? 2 : 1], q[ters ? 7 : 6], false) +
      '<div class="dt-anc' + (q[8] === 1 ? ' is-rt' : '') + '"><span class="dt-w__k">' + ancLbl + '</span><span class="dt-w__f" lang="und-fonipa">' + esc(q[0]) + '</span></div>' +
      side(B, wB, q[ters ? 1 : 2], q[ters ? 6 : 7], false) +
      '<div class="dt-r__v">' +
      '<span>' + U.A + ' <b>' + num(q[3]) + '</b></span>' +
      '<span>' + U.B + ' <b>' + num(q[4]) + '</b></span>' +
      '<span>' + U.wt + ' <b>' + (TR ? '%' + q[5] : q[5] + '%') + '</b></span>' +
      (fStr && q[13] ? '<span>' + U.first1 + ' <b><span lang="und-fonipa">' + esc(fStr) + '</span> ' + num(q[13][0]) + '</b></span>' : '') +
      '<span>' + U.raw + ' <b>' + num(q[11]) + '</b></span>' +
      '<span>' + U.rarity + ' <b>' + (TR ? '%' + pStr.replace('.', ',') : pStr + '%') + '</b></span>' +
      '<span>' + U.alone + ' <b>' + num(vSel) + '</b></span>' +
      '<span>' + U.seq + ' <b>' + num(tekpay(vSel, dCat)) + '</b></span>' +
      '</div>' + ceza(q[9], ters, q[3]) + '</div></div>';
  }
  return '<div class="dt-d dt-d--v2">' + sumBar +
    chipRow(U.cat_sayi, CAT_SLOTS.sayi) +
    chipRow(U.cat_zamir, CAT_SLOTS.zamir) +
    chipRow(U.cat_temel, CAT_SLOTS.temel) + card + '</div>';
}

const orta = v => { v = [...v].sort((x, y) => x - y); return (v[(v.length - 1) >> 1] + v[v.length >> 1]) / 2; };
const dolu = v => v.filter(x => x !== null && x !== undefined);
const kume = w => {
  const L = S.src[w].filter(i => S.out || T[i].f);
  if (!S.agg || w === 'aile') return L.map(i => ({ a: T[i].a, o: T[i], l: [i] }));
  const G = new Map();
  for (const i of L) { const g = T[i].g; G.has(g) ? G.get(g).push(i) : G.set(g, [i]); }
  return [...G].map(([a, l]) => { const k = l.filter(i => !T[i].p); return { a, o: T[l[0]], l: k.length ? k : l }; });
};
const kumeVal = (k, t, f) => { const v = dolu(k.l.filter(i => i !== t && pair(i, t)).map(i => f(i))); return v.length ? orta(v) : null; };

function karsi([a, b]) {
  const L = S.src[S.w].filter(x => x !== a && x !== b).map(x => [x, val(a, x), val(b, x)]).filter(x => x[1] !== null && x[2] !== null).map(x => [...x, Math.round(x[1] - x[2])]).sort((x, y) => x[3] - y[3]);
  const k = Math.floor(S.lim / 2) || 1;
  const yari = (ad, l) => l.length ? '<h3 class="dt-out__s">' + ad + '</h3><ol class="dt-list">' + l.map(([x, p, q, d]) => '<li><div class="dt-row"><span class="dt-row__v"' + (S.col ? ' data-r="hsl(' + Math.round(d < 0 ? 60 + Math.min(1, -d / 400) * 90 : 60 - Math.min(1, d / 400) * 110) + ' 88% 56%)"' : '') + '>' + (d < 0 ? '−' : d ? '+' : '') + num(Math.abs(d)) + '</span><span class="dt-row__a">' + dot(T[x]) + '<span>' + esc(T[x].a) + '</span></span><span class="dt-row__w">' + num(p) + ' − ' + num(q) + '</span></div></li>').join('') + '</ol>' : '';
  const tag = isWordSel() ? ', ' + singleLabel(selSlot()) : ', ' + U['cat_' + S.sel];
  return '<section class="dt-out"><h2 class="dt-out__h">' + U.diff + ' ' + esc(T[a].a) + ' − ' + esc(T[b].a) + tag + '</h2>' +
    (L.length ? yari(U.nearer + ' ' + esc(T[a].a), L.filter(x => x[3] < 0).slice(0, k)) + yari(U.nearer + ' ' + esc(T[b].a), L.filter(x => x[3] > 0).reverse().slice(0, k)) + yari(U.equal, L.filter(x => !x[3]).slice(0, k)) : '<p class="dt-out__n">' + U.nosrc + '</p>') + '</section>';
}

function tekli(t) {
  const K = kume('dil').filter(k => (S.own || k.o.g !== T[t].g) && k.l.some(i => i !== t)), pay = new Map();
  const slots = CAT_SLOTS[S.cat] || CAT_SLOTS.all;
  let say = 0;
  for (const idx of slots) {
    const l = K.map(k => [k, kumeVal(k, t, i => slotScore(pair(i, t), idx))]).filter(x => x[1] !== null);
    if (!l.length) continue;
    say++;
    const m = Math.min(...l.map(x => x[1])), e = l.filter(x => x[1] === m);
    for (const [k] of e) {
      const p = pay.get(k) || { v: 0, n: [] };
      p.v += 100 / e.length;
      p.n.push([idx, m]);
      pay.set(k, p);
    }
  }
  for (const p of pay.values()) p.v /= Math.max(1, say);
  const y = K.map(k => [k, kumeVal(k, t, i => catScore(pair(i, t), S.cat, S.h))]).filter(x => x[1] !== null).sort((a, b) => a[1] - b[1])[0];
  const L = [...pay].sort((a, b) => b[1].v - a[1].v || a[1].n[0][0] - b[1].n[0][0]);
  return '<section class="dt-out"><h2 class="dt-out__h">' + U.target + ' ' + esc(T[t].a) + '</h2><p class="dt-out__n">' +
    (y ? U.closest + ' (' + U['cat_' + S.cat] + '): ' + esc(y[0].a) + ' ' + num(y[1]) + '<br>' : '') +
    U.sources + ' ' + K.length + ' (' + say + ' ' + U.words + ')</p>' +
    (L.length ? '<ol class="dt-bars">' + L.map(([k, p]) => '<li><span class="dt-bars__v">' + (TR ? p.v.toFixed(1).replace('.', ',') : p.v.toFixed(1)) + '</span><span class="dt-bars__a">' + dot(k.o) + '<span>' + esc(k.a) + '</span></span><span class="dt-bars__n">' + p.n.map(([i, m]) => '<span><b>' + esc(CON[i]) + '</b> ' + num(m) + '</span>').join('') + '</span><i data-b="' + p.v.toFixed(2) + '"></i></li>').join('') + '</ol>' : '<p class="dt-out__n">' + U.nosrc + '</p>') + '</section>';
}

let TAB = null;
function coklu() {
  const K = kume(S.w), H = S.tgt[S.w].map(t => [t, K.map(k => kumeVal(k, t, i => catScore(pair(i, t), S.cat, S.h)))]);
  if (!K.length || !H.length) { TAB = null; return '<p class="dt-out__n">' + (H.length ? U.nosrc : U.notgt) + '</p>'; }
  if (S.sira && S.sira[0] < K.length) {
    const [c, y] = S.sira;
    H.sort((a, b) => c < 0 ? y * T[a[0]].a.localeCompare(T[b[0]].a, TR ? 'tr' : 'en') : (a[1][c] === null) - (b[1][c] === null) || (a[1][c] - b[1][c]) * y);
  }
  const ort = K.map((k, c) => { const v = H.map(h => h[1][c]).filter(x => x !== null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; });
  const gz = v => '<td' + (v === null ? '>–' : (S.col ? ' data-r="' + renk(v) + '"' : '') + '>' + num(v)) + '</td>';
  const ok = c => S.sira && S.sira[0] === c ? (S.sira[1] > 0 ? 'ascending' : 'descending') : 'none';
  TAB = [[U.targetc, ...K.map(k => k.a)], ...H.map(([t, v]) => [T[t].a, ...v]), [U.avg, ...ort]];
  return '<table class="dt-mt"><thead><tr><th scope="col" aria-sort="' + ok(-1) + '"><button type="button" data-sira="-1">' + U.targetc + '</button></th>' +
    K.map((k, c) => '<th scope="col" aria-sort="' + ok(c) + '"><button type="button" data-sira="' + c + '"><span>' + esc(k.a) + '</span></button></th>').join('') +
    '</tr></thead><tbody>' + H.map(([t, v]) => '<tr><th scope="row">' + dot(T[t]) + esc(T[t].a) + '</th>' + v.map(gz).join('') + '</tr>').join('') +
    '</tbody><tfoot><tr><th scope="row">' + U.avg + '</th>' + ort.map(gz).join('') + '</tr></tfoot></table>';
}

const famIdxByG = g => T.findIndex(o => o.t === 'aile' && o.g === g);
const grupla = (a, L) => {
  const G = new Map();
  for (const x of L) { const g = T[x[0]].g; G.has(g) ? G.get(g).push(x) : G.set(g, [x]); }
  const fa = famIdxByG(T[a].g), catIdx = CAT_IDX[selCat()] ?? 0;
  return [...G].map(([g, l]) => {
    const k = l.filter(x => !T[x[0]].p), s = k.length ? k : l;
    const fg = famIdxByG(g);
    let m;
    if (!isWordSel() && fa >= 0 && fg >= 0 && fa !== fg) {
      const fp = pair(fa, fg);
      m = fp && fp[catIdx] !== null ? fp[catIdx] : (s[(s.length - 1) >> 1][1] + s[s.length >> 1][1]) / 2;
    } else {
      m = (s[(s.length - 1) >> 1][1] + s[s.length >> 1][1]) / 2;
    }
    return { l, m };
  }).sort((x, y) => x.m - y.m).flatMap(({ l }) => l);
};

function table(a) {
  const o = T[a], isW = isWordSel(), idx = selSlot();
  const L = S.src[S.w].filter(b => b !== a && (S.proto || !T[b].p)).map(b => [b, val(a, b)]).filter(x => x[1] !== null)
    .sort((x, y) => x[1] - y[1] || (catScore(pair(a, x[0]), selCat(), 'R') ?? 9999) - (catScore(pair(a, y[0]), selCat(), 'R') ?? 9999));
  const H = S.h === 'F' && S.w === 'dil' ? grupla(a, L) : L, son = H.slice(0, S.lim);
  const headTag = isW ? '<span lang="und-fonipa"> ' + esc(singleLabel(idx)) + (o.t === 'dil' ? ': ' + esc(displayWord(o, idx)) : '') + '</span>' : '<span> (' + esc(U['cat_' + S.sel]) + ')</span>';
  return '<section class="dt-out"><h2 class="dt-out__h">' + U.to + ' ' + esc(o.a) + headTag + '</h2>' +
    (son.length ? '<ol class="dt-list">' + son.map(([b, v]) => {
      const x = T[b], ac = S.open === a + '-' + b;
      const rightCol = isW && x.t === 'dil' ? displayWord(x, idx) : (x.t === 'dil' && S.h !== 'F' ? x.g : (x.t === 'dil' ? pair(a, b)[16] + '/30' : ''));
      const protoMark = x.p ? ' <i class="dt-proto">' + U.proto_tag + '</i>' : '';
      return '<li><button type="button" class="dt-row" data-p="' + a + '-' + b + '" aria-expanded="' + ac + '">' +
        '<span class="dt-row__v"' + (S.col ? ' data-r="' + renk(v) + '"' : '') + '>' + num(v) + '</span>' +
        '<span class="dt-row__a">' + dot(x) + '<span>' + esc(x.a) + protoMark + (H !== L ? '<span class="sr-only">, ' + esc(x.g) + '</span>' : '') + '</span></span>' +
        '<span class="dt-row__w"' + (isW && x.t === 'dil' ? ' lang="und-fonipa"' : '') + '>' + esc(rightCol) + '</span></button>' +
        (ac ? detail(a, b) : '') + '</li>';
    }).join('') + '</ol>' : '<p class="dt-out__n">' + (isW && alinti(o, idx) ? U.loant : U.nosrc) + '</p>') + '</section>';
}

const eslesen = () => {
  const im = x => x.replace(kucuk(U.outk), '\x01').replace(kucuk(U.in), '\x02');
  const q = im(kucuk(S.q.trim())).split(/\s+\?\s+/).map(k => k.split(/\s+/).filter(Boolean));
  return tur(S.w).filter(i => {
    const s = kucuk(satir(T[i]) + ' ' + T[i].g) + (T[i].f ? ' \x02' : ' \x01');
    return q.some(k => k.every(x => x[0] === '!' && x[1] ? !s.includes(x.slice(1)) : s.includes(x)));
  });
};
const satirlar = (l, yer) => l.map(i => '<li>' + dot(T[i]) + '<span lang="und-fonipa">' + esc(satir(T[i])) + '</span>' + (yer ? '<button type="button" data-x="' + i + '" aria-label="' + esc(U.del + ': ' + T[i].a) + '">×</button>' : '') + '</li>').join('');

function draw() {
  $$('[data-opt="w"]').forEach(b => { b.textContent = U.list + ': ' + U[S.w]; });
  $('[data-opt="mode"]').textContent = U.mode + ': ' + U['m_' + S.mode];
  for (const [k, ad] of [['col', U.col], ['own', U.ownf], ['out', U.outk], ['agg', U.agg], ['proto', U.proto]]) $$('[data-opt="' + k + '"]').forEach(b => { b.textContent = ad + ': ' + (S[k] ? U.yes : U.no); });
  $$('[data-alg]').forEach(b => b.setAttribute('aria-pressed', b.dataset.alg === S.alg));
  const note = $('#dtAlgNote'); if (note) note.hidden = S.alg !== 'koklu';
  const cSel = $('#dtConcept'); if (cSel) cSel.value = S.sel;
  $$('[data-catsel]').forEach(el => { el.value = S.cat; });
  $('#dt-p-cok [data-opt="agg"]').hidden = S.w === 'aile';
  $$('[data-h]').forEach(b => b.setAttribute('aria-pressed', b.dataset.h === S.h));
  const visTgt = S.tgt[S.w].filter(i => S.proto || !T[i].p);
  $('#dtTargets').innerHTML = visTgt.map(i => '<button type="button" data-t="' + i + '" aria-pressed="' + (S.mode === 'fark' ? S.ilk === i : S.run[0] === i) + '">' + dot(T[i]) + '<span>' + esc(T[i].a) + '</span></button>').join('') || '<p class="dt-out__n">' + U.notgt + '</p>';
  $('[data-act="all"]').disabled = S.mode === 'fark' && S.ilk === null;
  $('#dtTek').innerHTML = S.tgt.dil.filter(i => S.proto || !T[i].p).map(i => '<button type="button" data-tk="' + i + '" aria-pressed="' + (S.tek[0] === i) + '">' + dot(T[i]) + '<span>' + esc(T[i].a) + '</span></button>').join('') || '<p class="dt-out__n">' + U.notgt + '</p>';
  const e = eslesen(); $('#dtFound').innerHTML = satirlar(e); $('#dtCount').textContent = e.length;
  $('#dtGroups').innerHTML = [U.in, U.outk, ...new Set(tur(S.w).map(i => T[i].g))].map(g => '<button type="button" data-g="' + esc(g) + '" aria-pressed="' + (S.q === g) + '">' + esc(g) + '</button>').join('');
  for (const y of ['src', 'tgt']) { $('#dt-' + y + '-l').innerHTML = satirlar(S[y][S.w], y) || '<li>' + U.empty + '</li>'; $('#dt-' + y + '-c').textContent = S[y][S.w].length; }
  cikti();
}

const boya = c => {
  $$('[data-r]', c).forEach(x => { x.style.backgroundColor = x.dataset.r; x.classList.add('is-col'); });
  $$('[data-ct]', c).forEach(x => { x.style.setProperty('--ct', x.dataset.ct); });
  $$('[data-b]', c).forEach(x => x.style.setProperty('--b', x.dataset.b + '%'));
};

function cikti() {
  const bos = x => '<p class="dt-out__n">' + x + '</p>', yaz = (id, h) => { const c = $(id); c.innerHTML = h; boya(c); };
  if (!R) { for (const x of ['#dtOut', '#dtTekOut', '#dtCokOut']) $(x).innerHTML = bos(ALGS[S.alg].hata ? U.fail : U.load); return; }
  if (S.tab === 'dist') yaz('#dtOut', S.mode === 'fark' ? (S.ilk === null ? '' : bos(U.second.replace('%', esc(T[S.ilk].a)))) + S.cift.map(karsi).join('') || bos(U.first) : S.run.map(table).join('') || bos(U.pick));
  if (S.tab === 'tek') yaz('#dtTekOut', S.tek.map(tekli).join('') || bos(U.pick));
  if (S.tab === 'cok') yaz('#dtCokOut', coklu());
}

function adres() {
  const q = new URLSearchParams();
  if (S.alg !== 'koklu') q.set('alg', S.alg);
  if (S.sel !== 'all') q.set('sel', S.sel);
  if (S.tab !== 'dist') q.set('t', S.tab);
  const d = S.tab === 'tek' ? S.tek[0] : S.run[0];
  if (d !== undefined && S.tab !== 'cok') q.set('d', T[d].k);
  if (S.w !== 'dil') q.set('w', S.w);
  try { history.replaceState(null, '', (String(q) ? '?' + q : location.pathname) + location.hash); } catch (e) { /* yerel dosya */ }
}
const set = x => { Object.assign(S, x); adres(); draw(); };
const sekme = (t, odak) => { S.tab = t; $$('[role="tab"]').forEach(b => { const a = b.dataset.tab === t; b.setAttribute('aria-selected', a); b.tabIndex = a ? 0 : -1; $('#dt-p-' + b.dataset.tab).hidden = !a; if (a && odak) b.focus(); }); cikti(); };
const varsay = w => S.tgt[w][0] === undefined ? [] : [S.tgt[w].find(i => T[i].k === (w === 'dil' ? 'Old Turkic' : 'fam:Turkic')) ?? S.tgt[w][0]];

$('.dt-tabs').addEventListener('click', e => { const b = e.target.closest('[role="tab"]'); if (b) { sekme(b.dataset.tab); adres(); } });
$('.dt-tabs').addEventListener('keydown', e => { const y = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!y) return; const l = $$('[role="tab"]'), i = l.indexOf(document.activeElement); e.preventDefault(); sekme(l[(i + y + l.length) % l.length].dataset.tab, true); adres(); });
const git = (dugme, cik, in_) => { const y = $(dugme); if (y) y.focus({ preventScroll: true }); if (in_ && matchMedia('(max-width:640px)').matches) { const p = $(cik).closest('.dt-p'); p.scrollTop += $(cik).getBoundingClientRect().top - p.getBoundingClientRect().top - 8; } };

const al = (alg, url, k) => {
  const G = ALGS[alg]; if (G[k] || G['b' + k]) return;
  G['b' + k] = true;
  fetch(url).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(j => {
    const o = document.activeElement?.dataset?.p || document.activeElement?.dataset?.chip;
    if (k === 'R') { G.R = j.r; G.C = new Set(j.C || []); } else G.Y = j;
    if (S.alg !== alg) return;
    ({ R, Y, C: CAP } = G); cikti(); formul();
    const y = o && ($('[data-p="' + o + '"]') || $('[data-chip="' + o + '"]'));
    if (y) y.focus({ preventScroll: true });
  }).catch(() => {
    G['b' + k] = false; if (k === 'R') G.hata = true;
    if (S.alg === alg) k === 'R' ? cikti() : formul(true);
  });
};
const yolAl = () => al(S.alg, ALGS[S.alg].yol, 'Y');

function setAlg(alg, acilis) {
  if (!ALGS[alg]) return;
  S.alg = alg;
  const G = ALGS[alg]; G.hata = false;
  ({ R, Y, C: CAP } = G);
  if (!acilis) adres();
  draw();
  al(alg, G.src, 'R');
  if (S.open) yolAl();
  formul();
}

$('.dt-alt').addEventListener('click', e => {
  const alg = e.target.closest('[data-alg]')?.dataset.alg;
  if (!alg || alg === S.alg) return;
  const h = $$('main h2').filter(x => x.getBoundingClientRect().top < innerHeight / 2 && !x.closest('.dt-app')).pop(), y = h?.getBoundingClientRect().top;
  setAlg(alg);
  if (h) scrollBy({ top: h.getBoundingClientRect().top - y, behavior: 'instant' });
});

$('#dtConcept')?.addEventListener('change', e => {
  const v = e.target.value;
  S.sel = v; S.cat = isWordSel() ? selCat() : v;
  S.chip = isWordSel() ? selSlot() : null;
  adres(); draw();
});
$$('[data-catsel]').forEach(el => el.addEventListener('change', e => {
  S.cat = e.target.value;
  if (!isWordSel()) S.sel = S.cat;
  adres(); draw();
}));

$('.dt-app').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.alg) { if (d.alg !== S.alg) setAlg(d.alg); }
  else if (d.opt === 'w') { const w = S.w === 'dil' ? 'aile' : 'dil'; set({ w, run: varsay(w), open: null, chip: null, q: '', ilk: null, cift: [], sira: null }); $('#dtFilter').value = ''; }
  else if (d.opt === 'mode') set({ mode: S.mode === 'tek' ? 'fark' : 'tek', ilk: null, open: null, chip: null });
  else if (d.opt) set({ [d.opt]: !S[d.opt], ...(d.opt === 'agg' || d.opt === 'out' ? { sira: null } : {}) });
  else if (d.h) set({ h: d.h });
  else if (d.t) {
    const t = +d.t;
    if (S.mode === 'tek') set({ run: [t, ...S.run.filter(x => x !== t)], open: null, chip: null });
    else if (S.ilk === null) set({ ilk: t });
    else if (S.ilk === t) set({ ilk: null });
    else set({ cift: [[S.ilk, t], ...S.cift.filter(c => c[0] !== S.ilk || c[1] !== t)], ilk: null });
    git('[data-t="' + t + '"]', '#dtOut', S.mode === 'tek' || S.ilk === null);
  }
  else if (d.tk) { const t = +d.tk; set({ tek: [t, ...S.tek.filter(x => x !== t)] }); git('[data-tk="' + t + '"]', '#dtTekOut', true); }
  else if (d.act === 'all') { if (S.mode === 'tek') set({ run: [...S.tgt[S.w]], open: null, chip: null }); else if (S.ilk !== null) set({ cift: S.tgt[S.w].filter(x => x !== S.ilk).map(x => [S.ilk, x]), ilk: null }); }
  else if (d.act === 'clear') set({ run: [], cift: [], ilk: null, open: null, chip: null });
  else if (d.act === 'tekall') set({ tek: [...S.tgt.dil] });
  else if (d.act === 'tekclear') set({ tek: [] });
  else if (d.sira) { const c = +d.sira; S.sira = [c, S.sira && S.sira[0] === c ? -S.sira[1] : 1]; cikti(); $('[data-sira="' + c + '"]').focus({ preventScroll: true }); }
  else if (d.act === 'unsort') { S.sira = null; cikti(); }
  else if (d.copy) {
    if (!TAB) return;
    const a = d.copy === 'csv' ? ',' : '\t', m = TAB.map(l => l.map(x => typeof x === 'number' ? (x / 1000).toFixed(3) : x === null ? '' : a === ',' && /[",]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x).join(a)).join('\n');
    const say = $('#dtCopy');
    Promise.resolve().then(() => navigator.clipboard.writeText(m)).then(() => { say.textContent = U.copied; }, () => { say.textContent = U.nocopy; });
  }
  else if (d.act === 'x') { $('#dtFilter').value = ''; set({ q: '' }); }
  else if (d.g) { const q = S.q === d.g ? '' : d.g; $('#dtFilter').value = q; set({ q }); const y = $$('[data-g]').find(x => x.dataset.g === d.g); if (y) y.focus({ preventScroll: true }); }
  else if (d.add) { S[d.add][S.w] = tur(S.w).filter(i => S[d.add][S.w].includes(i) || eslesen().includes(i)); S.sira = null; draw(); $('#dtSay').textContent = U.added; }
  else if (d.empty) { S[d.empty][S.w] = []; S.sira = null; if (d.empty === 'tgt') Object.assign(S, { run: [], cift: [], ilk: null }, S.w === 'dil' ? { tek: [] } : {}); draw(); }
  else if (d.reset) {
    S[d.reset][S.w] = ilk()[d.reset][S.w]; S.sira = null;
    if (d.reset === 'tgt') {
      const v = i => S.tgt[T[i].t].includes(i);
      S.run = S.run.filter(v); S.tek = S.tek.filter(v); S.cift = S.cift.filter(c => c.every(v));
      if (S.ilk !== null && !v(S.ilk)) S.ilk = null;
    }
    draw();
  }
  else if (d.x) {
    const y = b.closest('[data-y]').dataset.y, i = +d.x, sr = S[y][S.w].indexOf(i);
    S[y][S.w] = S[y][S.w].filter(j => j !== i);
    if (y === 'tgt') { S.run = S.run.filter(j => j !== i); S.tek = S.tek.filter(j => j !== i); S.cift = S.cift.filter(c => !c.includes(i)); if (S.ilk === i) S.ilk = null; }
    S.sira = null; draw();
    const l = $$('#dt-' + y + '-l [data-x]'), z = l[Math.min(sr, l.length - 1)]; if (z) z.focus({ preventScroll: true });
  }
  else if (d.chip !== undefined) {
    S.chip = +d.chip; cikti();
    const y = $('[data-chip="' + S.chip + '"]'); if (y) y.focus({ preventScroll: true });
    if (!Y) yolAl();
  }
  else if (d.p) {
    const opening = S.open !== d.p;
    S.open = opening ? d.p : null;
    S.chip = isWordSel() ? selSlot() : null;
    cikti();
    const y = $('[data-p="' + d.p + '"]'); if (y) y.focus({ preventScroll: true });
    if (S.open) yolAl();
  }
});

$('#dtFilter').addEventListener('input', e => { S.q = e.target.value; draw(); });
$$('[data-num]').forEach(x => {
  const k = x.dataset.num, goster = () => { x.value = k === 'lim' ? S.lim : TR ? String(S[k]).replace('.', ',') : S[k]; };
  goster();
  x.addEventListener('change', () => {
    const v = parseFloat(x.value.replace(',', '.')), y = k === 'lim' ? Math.max(1, Math.round(v)) : Math.max(0, v);
    if (isFinite(y)) S[k] = y; goster(); cikti();
  });
});

// Formula section: exact 5-step live v2 numbers & visual scales (zero NaN, zero TypeError across both algorithms & all 30 words!)
const fA = $('#fmA'), fB = $('#fmB'), fW = $('#fmWord');
const onda = (v, k) => { const s = v.toFixed(k); return TR ? s.replace('.', ',') : s; };
const yuz = v => { const s = onda(v, 1).replace(/[.,]0$/, ''); return TR ? '%' + s : s + '%'; };
let fn = 2, fy = [fA?.value, fB?.value];

function formul(hata) {
  if (!fA || !fB || !fW) return;
  const tagEl = $('#fmAlgTag');
  if (tagEl) tagEl.textContent = S.alg === 'koklu' ? U.alg_koklu : U.alg_koksuz;
  if (!R) return;
  const a = T.findIndex(o => o.k === fA.value), b = T.findIndex(o => o.k === fB.value);
  if (a < 0 || b < 0 || a === b) return;
  const k = Math.min(a, b) + '-' + Math.max(a, b);
  const y = (Y && Y[k]) || (ALGS[S.alg].ex && ALGS[S.alg].ex[k]);
  const koy = (id, h) => { const el = $('[data-fm="' + id + '"]'); if (el) el.innerHTML = h; };
  if (!y) { if (hata) koy('w', '<span class="fm-f">' + U.fail + '</span>'); else yolAl(); return; }

  for (const opt of fW.options) opt.disabled = !y[+opt.value];
  if (!y[fn]) {
    const firstOk = y.findIndex(Boolean);
    if (firstOk < 0) return;
    fn = firstOk;
  }
  fW.value = String(fn);

  const p = R[k], q = y[fn], ters = a > b, isPro = fn >= 6 && fn <= 13;
  const cat = fn < 6 ? 'sayi' : fn < 14 ? 'zamir' : 'temel';
  const catSlots = CAT_SLOTS[cat], fullN = catSlots.length;
  const xA = q[3], xB = q[4], gPct = q[5];
  const xVal = Math.round(xA + (gPct / 100) * (xB - xA));
  const rawD = q[11], pPerm = q[12], rVal = slotScore(p, fn);
  const catVals = catSlots.map(i => slotScore(p, i)).filter(v => v !== null);
  const kCat = catVals.length, uCat = kCat ? Math.round(catVals.reduce((s, v) => s + v, 0) / kCat) : 1000;
  const dCat = catScore(p, cat, 'R') ?? uCat;
  const tVal = tekpay(rVal, dCat);
  const fScaled = isPro && q[13] ? Math.max(0, Math.round((q[13][1] + 1) * rawD - q[13][1] * xVal)) : 0;

  const stepZ = $('#fmStepZ'); if (stepZ) stepZ.hidden = !isPro || !q[13];

  const son = Math.max(1150, 1.05 * Math.max(xA, xB, xVal, rawD, rVal, dCat, isPro ? fScaled : 0, ...catVals));
  const yer = v => (Math.max(0, v) / son * 100).toFixed(2) + '%';
  const ar = (i, j) => 'left:' + yer(Math.min(i, j)) + ';width:' + yer(Math.abs(i - j));
  const satirFm = (ad, v, o = {}) => '<li' + (o.r ? ' class="is-r"' : o.on ? ' class="is-on"' : '') + '><span class="fm-k">' + ad + '</span><span class="fm-c"><i class="fm-1" style="left:' + yer(1000) + '"></i>' + (o.uc ? '<i class="fm-y" style="' + ar(...o.uc) + '"></i>' : '') + (o.bas === undefined ? '<i class="fm-o" style="left:' + yer(v) + '"></i>' : '<i class="fm-b" style="' + ar(o.bas, o.bas + v) + '"></i>') + '</span><b>' + num(v) + '</b></li>';
  const ciz = (id, l) => koy(id, '<ol class="fm-g">' + l.join('') + '</ol><p class="fm-e" aria-hidden="true"><span>0</span><span style="left:' + yer(1000) + '">1</span></p>');
  const vi = x => '<i class="fm-i">' + x + '</i>', ipa = x => '<span lang="und-fonipa">' + esc(x || '–') + '</span>';

  const wA = wordAt(a, b, fn), wB = wordAt(b, a, fn);
  const ancTitle = q[8] === 1 ? U.root_anc : U.anc;
  koy('w', '<span class="fm-f"><small>' + esc(T[a].a) + '</small>' + ipa(wA?.[0]) + '</span>' +
    '<span class="fm-f fm-f--a"><small>' + ancTitle + '</small>' + ipa(q[0]) + '</span>' +
    '<span class="fm-f"><small>' + esc(T[b].a) + '</small>' + ipa(wB?.[0]) + '</span>');

  let top = 0; const L = [];
  for (const [s, t, c] of (q[9] || [])) {
    const cv = Math.max(0, c); if (!cv) continue;
    L.push(satirFm(ipa((ters ? t : s) + ' ~ ' + (ters ? s : t)), cv, { bas: top }));
    top += cv;
  }
  ciz('c', [...L, satirFm(vi('A'), xA, { r: 1 }), satirFm(vi('B'), xB, { r: 1 })]);
  ciz('x', [satirFm(vi('A'), xA), satirFm(vi('B'), xB), satirFm(vi('x'), xVal, { r: 1, uc: [xA, xB] })]);
  if (isPro && q[13]) {
    const fStr = ilkler(T[a].i?.[fn - 6], T[b].i?.[(fn === 12 || fn === 13) && isCrossPair(a, b) ? 19 - fn : fn - 6]);
    ciz('z', [satirFm(vi('x'), xVal), satirFm(vi('f') + ' ' + ipa(fStr), fScaled), satirFm(vi('z'), rawD, { r: 1, uc: [xVal, fScaled] })]);
  }
  ciz('r', [satirFm(vi('d'), rawD), satirFm('1', 1000), satirFm(vi('r'), rVal, { r: 1, uc: [rawD, rVal] })]);
  const slotLines = catSlots.filter(i => slotScore(p, i) !== null).map(i =>
    satirFm('<b>' + esc(CON[i]) + '</b> ' + ipa(wordAt(a, b, i)?.[0]) + ', ' + ipa(wordAt(b, a, i)?.[0]), slotScore(p, i), { on: i === fn })
  );
  ciz('D', [...slotLines, satirFm(vi('u'), uCat), satirFm(vi('D'), dCat, { r: 1, uc: [uCat, dCat] })]);

  const fvs = {
    A: num(xA), B: num(xB), g: yuz(gPct), d: num(rawD), p: yuz(pPerm / 10), r: num(rVal),
    u: num(uCat), k: String(kCat), N: String(fullN), D: num(dCat), T: num(tVal),
    ...(isPro && q[13] ? { f: num(fScaled), h: onda(q[13][1], 1).replace(/[.,]0$/, '') } : {})
  };
  for (const [k2, val2] of Object.entries(fvs)) {
    const el = $('[data-fv="' + k2 + '"]');
    if (el) el.textContent = '= ' + val2;
  }
}

if (fA && fB) {
  for (const f of [fA, fB]) f.addEventListener('change', () => {
    if (fA.value === fB.value) (f === fA ? fB : fA).value = fy[f === fA ? 0 : 1];
    if (fA.value !== fB.value) fy = [fA.value, fB.value];
    formul();
  });
}
fW?.addEventListener('change', () => { fn = +fW.value; formul(); });

// Init from URL parameters
{
  const q = new URLSearchParams(location.search);
  const alg = q.get('alg'); if (alg === 'koksuz' || alg === 'koklu') S.alg = alg;
  const sel = q.get('sel');
  if (sel && (CAT_IDX[sel] !== undefined || /^w([0-9]|1[0-2]|1[4-9]|2[0-9])$/.test(sel))) {
    S.sel = sel; S.cat = selCat();
  }
  if (q.get('w') === 'aile') S.w = 'aile';
  const dKey = q.get('d'), i = dKey ? T.findIndex(o => o.k === dKey) : -1;
  if (i >= 0) S.w = T[i].t;
  S.run = i >= 0 ? [i] : varsay(S.w);
  S.tek = i >= 0 && T[i].t === 'dil' ? [i] : varsay('dil');
  const t = q.get('t'); if (t && $('[data-tab="' + CSS.escape(t) + '"]')) sekme(t);
}
setAlg(S.alg, true);
})();
