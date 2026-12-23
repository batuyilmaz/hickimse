/* hiç kimse — Anavatanlar ve göç yolları: harita, kaydırma/yakınlaştırma, aile ve hipotez seçimi, dönem şeridi, genetik izler. */
(() => {
'use strict';
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
let D;
try { D = JSON.parse($('#hlData').textContent); } catch (e) { return; }
const TR = D.lang === 'tr';
const NS = 'http://www.w3.org/2000/svg';
const svg = $('.hlmap'), layer = $('#hlLayer'), defs = $('#hlDefs'), det = $('#hlDet');
if (!svg || !layer || !defs) return;
const stage = $('#hlStage') || svg.parentElement;
const base = $('.hlbase'), landPath = $('.langmap__land', base), dotCanvas = $('#hlDots'), land = landPath.getAttribute('d');
const coast = landPath.cloneNode();
coast.setAttribute('class', 'hl-coast'); // ülke parçalarının altında kalan dış çizgi: yalnız kıyı görünür
landPath.before(coast);
const btnIn = $('#hlZin'), btnOut = $('#hlZout'), btnReset = $('#hlReset');
const peekEl = $('#hlPeek'), hintEl = $('#hlHint'), liveEl = $('#hlLive');
const VB = svg.viewBox.baseVal;
const W = VB.width || 1000, H = VB.height || 640;
const MAX_Z = 8, wide = matchMedia('(min-width:1000px)');
let FULL, FW, AR; // Geniş ekranda haritanın tamamı, telefonda daha yakın bir kesit.
function setFrame() {
  FULL = wide.matches ? [0, 0, 1000, 640] : [75, 0, 810, 630];
  FW = FULL[2];
  AR = FW / FULL[3];
}
setFrame();
const still = matchMedia('(prefers-reduced-motion: reduce)');
const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; };
const timebar = $('#hlTimebar'), slider = $('#hlYear'), yearLabel = $('#hlYearLabel');
const playBtn = $('#hlPlay'), allDates = $('#hlAllDates');
const samplesPanel = $('#hlSamples'), sampleList = $('#hlSampleList');
const timeDetails = $('#hlTimeDetails'), ringList = $('#hlRingList'), cogLinks = $('#hlCogLinks');
const eventsPanel = $('#hlEvents'), eventList = $('#hlEventList');
const homeOf = Object.fromEntries(D.homes.map(h => [h.id, h]));
const routeOf = Object.fromEntries(D.routes.map(r => [r.id, r]));
const S = { fam: 0, hyp: null, route: null, year: null, gen: false };
const familyKeys = ['all', 'afroasyatik', 'hint-anadolu', 'ural', 'turk', 'mogol', 'bask', 'tirsen', 'nah'];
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
  if (!h.early.route) return h.early.c ?? h.c;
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
const box = $('.hlbox'), bar = $('#atlasBar'), dateBadge = $('#atlasDate');
const more = document.createElement('div');
more.className = 'hlmore';
$('#hlWords').after(more);
const card = $('#hlCard'), wordsBox = $('#hlWords'), rail = $('#hlRail');
const layerState = {};
const layerNames = [
  ['model','Site model','Site modeli',true], ['routes','Routes','Göç yolları',true],
  ['areas','Distribution','Dağılım',true], ['events','Interactions','Etkileşimler',true],
  ['rings','Other hypotheses','Diğer hipotezler',false], ['samples','DNA samples','DNA örnekleri',false],
  ['culture','Archaeological context','Arkeolojik bağlam',true], ['terrain','Schematic terrain','Şematik topoğrafya',false],
  ['states','State borders','Devlet sınırları',true], ['borders','Modern borders','Günümüz sınırları',false],
  ['people','Community outlines','Topluluk konturları',true], ['languages','Language change','Dil değişimi',true]
];
for (const [key,en,tr,enabled] of layerNames) {
  const label = document.createElement('label'), input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = enabled;
  input.dataset.layer = key;
  layerState[key] = enabled;
  label.append(input, ' ' + hkT(en,tr));
  $('#options').append(label);
  input.onchange = () => {
    layerState[key] = input.checked;
    draw();
    syncAddress();
  };
}
document.addEventListener('click', e => {
  if (!bar.contains(e.target)) for (const menu of $$('details',bar)) menu.open = false;
});
const terrain = el('g',{class:'atlas-geo'},layer);
const areas = el('g',{class:'atlas-areas'},layer);
const clip = el('clipPath',{id:'atlasLand'},defs);
el('path',{d:land},clip);
areas.setAttribute('clip-path','url(#atlasLand)');
const features = [
  ['Urals','Urallar',505,158,'M524 112L502 154 500 189 499 216 493 251'],
  ['Altai','Altay',650,233,'M625 228L645 241 663 244 685 255'],
  ['Caucasus','Kafkasya',379,307,'M374 290L399 310 426 334'],
  ['Zagros','Zagros',417,395,'M400 365L409 393 433 424 468 453'],
  ['Lake Baikal','Baykal Gölü',765,161,'M719.7 194.3Q734 173 726.3 146.7',true],
  ['Danube','Tuna',268,240,'M240 188L258 190 272 210 285 220 273 242 277 246 289 261 316 273 325 265 329 269',true],
  ['Volga','Volga',435,230,'M384 175L396 182 412 175 430 198 453 202 454 230 419 260 433 290',true],
  ['Nile','Nil',270,454,'M245 529L262 510 278 490 251 488 263 458 284 448 279 419 289 395 291 387',true],
  ['Black Sea','Karadeniz',328,296],['Caspian','Hazar',438,329]
];
for (const [en,tr,x,y,d,river] of features) {
  if (d && river) el('path',{d,class:'river'},terrain);
  else if (d) for (const width of [23,15,9,4]) el('path',{d,class:'ridge','stroke-width':width,'clip-path':'url(#atlasLand)'},terrain);
  el('text',{x,y},terrain).textContent = hkT(en,tr);
}
const routeAreas = new Map(), corridors = new Map();
function corridor(r,p) {
  const sides = [[],[]];
  let previous = routeSection(r,Math.max(0,p-.42)).end;
  for (let i=0;i<=12;i++) {
    const t = Math.max(0,p-.42)+(p-Math.max(0,p-.42))*i/12;
    const point = routeSection(r,t).end;
    const next = routeSection(r,Math.min(1,t+.01)).end;
    const dx = next[0]-previous[0], dy = next[1]-previous[1];
    const cost=terrainCost(...point);
    const width = Math.min(1,p*6)*(3+11*Math.sin(i*Math.PI/24))/Math.max(1,Math.hypot(dx,dy))/cost;
    for (const side of [0,1]) {
      const offset = side ? -width : width;
      sides[side].push([point[0]-dy*offset,point[1]+dx*offset].join(','));
    }
    previous = point;
  }
  return 'M'+sides[0].concat(sides[1].reverse()).join('L')+'Z';
}
// Sample the existing projected land, rivers and ranges once. Distances are
// schematic travel costs in map units, never archaeological boundary estimates.
const terrainCost = (()=>{
  // Çizim belleği geri okunmaz: gizlilik koruması olan tarayıcılar orada bozuk değer verir.
  const cost=new Float32Array(W*H).fill(Infinity), rows=Array.from({length:H},()=>[]);
  const lines=path=>path.split(/(?=M)/).map(part=>{
    const n=part.match(/-?[\d.]+/g).map(Number);
    return Array.from({length:n.length>>1},(_,i)=>[n[2*i],n[2*i+1]]);
  });
  for (const ring of lines(land)) ring.forEach(([x0,y0],i)=>{
    const [x1,y1]=ring[(i+1)%ring.length];
    for (let y=Math.max(0,Math.ceil(Math.min(y0,y1)-.5)); y<H && y+.5<Math.max(y0,y1); y++)
      rows[y].push([x0+(y+.5-y0)*(x1-x0)/(y1-y0),y1>y0?1:-1]);
  });
  rows.forEach((row,y)=>{
    let turns=0;
    row.sort((p,q)=>p[0]-q[0]).forEach(([x,turn],i)=>{
      turns+=turn;
      if (turns) cost.fill(1,y*W+Math.min(W,Math.max(0,Math.round(x))),y*W+Math.min(W,Math.max(0,Math.round(row[i+1]?.[0]??x))));
    });
  });
  for (const [,name,,,path,river] of features) {
    if (!path || name==='Baykal Gölü') continue;
    const r=river?4.5:6, value=river?.64:2.82;
    for (const line of lines(path)) for (let i=1;i<line.length;i++) {
      const [[x0,y0],[x1,y1]]=[line[i-1],line[i]], steps=Math.ceil(Math.hypot(x1-x0,y1-y0))||1;
      for (let k=0;k<=steps;k++) {
        const cx=x0+(x1-x0)*k/steps, cy=y0+(y1-y0)*k/steps;
        for (let y=Math.max(0,Math.floor(cy-r)); y<=Math.min(H-1,cy+r); y++)
          for (let x=Math.max(0,Math.floor(cx-r)); x<=Math.min(W-1,cx+r); x++)
            if (Math.hypot(x+.5-cx,y+.5-cy)<=r && cost[y*W+x]<Infinity) cost[y*W+x]=value;
      }
    }
  }
  return (x,y)=>{
    if(x<0 || x>=W || y<0 || y>=H) return Infinity;
    return cost[Math.floor(y)*W+Math.floor(x)];
  };
})();
const directions=Array.from({length:40},(_,i)=>[Math.cos(i*Math.PI/20),Math.sin(i*Math.PI/20)]);
// Bir alanın kıyıya, dağa ve nehre göre biçimlenen kenarı, merkeze göre 40 yönde.
function rimOf([x,y],radius,angle,aspect=.69) {
  const a=angle*Math.PI/180, c=Math.cos(a), s=Math.sin(a);
  return directions.map(([u,v])=>{
    const dx=u*c-v*s*aspect, dy=u*s+v*c*aspect;
    let d=0, budget=radius;
    while(budget>0) {
      const cost=terrainCost(x+dx*d,y+dy*d);
      if(!Number.isFinite(cost) && d>Math.min(5,radius*.28)) break;
      d+=Math.min(1.5,budget/(Number.isFinite(cost)?cost:1));
      budget-=1.5*(Number.isFinite(cost)?cost:1);
    }
    return [d*dx,d*dy];
  });
}
const outline=([x,y],rim)=>'M'+rim.map(([dx,dy])=>(x+dx).toFixed(1)+','+(y+dy).toFixed(1)).join('L')+'Z';
const contour=(point,radius,angle,aspect)=>outline(point,rimOf(point,radius,angle,aspect));
// Alanlar ekranda noktalarla çizilir (drawDots); düğümler yalnız yer, kenar ve pay bilgisini taşır.
const crowds=[];
function crowd(node,family) {
  Object.assign(node,{family,seed:crowds.length+1,share:1,from:0});
  crowds.push(node);
  return node;
}
const axes=[0,106,12,-14,0,-27,-8,69,27];
function footprint(family) {
  return crowd(el('path',{fill:'none',class:'atlas-field'},areas),family);
}
let veil=1; // interaction fields fade in and out with their event
function placeArea(node,point,radius,angle=0,opacity=1,aspect=.69) {
  const key=[...point,radius,angle,aspect].map(n=>n.toFixed(2)).join('/');
  if(node.geometryKey!==key) {
    node.rim=rimOf(point,radius,angle,aspect);
    node.setAttribute('d',outline(point,node.rim));
    node.geometryKey=key;
  }
  Object.assign(node,{point,share:opacity*veil,from:0});
}
const ranges=new Map(D.homes.filter(h=>h.site).map(h=>[h.id,Object.assign(footprint(h.f),{home:h})]));
const siteRoutes=D.routes.filter(r=>homeOf[r.h].site);
// A homeland stays occupied until its last branch has left.
const holdUntil=new Map(D.homes.filter(h=>h.site).map(h=>[h.id,
  Math.max(h.y1,...siteRoutes.filter(r=>r.h===h.id && Math.hypot(r.a[0]-h.c[0],r.a[1]-h.c[1])<h.r).map(r=>r.y0))]));
const shiftOf=new Map(D.events.filter(e=>e.shift).flatMap(e=>e.shift.routes.map(id=>[id,{...e.shift,y0:e.y0,y1:e.y1,field:Object.assign(footprint(e.shift.to),{turned:e.id,branch:routeOf[id]})}])));
// The language of this branch has fully given way to another family.
const gone=id=>{ const c=shiftOf.get(id); return !!c && layerState.languages && c.share===1 && S.year!==null && S.year>=c.y1; };
const ramp=(a,b)=>Math.min(1,Math.max(0,(ordinal(S.year)-ordinal(a))/(ordinal(b)-ordinal(a))));
const nextRoutes=new Map(D.routes.map(r=>[r.id,D.routes.filter(n=>n!==r && n.y0!==null && homeOf[n.h].site===homeOf[r.h].site && homeOf[n.h].f===homeOf[r.h].f && Math.hypot(n.a[0]-r.b[0],n.a[1]-r.b[1])<8)]));
const forks=new Map();
for(const r of siteRoutes) {
  const key=[r.h,...r.a].join('/');
  if(!forks.has(key)) forks.set(key,[]);
  forks.get(key).push(r);
}
const splits=[...forks.values()].filter(group=>group.length>1).map(group=>({
  group, source:footprint(homeOf[group[0].h].f),
  arms:group.map(r=>el('path',{fill:'none',stroke:'var(--f'+homeOf[r.h].f+')','stroke-linecap':'round',class:'atlas-arm'},areas))
}));
function branchFrame(shown) {
  for(const {group,source,arms} of splits) {
    const active=group.filter(r=>shown.has(r.id) && inYear(r));
    const split=active.length>0 && group.some(r=>shown.has(r.id) && r!==active[0]);
    source.classList.toggle('off',!split);
    if(split) {
      const p=Math.min(...active.map(routeProgress));
      placeArea(source,group[0].a,21-12*p,axes[homeOf[group[0].h].f],.8-.5*p);
    }
    group.forEach((r,i)=>{
      const arm=arms[i], on=split && active.includes(r);
      arm.classList.toggle('off',!on);
      if(!on) return;
      const p=routeProgress(r);
      arm.setAttribute('d',routeSection(r,p).d);
      arm.setAttribute('stroke-width',13-8*p);
      arm.setAttribute('opacity',.19*(1-p));
    });
  }
}
// Communities outside the eight families: they appear, move and merge into their neighbours.
const localGradient=el('radialGradient',{id:'hlg0'},defs);
for(const [offset,alpha] of [[0,.6],[.65,.35],[1,0]]) el('stop',{offset,style:'stop-color:var(--ink-2);stop-opacity:'+alpha},localGradient);
const localEls=D.locals.map(l=>({l,field:Object.assign(footprint(0),{local:l}),
  edge:el('path',{fill:'none',stroke:l.hint ? 'var(--f'+l.hint+')' : 'none','stroke-dasharray':'3 3','stroke-width':1.2},areas)}));
function localFrame(hyp) {
  for(const {l,field,edge,text} of localEls) {
    const on=S.year!==null && S.year>=l.t0 && S.year<l.m1 && layerState.model && layerState.areas && (!hyp || hyp.site);
    field.classList.toggle('off',!on);
    edge.classList.toggle('off',!on || !layerState.people);
    text.spot=null;
    if(!on) continue;
    const p=ramp(l.t0,l.t1), here=l.a.map((v,i)=>v+(l.b[i]-v)*p), left=1-ramp(l.m0,l.m1);
    placeArea(field,here,l.r,0,Math.min(1,.3+p)*left);
    edge.setAttribute('d',field.getAttribute('d'));
    edge.setAttribute('opacity',left);
    if(S.year<=(l.m0+l.m1)/2) text.spot=here;
  }
}
const historyMarks = el('g',{class:'atlas-history'},layer);
const cultureMarks = el('g',{class:'atlas-culture'},layer);
for(const local of localEls) {
  local.text=el('text',{},cultureMarks);
  local.text.textContent=local.l.name;
}
const contexts = D.routes.filter(r=>r.cult && r.y0 !== null).map(r=>{
  const text = el('text',{},cultureMarks);
  text.textContent = r.cult.split(' (')[0];
  return {r,text};
});
// Dates and directions come from named interactions, never proximity alone.
const forcedRoutes = {
  uralic_pressure:['hk_ural_fenno','hk_ural_ugor'],
  samoyed:['hk_ural_samoyed'],
  tyrsenian_pressure:['hk_tirsen_etruria','hk_tirsen_limni'],
  caucasus:['hk_nah_kuzey'],
  anatolian_tyrsen:['hk_tirsen_on_bati'],
  ukraine:['hk_bask_bati']
};
// Only explicitly modelled contacts can change the language layer.
const outcomes={
  clusium:['shift',7,2,'Local shift to Latin','Clusium çevresinde Latinceye geçiş'],
  sogdia:['partial',2,4,'Possible local Turkic shift alongside Iranian languages','Bazı kesimlerde olası Türkçeleşme ve süren İran dilleri'],
  ural_altai_mix:['mix',3,0,'Assimilation into a local population','Yerli toplulukla kaynaşma ve dil kaybı'],
  iberia_basque:['hold',6,2,'Retreat to the foothills with Basque retained','Dağ eteklerine çekilme ve Baskçanın korunması'],
  altai_return:['return',2,4,'Counterpressure toward the west','Batıya doğru karşı baskı']
};
const languageFields=el('g',{class:'atlas-language'},areas);
const changes=D.events.map(e=>{
  const spec=outcomes[e.id];
  if(!spec || spec[0]==='return') return null;
  const [kind,from,to]=spec;
  const shape=color=>crowd(el('path',{fill:'none',class:'atlas-field'},languageFields),color);
  const boundary=el('path',{stroke:'var(--ink-2)','stroke-dasharray':'3 2',fill:'none','stroke-width':1.2},languageFields);
  const state={kind,boundary,base:shape(from),target:shape(to),patch:shape(to)};
  if(kind==='hold') for(const node of [state.base,state.target,state.patch]) node.muted=true;
  if(kind==='shift' || kind==='mix') state.target.seed=state.base.seed; // aynı insanlar, yeni dil
  return state;
});
function languageFrame(e,i,show) {
  const state=changes[i];
  if(!state) return;
  const {kind,boundary,base,target,patch}=state;
  const trace=!show && S.year!==null && S.year>e.y1 && relevantEvent(e);
  const visible=(show || trace) && layerState.areas && layerState.model;
  boundary.classList.toggle('off',!visible || trace || !layerState.people);
  for(const path of [base,target,patch]) path.classList.toggle('off',!visible || !layerState.languages);
  if(!visible) return;
  const t=Math.min(1,Math.max(0,(S.year-e.y0)/(e.y1-e.y0)));
  const [x,y]=e.c, radius=kind==='shift'?10:kind==='partial'?29:23;
  const angle=kind==='hold' ? 24 : -18;
  const area=contour(e.c,radius,angle);
  boundary.setAttribute('d',area);
  if(kind!=='hold') placeArea(base,e.c,radius,angle);
  if(kind!=='hold' && kind!=='partial') placeArea(target,e.c,radius,angle);
  patch.classList.add('off');
  if(kind==='hold') {
    placeArea(target,[x-29+18*t,y+9],14+7*t,24,.25);
    placeArea(base,[x+4*t,y-3*t],radius-7*t,angle,.56,.68-.30*t);
    boundary.setAttribute('d',base.getAttribute('d'));
  } else if(kind==='partial') {
    base.share=.75-.3*t;
    placeArea(target,[x-8,y+3],4+10*t,-18,.56*t);
    patch.classList.toggle('off',!layerState.languages);
    placeArea(patch,[x+11,y-5],2+7*t,15,.46*t);
  } else {
    base.share=1-t;
    target.from=1-t;
  }
  if(trace) for(const node of [base,target,patch]) {
    node.share=node.from+(node.share-node.from)*.45;
  }
}
// Bu alanlar haritada zaten duran toplulukları yineler; noktaları iki kez çizilmez.
const mute=node=>Object.assign(node,{muted:true});
const pressureFields=D.events.map(e=>{
  if(e.cause!=='push') return null;
  const source=homeOf[e.pushHome || routeOf[e.pressure]?.h]?.f || e.pushFrom?.f;
  return source ? [footprint(source),footprint(homeOf[routeOf[e.routes[0]].h].f)].map(mute) : null;
});
function pressureFrame(e,i,show) {
  const fields=pressureFields[i];
  if(!fields) return;
  const r=routeOf[e.routes[0]], push=routeOf[e.pressure];
  const visible=show && (!push || S.year>=push.y0);
  fields.forEach(n=>n.classList.toggle('off',!visible));
  if(!visible) return;
  const origin=push ? routeSection(push,routeProgress(push)).end : e.pushHome ? homeCenter(homeOf[e.pushHome]) : e.pushFrom.c;
  const t=(S.year-e.y0)/(e.y1-e.y0);
  const dx=origin[0]-e.c[0],dy=origin[1]-e.c[1];
  const gap=Math.min(1,(36-27*t)/Math.max(1,Math.hypot(dx,dy)));
  const angle=Math.atan2(dy,dx)*180/Math.PI;
  placeArea(fields[0],[e.c[0]+dx*gap,e.c[1]+dy*gap],11+13*t,angle,.8);
  placeArea(fields[1],routeSection(r,routeProgress(r)).end,24-11*t,angle+90,.75);
}
const encounters = D.events.map(event=>{
  const icon = el('text',{x:event.c[0],y:event.c[1]+4,'text-anchor':'middle',fill:'var(--ink)','font-size':13},historyMarks);
  icon.textContent = event.battle ? '⚔' : '';
  const pair = {balkan_pressure:[7,2],manzikert:[2,4],volga_bulgar:[4,5],kadesh:[1,2],afro_pia_contact:[2,1],etruria_contact:[2,7]}[event.id];
  const pusher = event.pressure ? homeOf[routeOf[event.pressure].h].f : 2;
  const branches = (forcedRoutes[event.id] || []).map(id=>({
    route:routeOf[id],incoming:mute(footprint(pusher)),outgoing:mute(footprint(homeOf[routeOf[id].h].f)),
    arrow:el('line',{stroke:'var(--f'+pusher+')','stroke-width':2,'stroke-dasharray':'4 3','marker-end':'url(#hla'+pusher+')'},historyMarks)
  }));
  if (outcomes[event.id]) return {icon,branches};
  const fields = pair?.map(footprint);
  // Bu topluluklar haritada zaten var; yalnız Levant'tan kuzeye uzanan kolun ayrı bir rotası yok.
  fields?.forEach((node,k)=>{ if(event.id!=='afro_pia_contact' || !k) mute(node); });
  return {icon,branches,fields};
});
function eventFrame(event,i,show) {
  const span = event.y1!==null && event.y1!==event.y0 ? ramp(event.y0,event.y1) : .5;
  languageFrame(event,i,show);
  veil = show ? Math.min(1,.3+span*5,.1+(1-span)*5) : 1;
  try { interactionFrame(event,i,show); } finally { veil = 1; }
}
function interactionFrame(event,i,show) {
  pressureFrame(event,i,show);
  const {icon,fields,branches} = encounters[i];
  for (const {route,incoming,outgoing,arrow} of branches) {
    // The Nakh branch has already arrived when the later pressure begins.
    const settled = event.id==='caucasus';
    const active = show && (settled || inYear(route));
    for (const node of [incoming,outgoing,arrow]) node.classList.toggle('off',!active);
    if (!active) continue;
    const p = routeProgress(route);
    const [x,y] = settled ? route.b : route.a;
    // Baskı, iten kolun o yıldaki ucundan gelir.
    const push = event.pressure && routeOf[event.pressure];
    // Without a specified source, show the moving branch without inventing an origin.
    if (!push || S.year < push.y0) {
      incoming.classList.add('off');
      arrow.classList.add('off');
      placeArea(outgoing,routeSection(route,p).end,settled ? 27 : 27-p*9);
      continue;
    }
    const source = routeSection(push,routeProgress(push)).end;
    const phase = (S.year-event.y0)/(event.y1-event.y0);
    const distance = Math.max(1,Math.hypot(source[0]-x,source[1]-y));
    const gap = Math.min(distance,(1-phase)*Math.min(distance,65)+10);
    const sx = x+(source[0]-x)*gap/distance, sy = y+(source[1]-y)*gap/distance;
    placeArea(incoming,[sx,sy],17+phase*20);
    placeArea(outgoing,routeSection(route,p).end,27-(settled ? phase : p)*9);
    for (const [key,value] of Object.entries({x1:sx,y1:sy,x2:x,y2:y})) arrow.setAttribute(key,value);
  }
  const clash = event.battle && relevantEvent(event) && S.year!==null ? Math.max(0,1-Math.abs(S.year-event.y0)/20) : 0;
  icon.classList.toggle('off',event.battle ? !clash : !show);
  icon.setAttribute('opacity',Math.min(1,clash*2));
  if (!fields) return;
  const end = event.y1 ?? event.y0;
  const active = show && S.year <= end;
  fields.forEach(node=>node.classList.toggle('off',!active));
  if (!active) return;
  const t = end===event.y0 ? 0 : Math.min(1,(S.year-event.y0)/(end-event.y0));
  const [x,y] = event.c;
  {
    if (event.north) {
      const [origin,target] = event.contact;
      const points = [origin,event.c,target];
      const part = t<.5 ? 0 : 1;
      const tip = points[part].map((v,j)=>v+(points[part+1][j]-v)*(2*t-part));
      eventEls[i].contact.setAttribute('points',points.slice(0,part+1).concat([tip]).join(' '));
      placeArea(fields[0],[target[0],target[1]-8*t],30-9*t);
      placeArea(fields[1],tip,16+12*t);
      return;
    }
    if (event.id==='balkan_pressure') {
      placeArea(fields[0],event.c,22-6*t);
      placeArea(fields[1],routeSection(routeOf.hi_yunan,routeProgress(routeOf.hi_yunan)).end,14+13*t);
      return;
    }
    const balanced = ['kadesh','etruria_contact'].includes(event.id);
    const shift = balanced ? 0 : t*8;
    placeArea(fields[0],[x-8-shift,y-5],25-shift,25);
    placeArea(fields[1],[x+16-12*t,y+6],18+shift,25);
  }
}
let crowdsOn = true;
function updateLayers(hyp) {
  base.classList.toggle('borders',layerState.borders);
  terrain.classList.toggle('off',!layerState.terrain);
  areas.classList.toggle('off',!layerState.areas || S.year===null || !layerState.model);
  gTransfer.classList.toggle('off',!layerState.areas || !layerState.model);
  gRoute.classList.toggle('off',!layerState.routes);
  gFlow.classList.toggle('off',!layerState.routes);
  gEnd.classList.toggle('off',!layerState.routes);
  gSamples.classList.toggle('off',!layerState.samples);
  $('#hlRingKey').hidden = !layerState.rings;
  crowdsOn = layerState.areas && layerState.model;
  cultureMarks.classList.toggle('off',!layerState.culture);
  const names = new Set();
  for (const {r,text} of contexts) {
    const visible = (hyp ? r.h===hyp.id : homeOf[r.h].site) && S.year!==null && S.year>=r.y0 && S.year<=(r.y1??r.y0)+600 && !names.has(text.textContent);
    text.spot=visible ? routeSection(r,routeProgress(r)).end : null;
    if (visible) names.add(text.textContent);
  }
}

const gGhost = el('g', { class: 'hl-ghosts' }, layer), gHome = el('g', { class: 'hl-homes' }, layer);
const gTransfer = el('g', { 'clip-path':'url(#atlasLand)', class: 'hl-dynamics', 'aria-hidden': 'true' }, layer);
const gRoute = el('g', { class: 'hl-routes' }, layer), gFlow = el('g', { class: 'hl-dynamics', 'aria-hidden': 'true' }, layer);
const gGen = el('g', { class: 'hl-gen' }, layer), gLab = el('g', { class: 'hl-labs', 'aria-hidden': 'true' }, layer), gEnd = el('g', { class: 'hl-ends' }, layer);
const gEvents = el('g', { class: 'hl-dynamics', 'aria-hidden': 'true' }, layer);
const gSamples = el('g', { class: 'hl-samples', 'aria-hidden': 'true' }, layer);
const sampleEls = D.samples.map(s => el('circle', { cx: s.c[0], cy: s.c[1], r: 4, class: 'hl-sample off' }, gSamples));
const endName = s => s.split(' (')[0];
let playT = 0;
function stopPlay(updateAddress = true) {
  if (!playT) return;
  clearInterval(playT);
  playT = 0;
  playBtn.setAttribute('aria-pressed', 'false');
  playBtn.textContent = playBtn.dataset.play;
  if (updateAddress) syncAddress();
}
const short = y => y.split(/[;(]/)[0].trim().slice(0, 34);

const homeEls = {}, labels = new Map(), rings = [];
layer.insertBefore(cultureMarks, gLab);
const pickNames = [0, 1].map(() => el('text', { class: 'hl-pick off' }, gLab));
const gRingLabels = el('g', { class: 'hl-ringlabels', 'aria-hidden': 'true' }, gLab);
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
    const number = rings.length + 1;
    homeEls[h.id] = el('circle', { cx: h.c[0], cy: h.c[1], r: h.r, class: 'hl-ghost', 'data-fam': h.f, 'data-h': h.id, tabindex: '0', role: 'button', 'aria-label': number + '. ' + name }, gGhost);
    const mark = el('g', { class: 'hl-ringmark', 'data-fam': h.f }, gRingLabels);
    const leader = el('line', { class: 'hl-ringline' }, mark);
    const badge = el('text', { class: 'hl-ringnum', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, mark);
    badge.textContent = number;
    mark.dataset.h = h.id;
    const hit = el('circle',{class:'atlas-target',fill:'transparent'},mark);
    rings.push({ h, mark, leader, badge, hit });
    const item = document.createElement('li'), button = document.createElement('button');
    button.type = 'button';
    button.dataset.h = h.id;
    button.textContent = name;
    item.appendChild(button);
    ringList.appendChild(item);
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
const gGuide = el('g', { class: 'hl-guide off', 'aria-hidden': 'true' });
layer.insertBefore(gGuide, gRoute);
const guideCase = el('path', { class: 'hl-guide__case' }, gGuide), guideLine = el('path', { class: 'hl-guide__line' }, gGuide);
const routeEls = {}, routeCurves = {}, flowEls = {};
for (const r of D.routes) {
  const h = homeOf[r.h], c = curve(r);
  const p = el('path', { d: c.d, class: 'hl-route', 'data-fam': h.f, 'data-h': r.h, 'data-r': r.id, 'marker-end': 'url(#hla' + h.f + ')' }, gRoute);
  routeEls[r.id] = p;
  el('path', { d: c.d, class: 'hl-hit', 'data-h': r.h, 'data-r': r.id }, gRoute);
  routeCurves[r.id] = c;
  if (h.site) {
    corridors.set(r.id,el('path',{class:'atlas-corridor off',fill:'var(--f'+h.f+')'},areas));
    const field = Object.assign(footprint(h.f), { route: r });
    routeAreas.set(r.id, field);
    if (shiftOf.has(r.id)) shiftOf.get(r.id).field.seed = field.seed;
  }
  flowEls[r.id] = el('circle', { class: 'hl-flow off', 'data-fam': h.f, 'data-r': r.id }, gFlow);
  if (r.y) { const t = el('text', { x: c.mid[0].toFixed(1), y: (c.mid[1] - 5).toFixed(1), class: 'hl-gt', 'data-fam': h.f, 'data-h': r.h, 'data-r': r.id, 'text-anchor': 'middle' }, gGen); t.textContent = short(r.y); }
}

// Schematic pressure fields use the model's existing dated endpoints.
const front = el('g',{class:'atlas-history atlas-front'},layer);
const steppeFields = [2,4,5].map(footprint);
const vectors = [2,5,4].map(f=>el('line',{stroke:'var(--f'+f+')','stroke-dasharray':'4 3','stroke-width':2,'marker-end':'url(#hla'+f+')'},front));
const frontNames = [2,4,5].map(f=>el('text',{'text-anchor':'middle',class:'hl-lab','data-fam':f},front));
function steppe(hyp) {
  const year = S.year;
  const visible = layerState.model && layerState.events && year>=-2000 && year<=700 &&
    year!==null && (!hyp || (hyp.site && [2,4,5].includes(hyp.f)));
  front.classList.toggle('off',!visible);
  steppeFields.forEach(node=>node.classList.toggle('off',!visible));
  if (!visible) return;
  const outward = routeOf.hk_turk_dogu, back = routeOf.tr_bati;
  const east = routeProgress(outward), west = Math.max(0,routeProgress(back));
  const [x,y] = year<-200 ? routeSection(outward,east).end : routeSection(back,west).end;
  const [a,b] = routeOf.hi_sintasta.b;
  const [u,v] = homeOf.hk_mogol.c;
  const squeeze = Math.min(1,Math.max(0,(year+1000)/792));
  const retreat = west;
  const left = a + (back.a[0]-a-47)*east*(1-retreat);
  // Moğol alanı Baykal'dan Türk kolunun arkasına ilerler; iten taraf geri çekilmez, en çok 60 birim yayılır.
  const reach = Math.min(1,Math.max(0,(year+208)/160));
  const gap = Math.max(1,Math.hypot(x-u,y-v)), step = Math.min(Math.max(0,gap-40),60)*reach/gap;
  const right = u+(x-u)*step, down = v+(y-v)*step;
  placeArea(steppeFields[0],[left,b],48-21*retreat,0,1-.65*retreat);
  placeArea(steppeFields[1],[x,y],36-18*squeeze+26*west,-8);
  placeArea(steppeFields[2],[right,down],year<-208?0:26+18*west);
  const lines = [[left,b,x,y],[right,down,x,y],[x,y,left,b]];
  vectors.forEach((line,i)=>{
    line.classList.toggle('off',i===0 ? year>=-200 : year<(i===1?-208:-200));
    ['x1','y1','x2','y2'].forEach((k,j)=>line.setAttribute(k,lines[i][j]));
  });
  // After the return west the settled areas take over; the two neighbours fade out.
  const late = ramp(400,700);
  if (late) {
    placeArea(steppeFields[0],[left,b],27,0,.35*(1-late));
    placeArea(steppeFields[2],[right,down],44,0,1-late);
    for (const node of [steppeFields[1],...vectors]) node.classList.add('off');
  }
  const names = [[left,b+43,hkT('Indo-Iranian','Hint-İran')],[x,y-30,hkT('Turkic','Türk')],[right,down-38,hkT('Mongolic','Moğol')]];
  frontNames.forEach((node,i)=>{
    node.setAttribute('x',names[i][0]);
    node.setAttribute('y',names[i][1]);
    node.textContent = i===2 ? '' : names[i][2];
    node.classList.toggle('off',i===1 && (year<-1000 || year>-200) || i===2 && year< -208 || late>0);
  });
}

const eventEls = D.events.map(event => ({
  ring: el('circle', { cx: event.c[0], cy: event.c[1], class: 'hl-event off' + (event.kind === 'history' ? ' hl-event--history' : '') }, gEvents),
  link: event.pressure || event.pushHome || event.pushFrom ? el('line', { class: 'hl-pressure off' }, gEvents) : null,
  contact: event.contact ? el('polyline', {
    points: [event.contact[0], event.c, event.contact[1]].map(point => point.join(',')).join(' '),
    class: 'hl-contact off',
  }, gEvents) : null,
}));
const transferEls = new Map(D.events.filter(event => event.replacement).map(event => {
  const [home, incoming] = event.replacement;
  const circles = [homeOf[home].f, homeOf[routeOf[incoming].h].f].map(fam => crowd(el('path', { class: 'atlas-field off', fill: 'none' }, gTransfer), fam));
  return [event.id, circles];
}));

// ---- insan noktaları ----
// Her nokta yıla ve sıra numarasına bağlıdır: aynı yıl hep aynı görüntüyü verir, zaman durunca nokta da durur.
const inks = [];
function readInks() {
  const style = getComputedStyle(svg);
  for (let f = 0; f <= 8; f++) inks[f] = style.getPropertyValue(f ? '--f' + f : '--ink-2').trim();
}
readInks();
new MutationObserver(() => { readInks(); drawDots(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
const frac = x => x - Math.floor(x);
const people = new Map(); // her topluluğun noktaları: sıra, yön, uzaklık, gecikme
function peopleOf(seed) {
  if (!people.has(seed)) people.set(seed, Array.from({ length: 380 }, (_, i) =>
    [1, 2, 3, 4].map(n => frac(Math.sin(i * 12.9898 + seed * 78.233 + n * 37.719) * 43758.5453))));
  return people.get(seed);
}
function along(r, t) {
  const [cx, cy] = routeCurves[r.id].control, u = 1 - t;
  return [u * u * r.a[0] + 2 * u * t * cx + t * t * r.b[0], u * u * r.a[1] + 2 * u * t * cy + t * t * r.b[1]];
}
// ---- karşılaşmalar ----
// Kim kime ne yapar: [tür, iten aile, itilen aile]. 'push' itme, 'touch' temas, 'mix' karışma, 'war' savaş.
// Listede olmayan iki topluluk karşılaşırsa eşit davranır: ikisi de ortak kenarda durur, kimse ötekinin içinden geçmez.
const acts = {
  afro_pia_contact:[['push',1,2]], ukraine:[['push',2,6]], caucasus:[['push',2,8]], anatolian_tyrsen:[['push',2,7]],
  turkic_pressure:[['push',2,4]], altai_hold:[['push',2,4],['push',5,4]], altai_return:[['push',5,4]],
  samoyed:[['push',2,3],['push',4,3]], uralic_pressure:[['push',4,3]], balkan_pressure:[['push',2,7]], tyrsenian_pressure:[['push',2,7]],
  basque_retreat:[['push',2,6]], iberia_basque:[['touch',2,6]], basque_tyrsen:[['touch',6,7]], sogdia:[['touch',2,4]],
  berber_iberia:[['touch',1,2]], basque_iberia:[['touch',2,6]], hungarian_contact:[['touch',2,3]], oghuz_iranian:[['push',4,2],['mix',4,2]],
  etruria_contact:[['mix',2,7]], ural_altai_mix:[['mix',3,0]], local_lena:[['mix',3,0]],
  kadesh:[['war',1,2]], manzikert:[['war',4,2]], volga_bulgar:[['war',5,4]],
  cause_hk_pia_tohar:[['push',1,2]], cause_hk_pia_yamnaya:[['push',1,2]], cause_hk_nah_kuzey:[['push',2,8]], cause_hk_ural_altay:[['push',5,3]],
  cause_hk_turk_fatyanovo:[['push',3,4]], cause_hi_yam_orta:[['push',4,2]], cause_hi_yam_guney:[['push',4,2]], cause_hi_yunan:[['push',4,2]],
  cause_hk_tirsen_ret:[['push',2,7]], cause_hk_turk_ogur:[['push',3,4]], cause_hk_ural_macar:[['push',4,3]],
};
const dealings = D.events.filter(e => acts[e.id]).flatMap(e => {
  const route = e.id.startsWith('cause_') && routeOf[e.routes[0]];
  const y0 = e.y0 ?? e.at, y1 = route ? Math.min(route.y1, y0 + 500) : e.y1 ?? y0; // yola çıkaran itme, yolun başında biter
  return acts[e.id].map(([kind, a, b]) => ({ e, kind, a, b, y0, y1, route }));
});
const ease = t => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
// Olay birden başlamaz: önce yaklaşma, sonunda durulma vardır.
function weight(deal) {
  if (S.year === null || !relevantEvent(deal.e)) return 0;
  if (deal.kind === 'war') return ease(1.6 - Math.abs(S.year - deal.y0) / 14);
  const lead = Math.min(200, Math.max(40, (deal.y1 - deal.y0) * .4));
  return ease((S.year - deal.y0 + lead) / (lead * 1.4)) * ease((deal.y1 + lead - S.year) / lead);
}
const reachOf = (rim, ux, uy) => { let m = 0; for (const [x, y] of rim) { const d = x * ux + y * uy; if (d > m) m = d; } return m; };
const widest = rim => rim.size ??= Math.max(...rim.map(([x, y]) => Math.hypot(x, y)));
function encounter(live) {
  for (const node of live) { node.fronts = []; node.arm = null; }
  if (S.year === null) return;
  const active = dealings.map(deal => ({ ...deal, w: weight(deal) })).filter(deal => deal.w > 0);
  for (let i = 0; i < live.length; i++) for (let j = 0; j < i; j++) {
    const a = live[i], b = live[j];
    if (a.family === b.family || a.seed === b.seed) continue;
    const dx = b.point[0] - a.point[0], dy = b.point[1] - a.point[1], d = Math.hypot(dx, dy);
    if (d < 4 || d > (widest(a.rim) + widest(b.rim)) * 1.1) continue;
    const ux = dx / d, uy = dy / d, ea = reachOf(a.rim, ux, uy), eb = reachOf(b.rim, -ux, -uy), over = ea + eb - d;
    if (over < -.3 * Math.min(ea, eb)) continue;
    const mx = a.point[0] + dx / 2, my = a.point[1] + dy / 2;
    let lean = 0, mixed = 0, touch = 0; // lean > 0: b iter, a çekilir
    for (const { e, kind, a: from, b: to, w } of active) {
      if (Math.hypot(e.c[0] - mx, e.c[1] - my) > 120) continue;
      const pushed = from === b.family && to === a.family ? 1 : from === a.family && to === b.family ? -1 : 0;
      if (!pushed) continue;
      if (kind === 'push') lean += pushed * w;
      else if (kind === 'mix') mixed = Math.max(mixed, w);
      else if (kind === 'touch') touch = Math.max(touch, w);
    }
    lean = Math.max(-1, Math.min(1, lean));
    if (mixed >= 1) continue;
    for (const [node, foe, s, e, y] of [[a, b, 1, ea, .5 + .42 * lean], [b, a, -1, eb, .5 - .42 * lean]]) {
      const stop = Math.max(-.2 * e, e - Math.max(0, over) * y * (1 - mixed)); // ön safın merkeze uzaklığı
      // İtilenin kenarı itenin çevresinde içeri çöker; eşit karşılaşmada sınır düze yakındır.
      const bend = (d - stop) * (y > .5 ? 6 - 5 * (y - .5) / .42 : 6);
      node.fronts.push({ x: node.point[0] + s * ux * (stop + bend), y: node.point[1] + s * uy * (stop + bend), bend, soft: Math.max(3, e * .38), touch });
    }
  }
  // İten uzaktaysa ondan öbürüne seyrek bir kol uzanır; savaşta iki tarafın da ön safı cepheye gelir.
  const nearest = (family, c) => live.filter(n => n.family === family).map(n => ({ n, d: Math.hypot(n.point[0] - c[0], n.point[1] - c[1]) })).sort((p, q) => p.d - q.d)[0]?.n;
  for (const { e, kind, a, b, w, route } of active) {
    if (kind !== 'push' && kind !== 'war') continue;
    const target = nearest(b, route ? along(route, Math.max(0, routeProgress(route))) : e.c), from = nearest(a, target?.point || e.c);
    if (!from || !target) continue;
    if (kind === 'war') {
      const ang = Math.atan2(target.point[1] - from.point[1], target.point[0] - from.point[0]), ux = Math.cos(ang), uy = Math.sin(ang);
      from.arm = { x: e.c[0] - ux * 6, y: e.c[1] - uy * 6, ux, uy, w, war: true };
      target.arm = { x: e.c[0] + ux * 6, y: e.c[1] + uy * 6, ux: -ux, uy: -uy, w, war: true };
      continue;
    }
    const dx = target.point[0] - from.point[0], dy = target.point[1] - from.point[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    const gap = d - reachOf(from.rim, ux, uy) - reachOf(target.rim, -ux, -uy);
    if (gap < 5 || from.arm) continue;
    const far = Math.min(d - reachOf(target.rim, -ux, -uy) - 3, reachOf(from.rim, ux, uy) + 70);
    from.arm = { x: from.point[0] + ux * far, y: from.point[1] + uy * far, ux, uy, w };
  }
}
function scatter(node, plot) {
  const { point, rim, seed, from, share, route } = node, crew = peopleOf(seed);
  let area = 0;
  rim.forEach(([ax, ay], i) => { const [bx, by] = rim[(i + 1) % rim.length]; area += Math.abs(ax * by - ay * bx) / 2; });
  const count = Math.min(380, Math.round(area * .066) + 6);
  const progress = route ? routeProgress(route) : 1, moving = progress > 0 && progress < 1;
  for (let i = 0; i < count; i++) {
    const [rank, way, far, delay] = crew[i];
    if (rank < from || rank >= share) continue;
    const turn = way * rim.length, k = Math.floor(turn), part = turn - k, reach = Math.sqrt(far);
    const a = rim[k], b = rim[(k + 1) % rim.length];
    let dx = (a[0] + (b[0] - a[0]) * part) * reach, dy = (a[1] + (b[1] - a[1]) * part) * reach, at = point;
    if (moving) { // kol bir leke gibi değil, uzayan bir kafile gibi ilerler
      const own = Math.min(1, Math.max(0, progress * 1.45 - .45 * delay));
      at = along(route, own);
      dx *= .45 + .55 * own; dy *= .45 + .55 * own;
    }
    let px = at[0] + dx, py = at[1] + dy;
    if (node.fronts) for (const front of node.fronts) {
      if (front.touch > delay && i % 9 === 0) continue; // temasta birkaç kişi öbür tarafa geçer
      const vx = px - front.x, vy = py - front.y, d = Math.hypot(vx, vy) || 1, edge = front.bend + front.soft;
      if (d >= edge) continue;
      const to = (front.bend + front.soft * Math.exp((d - edge) / front.soft) + far * 1.6) / d;
      const nx = front.x + vx * to, ny = front.y + vy * to;
      if (Number.isFinite(terrainCost(nx, ny))) { px = nx; py = ny; }
    }
    const arm = node.arm;
    if (arm && i % 6 === 0) {
      const go = arm.war ? ease(arm.w * 1.5 - .5 * delay) : arm.w * (.2 + .8 * delay), side = (way - .5) * (arm.war ? 20 : 7), back = arm.war ? far * 6 : 0;
      px += (arm.x - arm.uy * side - arm.ux * back - px) * go;
      py += (arm.y + arm.ux * side - arm.uy * back - py) * go;
    }
    plot(px, py, i);
  }
}
const compare = { at: 0, to: 0, home: null, h: null };
// ---- devlet sınırları ----
// Sayfa açıldıktan sonra yüklenir; ilk yazılı devletlerden (MÖ 3400) önce çizilecek sınır yoktur.
let states = null;
const coastPath = new Path2D();
function unpack(path, q) {
  let x = q[0], y = q[1];
  path.moveTo(x, y);
  for (let i = 2; i < q.length; i += 2) path.lineTo(x += q[i], y += q[i + 1]);
}
function loadStates() {
  fetch(dotCanvas.dataset.states).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(data => {
    for (const q of data.coast) unpack(coastPath, q);
    states = data.rows.map(([name, y0, y1, area, rings]) => ({ name: data.names[name][hkT(0, 1)], y0, y1, area, rings }));
    drawDots();
  }).catch(() => {}); // sınırlar yüklenmezse harita onlarsız çalışır
}
const statesNow = () => !states || !layerState.states || S.year === null || compare.at > 0 ? [] : states.filter(s => S.year >= s.y0 && S.year <= s.y1);
function pathOf(state) { // koordinatlar yarım birimdir
  if (!state.path) { state.path = new Path2D(); for (const q of state.rings) { unpack(state.path, q); state.path.closePath(); } state.rings = null; }
  return state.path;
}
const landShape = new Path2D(land), sheet = document.createElement('canvas');
let sheetKey = '';
function drawStates(ctx, { x, y, fit, unit }) {
  const zoom = fit / unit, shown = statesNow().filter(s => s.area * zoom * zoom > 260); // küçükler yakınlaşınca görünür
  if (!shown.length) return;
  const { width, height } = ctx.canvas, key = [width, height, V[0], V[1], fit, inks[0], ...shown.map(s => s.name + s.y0)].join();
  if (key !== sheetKey) {
    sheetKey = key;
    sheet.width = width; sheet.height = height;
    const pen = sheet.getContext('2d'), left = x - V[0] * fit, top = y - V[1] * fit;
    pen.setTransform(fit / 2, 0, 0, fit / 2, left, top);
    pen.strokeStyle = inks[0]; pen.lineJoin = 'round'; pen.lineWidth = 1.1 * unit / (fit / 2);
    for (const s of shown) pen.stroke(pathOf(s));
    // Kıyı zaten haritada çizili; oraya düşen sınır silinir.
    pen.setTransform(fit, 0, 0, fit, left, top);
    pen.globalCompositeOperation = 'destination-in';
    pen.fill(landShape);
    pen.globalCompositeOperation = 'destination-out';
    pen.lineJoin = pen.lineCap = 'round'; pen.lineWidth = 5;
    pen.stroke(coastPath);
    pen.globalCompositeOperation = 'source-over';
  }
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, V[2] * fit, V[3] * fit); ctx.clip();
  ctx.globalAlpha = .4 + .3 * Math.min(1, Math.max(0, (S.year + 3400) / 4500)); // sınırlar yakın dönemde belirginleşir
  ctx.drawImage(sheet, 0, 0);
  ctx.restore();
}
const probe = document.createElement('canvas').getContext('2d');
const stateAt = ([x, y]) => statesNow().filter(s => probe.isPointInPath(pathOf(s), x * 2, y * 2)).sort((a, b) => a.area - b.area)[0]?.name || '';
let tipReady = false;
const liveCrowds = () => crowds.filter(node => !node.muted && node.rim && node.share > node.from && !node.classList.contains('off'));
// ---- halkların alanları ----
// tools/harita/alanlar.py hazırlar: her yıl dilimi için ızgarada halk numarası ve yoğunluk. Yüklenmezse eski topluluk noktaları kalır.
let zones = null;
async function loadZones() {
  const answer = await fetch(dotCanvas.dataset.zones);
  if (!answer.ok) throw new Error(answer.status);
  const data = await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const size = new DataView(data).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, size)));
  const { w, h, years, ids, info } = head, n = w * h;
  const peoples = [null, ...ids.map((id, i) => {
    const [family, en, tr, shortEn, shortTr] = info[i] || [], route = routeOf[id], home = homeOf[id];
    return { id, family: info[i] ? family : (home || homeOf[route.h]).f, name: info[i] && hkT(en, tr), short: shortEn && hkT(shortEn, shortTr),
      disputed: id.startsWith('d_') && !family, route, home, shift: route && shiftOf.get(id) };
  })];
  zones = { w, h, years, peoples, ids: new Set(ids),
    who: years.map((_, i) => new Uint8Array(data, 4 + size + i * (n + n / 4), n)), lev: years.map((_, i) => new Uint8Array(data, 4 + size + i * (n + n / 4) + n, n / 4)) };
  draw();
}
const zonesOn = () => !!zones && crowdsOn && S.year !== null && !(compare.at > 0);
function zoneSlot() { // iki dilim ve aradaki yer
  const { years } = zones;
  let i = years.findLastIndex(y => y <= S.year);
  if (i < 0) i = 0;
  const j = Math.min(years.length - 1, i + 1);
  return { i, j, t: i === j ? 0 : Math.max(0, (ordinal(S.year) - ordinal(years[i])) / (ordinal(years[j]) - ordinal(years[i]))) };
}
const turnedShare = people => people.shift && layerState.languages ? people.shift.share * ramp(people.shift.y0, people.shift.y1) : 0;
const cellOf = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? -1 : Math.floor(y * zones.h / H) * zones.w + Math.floor(x * zones.w / W);
const denseAt = (i, c) => zones.lev[i][c >> 2] >> (c & 3) * 2 & 3;
const zoneSheet = document.createElement('canvas'), LEVELS = [.3, .6, .85, 1];
let zoneKey = '', zonePixels = null;
function hexOf(text) { const v = text.replace('#', ''); return [0, 2, 4].map(i => parseInt(v.length === 3 ? v[i / 2] + v[i / 2] : v.slice(i, i + 2), 16)); }
function paintZones() {
  const { i, j, t } = zoneSlot(), { w, h, who, peoples } = zones, key = [S.year, S.fam, layerState.languages, ...inks].join();
  if (key === zoneKey) return;
  zoneKey = key;
  if (!zonePixels) { zoneSheet.width = w; zoneSheet.height = h; zonePixels = zoneSheet.getContext('2d').createImageData(w, h); }
  const colours = inks.map(hexOf), out = zonePixels.data, dark = document.documentElement.dataset.theme === 'dark', full = dark ? .36 : .3;
  const tone = peoples.map(p => {
    if (!p) return [0, 0, 0, 0];
    const share = turnedShare(p), a = colours[p.family], b = p.shift ? colours[p.shift.to] : a;
    const mine = !S.fam || p.family === S.fam || share > 0 && p.shift.to === S.fam;
    return [...a.map((v, k) => v + (b[k] - v) * share), full * (p.family ? 1 : .55) * (mine ? 1 : .3)];
  });
  const A = who[i], B = who[j], parts = [[A, i, 1 - t], [B, j, t]];
  for (let c = 0, o = 0; c < A.length; c++, o += 4) {
    let r = 0, g = 0, b = 0, sum = 0;
    for (const [grid, slice, part] of parts) {
      const k = grid[c];
      if (!k || !part) continue;
      let alpha = part * tone[k][3] * LEVELS[denseAt(slice, c)];
      if (!peoples[k].family) { // komşu iki gri aile arasında ince, açık bir dikiş
        const e = grid[c + 1], s = grid[c + w];
        if (e && e !== k && !peoples[e].family || s && s !== k && !peoples[s].family) alpha *= .3;
      }
      r += tone[k][0] * alpha; g += tone[k][1] * alpha; b += tone[k][2] * alpha; sum += alpha;
    }
    if (sum) { out[o] = r / sum; out[o + 1] = g / sum; out[o + 2] = b / sum; }
    out[o + 3] = sum * 255;
  }
  zoneSheet.getContext('2d').putImageData(zonePixels, 0, 0);
}
let grains = null; // sabit nokta yerleri: x, y ve beş sabit sayı
function grainsOf(step) {
  if (grains?.step === step) return grains;
  const list = [];
  for (let row = 0; row * step * .866 < H; row++) for (let col = 0; col * step < W; col++) {
    const [a, b, c, d, e] = [1, 2, 3, 4, 5].map(n => frac(Math.sin(col * 12.9898 + row * 78.233 + n * 37.719) * 43758.5453));
    const x = (col + .5 * (row % 2)) * step + (a - .5) * step * .62, y = row * step * .866 + (b - .5) * step * .62;
    if (Number.isFinite(terrainCost(x, y))) list.push([x, y, c, d, e, a]);
  }
  return grains = Object.assign(list, { step });
}
function zonePeople(x, y, i, j, t, pick) {
  const c = cellOf(x, y), slice = pick < t ? j : i;
  return c < 0 ? null : { k: zones.who[slice][c], level: denseAt(slice, c) };
}
// Yerinde duran bir halkın itmesi: iki alanın sınırında itenin noktaları öbür tarafa akar.
// Yalnız olayın kendi yıllarında ve iten kol yola çıktıktan sonra görünür. Yoldaki kolun
// kafilesi zaten itmeyi gösterir, burada yinelenmez.
let pushKey = '', pushList = [], spots = null;
function spotsOf(slice) { // ailelere göre alan noktaları; dilim değişene kadar saklanır
  if (spots?.slice === slice) return spots;
  const { w, h, peoples } = zones, grid = zones.who[slice], list = Array.from({ length: 9 }, () => []);
  for (let r = 0; r < h; r += 2) for (let q = 0; q < w; q += 2) { const k = grid[r * w + q]; if (k) list[peoples[k].family].push((q + .5) * W / w, (r + .5) * H / h); }
  return spots = Object.assign(list, { slice });
}
function pushesNow() {
  const key = [S.year, S.fam, S.hyp, layerState.events, layerState.model].join();
  if (key === pushKey) return pushList;
  pushKey = key; pushList = [];
  if (S.year === null || !crowdsOn || compare.at > 0) return pushList;
  const { i, j, t } = zoneSlot(), seen = new Map();
  for (const d of dealings) {
    const during = d.kind === 'push' && S.year >= d.e.y0 && S.year <= (d.e.y1 ?? d.e.y0) && relevantEvent(d.e);
    const strength = during ? Math.min(1, .35 + Math.min(S.year - d.e.y0, d.e.y1 - S.year) / 80) : 0, by = routeOf[d.e.pressure], c = d.route ? d.route.a : d.e.c;
    if (!strength || by && S.year < by.y0) continue;
    if (by && S.year < by.y1 && d.e.id !== 'cause_hk_ural_macar') continue; // Macarları iten Peçeneklerin ayrı kolu yok
    const id = [d.a, d.b, Math.round(c[0] / 20), Math.round(c[1] / 20)].join(), old = seen.get(id);
    if (old) { old.w = Math.max(old.w, strength); continue; }
    let n = 0, tx = 0, ty = 0, near = 1e9, edge = null;
    const own = spotsOf(t > .5 ? j : i), theirs = own[d.b], ours = own[d.a];
    for (let m = 0; m < theirs.length; m += 2) if ((theirs[m] - c[0]) ** 2 + (theirs[m + 1] - c[1]) ** 2 < 3600) { n++; tx += theirs[m]; ty += theirs[m + 1]; }
    if (!n && !d.route) continue;
    if (n) { tx /= n; ty /= n; } else [tx, ty] = c;
    for (let m = 0; m < ours.length; m += 2) { const far = (ours[m] - tx) ** 2 + (ours[m + 1] - ty) ** 2; if (far < near) { near = far; edge = [ours[m], ours[m + 1]]; } }
    near = Math.sqrt(near);
    if (!edge || near > 160 || near < 4) continue;
    const item = { a: d.a, b: d.b, w: strength, edge, d: near, u: [(tx - edge[0]) / near, (ty - edge[1]) / near] };
    seen.set(id, item); pushList.push(item);
  }
  return pushList;
}
function drawPushes(add) {
  for (const { a, w, edge, d, u } of pushesNow()) for (let n = 1; n <= 44; n++) {
    const [p, q, s] = [1, 2, 3].map(m => frac(Math.sin(n * 12.9898 + m * 78.233) * 43758.5453));
    if (s > w) continue;
    const go = frac(p + (S.year + 8000) / 260), on = -26 + go * (26 + Math.min(d, 48)), side = (q - .5) * (34 - 16 * go);
    const px = edge[0] + u[0] * on - u[1] * side, py = edge[1] + u[1] * on + u[0] * side;
    if (Number.isFinite(terrainCost(px, py))) add(a, px, py);
  }
}
function drawZones(ctx, { x, y, fit, unit }) {
  paintZones();
  ctx.save();
  ctx.translate(x - V[0] * fit, y - V[1] * fit); ctx.scale(fit, fit);
  ctx.beginPath(); ctx.rect(V[0], V[1], V[2], V[3]); ctx.clip(); ctx.clip(landShape);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(zoneSheet, 0, 0, W, H);
  ctx.restore();
  const { i, j, t } = zoneSlot(), { peoples } = zones, small = fit / unit * V[2] < 560, size = unit * Math.min(2.4, (small ? .85 : 1) * Math.sqrt(FW / V[2]));
  // Temas, karışma ve savaşta iki tarafın noktaları ortak kenarda birbirine karışır.
  const deals = dealings.filter(d => d.kind !== 'push').map(d => ({ ...d, w: weight(d) })).filter(d => d.w > 0), paths = new Map(), pushes = pushesNow();
  for (const [px, py, turn, keep, pick, way] of grainsOf(small ? 15.6 : 12.6)) {
    if (px < V[0] || py < V[1] || px > V[0] + V[2] || py > V[1] + V[3]) continue;
    const spot = zonePeople(px, py, i, j, t, pick);
    if (!spot?.k || keep > LEVELS[spot.level]) continue;
    const people = peoples[spot.k];
    let family = turn < turnedShare(people) ? people.shift.to : people.family;
    for (const d of deals) if ((d.a === family || d.b === family) && Math.hypot(px - d.e.c[0], py - d.e.c[1]) < 90) {
      const near = zonePeople(px + Math.cos(way * 6.283) * 22 * d.w * keep, py + Math.sin(way * 6.283) * 22 * d.w * keep, i, j, t, pick), other = near?.k && peoples[near.k].family;
      if (other && other !== family && (other === d.a || other === d.b)) { family = other; break; }
    }
    const faint = !family || S.fam && family !== S.fam, key = family * 2 + (faint ? 1 : 0);
    if (!paths.has(key)) paths.set(key, new Path2D());
    let mx = px, my = py; // itilen halkın sınırdaki noktaları içeri çekilir
    for (const p of pushes) if (p.b === family) {
      const near = Math.hypot(px - p.edge[0], py - p.edge[1]), shift = near < 45 ? 14 * p.w * (1 - near / 45) : 0;
      if (shift && Number.isFinite(terrainCost(mx + p.u[0] * shift, my + p.u[1] * shift))) { mx += p.u[0] * shift; my += p.u[1] * shift; }
    }
    const sx = x + (mx - V[0]) * fit, sy = y + (my - V[1]) * fit, path = paths.get(key);
    path.moveTo(sx + size, sy); path.arc(sx, sy, size, 0, 7);
  }
  for (const [key, path] of paths) { ctx.globalAlpha = key & 1 ? .3 : .62; ctx.fillStyle = inks[key >> 1]; ctx.fill(path); }
  ctx.globalAlpha = 1;
}
// Sekiz ailenin dışındaki büyük alanların adı: alanın ortasına en yakın kendi hücresinde.
let greyNames = null, labelRects = []; // labelRects: öbür adların yerleri; gri adlar onlara yer verir
function namesOf(slice) {
  if (greyNames?.slice === slice) return greyNames;
  const { w, who, peoples } = zones, grid = who[slice], sums = new Map(), best = new Map();
  for (let c = 0; c < grid.length; c++) {
    const name = grid[c] && peoples[grid[c]].short;
    if (!name) continue;
    if (!sums.has(name)) sums.set(name, [0, 0, 0]);
    const s = sums.get(name); s[0]++; s[1] += c % w; s[2] += Math.floor(c / w);
  }
  for (let c = 0; c < grid.length; c++) {
    const name = grid[c] && peoples[grid[c]].short;
    if (!name) continue;
    const [n, sx, sy] = sums.get(name), d = Math.hypot(c % w - sx / n, Math.floor(c / w) - sy / n);
    if (!(best.get(name)?.d <= d)) best.set(name, { d, x: (c % w + .5) * W / w, y: (Math.floor(c / w) + .5) * H / zones.h, size: n * (W / w) ** 2 });
  }
  return greyNames = Object.assign([...best].map(([name, b]) => ({ name, ...b })), { slice });
}
function drawNames(ctx, { x, y, fit, unit }) {
  if (S.fam) return;
  const { i, j, t } = zoneSlot(), zoom = fit / unit;
  ctx.save();
  ctx.font = '500 ' + 11 * unit + 'px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = 3 * unit; ctx.strokeStyle = getComputedStyle(box).getPropertyValue('--land'); ctx.fillStyle = inks[0];
  for (const { name, x: px, y: py, size } of namesOf(t > .5 ? j : i)) {
    const sx = x + (px - V[0]) * fit, sy = y + (py - V[1]) * fit, half = ctx.measureText(name).width / 2 + 4 * unit;
    if (size * zoom * zoom < 1500 || px < V[0] || py < V[1] + 20 / zoom || py > V[1] + V[3] - 8 / zoom || sx - half < x || sx + half > x + V[2] * fit) continue;
    const wide = half / fit, high = 8 / zoom;
    if (labelRects.some(r => px - wide < r[2] && px + wide > r[0] && py - high < r[3] && py + high > r[1])) continue;
    ctx.strokeText(name, sx, sy); ctx.fillText(name, sx, sy);
  }
  ctx.restore();
}
// Alan verisi olan halkın daire biçimli noktaları çizilmez; yalnız yolda olanlar kalır.
const travels = node => { const r = node.route, p = r ? routeProgress(r) : 1; return p > 0 && p < 1; };
const idOf = node => (node.branch || node.route || node.home)?.id;
const crowdsShown = () => zonesOn() ? liveCrowds().filter(n => n.route?.id !== 'hk_tirsen_on_bati' && (travels(n) || known(n) && !zones.ids.has(idOf(n)) && !(n.route && S.year > n.route.y1 + 500))) : liveCrowds();
function zoneAt([x, y]) {
  if (!zonesOn()) return null;
  const { i, j, t } = zoneSlot(), c = cellOf(x, y), slice = t > .5 ? j : i, k = c < 0 ? 0 : zones.who[slice][c];
  if (!k || !Number.isFinite(terrainCost(x, y))) return null;
  const people = zones.peoples[k], turned = turnedShare(people) >= .5;
  return { zone: true, people, family: turned ? people.shift.to : people.family, turned: turned && people.shift.field.turned, route: people.route, home: people.home, point: [x, y], rim: [] };
}
function drawDots(target, view) {
  const ctx = target || dotCanvas.getContext('2d');
  let frame = view;
  if (!target) {
    const box = mapSize(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(box.width * dpr), h = Math.round(box.height * dpr);
    if (!w || !h) return;
    if (dotCanvas.width !== w || dotCanvas.height !== h) { dotCanvas.width = w; dotCanvas.height = h; }
    ctx.clearRect(0, 0, w, h);
    const fit = Math.min(w / V[2], h / V[3]);
    frame = { x: (w - V[2] * fit) / 2, y: (h - V[3] * fit) / 2, fit, unit: dpr };
  }
  if (zonesOn()) drawZones(ctx, frame);
  drawStates(ctx, frame);
  if (zonesOn() && !frame.plain) drawNames(ctx, frame);
  if (!crowdsOn) return;
  const { x, y, fit, unit } = frame;
  const size = unit * Math.min(3.4, (fit / unit * V[2] < 560 ? 1.25 : 1.6) * Math.sqrt(FW / V[2]));
  const groups = new Map();
  const add = (family, faint, node) => {
    const key = family * 2 + (faint ? 1 : 0);
    if (!groups.has(key)) groups.set(key, new Path2D());
    const path = groups.get(key);
    scatter(node, (px, py) => {
      const sx = x + (px - V[0]) * fit, sy = y + (py - V[1]) * fit;
      path.moveTo(sx + size, sy);
      path.arc(sx, sy, size, 0, 7);
    });
  };
  const swap = compare.at > 0 && compare.home;
  const live = crowdsShown();
  encounter(swap ? [] : live);
  if (swap) for (const node of live) node.fronts = node.arm = null;
  for (const node of live) {
    if (swap && node.family === S.fam) continue;
    add(node.family, S.fam && node.family !== S.fam || swap, node);
  }
  if (swap) {
    const p = compare.at, [a, b] = [compare.home.c, compare.h.c];
    const point = a.map((v, i) => v + (b[i] - v) * p), radius = compare.home.r + (compare.h.r - compare.home.r) * p;
    add(S.fam, false, { point, rim: rimOf(point, radius, 0, 1), seed: 3, from: 0, share: 1 });
  }
  if (zonesOn()) drawPushes((family, px, py) => {
    const key = family * 2;
    if (!groups.has(key)) groups.set(key, new Path2D());
    const sx = x + (px - V[0]) * fit, sy = y + (py - V[1]) * fit;
    groups.get(key).moveTo(sx + size, sy); groups.get(key).arc(sx, sy, size, 0, 7);
  });
  for (const [key, path] of [...groups].sort(([a], [b]) => (b & 1) - (a & 1))) {
    ctx.globalAlpha = key & 1 ? .2 : .88;
    ctx.fillStyle = inks[key >> 1];
    ctx.fill(path);
  }
  ctx.globalAlpha = 1;
  if (!target && tipReady) placeTip();
}
// ---- tıklanan ya da üzerine gelinen topluluğun adı ----
// Kola göre halk adı; yanında yıl olan ad o yıldan sonra geçerlidir.
const folk = {
  aa_misir:[hkT('Egyptians','Mısırlılar')], aa_berberi:[hkT('Ancestors of the Berbers','Berberilerin ataları'),[-1000,hkT('Berbers','Berberiler')]],
  aa_kusi:[hkT('Cushitic and Omotic speakers','Kuşi ve Omotik konuşurları')], aa_cad:[hkT('Chadic speakers','Çadça konuşurları')],
  aa_sami_akad:[hkT('Akkadians','Akadlar'),[-600,hkT('Aramaic speakers','Aramice konuşanlar')],[700,hkT('Arabic speakers','Arapça konuşanlar')]],
  aa_guneysami:[hkT('South Semitic speakers','Güney Sami konuşurları'),[700,hkT('Arabic speakers','Arapça konuşanlar')]], aa_etiyosami:[hkT('Ethio-Semitic speakers','Etiyo-Sami konuşurları')],
  hk_pia_anadolu:[hkT('Anatolian branch','Anadolu kolu'),[-1180,hkT('Phrygians and Luwians','Frigler ve Luviler')],[1,hkT('Greek speakers of Anatolia','Anadolu’nun Yunanca konuşanları')]],
  hk_pia_kanes:[hkT('Hittites','Hititler'),[-1180,hkT('Phrygians and Luwians','Frigler ve Luviler')],[1,hkT('Greek speakers of Anatolia','Anadolu’nun Yunanca konuşanları')]], hk_pia_tohar:[hkT('Tocharians','Toharlar')],
  hk_pia_yamnaya:['Yamnaya',[-2500,hkT('Indo-European peoples of the steppe','Bozkırın Hint-Avrupa toplulukları')],[-700,hkT('Scythians','İskitler')],[-200,hkT('Sarmatians','Sarmatlar')],[370,hkT('Alans','Alanlar')]], hi_yam_orta:[hkT('Corded Ware','İp Baskılı Seramik toplulukları'),[-1000,hkT('Germanic and Balto-Slavic speakers','Germen ve Balto-Slav konuşurları')]],
  hi_iberya:[hkT('Bell Beaker','Çan Biçimli Kap toplulukları'),[-1000,hkT('Indo-European speakers of Iberia','İberya’nın Hint-Avrupa konuşurları')],[1,hkT('Latin speakers of Iberia','İberya’nın Latince konuşanları')],[700,hkT('Romance speakers','Roman dilleri konuşanlar')]],
  hi_yam_guney:[hkT('Ancestors of the Armenians','Ermenilerin ataları'),[-600,hkT('Armenians','Ermeniler')]],
  hi_sintasta:[hkT('Sintashta','Sintaşta toplulukları'),[-1500,hkT('Iranian speakers of the steppe','Bozkırın İran dilli halkları')]],
  hi_hintiran:[hkT('Indo-Aryans','Hint-Aryanlar')], hi_yunan:[hkT('Mycenaean Greeks','Miken Yunanları'),[-1100,hkT('Greeks','Yunanlar')]],
  hi_italik:[hkT('Italic peoples','İtalik halklar'),[-300,hkT('Romans','Romalılar')],[700,hkT('Romance speakers','Roman dilleri konuşanlar')]],
  hk_ural_fenno:[hkT('Ancestors of the Finns and Saami','Fin ve Saamilerin ataları')], hk_ural_ugor:[hkT('Ugrians','Ugorlar')], hk_ural_samoyed:[hkT('Samoyeds','Samoyedler')],
  hk_ural_altay:[hkT('Small Uralic branches','Küçük Ural kolları')], hk_ural_macar:[hkT('Hungarians','Macarlar')],
  hk_turk_dogu:[hkT('Common Turkic branch','Ortak Türk kolu'),[552,hkT('Göktürks','Göktürkler')],[744,hkT('Uyghurs','Uygurlar')],[840,hkT('Turkic peoples of Mongolia','Moğolistan’ın Türk halkları')]],
  hk_turk_ogur:[hkT('Oghurs','Oğurlar'),[700,hkT('Volga Bulgars','Volga Bulgarları')],[1300,hkT('Turkic peoples of the Volga','Volga’nın Türk halkları')]], hk_turk_fatyanovo:['Fatyanovo-Balanovo'],
  tr_bati:[hkT('Hun-period steppe nomads','Hun dönemi bozkır göçebeleri'),[400,hkT('Turkic peoples of the steppe','Bozkırın Türk halkları')]],
  tr_oguz:[hkT('Oghuz','Oğuzlar'),[1200,hkT('Turkmens','Türkmenler')]], tr_anadolu:[hkT('Seljuk Turkmens','Selçuklu Türkmenleri'),[1300,hkT('Turks of Anatolia','Anadolu Türkleri')]],
  mo_imparatorluk:[hkT('Mongols','Moğollar')], hk_bask_bati:[hkT('Ancestors of the Basques','Baskların ataları'),[1,hkT('Basques','Basklar')]],
  hk_tirsen_etruria:[hkT('Etruscans','Etrüskler')], hk_tirsen_limni:[hkT('Lemnians','Limniler')], hk_tirsen_ret:[hkT('Raetians','Raetler')], hk_tirsen_on_bati:[hkT('Proto-Tyrsenians','Ön Tirsenler')],
  hk_nah_kuzey:[hkT('Ancestors of the Chechens and Ingush','Çeçen ve İnguşların ataları')],
  shift_limni:[hkT('Greek speakers','Yunanca konuşanlar')], shift_raetia:[hkT('Latin speakers','Latince konuşanlar'),[700,hkT('Romance speakers','Roman dilleri konuşanlar')]], shift_etruria:[hkT('Latin speakers','Latince konuşanlar'),[700,hkT('Romance speakers','Roman dilleri konuşanlar')]],
  shift_karadeniz:[hkT('Kipchaks (Cumans)','Kıpçaklar (Kumanlar)'),[1300,hkT('Turkic peoples of the Golden Horde','Altın Orda’nın Türk halkları')]],
  shift_kazak:[hkT('Turkic speakers','Türk dilleri konuşanlar')], shift_tarim:[hkT('Uyghurs','Uygurlar')], shift_mogolistan:[hkT('Mongols','Moğollar')], shift_anadolu:[hkT('Turkish speakers','Türkçe konuşanlar')],
};
const known = node => node.zone || node.local || node.home || node.route || node.branch;
function nameOf(node) {
  // Olayın kendi noktaları, yanındaki aynı aileden topluluğun adını taşır.
  if (!known(node)) node = liveCrowds().filter(n => known(n) && n.family === node.family).map(n => ({ n, d: Math.hypot(n.point[0] - node.point[0], n.point[1] - node.point[1]) - widest(n.rim) - widest(node.rim) }))
    .filter(({ d }) => d < 0).sort((a, b) => a.d - b.d)[0]?.n || node;
  const proto = D.proto[node.family], family = node.family ? D.fams[node.family - 1] : hkT('Language unknown', 'Dili bilinmeyen topluluk');
  if (node.local) return [node.local.name, family, ''];
  if (node.people?.name) return [node.people.name, node.people.disputed ? hkT('Language disputed', 'Dili tartışmalı') : node.family ? family : '', ''];
  const r = node.branch || node.route, names = folk[node.turned || r?.id];
  const early = proto && S.year !== null && S.year < proto[0] ? proto[1] : family;
  if (!names) return [early, family, node.home ? node.home.early && S.year !== null && S.year < node.home.y0 ? node.home.early.region : node.home.hyp : ''];
  const progress = r ? routeProgress(r) : 1;
  return [names.slice(1).reduce((name, [year, next]) => S.year !== null && S.year >= year ? next : name, names[0]), family,
    r ? progress > 0 && progress < 1 ? r.from + ' → ' + r.to : r.to : ''];
}
const tip = document.createElement('div');
tip.className = 'hltip'; tip.hidden = true; tip.setAttribute('role', 'status');
$('.hlwrap').append(tip);
tipReady = true;
let tipNode = null, tipAt = null, tipHeld = false;
function crowdAt(clientX, clientY) {
  const r = svgRect(), k = V[2] / r.w, x = V[0] + (clientX - r.x) * k, y = V[1] + (clientY - r.y) * k;
  let best = null, least = 11 * k;
  for (const node of crowdsShown()) {
    if (Math.hypot(node.point[0] - x, node.point[1] - y) > widest(node.rim) + 160) continue;
    scatter(node, (px, py) => { const d = Math.hypot(px - x, py - y); if (d < least) { least = d; best = node; } });
  }
  return { node: best || zoneAt([x, y]), at: [x, y] };
}
function showTip(found, held) {
  // Üstüne gelince yalnız topluluk, tıklayınca boş yerdeki devlet de adını gösterir.
  tipNode = found?.node || null; tipAt = found && (held || tipNode) ? found.at : null; tipHeld = !!(tipAt && held);
  placeTip();
}
function placeTip() {
  if (tipNode?.zone) tipNode = zoneAt(tipAt); // yıl ilerledikçe o yerdeki halk değişir
  else if (tipNode && !crowdsShown().includes(tipNode)) tipNode = null;
  const state = tipAt ? stateAt(tipAt) : '', [name, family, place] = tipNode ? nameOf(tipNode) : [state, '', ''];
  tip.hidden = !name;
  if (!name) { tipHeld = false; return; }
  const html = '<b>' + esc(name) + '</b>' + [family !== name && family, place.replace(/ \([^)]*\)/g, ''), state !== name && state && hkT('State: ', 'Devlet: ') + state].filter(Boolean).map(s => '<span>' + esc(s) + '</span>').join('');
  if (tip.innerHTML !== html) tip.innerHTML = html;
  tip.style.setProperty('--c', tipNode?.family ? 'var(--f' + tipNode.family + ')' : 'var(--ink-2)');
  const size = mapSize(), w = Math.min(size.width, size.height * AR), k = w / V[2];
  const x = (size.width - w) / 2 + (tipAt[0] - V[0]) * k, y = (size.height - w / AR) / 2 + (tipAt[1] - V[1]) * k;
  tip.style.left = Math.max(4, Math.min(size.width - tip.offsetWidth - 4, x + 12)) + 'px';
  tip.style.top = Math.max(4, y - tip.offsetHeight - 12 > 0 ? y - tip.offsetHeight - 12 : y + 14) + 'px';
}
svg.addEventListener('click', ev => showTip(crowdAt(ev.clientX, ev.clientY), true));
let hoverAt = 0;
svg.addEventListener('pointermove', ev => {
  if (ev.pointerType !== 'mouse' || ev.buttons || tipHeld || ev.timeStamp - hoverAt < 60) return;
  hoverAt = ev.timeStamp;
  showTip(crowdAt(ev.clientX, ev.clientY), false);
});
svg.addEventListener('pointerleave', () => { if (!tipHeld) showTip(null); });
// Sitenin anavatanı ile yayınlardaki öneri arasında kayma.
const gCompare = el('g', { class: 'hl-compare off', 'aria-hidden': 'true' }, layer);
const compareLine = el('line', {}, gCompare), compareRing = el('circle', {}, gCompare), compareName = el('text', { 'text-anchor': 'middle' }, gCompare);
compareName.textContent = hkT('This site', 'Bu site');
let compareAnim = 0;
function drawCompare() {
  const on = compare.at > 0 && !!compare.home;
  gCompare.classList.toggle('off', !on);
  if (on) {
    const [a, b] = [compare.home.c, compare.h.c];
    gCompare.style.setProperty('--c', 'var(--f' + S.fam + ')');
    compareLine.setAttribute('x1', a[0]); compareLine.setAttribute('y1', a[1]);
    compareLine.setAttribute('x2', a[0] + (b[0] - a[0]) * compare.at); compareLine.setAttribute('y2', a[1] + (b[1] - a[1]) * compare.at);
    positionCircle(compareRing, a, compare.home.r);
    compareName.setAttribute('x', a[0]);
    compareName.setAttribute('y', b[1] < a[1] ? a[1] + compare.home.r + 14 : a[1] - compare.home.r - 5);
  }
  drawDots();
}
function setCompare(hyp) {
  const other = hyp && !hyp.site ? hyp : null;
  const to = other ? 1 : 0;
  if (other && other !== compare.h) {
    Object.assign(compare, { at: 0, h: other, home: D.homes.find(h => h.f === other.f && h.site) });
  } else if (compare.to === to) { drawCompare(); return; }
  compare.to = to;
  cancelAnimationFrame(compareAnim);
  if (still.matches || !S.fam) { compare.at = to; drawCompare(); return; }
  const from = compare.at, start = performance.now();
  const step = now => {
    const k = Math.min(1, (now - start) / 900), eased = k * k * (3 - 2 * k);
    compare.at = from + (to - from) * eased;
    drawCompare();
    if (k < 1) compareAnim = requestAnimationFrame(step);
  };
  compareAnim = requestAnimationFrame(step);
}

// ---- kamera: kaydırma ve yakınlaştırma ----
let anim = 0, animTarget = null, liveTimer = 0, keyFocus = false;

const canPan = b => b[2] < FW - 0.5;
const offFull = b => canPan(b) || Math.abs(b[0] - FULL[0]) > 0.5 || Math.abs(b[1] - FULL[1]) > 0.5;
function clampBox(b) {
  const w = Math.min(FW, Math.max(FW / MAX_Z, b[2]));
  if (w >= FW) return FULL.slice();
  const h = w / AR;
  const x = Math.min(Math.max(b[0], 0), W - w);
  const y = Math.min(Math.max(b[1], 0), H - h);
  return [x, y, w, h];
}
function svgRect() {
  const r = svg.getBoundingClientRect(), w = Math.min(r.width, r.height * AR), h = w / AR;
  return { x: r.left + (r.width - w) / 2, y: r.top + (r.height - h) / 2, w, h };
}
function announceZoom() {
  if (!liveEl) return;
  clearTimeout(liveTimer);
  liveTimer = setTimeout(() => {
    const z = FW / (animTarget || V)[2];
    liveEl.textContent = z <= 1.02
      ? (TR ? 'Tam harita görünümü' : 'Full map view')
      : (TR ? 'Yakınlaştırma ' + z.toFixed(1).replace('.', ',') + '×' : 'Zoom ' + z.toFixed(1) + '×');
  }, 240);
}
// Haritanın ekrandaki boyu ve yazıların ölçüsü saklanır: zaman kayarken sayfa düzeni yeniden hesaplanmaz.
let shownSize = null;
const mapSize = () => shownSize ||= (({ width, height }) => ({ width, height }))(svg.getBoundingClientRect());
const sizes = new Map();
let sizeUnit = 0;
function measure(text, kind) {
  const key = kind + text.textContent;
  let box = sizes.get(key);
  if (!box) {
    text.setAttribute('x', 0); text.setAttribute('y', 0);
    const { x, y, width, height } = text.getBBox();
    box = { x, y, width, height };
    if (width) sizes.set(key, box);
  }
  return box;
}
function layoutLabels() {
  const width = V[2], scale = width / FW, gap = 11 * scale;
  const unit = width / (Math.min(mapSize().width, mapSize().height * AR) || FW);
  if (unit !== sizeUnit) { sizes.clear(); sizeUnit = unit; }
  svg.style.setProperty('--atlas-label', (13 * unit) + 'px');
  const left = V[0], right = left + width;
  const top = V[1], bottom = top + V[3], placed = [];
  labelRects = placed;
  const anchors = new Map();
  if (S.hyp && !homeOf[S.hyp].site) anchors.set(S.fam, { home: homeOf[S.hyp], point: homeOf[S.hyp].c, r: homeOf[S.hyp].r });
  for (const h of D.homes) {
    if (!h.site || (S.fam && S.fam !== h.f) || homeEls[h.id].classList.contains('off')) continue;
    if (anchors.has(h.f) && h.id !== S.hyp) continue;
    anchors.set(h.f, { home: h, point: homeCenter(h), r: h.r });
  }
  if (S.year !== null) {
    for (const route of [...D.routes].sort((a,b)=>(a.y0??0)-(b.y0??0))) {
      const home = homeOf[route.h];
      if (anchors.has(home.f) || (S.fam && S.fam !== home.f) || routeEls[route.id].classList.contains('off')) continue;
      const progress = routeProgress(route);
      if (progress <= 0 || (progress === 1 && S.year !== route.y1)) continue;
      anchors.set(home.f, { home, route, point: routeSection(route, progress).end, r: 0 });
    }
    // Göçünü bitiren aile haritadan kaybolmaz: adı en son vardığı yerde kalır.
    for (const route of [...D.routes].sort((a,b)=>(b.y1??b.y0??-1e9)-(a.y1??a.y0??-1e9))) {
      const home = homeOf[route.h], end = route.y1 ?? route.y0;
      if (!home.site || !layerState.model || anchors.has(home.f) || (S.fam && S.fam !== home.f) || end === null || end > S.year || !D.settled[route.id] || gone(route.id)) continue;
      anchors.set(home.f, { home, route, point: route.b, r: 0 });
    }
    for (const id of D.stay) {
      const home = homeOf[id];
      if (layerState.model && !anchors.has(home.f) && (!S.fam || S.fam === home.f) && S.year > home.y1) anchors.set(home.f, { home, point: home.c, r: 0 });
    }
  }
  const clamp = (value, lo, hi) => Math.min(Math.max(value, lo), hi);
  // Seçili yolun iki ucu her addan önce yerleşir.
  const picked = routeOf[S.route];
  pickNames.forEach((text, i) => {
    text.classList.toggle('off', !picked);
    if (!picked) return;
    const [x, y] = i ? picked.b : picked.a, other = i ? picked.a : picked.b;
    text.textContent = endName(i ? picked.to : picked.from);
    const b = measure(text, 'uc:'), down = y > other[1];
    const lx = clamp(x - b.width / 2, left + gap, right - gap - b.width), ly = clamp(down ? y + gap * 1.6 : y - b.height - gap * 1.6, top + gap, bottom - gap - b.height);
    text.setAttribute('x', lx - b.x); text.setAttribute('y', ly - b.y);
    placed.push([lx, ly, lx + b.width, ly + b.height]);
  });
  for (const [f, {group, line, dot, text}] of labels) {
    const anchor = anchors.get(f);
    if (!anchor) { group.classList.add('off'); continue; }
    const { home, route, point: [x, y], r } = anchor;
    if (x < left || x > right || y < top || y > bottom) { group.classList.add('off'); continue; }
    group.classList.remove('off');
    group.dataset.h = home.id;
    group.dataset.r = route?.id || '';
    const proto = D.proto[f];
    const name = proto && S.year !== null && S.year < proto[0] ? proto[1] : D.fams[f - 1];
    if (text.textContent !== name) text.textContent = name;
    const box = measure(text, 'aile:'), margin = gap * .45;
    if (!box.width || box.width + 2 * margin > width) { group.classList.add('off'); continue; }
    const pad = Math.min(r * .45, gap * 2.4) + gap;
    const points = [
      [x + pad, y - box.height - gap], [x + pad, y + gap], [x - pad - box.width, y - box.height - gap],
      [x - pad - box.width, y + gap], [x - box.width / 2, y - pad - box.height], [x - box.width / 2, y + pad],
      [x + 2 * pad, y - box.height / 2], [x - 2 * pad - box.width, y - box.height / 2],
    ];
    for (let j=1; j<=5; j++) {
      const dy = j*(box.height+gap);
      for (const lx of [x-box.width/2,x+pad,x-pad-box.width]) {
        points.push([lx,y+dy],[lx,y-dy-box.height]);
      }
    }
    const free = points.map(([a, b]) => {
      const lx = clamp(a, left + margin, right - margin - box.width);
      const ly = clamp(b, top + margin, bottom - margin - box.height);
      return [lx, ly, lx + box.width, ly + box.height];
    }).filter(a => !placed.some(b => a[0] < b[2] + margin && a[2] > b[0] - margin && a[1] < b[3] + margin && a[3] > b[1] - margin)
      && ![...anchors.values()].some(({point: [ox, oy]}) =>
        ox > a[0] - margin && ox < a[2] + margin && oy > a[1] - margin && oy < a[3] + margin));
    // Ad başka bir ailenin renginin üstüne düşüp onu adlandırıyor gibi durmasın; ancak kendi yerine bitişikse orada kalır.
    const strange = a => [.15, .5, .85].some(t => { const there = zoneAt([a[0] + box.width * t, (a[1] + a[3]) / 2])?.family; return there && there !== f; });
    const away = a => Math.hypot(clamp(x, a[0], a[2]) - x, clamp(y, a[1], a[3]) - y);
    const rect = free.find(a => !strange(a) && away(a) < box.height * 4) || free.find(a => away(a) < pad + gap * 1.5);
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
  // Culture names follow the branch tip and yield to family names: hidden when no free place is left.
  const taken = rect => placed.some(b => rect[0]<b[2] && rect[2]>b[0] && rect[1]<b[3] && rect[3]>b[1]);
  for (const name of frontNames) if (!name.classList.contains('off') && name.textContent) {
    const x = +name.getAttribute('x'), y = +name.getAttribute('y'), b = measure(name, 'cephe:');
    name.setAttribute('x', x); name.setAttribute('y', y);
    const rect = [x+b.x, y+b.y, x+b.x+b.width, y+b.y+b.height];
    if (taken(rect)) name.classList.add('off');
    else placed.push(rect);
  }
  for (const text of cultureMarks.children) {
    text.classList.toggle('off', !text.spot);
    if (!text.spot) continue;
    const [x, y] = text.spot;
    const box = measure(text, 'kultur:'), w = box.width, h = box.height;
    const rect = [[x-w/2,y+gap*.6],[x+gap,y+gap*.3],[x-w-gap,y+gap*.3],[x-w/2,y-h-gap*.6],[x-w/2,y+gap*.6+h],[x-w/2,y-2*h-gap*.6],[x+gap,y+h],[x-w-gap,y+h]]
      .map(([a,b]) => [a,b,a+w,b+h]).find(r => r[0]>left && r[2]<right && r[1]>top && r[3]<bottom && !taken(r));
    if (!w || !rect) { text.classList.add('off'); continue; }
    placed.push(rect);
    text.setAttribute('x', rect[0]-box.x);
    text.setAttribute('y', rect[1]-box.y);
  }
  for (const {h, mark, leader, badge, hit} of rings) {
    const [x, y] = h.c, r = h.r;
    const visible = layerState.rings && !homeEls[h.id].classList.contains('off') && x >= left && x <= right && y >= top && y <= bottom;
    mark.classList.toggle('off', !visible);
    mark.classList.toggle('on', S.fam === h.f);
    if (!visible) continue;
    const pad = 16 * unit;
    const offsets = [[.72, -.72], [.72, .72], [-.72, .72], [-.72, -.72], [0, -1], [0, 1], [-1, 0], [1, 0]];
    const positions = [r, r + pad, r + 2*pad, r + 3*pad, r + 4*pad].flatMap(distance =>
      offsets.map(([dx, dy]) => [clamp(x + distance * dx, left + pad, right - pad), clamp(y + distance * dy, top + pad, bottom - pad)]));
    const position = positions
      .find(([px, py]) => !placed.some(box => px + pad > box[0] && px - pad < box[2] && py + pad > box[1] && py - pad < box[3]));
    if (!position) { mark.classList.add('off'); continue; }
    const [px, py] = position;
    placed.push([px - pad, py - pad, px + pad, py + pad]);
    positionCircle(hit,[px,py],pad);
    badge.setAttribute('x', px);
    badge.setAttribute('y', py);
    leader.setAttribute('x1', x);
    leader.setAttribute('y1', y);
    leader.setAttribute('x2', px);
    leader.setAttribute('y2', py);
  }
}
function applyView(box) {
  V = clampBox(box);
  for (const map of [svg, base]) map.setAttribute('viewBox', V.map(n => n.toFixed(2)).join(' '));
  const z = FW / V[2];
  const zoomed = z > 1.01;
  const maxxed = z >= MAX_Z - 0.02;
  svg.classList.toggle('is-zoomed', zoomed);
  svg.style.setProperty('--zk', (1 / Math.pow(z, 0.85)).toFixed(3));
  svg.style.setProperty('--zkt', (1 / Math.pow(z, 0.82)).toFixed(3));
  base.style.setProperty('--zkl', (1 / Math.pow(z, 0.9)).toFixed(3));
  layoutLabels();
  drawDots();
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
  const targetW = Math.min(FW, Math.max(FW / MAX_Z, base[2] / factor));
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
  D.homes.filter(h=>h.f===f && h.early?.c).forEach(h=>add(...h.early.c,h.r));
  D.routes.filter(r => homeOf[r.h].f === f).forEach(r => { add(...r.a); add(...r.b); if (r.m) add(...r.m); });
  if (!Number.isFinite(x0)) return FULL.slice();
  const pad = 60;
  let w = Math.max(x1 - x0 + 2 * pad, 260), h = Math.max(y1 - y0 + 2 * pad, 260 / AR);
  if (w / h > AR) h = w / AR; else w = h * AR;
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
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return clampBox([cx - w / 2, cy - hgt / 2, w, hgt]);
}
function routeBox(r) {
  const xs = [0, .5, 1].map(t => along(r, t)[0]), ys = [0, .5, 1].map(t => along(r, t)[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const w = Math.max(x1 - x0 + 130, (y1 - y0 + 130) * AR, 260);
  return clampBox([(x0 + x1 - w) / 2, (y0 + y1 - w / AR) / 2, w, w / AR]);
}
function ensureHypVisible(h) {
  const b = animTarget || V;
  const mx = b[2] * 0.08, my = b[3] * 0.08;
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
  const n = target.closest('.hl-home,.hl-ghost,.hl-route,.hl-hit');
  if (!n) return null;
  if (n.dataset.r) {
    const r = routeOf[n.dataset.r], h = r && homeOf[r.h];
    if (!r || !h) return null;
    const d = years(r.y0, r.y1);
    return [h.f, r.from + ' → ' + r.to + (d ? ' — ' + d : '')];
  }
  const h = homeOf[n.dataset.h];
  if (!h) return null;
  if (earlyAt(h)) return [h.f, h.early.name + ' — ' + h.early.region];
  if (h.proto && S.year===D.timeline.start) return [h.f, h.proto + ' — ' + h.region];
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
    const nw = Math.min(FW, Math.max(FW / MAX_Z, pinch.box[2] / scale));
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
    const nw = Math.min(FW, Math.max(FW / MAX_Z, base[2] / factor));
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
      if (S.route) {
        ev.preventDefault();
        pickRoute(null);
      } else if (S.fam) {
        ev.preventDefault();
        selectFamily(0);
        draw(true);
        syncAddress();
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
  const date = [years(h.y0, h.y1), h.dn].filter(Boolean).join(h.dn.startsWith(TR ? 'tahmini tarih' : 'estimated date') ? ', ' : '. ');
  let s = '<h2 class="hldet__t" data-fam="' + h.f + '"><span class="maplegend__dot"></span>' + esc(D.fams[h.f - 1]) + ': ' + esc(h.hyp) + '</h2><dl class="hldl">'
    + row('region', h.region) + row('date', date) + row('ling', h.ling) + row('arch', h.arch) + row('adna', h.adna) + row('y', h.y) + row('mt', h.mt)
    + row('who', h.who) + row('cons', h.cons) + row('src', h.src ? esc(h.src) + dois(h.doi) : '', true) + row('note', h.note) + '</dl>';
  const rs = D.routes.filter(r => r.h === h.id).sort((a, b) => a.n - b.n);
  if (rs.length) {
    s += '<h3 class="hldet__s">' + L.routes + '</h3><ol class="hlroutes">' + rs.map(r => '<li><details><summary>' + esc(r.from) + ' → ' + esc(r.to) + ', ' + esc(years(r.y0, r.y1)) + '</summary>'
      + (r.y0!==null && r.y0>=D.timeline.start ? '<button type="button" class="atlas-route" data-start="'+r.y0+'">'+hkT('Go to departure','Başlangıca git')+'</button>' : '')
      + [r.name, r.cult && L.cult + ': ' + r.cult, r.y && 'Y: ' + r.y].filter(Boolean).map(x => '<span>' + esc(x) + '</span>').join('')
      + (r.src ? '<span class="hlroutes__src">' + esc(r.src) + dois(r.doi) + '</span>' : '') + (r.note ? '<span class="hlroutes__n">' + esc(r.note) + '</span>' : '') + '</details></li>').join('') + '</ol>';
  }
  det.innerHTML = s;
}

det.addEventListener('click',ev=>{
  const year = ev.target.closest('[data-start]')?.dataset.start;
  if (!year) return;
  stopPlay(false);
  seek(stepOf(Number(year)));
  syncAddress();
  box.scrollIntoView({block:'start'});
});

// ---- durum ----
function routeSection(r, progress) {
  const c = routeCurves[r.id];
  if (progress <= 0) return { d: 'M'+r.a.join(' '), end: r.a };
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
let eventKey = '', selectedEvent = '';
const pager = document.createElement('div');
pager.className = 'atlas-pager';
const counter = document.createElement('span');
function pageButton(step, label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = step<0 ? '←' : '→';
  button.setAttribute('aria-label',label);
  button.onclick = ()=>{
    stopPlay();
    const items = [...eventList.children];
    showEvent(items[(items.findIndex(li=>!li.hidden)+step+items.length)%items.length]);
  };
  return button;
}
pager.append(pageButton(-1,hkT('Previous interaction','Önceki etkileşim')),counter,pageButton(1,hkT('Next interaction','Sonraki etkileşim')));
eventList.before(pager);
const follow = document.createElement('button');
follow.type = 'button';
follow.className = 'hlseg__b';
follow.textContent = hkT('Focus on event','Olaya odaklan');
follow.onclick = ()=>{
  stopPlay();
  const event = D.events.find(e=>e.id===selectedEvent);
  if (!event) return;
  const points = [event.c,...event.routes.map(id=>routeSection(routeOf[id],routeProgress(routeOf[id])).end)];
  if (event.pressure) points.push(routeSection(routeOf[event.pressure],routeProgress(routeOf[event.pressure])).end);
  if (event.pushHome) points.push(homeCenter(homeOf[event.pushHome]));
  const xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
  const x=Math.min(...xs), y=Math.min(...ys), w=Math.max(...xs)-x, h=Math.max(...ys)-y;
  const width=Math.max(230,w+110,(h+100)*AR);
  zoomTo([x+(w-width)/2,y+(h-width/AR)/2,width,width/AR]);
  if (innerWidth<1000) stage.scrollIntoView({block:'center'});
};
eventList.after(follow);
function showEvent(item) {
  selectedEvent = item?.dataset.event || '';
  for (const li of eventList.children) li.hidden = li!==item;
  pager.hidden = eventList.children.length<2;
  counter.textContent = ([...eventList.children].indexOf(item)+1)+' / '+eventList.children.length;
  eventEls.forEach(({ring},i)=>ring.classList.toggle('atlas-selected',D.events[i].id===selectedEvent));
  timeDetails.scrollTop = 0;
}
function routeButtons(event) {
  const ids = [...new Set([event.pressure,...event.routes].filter(Boolean))];
  return ids.map(id=>{
    const r=routeOf[id];
    const label = (event.pressure===id && event.cause!=='continue' ? hkT('Pressure from ','Baskı kaynağı – ') : '') + r.from+' → '+r.to;
    return '<button type="button" class="atlas-route" data-route="'+esc(id)+'">'+esc(label)+'</button>';
  }).join('');
}
eventList.addEventListener('click',ev=>{
  const id=ev.target.closest('button')?.dataset.route;
  if (!id) return;
  const r=routeOf[id];
  stopPlay(false);
  seek(stepOf(r.y0));
  pickRoute(id);
  if (innerWidth<1000) stage.scrollIntoView({block:'center'});
});
function relevantEvent(event) {
  if (!layerState.events || (event.kind==='model' && !layerState.model)) return false;
  if (!S.fam) return true;
  if (!homeOf[S.hyp]?.site) return false;
  const source = event.pushHome || routeOf[event.pressure]?.h;
  return homeOf[source]?.f===S.fam || event.pushFrom?.f===S.fam ||
    event.families?.includes(S.fam) || event.routes.some(id=>homeOf[routeOf[id].h].f===S.fam);
}
function drawEvents() {
  const related = new Set(), causes = new Set(), displaced = new Set();
  const active = D.events.filter((event, i) => {
    const show = relevantEvent(event) && S.year!==null && event.y0<=S.year && S.year<=(event.y1??event.y0);
    eventFrame(event,i,show);
    const { ring, link, contact } = eventEls[i];
    ring.classList.toggle('off', !show);
    if (contact) {
      contact.classList.toggle('off', !show);
      if (event.north && show) {
        contact.setAttribute('marker-end','url(#hla1)');
        contact.style.stroke = 'var(--f1)';
        contact.style.strokeDasharray = '5 3';
      }
    }
    if (link) {
      link.classList.toggle('off', !show || event.cause==='continue' || !!forcedRoutes[event.id] || event.id==='turkic_pressure');
      if (show) {
        // İten taraf o yıl neredeyse ok oradan çıkar: kolun ucu, anavatan ya da sabit nokta.
        const r = routeOf[event.pressure];
        const [x, y] = r ? routeSection(r, Math.max(0, routeProgress(r))).end
          : event.pushHome ? homeCenter(homeOf[event.pushHome]) : event.pushFrom.c;
        link.setAttribute('x1', x); link.setAttribute('y1', y);
        link.setAttribute('x2', event.c[0]); link.setAttribute('y2', event.c[1]);
        if (Math.hypot(x - event.c[0], y - event.c[1]) < 1) link.classList.add('off');
        if (event.cause && event.cause!=='continue') {
          const f = r ? homeOf[r.h].f : event.pushHome ? homeOf[event.pushHome].f : event.pushFrom.f;
          link.style.stroke = 'var(--f' + f + ')';
          link.setAttribute('marker-end', 'url(#hla' + f + ')');
        }
        if (r) {
          if (event.cause==='push' && event.y0===r.y0) {
            link.setAttribute('opacity',.35+.65*routeProgress(r));
          }
          if (S.year<r.y0) link.classList.add('off');
          else { if(event.cause!=='continue') causes.add(r.id); related.add(r.id); }
        }
      }
    }
    const circles = transferEls.get(event.id);
    if (circles) {
      circles.forEach(circle => circle.classList.toggle('off', !show));
      if (show) {
        const [home, incoming, outgoing] = event.replacement;
        const start = homeOf[home], phase = routeProgress(routeOf[incoming]);
        const movement = routeSection(routeOf[outgoing], routeProgress(routeOf[outgoing]));
        placeArea(circles[0],movement.end,start.r*(1.25-.65*phase),-16);
        placeArea(circles[1],start.c,start.r*1.25*phase,15);
        displaced.add(home);
      }
    }
    if (show) event.routes.forEach(id => related.add(id));
    return show;
  });
  eventsPanel.hidden = active.length === 0;
  const key = active.map(event => event.id+(event.at===S.year || (event.battle && event.y0===S.year) ? '*' : '')).join(',');
  if (key !== eventKey) {
    const before = eventKey.replace(/\*/g, '').split(','), fresh = active.filter(e => !before.includes(e.id)), started = fresh.find(e => !e.cause) || fresh[0]; // yeni başlayan olay öne geçer
    eventKey = key;
    timeDetails.scrollTop = 0;
    eventList.innerHTML = active.map(event => '<li data-event="'+esc(event.id)+'"><b>' + esc(event.title) + ' (' + esc(event.at !== undefined ? years(event.at, null) : years(event.y0, event.y1)) + ')</b> '
      + esc(eventKind[event.kind][TR ? 1 : 0]) + ' '
      + esc(event.note) + (outcomes[event.id] ? '<span class="atlas-reading">'+hkT('Map interpretation — ','Haritadaki yorum — ')+esc(outcomes[event.id][TR?4:3])+'</span>' : '') + (event.url ? ' <a href="' + esc(event.url) + '" rel="noopener">' + (event.kind==='model' ? hkT('Background source','Bağlam kaynağı') : L.src) + '</a>' : '') + routeButtons(event) + '</li>').join('');
    const priority = active.find(e=>e.battle && e.y0===S.year) || active.find(e=>e.at===S.year) || started;
    const choice = priority?.id || selectedEvent;
    showEvent([...eventList.children].find(li=>li.dataset.event===choice) || eventList.firstElementChild);
  }
  return { related, causes, displaced };
}
let sampleKey = '';
function drawSamples() {
  const active = D.samples.filter((s, i) => {
    const show = layerState.samples && S.year !== null && inYear(s);
    sampleEls[i].classList.toggle('off', !show);
    return show;
  });
  samplesPanel.hidden = active.length === 0;
  const key = active.map(s => s.id).join(',');
  if (key === sampleKey) return;
  sampleKey = key;
  sampleList.innerHTML = active.map(s => '<li><b>' + esc(s.name) + ' (' + esc(years(s.y0, s.y1)) + ')</b> '
    + esc(s.note) + dois(s.doi) + '</li>').join('');
}
function draw(fromFam) {
  svg.classList.toggle('hl', !!S.fam);
  svg.classList.toggle('gen', S.gen);
  const hyp = S.hyp ? homeOf[S.hyp] : null;
  milestones();
  updateLayers(hyp);
  steppe(hyp);
  const { related, causes, displaced } = drawEvents();
  for (const h of D.homes) {
    const n = homeEls[h.id], vis = h === hyp && !h.site || homeInYear(h) && !displaced.has(h.id) && (h.site ? layerState.model : layerState.rings);
    if (h.site) {
      const field=ranges.get(h.id);
      const kept=!vis && S.year!==null && S.year>h.y1 && !displaced.has(h.id) && layerState.model ? (D.stay.includes(h.id) ? 1 : 1-ramp(holdUntil.get(h.id),holdUntil.get(h.id)+300)) : 0;
      const visible=(vis || kept>0) && layerState.areas;
      n.classList.toggle('atlas-origin',visible);
      field.classList.toggle('off',!visible);
      if(visible) {
        const p=S.year!==null && inYear(h) && h.y1>h.y0 ? (S.year-h.y0)/(h.y1-h.y0) : 0;
        placeArea(field,homeCenter(h),h.r*(1.05+.25*p),axes[h.f],kept ? .8*kept : 1);
      }
    }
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
    const vis = progress >= 0 && (!h.site || layerState.model) && (linked || (hyp ? r.h === hyp.id : h.site));
    const past = S.year !== null && progress === 1 && S.year > (r.y1 ?? r.y0);
    p.classList.toggle('off', !vis);
    p.classList.toggle('on', linked || (!!S.fam && h.f === S.fam));
    p.classList.toggle('hl-route--past', past && !linked);
    p.classList.toggle('picked', r.id === S.route);
    p.classList.toggle('other', !!S.route && r.id !== S.route && !linked);
    // Yol sürüyorsa ok ucu yalnız son dalda durur: ortak yol çatala kadar tek çizgidir.
    const goesOn = nextRoutes.get(r.id).some(n => routeProgress(n) >= 0);
    if (goesOn) p.removeAttribute('marker-end'); else p.setAttribute('marker-end', 'url(#hla' + h.f + ')');
    p.classList.toggle('hl-route--related', linked);
    p.classList.toggle('hl-route--pressure', causes.has(r.id));
    // An area that has shifted to the chosen family stays on the map even though the branch began in another family.
    const change = shiftOf.get(r.id);
    const adopted = !vis && !!hyp?.site && change?.to === hyp.f && layerState.model && layerState.languages && progress === 1 && S.year > change.y0;
    const section = routeSection(r, vis || adopted ? progress : -1);
    if (p.getAttribute('d') !== section.d) for (const line of [p, p.nextSibling]) line.setAttribute('d', section.d);
    const flow = flowEls[r.id], showFlow = S.year !== null && vis;
    flow.classList.toggle('off', !showFlow || gone(r.id));
    flow.classList.toggle('on', linked || h.f === S.fam);
    flow.classList.toggle('hl-flow--arrived', past);
    if (showFlow) positionCircle(flow, section.end, (past ? 3.5 : 7) * Math.sqrt(V[2] / W));
    const field = routeAreas.get(r.id);
    if (field) {
      const age = S.year - r.y1;
      const special=layerState.events && (r.id==='hk_turk_dogu' && S.year<=-200 || r.id==='tr_bati' && S.year<=400 ||
        r.id==='hk_ural_altay' && age>=0 || r.id==='hk_tirsen_on_bati' && (S.year<=-4500 || S.year>homeOf.hk_tirsen.y1));
      const moving=S.year!==null && (vis || adopted) && r.y1!==null && r.id!=='mo_imparatorluk' && !special;
      const trail = corridors.get(r.id);
      const travelling = vis && S.year!==null && progress>0 && progress<1 && layerState.areas && layerState.model;
      trail.classList.toggle('off',!travelling);
      if (travelling) {
        trail.setAttribute('d',corridor(r,progress));
        trail.setAttribute('opacity',linked || S.fam===h.f ? .24 : .13);
      }
      field.classList.toggle('off',!moving || adopted);
      if (moving) {
        const tangent=routeSection(r,Math.max(0,progress-.05)).end;
        const angle=Math.atan2(section.end[1]-tangent[1],section.end[0]-tangent[0])*180/Math.PI;
        // A small trace records the arrival, without claiming continuous occupation.
        // Surviving branches settle and spread instead.
        // Part of the Turkic population stays in Mongolia when the branch turns west in 200 BC.
        const remain=r.id==='hk_turk_dogu';
        const fade = Math.min(1,Math.max(0,remain ? S.year+200 : age)/400), stay=D.settled[r.id];
        if (!stay) placeArea(field,section.end,14+progress*14-17*fade,angle,1-.68*fade,.48+.18*progress);
        else {
          const [size,n0,n1,least]=[].concat(stay);
          const start=({tr_bati:44,hk_bask_bati:D.settled.hk_bask_bati[0]})[r.id]??28;
          const radius=(least ? size-(size-least)*ramp(n0,n1) : size)*fade+start*(1-fade);
          const turned=change && layerState.languages ? change.share*ramp(change.y0,change.y1) : 0;
          const strength=remain ? .8*fade : 1-.2*fade;
          placeArea(field,section.end,progress<1 ? 14+progress*(start-14) : radius,angle,strength*(1-turned),.48+.18*progress+.08*fade);
          if (turned) { // aynı noktalar tek tek yeni dilin rengine geçer
            placeArea(change.field,section.end,radius,angle,strength,field.aspect);
            change.field.from=strength*(1-turned);
          }
        }
      }
      change?.field.classList.toggle('off',!moving || !layerState.languages || S.year<=change.y0);
    }
    if (vis) shown.add(r.id);
    if (vis && progress === 1) reached.add(r.id);
  }
  branchFrame(shown);
  localFrame(hyp);
  layoutLabels();
  drawSamples();
  if (eventsPanel.hidden && samplesPanel.hidden) timeDetails.removeAttribute('tabindex');
  else timeDetails.tabIndex = 0;
  gEnd.textContent = '';
  if (S.fam && !S.route) for (const r of D.routes) if (reached.has(r.id) && homeOf[r.h].f === S.fam && (S.year === null || S.year - (r.y1 ?? r.y0) <= 150)) {
    const t = el('text', { x: r.b[0], y: r.b[1] - 8, class: 'hl-end on', 'data-fam': S.fam, 'text-anchor': 'middle' }, gEnd);
    t.textContent = endName(r.to);
  }
  $$('.hl-gt', gGen).forEach(t => {
    const vis = t.dataset.r ? reached.has(t.dataset.r) : (homeInYear(homeOf[t.dataset.h]) && (hyp ? t.dataset.h === hyp.id : homeOf[t.dataset.h].site));
    t.classList.toggle('off', !vis);
  });
  setCompare(hyp);
  drawGuide();
  if (fromFam === true) zoomTo(S.route ? routeBox(routeOf[S.route]) : S.fam ? famBox(S.fam) : FULL, 550);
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
  drawCard(hyp);
  lanes?.draw({ year: S.year, fam: S.fam, route: S.route });
  cogLinks.hidden = !S.fam;
  if (S.fam) {
    for (const link of cogLinks.querySelectorAll('a')) link.hash = 'family-' + S.fam;
    const detailKey = hyp ? hyp.id + (earlyAt(hyp) ? ':early' : '') : null;
    if (hyp && detHyp !== detailKey) { detHyp = detailKey; detail(hyp); }
  } else { det.innerHTML = ''; detHyp = null; }
}
let detHyp = null, lastAnim = '';

// ---- seçim paneli: aile, kol, yayınlardaki öneriler ----
// Kolun haritadaki dilleri; boş liste, sitede o kola ait sözcük olmadığını gösterir.
const routeLangs = {
  aa_berberi:['Berber'], aa_sami_akad:['Akkadian'], hk_pia_anadolu:['Hittite'], hk_pia_kanes:['Hittite'], hk_pia_tohar:['Tocharian'],
  hi_yam_guney:['Armenian'], hi_yunan:['Ancient Greek'], hi_sintasta:['Sanskrit'], hi_hintiran:['Sanskrit'],
  hk_ural_fenno:['Finnish','Sami'], hk_ural_ugor:['Khanty','Hungarian'], hk_ural_macar:['Hungarian'], hk_ural_samoyed:['Nenets'],
  hk_turk_dogu:['Old Turkic'], hk_turk_ogur:['Volga Bulgar','Chuvash'], hk_bask_bati:['Basque'], hk_tirsen_etruria:['Etruscan'],
  hk_nah_kuzey:['Chechen','Ingush'], mo_imparatorluk:['Mongolian']
};
const words = window.hlWords?.({ root: wordsBox, data: D.words, TR });
const familyRoutes = f => D.routes.filter(r => homeOf[r.h].f === f && homeOf[r.h].site && r.y0 !== null).sort((a, b) => a.y0 - b.y0);
const routeTitle = r => r.from + ' → ' + r.to;
const hue = f => ' data-fam="' + f + '"';
let cardKey = '';
function drawCard(hyp) {
  const key = [S.fam, S.route, S.hyp].join('/');
  timeDetails.classList.toggle('off', !!S.route);
  if (key === cardKey) return;
  cardKey = key;
  card.hidden = !S.fam;
  const r = routeOf[S.route];
  if (!r) { wordsBox.hidden = true; words?.hide(); more.innerHTML = ''; }
  if (!S.fam) { card.innerHTML = ''; return; }
  if (r) {
    const own = D.events.filter(e => e.id === 'cause_' + r.id || e.routes.includes(r.id) || e.shift?.routes.includes(r.id));
    const first = own.find(e => e.id === 'cause_' + r.id) || own[0], rest = own.filter(e => e !== first);
    const tell = e => '<p class="hlp__e"><b>' + esc(e.title) + ' (' + esc(e.at !== undefined ? years(e.at, null) : years(e.y0, e.y1)) + ')</b> ' + esc(eventKind[e.kind][TR ? 1 : 0]) + ' ' + esc(e.note)
      + (e.url ? ' <a href="' + esc(e.url) + '" rel="noopener">' + (e.kind === 'model' ? hkT('Background source', 'Bağlam kaynağı') : L.src) + '</a>' : '') + '</p>';
    card.innerHTML = '<button type="button" class="atlas-route" data-act="back">← ' + esc(D.fams[S.fam - 1]) + ': ' + hkT('all paths', 'bütün yollar') + '</button>'
      + '<h2 class="hlp__t"' + hue(S.fam) + '>' + esc(routeTitle(r)) + '</h2><p class="hlp__d">' + esc([r.name, years(r.y0, r.y1)].join(', ')) + '</p>'
      + '<p class="hlp__acts"><button type="button" class="hlseg__b" data-act="play">' + hkT('Play this path', 'Bu yolu oynat') + '</button><button type="button" class="hlseg__b" data-act="start">' + hkT('Go to departure', 'Başlangıca git') + '</button></p>'
      + (first ? tell(first) : '');
    more.innerHTML = (rest.length ? '<details class="hlp__src"><summary>' + hkT('Other interactions', 'Diğer etkileşimler') + ' (' + rest.length + ')</summary>' + rest.map(tell).join('') + '</details>' : '')
      + (r.note || r.src ? '<details class="hlp__src"><summary>' + hkT('Note and source', 'Not ve kaynak') + '</summary><p>' + esc(r.note) + '</p><p>' + esc(r.src) + dois(r.doi) + '</p></details>' : '');
    wordsBox.hidden = false;
    words?.show(S.fam, routeLangs[r.id] || []);
    panelEl.scrollTop = 0;
    return;
  }
  const site = D.homes.find(h => h.f === S.fam && h.site), others = D.homes.filter(h => h.f === S.fam && !h.site);
  const away = hyp && !hyp.site;
  card.innerHTML = '<h2 class="hlp__t"' + hue(S.fam) + '>' + esc(D.fams[S.fam - 1]) + '</h2><p class="hlp__d">' + esc(away ? hyp.hyp : site.hyp) + '</p>'
    + (away ? '<p class="hlp__e">' + esc([years(hyp.y0, hyp.y1) || hyp.dn, hyp.who].filter(Boolean).join('. ')) + '</p>' : '')
    + '<p class="hlp__acts"><button type="button" class="hlseg__b" data-act="compare" aria-pressed="' + !!away + '">' + (away ? hkT('Back to this site’s homeland', 'Sitenin anavatanına dön') : hkT('Compare with the literature', 'Literatürle karşılaştır')) + '</button></p>'
    + (away ? '<h3 class="hlp__s">' + hkT('Published proposals', 'Yayınlardaki öneriler') + '</h3><ul class="hlp__list">' + others.map(h => '<li><button type="button" data-h="' + esc(h.id) + '" aria-pressed="' + (h === hyp) + '">' + esc(h.hyp) + '</button><span>' + esc(years(h.y0, h.y1)) + '</span></li>').join('') + '</ul>'
      : '<h3 class="hlp__s">' + L.routes + '</h3><ul class="hlp__list">' + familyRoutes(S.fam).map(x => '<li><button type="button" data-r="' + esc(x.id) + '">' + esc(routeTitle(x)) + '</button><span>' + esc(years(x.y0, x.y1)) + '</span></li>').join('') + '</ul>');
}
const panelEl = $('#hlPanel');
card.addEventListener('click', ev => {
  const b = ev.target.closest('button');
  if (!b) return;
  if (b.dataset.r) pickRoute(b.dataset.r);
  else if (b.dataset.h) pickHyp(b.dataset.h);
  else if (b.dataset.act === 'back') pickRoute(null);
  else if (b.dataset.act === 'start') { stopPlay(false); seek(stepOf(routeOf[S.route].y0)); syncAddress(); }
  else if (b.dataset.act === 'play') { stopPlay(false); seek(stepOf(routeOf[S.route].y0)); playBtn.click(); }
  else {
    const site = D.homes.find(h => h.f === S.fam && h.site), away = S.hyp && !homeOf[S.hyp].site;
    pickHyp(away ? site.id : D.homes.find(h => h.f === S.fam && !h.site).id);
  }
  if (!card.contains(document.activeElement)) card.querySelector(b.dataset.act ? '[data-act="' + b.dataset.act + '"]' : b.dataset.h ? '[data-h="' + b.dataset.h + '"]' : '[data-act]')?.focus({ preventScroll: true });
});
for (const [type, on] of [['pointerover', true], ['pointerout', false], ['focusin', true], ['focusout', false]]) card.addEventListener(type, ev => {
  const id = ev.target.closest('[data-r]')?.dataset.r;
  if (!id) return;
  guided = on ? id : '';
  drawGuide();
});
let guided = '';
function drawGuide() {
  const r = routeOf[guided || S.route];
  gGuide.classList.toggle('off', !r);
  if (!r) return;
  gGuide.style.setProperty('--c', 'var(--f' + homeOf[r.h].f + ')');
  guideCase.setAttribute('d', routeCurves[r.id].d);
  guideLine.setAttribute('d', routeCurves[r.id].d);
}
function pickRoute(id) {
  const r = routeOf[id];
  guided = '';
  if (r) { S.fam = homeOf[r.h].f; S.hyp = r.h; }
  S.route = r ? id : null;
  draw(true);
  syncAddress();
}
function selectFamily(f) {
  S.fam = f;
  S.route = null;
  const homes = D.homes.filter(h => h.f === f);
  S.hyp = (homes.find(h=>h.site && homeInYear(h)) || homes.find(h => h.site) || homes[0])?.id ?? null;
}
function pickFam(f) {
  selectFamily(S.fam === f ? 0 : f);
  draw(true);
  syncAddress();
}
function pickHyp(id, writeAddress=true) {
  const h = homeOf[id]; if (!h) return;
  const famChanged = S.fam !== h.f;
  S.fam = h.f; S.hyp = id; S.route = null;
  draw(famChanged ? true : 'hyp');
  if (writeAddress) syncAddress();
}
$$('.maplegend__b').forEach(b => b.addEventListener('click', () => { if (+b.dataset.fam || S.fam) pickFam(+b.dataset.fam || S.fam); }));
ringList.addEventListener('click', ev => { const b = ev.target.closest('button[data-h]'); if (b) pickHyp(b.dataset.h); });
const genLabel = document.createElement('label'), genBtn = document.createElement('input');
genBtn.type = 'checkbox';
genLabel.append(genBtn, ' ' + hkT('Genetic traces', 'Genetik izler'));
$('#options').append(genLabel);
genBtn.onchange = () => { S.gen = genBtn.checked; draw(); };
// Dili değişmiş topluluğa tıklamak yolun değil, yeni dilin ailesini seçer. Bir aile seçiliyken başka ailenin alanı ona geçirir.
function pickTurned(ev) {
  const node = ev.type === 'click' && crowdAt(ev.clientX, ev.clientY).node;
  if (!node?.turned && !(S.fam && node?.zone && node.family)) return false;
  if (S.fam !== node.family) pickFam(node.family);
  return true;
}
const onMark = ev => {
  const n = ev.target.closest('.hl-home,.hl-ghost,.hl-route,.hl-hit,.hl-ringmark');
  if (!n || pickTurned(ev)) return;
  if (n.dataset.r && homeOf[n.dataset.h].site) { pickRoute(n.dataset.r); return; }
  if (n.dataset.h) pickHyp(n.dataset.h);
};
layer.addEventListener('click', onMark);
// boş haritaya tıklamak seçimi kaldırır (sürükleme sonrası tıklama yukarıda yakalanır)
svg.addEventListener('click', ev => { if (ev.target.closest('.hl-home,.hl-ghost,.hl-route,.hl-hit,.hl-ringmark') || pickTurned(ev)) return;
  const nearby = D.homes.filter(h=>!homeEls[h.id].classList.contains('off')).map(h=>{
    const rect = homeEls[h.id].getBoundingClientRect();
    return {h,d:Math.hypot(ev.clientX-rect.left-rect.width/2,ev.clientY-rect.top-rect.height/2)};
  }).sort((a,b)=>a.d-b.d)[0];
  if (nearby?.d<=17) pickHyp(nearby.h.id);
  else if (S.fam) pickFam(S.fam); });
// Kaydırıcı takvim yıllarını gösterir; ilerleyen oklar tarih aralığından hareketle şematiktir.
function sharedAddress() {
  const opts=new URLSearchParams();
  opts.set('v','2');
  opts.set('layers',layerNames.filter(([key])=>layerState[key]).map(([key])=>key).join(','));
  opts.set('view',(animTarget||V).slice(0,3).map(n=>n.toFixed(2)).join(','));
  opts.set('period',[fromInput.value,toInput.value].join(','));
  opts.set('speed',$('#speed').value);
  opts.set('flags',[S.gen,$('#slow').checked,$('#loop').checked].map(Number).join(''));
  if (selectedEvent) opts.set('event',selectedEvent);
  if (S.route) opts.set('route',S.route);
  const link=new URL(location.href);
  link.hash=(location.hash==='#hl-map' ? '#all/'+D.timeline.start : location.hash.split('?')[0])+'?'+opts;
  return link.href;
}
function restoreOptions(params) {
  if (!params.has('layers')) return;
  const layers=params.get('layers').split(',');
  if(!params.has('v')) layers.push('people','languages');
  for (const [key] of layerNames) {
    layerState[key]=layers.includes(key);
    $('[data-layer="'+key+'"]').checked=layerState[key];
  }
  const [a,b]=(params.get('period')||'').split(',').map(Number);
  if (Number.isInteger(a) && Number.isInteger(b) && a && b && a>=D.timeline.start && b<=D.timeline.end && a<b) {
    fromInput.value=a;
    toInput.value=b;
  }
  const speed=params.get('speed');
  if (['.5','1','2'].includes(speed)) $('#speed').value=speed;
  const flags=params.get('flags');
  if (/^[01]{3}$/.test(flags)) {
    S.gen=flags[0]==='1';
    genBtn.checked=S.gen;
    $('#slow').checked=flags[1]==='1';
    $('#loop').checked=flags[2]==='1';
  }
}
function syncAddress() {
  const alternative = S.hyp && homeOf[S.hyp] !== D.homes.find(h=>h.f===S.fam && h.site);
  const suffix = alternative ? '/' + S.hyp : '';
  const hash = !S.fam && S.year === D.timeline.start ? '#hl-map' : '#' + familyKeys[S.fam] + '/' + (S.year ?? 'all') + suffix;
  if (location.hash !== hash) history.replaceState(history.state, '', hash);
}
function seek(step) {
  const next = step === null ? null : yearAt(step);
  if (S.fam===5 && homeOf[S.hyp]?.site && next!==null) {
    S.hyp = 'hk_mogol';
  }
  if (step !== null) slider.value = step;
  slider.classList.toggle('is-neutral', next === null);
  yearInput.value = next ?? '';
  dateBadge.hidden = next === null;
  dateBadge.textContent = years(next);
  timeDetails.hidden = next === null;
  slider.setAttribute('aria-valuetext', next === null ? allDates.textContent : years(next));
  allDates.setAttribute('aria-pressed', String(next === null));
  yearLabel.textContent = next === null ? allDates.textContent : years(next);
  if (next !== S.year) { S.year = next; draw(); }
}
function readAddress() {
  if (!location.hash || location.hash === '#hl-map') {
    selectFamily(0);
    seek(0);
    draw(true);
    return;
  }
  const match = /^#([a-z-]+)\/(all|-?\d+)(?:\/([a-z_0-9]+))?$/.exec(location.hash.split('?')[0]);
  if (!match) return;
  const fam = familyKeys.indexOf(match[1]), year = match[2] === 'all' ? null : Number(match[2]);
  if (fam < 0 || year === 0 || (year !== null && (year < D.timeline.start || year > D.timeline.end))) return;
  const params=new URLSearchParams(location.hash.split('?')[1]||'');
  restoreOptions(params);
  selectFamily(fam);
  if (match[3] && homeOf[match[3]]?.f===fam) pickHyp(match[3],false);
  const shared=routeOf[params.get('route')];
  if (shared && homeOf[shared.h].f===fam && homeOf[shared.h].site) { S.route=shared.id; S.hyp=shared.h; }
  seek(year === null ? null : ordinal(year) - firstDay);
  draw(true);
  const view=(params.get('view')||'').split(',').map(Number);
  if (view.length===3 && view.every(Number.isFinite) && view[2]>0) {
    stopAnim();
    applyView([...view,view[2]/AR]);
  }
  const item=[...eventList.children].find(li=>li.dataset.event===params.get('event'));
  if (item) showEvent(item);
  box.scrollIntoView({behavior:'instant',block:'start'});
}
slider.max = lastStep;
$('#hlFirstYear').textContent = years(D.timeline.start);
$('#hlLastYear').textContent = years(D.timeline.end);
let shareTimer = 0;
slider.addEventListener('input', () => {
  stopPlay();
  seek(slider.valueAsNumber);
  clearTimeout(shareTimer);
  shareTimer = setTimeout(syncAddress, 120);
});
slider.addEventListener('change', () => { clearTimeout(shareTimer); syncAddress(); });
allDates.addEventListener('click', () => { stopPlay(); seek(null); syncAddress(); });
const fromInput = $('#fromYear'), toInput = $('#toYear'), yearInput = $('#atlasYear');
const status = $('#atlasStatus');
let messageTimer;
function flash(text) {
  clearTimeout(messageTimer);
  status.textContent = text;
  messageTimer = setTimeout(()=>{ if (status.textContent===text) status.textContent=''; },3500);
}
const stepOf = year => ordinal(year) - firstDay;
for (const input of [fromInput,toInput,yearInput]) {
  input.min = D.timeline.start;
  input.max = D.timeline.end;
}
function interval() {
  const start = fromInput.valueAsNumber, end = toInput.valueAsNumber;
  if (!start || !end || !fromInput.validity.valid || !toInput.validity.valid || start>=end) {
    $('#tools').open = true;
    status.textContent = hkT('Enter a valid period. Skip year zero.','Geçerli bir aralık girin. Sıfır yılını atlayın.');
    return null;
  }
  status.textContent = '';
  return [stepOf(start),stepOf(end)];
}
let stops = [], stopKey = '', highlights = [], battles = [];
function milestones() {
  const key = [S.fam,S.hyp,layerState.events,layerState.samples,layerState.model].join('/');
  if (stopKey === key) return;
  stopKey = key;
  const routes = D.routes.filter(r=>S.hyp ? r.h===S.hyp : homeOf[r.h].site);
  const events = D.events.filter(relevantEvent);
  highlights = events.flatMap(e=>e.cause ? [e.at] : [e.y0,e.y1]).filter(Number.isInteger).map(stepOf);
  battles = events.filter(e=>e.battle).map(e=>stepOf(e.y0));
  const phases = D.homes.filter(h=>h.site && (!S.fam || S.fam===h.f));
  const dates = [...phases,...routes,...events,...(layerState.samples ? D.samples : [])].flatMap(r=>[r.y0,r.y1]);
  stops = [...new Set(dates.concat(events.map(e=>e.at)).filter(y=>Number.isInteger(y) && y>=D.timeline.start && y<=D.timeline.end).map(stepOf))].sort((a,b)=>a-b);
  const ticks = $('#atlasTicks');
  ticks.replaceChildren();
  for (const step of stops) {
    const tick = document.createElement('i');
    tick.style.left = step*100/lastStep+'%';
    tick.title = years(yearAt(step));
    ticks.append(tick);
  }
}
function jump(forward) {
  stopPlay();
  const bounds = interval();
  if (!bounds) return;
  const [a,b] = bounds;
  const position = S.year===null ? (forward?a-1:b+1) : slider.valueAsNumber;
  const candidates = stops.filter(s=>s>=a && s<=b);
  seek(forward ? candidates.find(s=>s>position) ?? b : candidates.reverse().find(s=>s<position) ?? a);
  syncAddress();
}
$('#prevEvent').onclick = ()=>jump(false);
$('#nextEvent').onclick = ()=>jump(true);
$('#clearRange').onclick = ()=>{
  stopPlay();
  fromInput.value = D.timeline.start;
  toInput.value = D.timeline.end;
  status.textContent = '';
};
for (const input of [fromInput,toInput]) input.onchange = ()=>{
  stopPlay();
  const bounds = interval();
  if (bounds) { seek(bounds[0]); syncAddress(); }
};
yearInput.onchange = ()=>{
  stopPlay();
  if (!yearInput.valueAsNumber || !yearInput.validity.valid) {
    yearInput.value = S.year ?? '';
    status.textContent = hkT('Enter a year within the scale, excluding zero.','Ölçek içinde sıfırdan farklı bir yıl girin.');
    return;
  }
  status.textContent = '';
  seek(stepOf(yearInput.valueAsNumber));
  syncAddress();
};
function advance(position, elapsed) {
  const close = $('#slow').checked && highlights.some(t=>Math.abs(t-position)<65);
  // Keep a one-year marker legible in both playback and exported frames.
  if (close && battles.includes(Math.floor(position))) {
    return Math.min(Math.floor(position)+1,position+elapsed*Number($('#speed').value)/1100);
  }
  const rate = close ? .10 : position<stepOf(D.timeline.movement) ? 3.5 : .55;
  const next = position + elapsed * rate * Number($('#speed').value);
  return stops.find(s=>s>position && s<next) ?? next;
}
playBtn.addEventListener('click', () => {
  if (playT) { stopPlay(); return; }
  const bounds = interval();
  if (!bounds) return;
  let [a,b] = bounds;
  const chosen = routeOf[S.route];
  if (chosen) { a = Math.max(a,stepOf(chosen.y0)); b = Math.min(b,stepOf(chosen.y1 ?? chosen.y0)+120); }
  const firstRoute = Math.min(...D.routes.filter(r=>r.h===S.hyp && r.y0!==null && stepOf(r.y1??r.y0)>=a).map(r=>stepOf(r.y0)));
  const selectedStart = !chosen && S.fam && firstRoute<b && a===0 && b===lastStep ? Math.max(a,firstRoute) : a;
  let pos = S.year===null || slider.valueAsNumber>=b || slider.valueAsNumber<a ? selectedStart : slider.valueAsNumber;
  let last = performance.now(), shared = last;
  seek(pos);
  syncAddress();
  playBtn.setAttribute('aria-pressed','true');
  playBtn.textContent = playBtn.dataset.stop;
  playT = setInterval(()=>{
    const now = performance.now();
    pos = Math.min(b,advance(pos,Math.min(100,now-last)));
    last = now;
    seek(Math.floor(pos));
    if (now-shared>800) { syncAddress(); shared=now; }
    if (pos>=b) {
      if ($('#loop').checked) pos = selectedStart;
      else stopPlay();
    }
  },40);
});
$('#share').onclick = async ()=>{
  stopPlay();
  syncAddress();
  const link=sharedAddress();
  try {
    await navigator.clipboard.writeText(link);
    flash(hkT('Link copied','Bağlantı kopyalandı'));
  } catch { status.textContent = link; }
};
function updateFull() {
  const active = document.fullscreenElement===box || box.classList.contains('theatre');
  for (const name of ['aria-label','title']) $('#full').setAttribute(name,active ? hkT('Exit full screen','Tam ekrandan çık') : hkT('Full screen','Tam ekran'));
  $('#full').setAttribute('aria-pressed',String(active));
  layoutLabels();
}
function exitStage() {
  box.classList.remove('clean','theatre');
  if (document.fullscreenElement===box) document.exitFullscreen();
  updateFull();
}
async function expand(clean) {
  if (document.fullscreenElement===box || box.classList.contains('theatre')) {
    if (!clean) { exitStage(); return; }
  } else {
    try { await box.requestFullscreen(); }
    catch { box.classList.add('theatre'); }
  }
  box.classList.toggle('clean',clean);
  box.scrollTop = 0;
  updateFull();
}
$('#full').onclick = ()=>expand(false);
$('#present').onclick = ()=>expand(true);
document.addEventListener('fullscreenchange',()=>{
  if (!document.fullscreenElement) box.classList.remove('clean');
  updateFull();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape') exitStage();});
stage.addEventListener('click',e=>{
  if (box.classList.contains('clean')) { e.stopPropagation(); exitStage(); }
},true);
// Render the same SVG state with resolved theme colours, independent of page styles.
async function paint(canvas,plain) {
  const ctx = canvas.getContext('2d'), theme = getComputedStyle(stage);
  const land = await snapshot(base,canvas,plain), marks = await snapshot(svg,canvas,plain);
  const fit = Math.min(canvas.width/V[2],canvas.height/V[3]), x = (canvas.width-V[2]*fit)/2, y = (canvas.height-V[3]*fit)/2;
  ctx.fillStyle = theme.getPropertyValue('--sea');
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x,y,V[2]*fit,V[3]*fit);
  ctx.clip();
  ctx.fillStyle = theme.getPropertyValue('--sea');
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(land,0,0);
  drawDots(ctx,{x,y,fit,unit:Math.min(canvas.width,canvas.height)/620,plain});
  ctx.drawImage(marks,0,0);
  ctx.restore();
  if (!plain) {
    ctx.fillStyle = theme.getPropertyValue('--ink');
    ctx.font = '600 32px sans-serif';
    ctx.fillText(yearLabel.textContent,40,65);
    ctx.font = '22px serif';
    ctx.fillText('hiç kimse',40,canvas.height-40);
  }
  if (statesNow().length) { // CC BY: sınırlar göründükçe kaynak görselin üstünde de yazar
    ctx.save();
    ctx.fillStyle = theme.getPropertyValue('--ink'); ctx.font = '18px sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(hkT('Borders: Cliopatria (CC BY 4.0), simplified','Sınırlar: Cliopatria (CC BY 4.0), sadeleştirildi'),canvas.width-40,canvas.height-40);
    ctx.restore();
  }
}
async function snapshot(source,canvas,plain) {
  const clone = source.cloneNode(true);
  const copies = $$('*',clone);
  const props = ['fill','stroke','stroke-width','stroke-linecap','stroke-dasharray','opacity','fill-opacity','stroke-opacity','stop-color','stop-opacity','font-size','font-weight','paint-order','display','r'];
  $$('*',source).forEach((node,i)=>{
    const copy = copies[i], style = getComputedStyle(node);
    if (style.display==='none' || (plain && node.localName==='text')) { copy.remove(); return; }
    copy.removeAttribute('style');
    for (const name of props) {
      if (name==='r' && node.localName!=='circle') continue;
      const value = style.getPropertyValue(name).replace(/url\("[^"]*#/g,'url("#');
      if (value) copy.style.setProperty(name,value);
    }
  });
  if (plain) $('.hl-labs',clone)?.remove();
  clone.setAttribute('width',canvas.width);
  clone.setAttribute('height',canvas.height);
  clone.setAttribute('preserveAspectRatio','xMidYMid meet');
  clone.style.fontFamily = 'sans-serif';
  const image = new Image();
  image.src = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(clone));
  await image.decode();
  return image;
}
function download(blob,name) {
  if (!blob?.size) throw Error('empty');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
// WebM with millisecond timecodes and one cluster per VP8 keyframe.
function movieFile(frames, width, height) {
  const bytes = (...values)=>new Uint8Array(values);
  const uint = (n,len=1)=>Uint8Array.from({length:len},(_,i)=>Math.floor(n/256**(len-i-1))%256);
  function tag(id,...parts) {
    const data = new Blob(parts);
    let size = 1;
    while (data.size>=128**size-1) size++;
    return new Blob([uint(id,Math.ceil(Math.log2(id+1)/8)),uint(128**size+data.size,size),data]);
  }
  const header = tag(0x1a45dfa3,tag(0x4282,'webm'),tag(0x4287,bytes(2)),tag(0x4285,bytes(2)));
  const duration = new DataView(new ArrayBuffer(8));
  duration.setFloat64(0,frames.length*40);
  const info = tag(0x1549a966,tag(0x2ad7b1,uint(1000000,3)),tag(0x4489,duration),tag(0x4d80,'Atlas'),tag(0x5741,'Atlas'));
  const track = tag(0x1654ae6b,tag(0xae,tag(0xd7,bytes(1)),tag(0x73c5,bytes(1)),tag(0x83,bytes(1)),
    tag(0x86,'V_VP8'),tag(0x23e383,uint(40000000,4)),tag(0xe0,tag(0xb0,uint(width,2)),tag(0xba,uint(height,2)))));
  const clusters = [];
  let start,blocks;
  function finish() { if (blocks) clusters.push(tag(0x1f43b675,tag(0xe7,uint(start,4)),...blocks)); }
  frames.forEach(({key,data},i)=>{
    if (key) { finish(); start=i*40; blocks=[]; }
    blocks.push(tag(0xa3,bytes(0x81),uint(i*40-start,2),bytes(key?128:0),data));
  });
  finish();
  return new Blob([header,tag(0x18538067,info,track,...clusters)],{type:'video/webm'});
}
async function encodeMap(canvas,start,end,render,cancelled) {
  const frames = [];
  let failure;
  const encoder = new VideoEncoder({
    error:e=>{failure=e;},
    output:chunk=>{
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      frames.push({key:chunk.type==='key',data});
    }
  });
  try {
    encoder.configure({codec:'vp8',width:canvas.width,height:canvas.height,bitrate:6000000,framerate:25,latencyMode:'realtime'});
    let count=0;
    for (let pos=start;!cancelled();pos=Math.min(end,advance(pos,40))) {
      await render(pos);
      const frame = new VideoFrame(canvas,{timestamp:count*40000,duration:40000});
      try { encoder.encode(frame,{keyFrame:count%50===0}); } finally { frame.close(); }
      count++;
      if (encoder.encodeQueueSize>6) await encoder.flush();
      if (failure) throw failure;
      if (pos>=end) break;
    }
    if (cancelled()) return;
    await encoder.flush();
    if (frames.length!==count) throw Error('Missing frames');
    download(movieFile(frames,canvas.width,canvas.height),'hickimse.webm');
  } finally {
    if (encoder.state!=='closed') encoder.close();
  }
}
async function exportMap(movie) {
  stopPlay();
  const bounds = interval();
  if (!bounds) return;
  const [start,end] = bounds;
  const initial = S.year, plain = $('#noText').checked;
  const landscape = $('#ratio').value==='16';
  const canvas = document.createElement('canvas');
  canvas.getContext('2d',{willReadFrequently:true});
  canvas.width = landscape ? 1920 : 1080;
  canvas.height = landscape ? 1080 : 1920;
  $('#tools').open = false;
  stopAnim();
  let cancelled=false;
  const cancel = document.createElement('button');
  cancel.className = 'hlseg__b';
  cancel.textContent = hkT('Cancel','İptal');
  cancel.onclick = ()=>{cancelled=true;};
  const timeline = document.createElement('span');
  status.replaceChildren(timeline,cancel);
  const controls = [bar,stage,timebar,$('.maplegend',box),panelEl];
  controls.forEach(node=>node.inert=true);
  try {
    if (!movie) {
      await paint(canvas,plain);
      download(await new Promise(resolve=>canvas.toBlob(resolve)),'hickimse.png');
    } else {
      await encodeMap(canvas,start,end,async pos=>{
        seek(Math.floor(pos));
        timeline.textContent = hkT('Recording ','Kayıt ')+Math.floor(100*(pos-start)/(end-start))+'% ';
        await paint(canvas,plain);
      },()=>cancelled);
    }
    flash(cancelled ? hkT('Cancelled','İptal edildi') : hkT('Export complete','Dışa aktarıldı'));
  } catch {
    status.textContent = hkT('Export failed. Check browser recording support.','Dışa aktarma başarısız. Tarayıcının kayıt desteğini kontrol edin.');
  } finally {
    controls.forEach(node=>node.inert=false);
    seek(initial===null?null:stepOf(initial));
  }
}
$('#png').onclick = ()=>exportMap(false);
$('#video').onclick = ()=>exportMap(true);
document.addEventListener('visibilitychange', () => { if (document.hidden) stopPlay(); });
window.addEventListener('hashchange', () => {
  clearTimeout(shareTimer);
  stopPlay(false);
  readAddress();
});
bar.hidden = false;
const lanes = window.hlLanes?.({ root: $('#hlLanes'), data: D, TR, ordinal, years,
  onSeek: (year, final) => { stopPlay(false); seek(stepOf(year)); if (final) syncAddress(); },
  onPick: (id, family) => { if (id) pickRoute(id); else pickFam(family); } });
// Sürgü, altındaki aile şeritleriyle aynı eksene oturur.
function alignRail() {
  if (!lanes) return;
  lanes.resize();
  const { left, right } = lanes.plot();
  rail.style.marginLeft = left - 9 + 'px';
  rail.style.width = right - left + 18 + 'px';
  $('.hltime__scale').style.marginLeft = left + 'px';
}
wide.addEventListener('change', () => { setFrame(); applyView(S.fam ? famBox(S.fam) : FULL); });
fromInput.value = D.timeline.start;
toInput.value = D.timeline.end;
timebar.hidden = false;
alignRail();
seek(0);

new ResizeObserver(() => { shownSize = null; layoutLabels(); drawDots(); alignRail(); }).observe(box);
new ResizeObserver(() => { shownSize = null; layoutLabels(); drawDots(); }).observe(svg);
layer.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onMark(ev); } });
applyView(FULL);
draw();
readAddress();
loadStates();
loadZones().catch(() => {}); // alanlar yüklenmezse harita topluluk noktalarıyla çalışır
if (document.fonts) document.fonts.ready.then(() => { sizes.clear(); layoutLabels(); });
})();
