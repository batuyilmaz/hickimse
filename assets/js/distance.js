/* hiç kimse — hickimse distance tool: Vahaduo düzeninde kaynak, hedef ve uzaklık. Uzaklıklar önceden hesaplanır. */
(() => {
'use strict';
const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
let D; try { D = JSON.parse($('#dtData').textContent); } catch (e) { return; }
const TR = document.documentElement.lang === 'tr', T = D.items, U = D.ui, N6 = [2, 3, 4, 5, 6, 7], LIM = [0, 25, 10];
const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), kucuk = x => x.toLocaleLowerCase(TR ? 'tr' : 'en');
const num = v => { const s = (v / 1000).toFixed(3); return TR ? s.replace('.', ',') : s; };
const renk = v => 'hsl(' + Math.round(135 - 135 * Math.max(0, Math.min(1, (v / 1000 - .15) / .95))) + ' 52% 62%)'; // yeşil yakın, kırmızı uzak
const tur = w => T.map((o, i) => i).filter(i => T[i].t === w), ilk = () => ({ src: { dil: tur('dil'), aile: tur('aile') }, tgt: { dil: tur('dil').filter(i => T[i].f), aile: tur('aile').filter(i => T[i].f) } });
const S = { ...ilk(), w: 'dil', n: 0, lim: 0, h: 'F', col: true, run: [], open: null, q: '' }; let R = null, Y = null, yIste = false;

const pair = (a, b) => R[Math.min(a, b) + '-' + Math.max(a, b)], tekil = (p, n) => p[(S.h === 'A' ? 11 : S.h === 'B' ? 17 : 5) + n], kare = d => Math.max(0, d) ** 2, dizi = p => S.h === 'F' ? p[0] : Math.sqrt(N6.reduce((t, n) => t + kare(tekil(p, n)), 0) / 6), ikisi = (p, n) => Math.sqrt((2 * kare(tekil(p, n)) + N6.reduce((t, k) => k === n ? t : t + kare(tekil(p, k)), 0) / 5) / 3); // kare–karekök (ALGORITMA.md 8r)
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
// dil listesi aile aile gider: önce hedefin kendi ailesi, sonra bütün aileler tek sırada, üyelerinin ortanca uzaklığına göre (tek aykırı dil aileyi kaydırmasın); kurulmuş ön diller (p) ortancaya girmez
const grupla = (o, L) => { const G = new Map(); for (const x of L) { const g = T[x[0]].g; G.has(g) ? G.get(g).push(x) : G.set(g, [x]); }
  return [...G].map(([g, l]) => { const k = l.filter(x => !T[x[0]].p), s = k.length ? k : l; return { g, l, m: (s[(s.length - 1) >> 1][1] + s[s.length >> 1][1]) / 2 }; }).sort((x, y) => (y.g === o.g) - (x.g === o.g) || x.m - y.m).flatMap(({ l, m }) => l.map((x, k) => k ? x : [...x, l.length > 1 ? m : null])); };
function table(a) {
  const o = T[a], L = S.src[S.w].filter(b => b !== a).map(b => [b, val(a, b)]).sort((x, y) => x[1] - y[1] || dizi(pair(a, x[0])) - dizi(pair(a, y[0]))), H = S.h === 'F' && S.w === 'dil' ? grupla(o, L) : L, son = LIM[S.lim] ? H.slice(0, LIM[S.lim]) : H;
  return '<section class="dt-out"><h2 class="dt-out__h">' + U.to + ' ' + esc(o.a) + (S.n ? '<span lang="und-fonipa"> ' + S.n + ': ' + esc(word(o, S.n)) + '</span>' : '') + '</h2>' + (o.k === 'Armenian' ? '<p class="dt-out__n">' + U.arm + '</p>' : '') + (son.length ? '<ol class="dt-list">' + son.map(([b, v, ort], k) => { const x = T[b], ac = S.open === a + '-' + b;
    return (ort === undefined ? '' : '<li class="dt-grp">' + dot(x) + '<b>' + esc(x.g) + '</b>' + (ort === null ? '' : '<span>' + U.mean + ' ' + num(ort) + '</span>') + '</li>') + '<li><button type="button" class="dt-row" data-p="' + a + '-' + b + '" aria-expanded="' + ac + '"><span class="dt-row__v"' + (S.col ? ' data-r="' + renk(v) + '"' : '') + '>' + num(v) + '</span><span class="dt-row__a">' + dot(x) + '<span>' + esc(x.a) + '</span></span><span class="dt-row__w"' + (S.n ? ' lang="und-fonipa"' : '') + '>' + esc(S.n ? word(x, S.n) : x.t === 'dil' && S.h !== 'F' ? x.g : '') + '</span></button>' + (ac ? detail(a, b) : '') + '</li>'; }).join('') + '</ol>' : '<p class="dt-out__n">' + U.nosrc + '</p>') + '</section>';
}
const eslesen = () => { const q = kucuk(S.q.trim()).split(/\s+/).filter(Boolean); return tur(S.w).filter(i => { const s = kucuk(satir(T[i]) + ' ' + T[i].g + ' ' + (T[i].f ? U.in : U.outk)); return q.every(x => s.includes(x)); }); };
const satirlar = (l, yer) => l.map(i => '<li>' + dot(T[i]) + '<span lang="und-fonipa">' + esc(satir(T[i])) + '</span>' + (yer ? '<button type="button" data-x="' + i + '" aria-label="' + esc(U.del + ': ' + T[i].a) + '">×</button>' : '') + '</li>').join('');
function draw() {
  $$('[data-opt="w"]').forEach(b => { b.textContent = U.list + ': ' + U[S.w]; }); $('[data-opt="lim"]').textContent = U.max + ': ' + (LIM[S.lim] || U.all); $('[data-opt="col"]').textContent = U.col + ': ' + (S.col ? U.on : U.off);
  $('.dt-nums').hidden = S.w === 'aile'; $$('[data-h]').forEach(b => b.setAttribute('aria-pressed', b.dataset.h === S.h)); $$('[data-n]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === S.n));
  $('#dtTargets').innerHTML = S.tgt[S.w].map(i => '<button type="button" data-t="' + i + '" aria-pressed="' + (S.run.length === 1 && S.run[0] === i) + '">' + dot(T[i]) + '<span>' + esc(T[i].a) + '</span></button>').join('') || '<p class="dt-out__n">' + U.notgt + '</p>';
  const e = eslesen(); $('#dtFound').innerHTML = satirlar(e); $('#dtCount').textContent = e.length; $('#dtGroups').innerHTML = [U.in, U.outk, ...new Set(tur(S.w).map(i => T[i].g))].map(g => '<button type="button" data-g="' + esc(g) + '" aria-pressed="' + (S.q === g) + '">' + esc(g) + '</button>').join('');
  for (const y of ['src', 'tgt']) { $('#dt-' + y + '-l').innerHTML = satirlar(S[y][S.w], y) || '<li>' + U.empty + '</li>'; $('#dt-' + y + '-c').textContent = S[y][S.w].length; }
  cikti();
}
function cikti() { if (!R) return; const c = $('#dtOut'); c.innerHTML = S.run.map(table).join('') || '<p class="dt-out__n">' + U.pick + '</p>'; $$('[data-r]', c).forEach(x => { x.style.backgroundColor = x.dataset.r; x.classList.add('is-col'); }); }
function adres() { const q = new URLSearchParams(); if (S.run.length === 1) q.set('d', T[S.run[0]].k); if (S.n) q.set('n', S.n); if (S.w !== 'dil') q.set('w', S.w); try { history.replaceState(null, '', '?' + q + location.hash); } catch (e) { /* yerel dosya */ } }
const set = x => { Object.assign(S, x); adres(); draw(); };
const sekme = (t, odak) => $$('[role="tab"]').forEach(b => { const a = b.dataset.tab === t; b.setAttribute('aria-selected', a); b.tabIndex = a ? 0 : -1; $('#dt-p-' + b.dataset.tab).hidden = !a; if (a && odak) b.focus(); });
const varsay = w => S.tgt[w][0] === undefined ? [] : [S.tgt[w].find(i => T[i].k === (w === 'dil' ? 'Old Turkic' : 'fam:Turkic')) ?? S.tgt[w][0]];

$('.dt-tabs').addEventListener('click', e => { const b = e.target.closest('[role="tab"]'); if (b) sekme(b.dataset.tab); });
$('.dt-tabs').addEventListener('keydown', e => { const y = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!y) return; const l = $$('[role="tab"]'), i = l.indexOf(document.activeElement); e.preventDefault(); sekme(l[(i + y + l.length) % l.length].dataset.tab, true); });
$('.dt-app').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.opt === 'w') { const w = S.w === 'dil' ? 'aile' : 'dil'; set({ w, n: w === 'aile' ? 0 : S.n, run: varsay(w), open: null, q: '' }); $('#dtFilter').value = ''; }
  else if (d.opt === 'lim') set({ lim: (S.lim + 1) % LIM.length }); else if (d.opt === 'col') set({ col: !S.col }); else if (d.h) set({ h: d.h });
  else if (d.n) set({ n: +d.n }); else if (d.t) { set({ run: [+d.t], open: null }); const y = $('[data-t="' + d.t + '"]'); if (y) y.focus({ preventScroll: true }); if (matchMedia('(max-width:860px)').matches) $('#dtOut').scrollIntoView({ block: 'start' }); }
  else if (d.act === 'all') set({ run: [...S.tgt[S.w]], open: null }); else if (d.act === 'clear') set({ run: [], open: null });
  else if (d.act === 'x') { $('#dtFilter').value = ''; set({ q: '' }); } else if (d.g) { const q = S.q === d.g ? '' : d.g; $('#dtFilter').value = q; set({ q }); }
  else if (d.add) { S[d.add][S.w] = tur(S.w).filter(i => S[d.add][S.w].includes(i) || eslesen().includes(i)); draw(); $('#dtSay').textContent = U.added; }
  else if (d.empty) { S[d.empty][S.w] = []; if (d.empty === 'tgt') S.run = []; draw(); } else if (d.reset) { S[d.reset][S.w] = ilk()[d.reset][S.w]; draw(); }
  else if (d.x) { const y = b.closest('[data-y]').dataset.y, i = +d.x; S[y][S.w] = S[y][S.w].filter(j => j !== i); if (y === 'tgt') S.run = S.run.filter(j => j !== i); draw(); }
  else if (d.p) { S.open = S.open === d.p ? null : d.p; cikti(); const y = $('[data-p="' + d.p + '"]'); if (y) y.focus({ preventScroll: true });
    if (S.open && !Y && !yIste) { yIste = true; fetch(D.yol).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(j => { Y = j; cikti(); }).catch(() => { yIste = false; }); } }
});
$('#dtFilter').addEventListener('input', e => { S.q = e.target.value; draw(); });

{ const q = new URLSearchParams(location.search); if (q.get('w') === 'aile') S.w = 'aile'; if (/^[2-7]$/.test(q.get('n') || '')) S.n = +q.get('n'); const i = T.findIndex(o => o.k === q.get('d')); if (i >= 0) S.w = T[i].t; if (S.w === 'aile') S.n = 0; S.run = i >= 0 ? [i] : varsay(S.w); }
draw();
fetch(D.src).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(j => { R = j.r; cikti(); }).catch(() => { $('#dtOut').innerHTML = '<p class="dt-out__n">' + U.fail + '</p>'; });
})();
