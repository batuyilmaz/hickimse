/* hiç kimse — hickimse distance tool: önceden hesaplanmış uzaklıkları listeler. */
(() => {
'use strict';
const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
let D; try { D = JSON.parse($('#dtData').textContent); } catch (e) { return; }
const TR = document.documentElement.lang === 'tr', T = D.items, U = D.ui, sel = $('#dtItem'), list = $('#dtList'), more = $('#dtMore'), note = $('#dtNote'), cells = $$('.dt-cell');
const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const isFam = o => o.k.startsWith('fam:'), pct = v => { const p = v / 10, s = p < .15 ? '0.1' : p < 10 ? p.toFixed(1) : p.toFixed(0), q = (p < .15 ? '<' : '') + (TR ? '%' + s.replace('.', ',') : s + '%'); return TR && p < .15 ? '<%0,1' : q; };
const bar = v => Math.max(1.5, Math.min(100, 100 * Math.log10(1000 / Math.max(1, v)) / 3)); // %100 → 0, %0,1 → 100
const S = { d: T.findIndex(o => o.k === 'Old Turkic'), n: 0, h: 'B', w: 'dil', open: null, all: false }; let R = null;

// seçim menüsü: önce aileler, sonra her ailenin dilleri
{ const g = (l, a) => a.length ? '<optgroup label="' + esc(l) + '">' + a.map(([o, i]) => '<option value="' + i + '">' + esc(o.a) + '</option>').join('') + '</optgroup>' : ''; const v = T.map((o, i) => [o, i]), fam = v.filter(x => isFam(x[0]));
  sel.innerHTML = g(TR ? 'Aileler' : 'Families', fam) + fam.map(([f]) => g(f.a, v.filter(x => !isFam(x[0]) && x[0].f === f.f))).join(''); }
{ const q = new URLSearchParams(location.search), i = T.findIndex(o => o.k === q.get('d')); if (i >= 0) S.d = i; if (/^[2-7]$/.test(q.get('n') || '')) S.n = +q.get('n'); if (q.get('h') === 'A') S.h = 'A'; if (q.get('w') === 'aile') S.w = 'aile'; }

const members = o => T.filter(x => !isFam(x) && x.f === o.f), word = (o, n) => isFam(o) ? members(o).map(x => x.w[n - 2][0]).join(', ') : o.w[n - 2][0], read = (o, n) => isFam(o) || !o.w[n - 2][1] ? '' : o.w[n - 2][1];
const pair = (a, b) => { const x = R[S.h][Math.min(a, b) + '-' + Math.max(a, b)]; return x ? { s: x[0], t: x[1], c: x[2], p: x[3], rev: a > b } : null; };
function detail(a, b) {
  const p = pair(a, b), A = T[a], B = T[b];
  const side = (o, n, ch) => '<div class="dt-w"><span class="dt-w__k">' + esc(o.a) + '</span><span class="dt-w__f" lang="und-fonipa">' + esc(word(o, n)) + '</span>' + (read(o, n) ? ' <span class="rd">(' + esc(read(o, n)) + ')</span>' : '') + (ch === null ? '' : '<span class="dt-w__c" lang="und-fonipa">' + (ch ? ch.split(', ').map(esc).join('<br>') : '<i lang="' + (TR ? 'tr' : 'en') + '">' + U.same + '</i>') + '</span>') + '</div>';
  return '<div class="dt-d"><p class="dt-d__s"><span>' + U.series + '</span> <b>' + pct(p.s) + '</b></p>' + [2, 3, 4, 5, 6, 7].map(n => { const q = p.p ? p.p[n - 2] : null;
    return '<div class="dt-r' + (n === S.n ? ' is-on' : '') + (q ? '' : ' dt-r--fam') + '"><span class="dt-r__n">' + n + '</span>' + side(A, n, q ? q[p.rev ? 2 : 1] : null) + (q ? '<div class="dt-anc"><span class="dt-w__k">' + U.anc + '</span><span class="dt-w__f" lang="und-fonipa">*' + esc(q[0]) + '</span></div>' : '') + side(B, n, q ? q[p.rev ? 1 : 2] : null) + '<div class="dt-r__v"><span>' + U.alone + ' <b>' + pct(p.t[n - 2]) + '</b></span><span>' + U.seq + ' <b>' + pct(p.c[n - 2]) + '</b></span></div></div>'; }).join('') + '</div>';
}
function draw() {
  const o = T[S.d]; sel.value = S.d; $$('input[name="dtWith"]').forEach(x => { x.checked = x.value === S.w; }); $$('input[name="dtCalc"]').forEach(x => { x.checked = x.value === S.h; });
  cells.forEach(c => { const n = +c.dataset.n; c.setAttribute('aria-pressed', n === S.n); if (n) { const m = isFam(o) ? members(o)[0] : o; $('.dt-cell__w', c).textContent = word(m, n).replace(/\./g, '.\u200b'); $('.dt-cell__r', c).textContent = isFam(o) ? m.a : read(o, n); } });
  const nt = { Nenets: U.nenets, Armenian: U.arm }[o.k]; note.hidden = !nt; note.textContent = nt || ''; $('#dtHead').textContent = o.a + ', ' + (S.n || '2–7') + ': ' + U.list;
  if (!R) return;
  const L = T.map((x, i) => [x, i]).filter(([x, i]) => i !== S.d && isFam(x) === (S.w === 'aile')).map(([x, i]) => [x, i, pair(S.d, i)]).filter(x => x[2]).map(x => [...x, S.n ? x[2].c[S.n - 2] : x[2].s]).sort((x, y) => x[3] - y[3] || (S.n ? x[2].t[S.n - 2] - y[2].t[S.n - 2] : x[2].t.reduce((a, b) => a + b, 0) - y[2].t.reduce((a, b) => a + b, 0)));
  const kes = 10, son = S.all ? L : L.slice(0, kes);
  list.innerHTML = son.map(([x, i, , v]) => { const ac = S.open === i; return '<li class="dt-li' + (ac ? ' is-open' : '') + '" data-fam="' + x.f + '"><button type="button" class="dt-row" data-i="' + i + '" aria-expanded="' + ac + '"><span class="dt-row__a"><i class="dt-dot"></i>' + esc(x.a) + '</span><span class="dt-row__w" lang="und-fonipa">' + (S.n ? esc(word(x, S.n)) : '') + '</span><span class="dt-bar1" aria-hidden="true"><i style="width:' + bar(v).toFixed(1) + '%"></i></span><span class="dt-row__v">' + pct(v) + '</span></button>' + (ac ? detail(S.d, i) : '') + '</li>'; }).join('');
  more.hidden = L.length <= kes; more.textContent = S.all ? U.less : U.more + ' (' + L.length + ')';
}
function set(x) { Object.assign(S, x); const q = new URLSearchParams({ d: T[S.d].k }); if (S.n) q.set('n', S.n); if (S.h !== 'B') q.set('h', S.h); if (S.w !== 'dil') q.set('w', S.w); try { history.replaceState(null, '', '?' + q + location.hash); } catch (e) { /* yerel dosya */ } draw(); }
sel.addEventListener('change', () => set({ d: +sel.value, open: null, all: false }));
$$('input[name="dtWith"]').forEach(x => x.addEventListener('change', () => set({ w: x.value, open: null, all: false })));
$$('input[name="dtCalc"]').forEach(x => x.addEventListener('change', () => set({ h: x.value })));
cells.forEach(c => c.addEventListener('click', () => set({ n: +c.dataset.n })));
more.addEventListener('click', () => set({ all: !S.all }));
list.addEventListener('click', e => { const b = e.target.closest('.dt-row'); if (!b) return; const i = +b.dataset.i; set({ open: S.open === i ? null : i }); const y = $('.dt-row[data-i="' + i + '"]'); if (y) y.focus({ preventScroll: true }); });
draw();
fetch(D.src).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(j => { R = j; draw(); }).catch(() => { note.hidden = false; note.textContent = U.fail; });
})();
