/* hiç kimse — Sav JS, uzaklık aracı: kaynak, hedef ve uzaklık. Uzaklıklar önceden hesaplanır. */
(() => {
'use strict';
const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
let D; try { D = JSON.parse($('#dtData').textContent); } catch (e) { return; }
const TR = document.documentElement.lang === 'tr', T = D.items, U = D.ui, N6 = [2, 3, 4, 5, 6, 7];
const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), kucuk = x => x.toLocaleLowerCase(TR ? 'tr' : 'en');
const num = v => { const s = (v / 1000).toFixed(3); return TR ? s.replace('.', ',') : s; };
const renk = v => 'hsl(' + Math.round(120 - 190 * Math.max(0, Math.min(1, (v / 1000 - S.g0) / Math.max(.01, S.g1 - S.g0)))) + ' 88% 56%)'; // yeşil yakın, sarı, kırmızı, pembe uzak
const tur = w => T.map((o, i) => i).filter(i => T[i].t === w), ilk = () => ({ src: { dil: tur('dil'), aile: tur('aile') }, tgt: { dil: tur('dil').filter(i => T[i].f), aile: tur('aile').filter(i => T[i].f) } });
const S = { ...ilk(), w: 'dil', n: 0, lim: 100, h: 'F', col: true, g0: .2, g1: 1, run: [], open: null, q: '', tab: 'dist', mode: 'tek', ilk: null, cift: [], tek: [], own: false, out: false, agg: true, sira: null }; let R = null, Y = null, yIste = false;

const pair = (a, b) => R[Math.min(a, b) + '-' + Math.max(a, b)], tekil = (p, n) => p[(S.h === 'A' ? 5 : S.h === 'B' ? 11 : -1) + n], dizi = p => S.h === 'F' ? p[0] : N6.reduce((t, n) => t + tekil(p, n), 0) / 6, tekpay = (d, D7) => ((3 - D.pay) * d + D.pay * D7) / 3, ikisi = (p, n) => tekpay(tekil(p, n), dizi(p)); // düz ortalama; p[0]'da aile payı da var (ALGORITMA.md 8t)
// S.h: F üç algoritma birlikte, aile aile · A ünsüz · B ünlü + ünsüz
const val = (a, b) => { const p = pair(a, b); return S.n ? ikisi(p, S.n) : dizi(p); };
const members = o => T.filter(x => x.t === 'dil' && x.f === o.f && x.g === o.g && !x.p), word = (o, n) => o.w[n - 2][0]; // sayı yalnız dillerde vardır, ailede yok
const dot = o => '<i class="dt-dot"' + (o.f ? ' data-fam="' + o.f + '"' : '') + '></i>';
const satir = o => o.t === 'aile' ? o.a + ': ' + (o.f ? members(o).map(x => x.a).join(', ') : o.o) : o.a + ', ' + o.w.map(x => x[0]).join(', ');

// harf harf ceza: ya eşleşen ünsüzler (t ~ d) ya da sitedeki kökten beri her değişim
const ceza = (z, ters, A, B, u, n) => { const li = (x, v) => '<li><span lang="und-fonipa">' + x + '</span> <b>' + num(v) + '</b></li>', yol = (o, l, v) => '<li class="dt-ce__k">' + esc(o.a) + '</li>' + l.map(([x, c]) => li(esc(x), c)).join('') + (v ? '<li><span>' + U.own + '</span> <b>' + num(v) + '</b></li>' : '');
  return '<div class="dt-ce"><span class="dt-w__k">' + U.cost + '</span><ul>' + (typeof z[2] === 'number' ? (ters ? yol(A, z[1], z[3]) + yol(B, z[0], z[2]) : yol(A, z[0], z[2]) + yol(B, z[1], z[3])) : z.map(([s, t, v]) => s === '∅' && t === '∅' ? '<li><span>' + U.lost + '</span> <b>' + num(v) + '</b></li>' : li(esc(ters ? t : s) + ' ~ ' + esc(ters ? s : t), Math.max(0, v))).join('')) + '<li class="dt-ce__k">' + U.sum + ' ' + num(Math.max(0, Math.round(1000 - (1000 - u) * (n + 1) / n))) + ', ' + U.withlen + ' ' + num(u) + '</li></ul></div>'; }; // u: ünsüz uzaklığı, n: kısa kelimenin harf sayısı (8q)
function detail(a, b) {
  if (T[a].t === 'aile') return '<div class="dt-d"><ol class="dt-lp">' + members(T[a]).flatMap(x => members(T[b]).map(y => [x, y, dizi(pair(T.indexOf(x), T.indexOf(y)))])).sort((x, y) => x[2] - y[2]).map(([x, y, v]) => '<li><b>' + num(v) + '</b><span>' + esc(x.a) + ' – ' + esc(y.a) + '</span></li>').join('') + '</ol></div>'; // aile: dilleri ikişer ikişer
  const A = T[a], B = T[b], p = pair(a, b), ters = a > b, y = Y && Y[Math.min(a, b) + '-' + Math.max(a, b)];
  const side = (o, n, ch, bos) => '<div class="dt-w"><span class="dt-w__k">' + esc(o.a) + '</span><span class="dt-w__f" lang="und-fonipa">' + esc(word(o, n)) + '</span>' + (o.w[n - 2][1] ? ' <span class="rd">(' + esc(o.w[n - 2][1]) + ')</span>' : '') + (ch == null ? '' : '<span class="dt-w__c" lang="und-fonipa">' + (ch ? ch.split(', ').map(esc).join('<br>') : '<i lang="' + (TR ? 'tr' : 'en') + '">' + U.same + '</i>') + '</span>') + (bos ? '<span class="dt-w__c"><i>' + U.left + '</i> ' + esc(bos.split(' ').join(', ')) + '</span>' : '') + '</div>';
  return '<div class="dt-d">' + N6.map(n => { const q = y ? y[n - 2] : null;
    return '<div class="dt-r' + (n === S.n ? ' is-on' : '') + '"><span class="dt-r__n">' + n + '</span>' + side(A, n, q ? q[ters ? 2 : 1] : null, q && q[ters ? 7 : 6]) + (q ? '<div class="dt-anc"><span class="dt-w__k">' + [U.anc, U.root, U.stage, U.erk][q[8]] + '</span><span class="dt-w__f" lang="und-fonipa">' + esc(q[0]) + '</span></div>' : '') + side(B, n, q ? q[ters ? 1 : 2] : null, q && q[ters ? 6 : 7]) + '<div class="dt-r__v">' + (q ? '<span>' + U.A + ' <b>' + num(q[3]) + '</b></span><span>' + U.B + ' <b>' + num(q[4]) + '</b></span><span>' + U.wt + ' <b>' + (TR ? '%' + q[5] : q[5] + '%') + '</b></span><span>' + U.len + ' <b>' + q[10] + ' ' + U.let + ', ' + (TR ? '%' : '') + Math.round(100 * q[10] / (q[10] + 1)) + (TR ? '' : '%') + '</b></span>' : '') + '<span>' + U.alone + ' <b>' + num(tekil(p, n)) + '</b></span><span>' + U.seq + ' <b>' + num(ikisi(p, n)) + '</b></span></div>' + (q ? ceza(q[9], ters, A, B, q[3], q[10]) : '') + '</div>'; }).join('') + '</div>';
}
const orta = v => { v = [...v].sort((x, y) => x - y); return (v[(v.length - 1) >> 1] + v[v.length >> 1]) / 2; };
// kaynak kümeleri: "Birleştir" açıkken diller ailelerine toplanır; ailede ön diller ortancaya girmez
const kume = w => { const L = S.src[w].filter(i => S.out || T[i].f); if (!S.agg || w === 'aile') return L.map(i => ({ a: T[i].a, o: T[i], l: [i] })); const G = new Map(); for (const i of L) { const g = T[i].g; G.has(g) ? G.get(g).push(i) : G.set(g, [i]); } return [...G].map(([a, l]) => { const k = l.filter(i => !T[i].p); return { a, o: T[l[0]], l: k.length ? k : l }; }); };
const kumeVal = (k, t, f) => { const v = k.l.filter(i => i !== t && pair(i, t)).map(i => f(i)); return v.length ? orta(v) : null; };
// iki hedef: her kaynak hangisine daha yakın (A − B)
function karsi([a, b]) {
  const L = S.src[S.w].filter(x => x !== a && x !== b).map(x => [x, val(a, x), val(b, x)]).map(x => [...x, Math.round(x[1] - x[2])]).sort((x, y) => x[3] - y[3]), k = Math.floor(S.lim / 2) || 1;
  const yari = (ad, l) => l.length ? '<h3 class="dt-out__s">' + ad + '</h3><ol class="dt-list">' + l.map(([x, p, q, d]) => '<li><div class="dt-row"><span class="dt-row__v"' + (S.col ? ' data-r="hsl(' + Math.round(d < 0 ? 60 + Math.min(1, -d / 400) * 90 : 60 - Math.min(1, d / 400) * 110) + ' 88% 56%)"' : '') + '>' + (d < 0 ? '−' : d ? '+' : '') + num(Math.abs(d)) + '</span><span class="dt-row__a">' + dot(T[x]) + '<span>' + esc(T[x].a) + '</span></span><span class="dt-row__w">' + num(p) + ' − ' + num(q) + '</span></div></li>').join('') + '</ol>' : '';
  return '<section class="dt-out"><h2 class="dt-out__h">' + U.diff + ' ' + esc(T[a].a) + ' − ' + esc(T[b].a) + (S.n ? ', ' + S.n : '') + '</h2>' + (L.length ? yari(U.nearer + ' ' + esc(T[a].a), L.filter(x => x[3] < 0).slice(0, k)) + yari(U.nearer + ' ' + esc(T[b].a), L.filter(x => x[3] > 0).reverse().slice(0, k)) + yari(U.equal, L.filter(x => !x[3]).slice(0, k)) : '<p class="dt-out__n">' + U.nosrc + '</p>') + '</section>';
}
// Tek: altı sayının her birinde en yakın kaynak sayılır; karışım oranı değildir. Eşitlikte pay bölünür
function tekli(t) {
  const K = kume('dil').filter(k => (S.own || k.o.g !== T[t].g) && k.l.some(i => i !== t)), pay = new Map();
  for (const n of N6) { const l = K.map(k => [k, kumeVal(k, t, i => tekil(pair(i, t), n))]).filter(x => x[1] !== null); if (!l.length) continue; const m = Math.min(...l.map(x => x[1])), e = l.filter(x => x[1] === m); for (const [k] of e) { const p = pay.get(k) || { v: 0, n: [] }; p.v += 100 / 6 / e.length; p.n.push([n, m]); pay.set(k, p); } }
  const y = K.map(k => [k, kumeVal(k, t, i => dizi(pair(i, t)))]).filter(x => x[1] !== null).sort((a, b) => a[1] - b[1])[0], L = [...pay].sort((a, b) => b[1].v - a[1].v || a[1].n[0][0] - b[1].n[0][0]);
  return '<section class="dt-out"><h2 class="dt-out__h">' + U.target + ' ' + esc(T[t].a) + '</h2><p class="dt-out__n">' + (y ? U.near27 + ' ' + esc(y[0].a) + ' ' + num(y[1]) + '<br>' : '') + U.sources + ' ' + K.length + '</p>' + (L.length ? '<ol class="dt-bars">' + L.map(([k, p]) => '<li><span class="dt-bars__v">' + (TR ? p.v.toFixed(1).replace('.', ',') : p.v.toFixed(1)) + '</span><span class="dt-bars__a">' + dot(k.o) + '<span>' + esc(k.a) + '</span></span><span class="dt-bars__n">' + p.n.map(([n, m]) => '<span><b>' + n + '</b> ' + num(m) + '</span>').join('') + '</span><i data-b="' + p.v.toFixed(2) + '"></i></li>').join('') + '</ol>' : '<p class="dt-out__n">' + U.nosrc + '</p>') + '</section>';
}
// Çoklu: hedefler satırda, kaynaklar sütunda
let TAB = null;
function coklu() {
  const K = kume(S.w), H = S.tgt[S.w].map(t => [t, K.map(k => kumeVal(k, t, i => dizi(pair(i, t))))]); if (!K.length || !H.length) { TAB = null; return '<p class="dt-out__n">' + (H.length ? U.nosrc : U.notgt) + '</p>'; }
  if (S.sira && S.sira[0] < K.length) { const [c, y] = S.sira; H.sort((a, b) => c < 0 ? y * T[a[0]].a.localeCompare(T[b[0]].a, TR ? 'tr' : 'en') : (a[1][c] === null) - (b[1][c] === null) || (a[1][c] - b[1][c]) * y); }
  const ort = K.map((k, c) => { const v = H.map(h => h[1][c]).filter(x => x !== null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }), gz = v => '<td' + (v === null ? '>–' : (S.col ? ' data-r="' + renk(v) + '"' : '') + '>' + num(v)) + '</td>', ok = c => S.sira && S.sira[0] === c ? (S.sira[1] > 0 ? 'ascending' : 'descending') : 'none';
  TAB = [[U.targetc, ...K.map(k => k.a)], ...H.map(([t, v]) => [T[t].a, ...v]), [U.avg, ...ort]];
  return '<table class="dt-mt"><thead><tr><th scope="col" aria-sort="' + ok(-1) + '"><button type="button" data-sira="-1">' + U.targetc + '</button></th>' + K.map((k, c) => '<th scope="col" aria-sort="' + ok(c) + '"><button type="button" data-sira="' + c + '"><span>' + esc(k.a) + '</span></button></th>').join('') + '</tr></thead><tbody>' + H.map(([t, v]) => '<tr><th scope="row">' + dot(T[t]) + esc(T[t].a) + '</th>' + v.map(gz).join('') + '</tr>').join('') + '</tbody><tfoot><tr><th scope="row">' + U.avg + '</th>' + ort.map(gz).join('') + '</tr></tfoot></table>';
}
// dil listesi aile aile gider: bütün aileler tek sırada, üyelerinin ortanca uzaklığına göre (tek aykırı dil aileyi kaydırmasın); hedefin kendi ailesine öncelik verilmez, 2–7'de zaten 32/32 en üstte çıkar; kurulmuş ön diller (p) ortancaya girmez
const grupla = L => { const G = new Map(); for (const x of L) { const g = T[x[0]].g; G.has(g) ? G.get(g).push(x) : G.set(g, [x]); }
  return [...G].map(([, l]) => { const k = l.filter(x => !T[x[0]].p), s = k.length ? k : l; return { l, m: (s[(s.length - 1) >> 1][1] + s[s.length >> 1][1]) / 2 }; }).sort((x, y) => x.m - y.m).flatMap(({ l }) => l); }; // aile başlığı yazılmaz (kullanıcı): aileyi yalnız renkli nokta gösterir, adı ekran okuyucuya gizli
function table(a) {
  const o = T[a], L = S.src[S.w].filter(b => b !== a).map(b => [b, val(a, b)]).sort((x, y) => x[1] - y[1] || dizi(pair(a, x[0])) - dizi(pair(a, y[0]))), H = S.h === 'F' && S.w === 'dil' ? grupla(L) : L, son = H.slice(0, S.lim);
  return '<section class="dt-out"><h2 class="dt-out__h">' + U.to + ' ' + esc(o.a) + (S.n ? '<span lang="und-fonipa"> ' + S.n + ': ' + esc(word(o, S.n)) + '</span>' : '') + '</h2>' + (o.k === 'Armenian' ? '<p class="dt-out__n">' + U.arm + '</p>' : '') + (son.length ? '<ol class="dt-list">' + son.map(([b, v]) => { const x = T[b], ac = S.open === a + '-' + b;
    return '<li><button type="button" class="dt-row" data-p="' + a + '-' + b + '" aria-expanded="' + ac + '"><span class="dt-row__v"' + (S.col ? ' data-r="' + renk(v) + '"' : '') + '>' + num(v) + '</span><span class="dt-row__a">' + dot(x) + '<span>' + esc(x.a) + (H !== L ? '<span class="sr-only">, ' + esc(x.g) + '</span>' : '') + '</span></span><span class="dt-row__w"' + (S.n ? ' lang="und-fonipa"' : '') + '>' + esc(S.n ? word(x, S.n) : x.t === 'dil' && S.h !== 'F' ? x.g : '') + '</span></button>' + (ac ? detail(a, b) : '') + '</li>'; }).join('') + '</ol>' : '<p class="dt-out__n">' + U.nosrc + '</p>') + '</section>';
}
// süzgeç: boşluk ve, " ? " ya da, "!" değil
const eslesen = () => { const im = x => x.replace(kucuk(U.outk), '\x01').replace(kucuk(U.in), '\x02'), q = im(kucuk(S.q.trim())).split(/\s+\?\s+/).map(k => k.split(/\s+/).filter(Boolean)); return tur(S.w).filter(i => { const s = kucuk(satir(T[i]) + ' ' + T[i].g) + (T[i].f ? ' \x02' : ' \x01'); return q.some(k => k.every(x => x[0] === '!' && x[1] ? !s.includes(x.slice(1)) : s.includes(x))); }); };
const satirlar = (l, yer) => l.map(i => '<li>' + dot(T[i]) + '<span lang="und-fonipa">' + esc(satir(T[i])) + '</span>' + (yer ? '<button type="button" data-x="' + i + '" aria-label="' + esc(U.del + ': ' + T[i].a) + '">×</button>' : '') + '</li>').join('');
function draw() {
  $$('[data-opt="w"]').forEach(b => { b.textContent = U.list + ': ' + U[S.w]; }); $('[data-opt="mode"]').textContent = U.mode + ': ' + U['m_' + S.mode]; for (const [k, ad] of [['col', U.col], ['own', U.ownf], ['out', U.outk], ['agg', U.agg]]) $$('[data-opt="' + k + '"]').forEach(b => { b.textContent = ad + ': ' + (S[k] ? U.yes : U.no); });
  $('.dt-nums').hidden = S.w === 'aile'; $('#dt-p-cok [data-opt="agg"]').hidden = S.w === 'aile'; $$('[data-h]').forEach(b => b.setAttribute('aria-pressed', b.dataset.h === S.h)); $$('[data-n]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === S.n));
  $('#dtTargets').innerHTML = S.tgt[S.w].map(i => '<button type="button" data-t="' + i + '" aria-pressed="' + (S.mode === 'fark' ? S.ilk === i : S.run[0] === i) + '">' + dot(T[i]) + '<span>' + esc(T[i].a) + '</span></button>').join('') || '<p class="dt-out__n">' + U.notgt + '</p>';
  $('[data-act="all"]').disabled = S.mode === 'fark' && S.ilk === null; // fark kipinde önce ilk hedef seçilir
  $('#dtTek').innerHTML = S.tgt.dil.map(i => '<button type="button" data-tk="' + i + '" aria-pressed="' + (S.tek[0] === i) + '">' + dot(T[i]) + '<span>' + esc(T[i].a) + '</span></button>').join('') || '<p class="dt-out__n">' + U.notgt + '</p>';
  const e = eslesen(); $('#dtFound').innerHTML = satirlar(e); $('#dtCount').textContent = e.length; $('#dtGroups').innerHTML = [U.in, U.outk, ...new Set(tur(S.w).map(i => T[i].g))].map(g => '<button type="button" data-g="' + esc(g) + '" aria-pressed="' + (S.q === g) + '">' + esc(g) + '</button>').join('');
  for (const y of ['src', 'tgt']) { $('#dt-' + y + '-l').innerHTML = satirlar(S[y][S.w], y) || '<li>' + U.empty + '</li>'; $('#dt-' + y + '-c').textContent = S[y][S.w].length; }
  cikti();
}
const boya = c => { $$('[data-r]', c).forEach(x => { x.style.backgroundColor = x.dataset.r; x.classList.add('is-col'); }); $$('[data-b]', c).forEach(x => x.style.setProperty('--b', x.dataset.b + '%')); };
function cikti() {
  if (!R) return; const bos = x => '<p class="dt-out__n">' + x + '</p>', yaz = (id, h) => { const c = $(id); c.innerHTML = h; boya(c); };
  if (S.tab === 'dist') yaz('#dtOut', S.mode === 'fark' ? (S.ilk === null ? '' : bos(U.second.replace('%', esc(T[S.ilk].a)))) + S.cift.map(karsi).join('') || bos(U.first) : S.run.map(table).join('') || bos(U.pick));
  if (S.tab === 'tek') yaz('#dtTekOut', S.tek.map(tekli).join('') || bos(U.pick));
  if (S.tab === 'cok') yaz('#dtCokOut', coklu());
}
function adres() { const q = new URLSearchParams(); if (S.tab !== 'dist') q.set('t', S.tab); const d = S.tab === 'tek' ? S.tek[0] : S.run[0]; if (d !== undefined && S.tab !== 'cok') q.set('d', T[d].k); if (S.n && S.tab === 'dist') q.set('n', S.n); if (S.w !== 'dil') q.set('w', S.w); try { history.replaceState(null, '', (String(q) ? '?' + q : location.pathname) + location.hash); } catch (e) { /* yerel dosya */ } }
const set = x => { Object.assign(S, x); adres(); draw(); };
const sekme = (t, odak) => { S.tab = t; $$('[role="tab"]').forEach(b => { const a = b.dataset.tab === t; b.setAttribute('aria-selected', a); b.tabIndex = a ? 0 : -1; $('#dt-p-' + b.dataset.tab).hidden = !a; if (a && odak) b.focus(); }); cikti(); };
const varsay = w => S.tgt[w][0] === undefined ? [] : [S.tgt[w].find(i => T[i].k === (w === 'dil' ? 'Old Turkic' : 'fam:Turkic')) ?? S.tgt[w][0]];

$('.dt-tabs').addEventListener('click', e => { const b = e.target.closest('[role="tab"]'); if (b) { sekme(b.dataset.tab); adres(); } });
$('.dt-tabs').addEventListener('keydown', e => { const y = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!y) return; const l = $$('[role="tab"]'), i = l.indexOf(document.activeElement); e.preventDefault(); sekme(l[(i + y + l.length) % l.length].dataset.tab, true); adres(); });
const git = (dugme, cik, in_) => { const y = $(dugme); if (y) y.focus({ preventScroll: true }); if (in_ && matchMedia('(max-width:640px)').matches) { const p = $(cik).closest('.dt-p'); p.scrollTop += $(cik).getBoundingClientRect().top - p.getBoundingClientRect().top - 8; } };
const yolAl = () => { if (Y || yIste) return; yIste = true; fetch(D.yol).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(j => { const o = document.activeElement?.dataset?.p; Y = j; cikti(); formul(); const y = o && $('[data-p="' + o + '"]'); if (y) y.focus({ preventScroll: true }); }).catch(() => { yIste = false; formul(true); }); };
$('.dt-app').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.opt === 'w') { const w = S.w === 'dil' ? 'aile' : 'dil'; set({ w, n: w === 'aile' ? 0 : S.n, run: varsay(w), open: null, q: '', ilk: null, cift: [], sira: null }); $('#dtFilter').value = ''; }
  else if (d.opt === 'mode') set({ mode: S.mode === 'tek' ? 'fark' : 'tek', ilk: null, open: null }); else if (d.opt) set({ [d.opt]: !S[d.opt], ...(d.opt === 'agg' || d.opt === 'out' ? { sira: null } : {}) }); else if (d.h) set({ h: d.h });
  else if (d.n) set({ n: +d.n }); else if (d.t) { const t = +d.t; if (S.mode === 'tek') set({ run: [t, ...S.run.filter(x => x !== t)], open: null }); else if (S.ilk === null) set({ ilk: t }); else if (S.ilk === t) set({ ilk: null }); else set({ cift: [[S.ilk, t], ...S.cift.filter(c => c[0] !== S.ilk || c[1] !== t)], ilk: null }); git('[data-t="' + t + '"]', '#dtOut', S.mode === 'tek' || S.ilk === null); }
  else if (d.tk) { const t = +d.tk; set({ tek: [t, ...S.tek.filter(x => x !== t)] }); git('[data-tk="' + t + '"]', '#dtTekOut', true); }
  else if (d.act === 'all') { if (S.mode === 'tek') set({ run: [...S.tgt[S.w]], open: null }); else if (S.ilk !== null) set({ cift: S.tgt[S.w].filter(x => x !== S.ilk).map(x => [S.ilk, x]), ilk: null }); }
  else if (d.act === 'clear') set({ run: [], cift: [], ilk: null, open: null }); else if (d.act === 'tekall') set({ tek: [...S.tgt.dil] }); else if (d.act === 'tekclear') set({ tek: [] });
  else if (d.sira) { const c = +d.sira; S.sira = [c, S.sira && S.sira[0] === c ? -S.sira[1] : 1]; cikti(); $('[data-sira="' + c + '"]').focus({ preventScroll: true }); } else if (d.act === 'unsort') { S.sira = null; cikti(); }
  else if (d.copy) { if (!TAB) return; const a = d.copy === 'csv' ? ',' : '\t', m = TAB.map(l => l.map(x => typeof x === 'number' ? (x / 1000).toFixed(3) : x === null ? '' : a === ',' && /[",]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x).join(a)).join('\n'), say = $('#dtCopy'); Promise.resolve().then(() => navigator.clipboard.writeText(m)).then(() => { say.textContent = U.copied; }, () => { say.textContent = U.nocopy; }); }
  else if (d.act === 'x') { $('#dtFilter').value = ''; set({ q: '' }); } else if (d.g) { const q = S.q === d.g ? '' : d.g; $('#dtFilter').value = q; set({ q }); const y = $$('[data-g]').find(x => x.dataset.g === d.g); if (y) y.focus({ preventScroll: true }); }
  else if (d.add) { S[d.add][S.w] = tur(S.w).filter(i => S[d.add][S.w].includes(i) || eslesen().includes(i)); S.sira = null; draw(); $('#dtSay').textContent = U.added; }
  else if (d.empty) { S[d.empty][S.w] = []; S.sira = null; if (d.empty === 'tgt') Object.assign(S, { run: [], cift: [], ilk: null }, S.w === 'dil' ? { tek: [] } : {}); draw(); } else if (d.reset) { S[d.reset][S.w] = ilk()[d.reset][S.w]; S.sira = null; if (d.reset === 'tgt') { const v = i => S.tgt[T[i].t].includes(i); S.run = S.run.filter(v); S.tek = S.tek.filter(v); S.cift = S.cift.filter(c => c.every(v)); if (S.ilk !== null && !v(S.ilk)) S.ilk = null; } draw(); }
  else if (d.x) { const y = b.closest('[data-y]').dataset.y, i = +d.x, sr = S[y][S.w].indexOf(i); S[y][S.w] = S[y][S.w].filter(j => j !== i); if (y === 'tgt') { S.run = S.run.filter(j => j !== i); S.tek = S.tek.filter(j => j !== i); S.cift = S.cift.filter(c => !c.includes(i)); if (S.ilk === i) S.ilk = null; } S.sira = null; draw(); const l = $$('#dt-' + y + '-l [data-x]'), z = l[Math.min(sr, l.length - 1)]; if (z) z.focus({ preventScroll: true }); }
  else if (d.p) { S.open = S.open === d.p ? null : d.p; cikti(); const y = $('[data-p="' + d.p + '"]'); if (y) y.focus({ preventScroll: true });
    if (S.open) yolAl(); }
});
$('#dtFilter').addEventListener('input', e => { S.q = e.target.value; draw(); });
$$('[data-num]').forEach(x => { const k = x.dataset.num, goster = () => { x.value = k === 'lim' ? S.lim : TR ? String(S[k]).replace('.', ',') : S[k]; }; goster(); x.addEventListener('change', () => { const v = parseFloat(x.value.replace(',', '.')), y = k === 'lim' ? Math.max(1, Math.round(v)) : Math.max(0, v); if (isFinite(y)) S[k] = y; goster(); cikti(); }); });

// Formül bölümü: örneğin sayıları ve cetvelleri. Yeni hesap yapılmaz, değerler verideki sonuçlardır; uzunluk düzeltmesinden önceki değer geri çevrilir (d = x + (1 − x)/(n + 1)).
const fA = $('#fmA'), fB = $('#fmB'), onda = (v, k) => { const s = v.toFixed(k); return TR ? s.replace('.', ',') : s; }, yuz = v => { const s = onda(v, 1).replace(/[.,]0$/, ''); return TR ? '%' + s : s + '%'; }; let fn = 4, fy = [fA.value, fB.value];
function formul(hata) {
  const a = T.findIndex(o => o.k === fA.value), b = T.findIndex(o => o.k === fB.value), k = Math.min(a, b) + '-' + Math.max(a, b), y = (Y || D.ex)[k], koy = (id, h) => { $('[data-fm="' + id + '"]').innerHTML = h; };
  if (!R) return; if (!y) { if (hata) koy('w', '<span class="fm-f">' + U.fail + '</span>'); else yolAl(); return; }
  const p = R[k], q = y[fn - 2], ters = a > b, n = q[10], ham = v => Math.max(0, 1000 - (1000 - v) * (n + 1) / n), bir = N6.map(i => p[i - 1]), d = bir[fn - 2], u = bir.reduce((x, v) => x + v, 0) / 6, [w, F, s, t2] = y[6], xA = ham(q[3]), xB = ham(q[4]), x = ham(d);
  const son = Math.max(1150, 1.04 * Math.max(xA, xB, x, F, ...bir)), yer = v => (v / son * 100).toFixed(2) + '%', ar = (i, j) => 'left:' + yer(Math.min(i, j)) + ';width:' + yer(Math.abs(i - j));
  const satir = (ad, v, o = {}) => '<li' + (o.r ? ' class="is-r"' : o.on ? ' class="is-on"' : '') + '><span class="fm-k">' + ad + '</span><span class="fm-c"><i class="fm-1" style="left:' + yer(1000) + '"></i>' + (o.uc ? '<i class="fm-y" style="' + ar(...o.uc) + '"></i>' : '') + (o.bas === undefined ? '<i class="fm-o" style="left:' + yer(v) + '"></i>' : '<i class="fm-b" style="' + ar(o.bas, o.bas + v) + '"></i>') + '</span><b>' + num(v) + '</b></li>';
  const ciz = (id, l) => koy(id, '<ol class="fm-g">' + l.join('') + '</ol><p class="fm-e" aria-hidden="true"><span>0</span><span style="left:' + yer(1000) + '">1</span></p>');
  const v = x => '<i class="fm-i">' + x + '</i>', ipa = x => '<span lang="und-fonipa">' + esc(x) + '</span>', soz = (o, i) => ipa(word(o, i));
  koy('w', '<span class="fm-f"><small>' + esc(T[a].a) + '</small>' + soz(T[a], fn) + '</span><span class="fm-f fm-f--a"><small>' + [U.anc, U.root, U.stage, U.erk][q[8]] + '</small>' + ipa(q[0]) + '</span><span class="fm-f"><small>' + esc(T[b].a) + '</small>' + soz(T[b], fn) + '</span>');
  let top = 0; const L = [], z = q[9], ekle = (ad, c) => { c = Math.max(0, c); if (!c) return; L.push(satir(ad, c, { bas: top })); top += c; }, yan = (o, l, c) => { L.push('<li class="fm-h2">' + esc(o.a) + '</li>'); l.forEach(([x, c]) => ekle(ipa(x), c)); ekle(U.own, c); };
  if (typeof z[2] === 'number') for (const [o, i] of [[T[a], +ters], [T[b], +!ters]]) yan(o, z[i], z[i + 2]); else z.forEach(([s, t, c]) => ekle(s === '∅' && t === '∅' ? U.lost : ipa((ters ? t : s) + ' ~ ' + (ters ? s : t)), c));
  ciz('c', [...L, satir(v('A'), xA, { r: 1 }), satir(v('B'), xB, { r: 1 })]); ciz('x', [satir(v('A'), xA), satir(v('B'), xB), satir(v('x'), x, { r: 1, uc: [xA, xB] })]); ciz('d', [satir(v('x'), x), satir('1', 1000), satir(v('d'), d, { r: 1, uc: [x, 1000] })]);
  ciz('u', [...N6.map(i => satir('<b>' + i + '</b> ' + soz(T[a], i) + ', ' + soz(T[b], i), bir[i - 2], { on: i === fn })), satir(v('u'), u, { r: 1, uc: [Math.min(...bir), Math.max(...bir)] })]); ciz('D', [satir(v('u'), u), satir(v('F'), F), satir(v('D'), p[0], { r: 1, uc: [u, F] })]);
  for (const [i, x] of Object.entries({ A: num(xA), B: num(xB), g: yuz(q[5]), n: String(n), F: num(F), w: yuz(w / 10), s: onda(s / 1e6, 4), t: onda(t2 / 1e6, 4), T: num(tekpay(d, p[0])) })) $('[data-fv="' + i + '"]').textContent = '= ' + x;
}
for (const f of [fA, fB]) f.addEventListener('change', () => { if (fA.value === fB.value) (f === fA ? fB : fA).value = fy[f === fA ? 0 : 1]; if (fA.value !== fB.value) fy = [fA.value, fB.value]; formul(); });
$('.fm-n').addEventListener('click', e => { const b = e.target.closest('[data-fn]'); if (!b) return; fn = +b.dataset.fn; $$('[data-fn]').forEach(x => x.setAttribute('aria-pressed', x === b)); formul(); });

{ const q = new URLSearchParams(location.search); if (q.get('w') === 'aile') S.w = 'aile'; if (/^[2-7]$/.test(q.get('n') || '')) S.n = +q.get('n'); const i = T.findIndex(o => o.k === q.get('d')); if (i >= 0) S.w = T[i].t; if (S.w === 'aile') S.n = 0; S.run = i >= 0 ? [i] : varsay(S.w); S.tek = i >= 0 && T[i].t === 'dil' ? [i] : varsay('dil'); const t = q.get('t'); if (t && $('[data-tab="' + CSS.escape(t) + '"]')) sekme(t); }
draw();
fetch(D.src).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(j => { R = j.r; cikti(); formul(); }).catch(() => { for (const x of ['#dtOut', '#dtTekOut', '#dtCokOut']) $(x).innerHTML = '<p class="dt-out__n">' + U.fail + '</p>'; });
})();
