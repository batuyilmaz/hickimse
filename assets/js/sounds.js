/* hiç kimse — Ses Denklikleri sayfası: iki aileyi karşılaştırma aracı ve harita vurgusu. */
(() => {
'use strict';
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
let DATA = [];
try { DATA = JSON.parse($('#cmpData').textContent); } catch (e) { return; }

const A = $('#cmpA'), B = $('#cmpB'), table = $('#cmpTable'), sum = $('#cmpSum');
const famName = i => (A.querySelector('option[value="' + i + '"]') || {}).textContent || '';
const KEY = 'hk.cmp';
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) { A.value = s[0]; B.value = s[1]; } } catch (e) { /* özel mod */ }
if (A.value === B.value) { A.value = '4'; B.value = '3'; }

const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const entries = x => (!x ? [] : Array.isArray(x) ? x : [x]);
function oneForm(f) {
  const proto = f.f.filter(x => x[2]);
  const list = (proto.length ? proto : f.f.slice(0, 3));
  return list.map(x => '<span class="cmp__f"><b lang="und-fonipa">' + esc(x[1]) + '</b> ' + (x[3] ? '<i class="rd">(' + esc(x[3]) + ')</i> ' : '') + '<span>' + esc(x[0]) + '</span></span>').join('');
}
function forms(fs) {
  if (!fs.length) return '<span class="cmp__none">–</span>';
  if (fs.length === 1) return oneForm(fs[0]);
  return fs.map((f, i) => '<div' + (i ? ' style="margin-top:4px;padding-top:4px;border-top:1px solid var(--line)"' : '') + '>' + oneForm(f) + '</div>').join('');
}
function status(d, fa, fb) {
  if (!fa.length || !fb.length) return ['none', hkT('one missing', 'biri yok')];
  const shared = [];
  fa.forEach(ea => fb.forEach(eb => { if (ea.r === eb.r) shared.push([ea, eb]); }));
  if (!shared.length) return ['diff', hkT('different roots', 'farklı kök')];
  const known = shared.filter(([ea]) => !d.unk[ea.r]);
  if (!known.length) return ['unk', hkT('same unknown root', 'aynı bilinmeyen kök')];
  if (known.some(([ea, eb]) => !ea.u && !eb.u)) return ['same', hkT('same root', 'aynı kök')];
  return ['unsure', hkT('same root, uncertain', 'aynı kök, belirsiz')];
}
function render() {
  const a = A.value, b = B.value;
  try { localStorage.setItem(KEY, JSON.stringify([a, b])); } catch (e) { /* özel mod */ }
  $('thead', table).innerHTML = '<tr><th scope="col">' + hkT('Section', 'Bölüm') + '</th><th scope="col">' + hkT('Root', 'Kök') + '</th><th scope="col" data-fam="' + a + '">' + esc(famName(a)) +
    '</th><th scope="col" data-fam="' + b + '">' + esc(famName(b)) + '</th><th scope="col">' + hkT('In the trees', 'Ağaçlarda') + '</th></tr>';
  let same = 0, both = 0, html = '';
  DATA.forEach(d => {
    const fa = entries(d.fams[a]), fb = entries(d.fams[b]);
    const [cls, txt] = status(d, fa, fb);
    if (fa.length && fb.length) both++;
    if (cls === 'same' || cls === 'unsure') same++;
    const root = [...fa, ...fb].map(f => d.roots[f.r]).filter(Boolean).filter((x, i, s) => s.indexOf(x) === i).join(' / ');
    html += '<tr><th scope="row"><a href="' + d.href + '" title="' + esc(d.title) + '">' + esc(d.label) + '</a></th><td class="cmp__root" lang="und-fonipa">' + esc(root || '–') +
      '</td><td>' + forms(fa) + '</td><td>' + forms(fb) + '</td><td><span class="cmp__st cmp__st--' + cls + '">' + txt + '</span></td></tr>';
  });
  $('tbody', table).innerHTML = html;
  sum.textContent = a === b ? hkT('Choose two different families.', 'İki farklı aile seçin.')
    : hkT(same + ' of ' + both + ' shared sections under the same root', 'Ortak ' + both + ' bölümün ' + same + ' tanesinde aynı kök');
  paintMap();
}
A.addEventListener('change', render);
B.addEventListener('change', render);
$('#cmpSwap').addEventListener('click', () => { const x = A.value; A.value = B.value; B.value = x; render(); });

/* Harita: seçilen aileler ve göstergeden seçilenler vurgulanır */
const map = $('.langmap');
const picked = new Set();
function paintMap() {
  if (!map) return;
  const on = picked.size ? picked : new Set([A.value, B.value]);
  map.classList.add('hl');
  $$('.mapdot', map).forEach(g => g.classList.toggle('on', on.has(g.dataset.fam)));
  $$('.maplegend__b').forEach(b => { b.classList.toggle('on', on.has(b.dataset.fam)); b.setAttribute('aria-pressed', String(picked.has(b.dataset.fam))); });
}
$$('.maplegend__b').forEach(b => b.addEventListener('click', () => {
  const f = b.dataset.fam;
  if (picked.has(f)) picked.delete(f); else picked.add(f);
  paintMap();
}));
if (map) $$('.mapdot', map).forEach(g => {
  const show = () => g.classList.add('peek');
  const hide = () => g.classList.remove('peek');
  g.addEventListener('pointerenter', show); g.addEventListener('pointerleave', hide);
  g.addEventListener('focus', show); g.addEventListener('blur', hide);
});
render();

})();
