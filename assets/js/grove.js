(()=>{
const q=s=>document.querySelector(s),canvas=q('canvas'),ctx=canvas.getContext('2d'),main2d=ctx,main=q('.grove'),words=q('.words'),guide=q('.guide'),low=matchMedia('(prefers-reduced-motion:reduce)'),img={};
if(!ctx || !window.foliage?.length || !window.leafTargets?.length)return;
/* Akıcılık (Firefox ve LibreWolf tuvali işlemcide çizer): ağaç ve kökler bir kez resme çizilir, benzer
   parçalar tek seferde boyanır, tuval büyüklüğü sınırlıdır ve cihaz yetişemezse çözünürlük kendiliğinden düşer.
   Firefox'ta kaydırma baştan bir kademe düşük çizilir; durunca tam çözünürlüğe döner. */
const version=new URL(document.currentScript.src).search;
let w,h,d,small,still=0,rest=true,p=-1,start=0,max=0,queued=false,seed=5,quality=CSS.supports('-moz-appearance','none')?.72:1,last=0,slow=[],ready=false;
const roots=[],targets=window.leafTargets;
const rand=()=> (seed=seed*16807%2147483647)/2147483647,pi=Math.PI,clip=t=>Math.min(1,Math.max(0,t)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>(t=clip(t),t*t*(3-2*t)),s=(a,b)=>ease((p-a)/(b-a));
const leaves=window.foliage.map(([x,y,a,color],i)=>({x,y,a:a*pi/180,color,v:rand(),u:rand(),f:rand()}));
leaves.sort((a,b)=>a.x-b.x);
const theme=()=>document.documentElement.dataset.theme==='dark'?'night':'day';
/* Kaydırmanın temposu: [buraya kadar, ağırlık]; ağırlığı büyük bölümde sahne daha uzun durur */
const END=7.15,pace=[[.955,.58],[1.005,3],[1.3,.7],[2,.55],[2.5,.75],[2.95,.7],[3.6,.75],[4.15,.9],[5.1,.6],[END,.53]],total=pace.reduce((a,[e,k],i)=>a+(e-(i?pace[i-1][0]:0))*k,0);
function scene(f){let left=clip(f)*total,from=0;for(const [e,k] of pace){if(left<=(e-from)*k)return from+left/k;left-=(e-from)*k;from=e}return END}
function place(v){let sum=0,from=0;for(const [e,k] of pace){sum+=(Math.min(v,e)-from)*k;if(v<=e)break;from=e}return sum/total}
function load(key){const name=key+'bare';if(img[name])return;const im=img[name]=new Image();im.onload=()=>{idle(()=>shrink(key));request()};im.src='/assets/img/grove/'+name+'.svg'+version}
/* Hafif güneş: ortası sıcak, kenarı belli belirsiz parlak bir hale. Ağacın, elin, öküzün ve kulenin arkasında hep aynı */
function halo(c,night,alpha,x=400,y=358,R=378){if(alpha<=0)return;const g=c.createRadialGradient(x,y,0,x,y,R),a=night?'#ffd18a':'#f9c765';
 [[0,'30'],[.45,'1f'],[.72,'17'],[.85,'24'],[.93,'0f'],[1,'00']].forEach(v=>g.addColorStop(v[0],a+v[1]));
 c.globalAlpha=clip(alpha);c.fillStyle=g;c.fillRect(x-R,y-R,2*R,2*R)}
function idle(f){'requestIdleCallback' in window?requestIdleCallback(f,{timeout:600}):setTimeout(f,60)}
/* Bir kez çizilip saklanan resimler */
const store={};
function sheet(W,H){const m=document.createElement('canvas');m.width=Math.ceil(W);m.height=Math.ceil(H);return m}
/* Büyük resim küçük çizilince ince dallar kesilir; yarı yarıya küçülen kopyalardan ekrandakine en yakını kullanılır */
function steps(m){const all=[m];while(m.width>500){const n=sheet(m.width/2,m.height/2),g=n.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(m,0,0,n.width,n.height);all.push(m=n)}return all}
function fit(all,wide){let best=all[0];for(const m of all)if(m.width>=wide*.8)best=m;return best}
function shrink(key){const m=sheet(small?1500:2600,(small?1500:2600)*.925);m.getContext('2d').drawImage(img[key+'bare'],0,0,m.width,m.height);store[key+'tree']=steps(m);request();idle(()=>grown(key))}
function tree(c,key){const all=store[key+'tree'],m=all?fit(all,800*c.getTransform().a):img[key+'bare'];if(m.width||m.naturalWidth){c.imageSmoothingQuality='high';c.drawImage(m,0,0,800,740)}}
const RX=-330,RY=505,RW=1460,RH=560;
function grown(key){const k=(small?1900:3000)/RW,m=sheet(RW*k,RH*k),g=m.getContext('2d');g.scale(k,k);g.translate(-RX,-RY);growth(g,key==='night',1e9);store[key+'roots']=steps(m);request();idle(()=>ask(0))}
/* Her kök ucuna doğru incelen bir şerittir; şeritler renk ve saydamlığa göre dört boyamada biter
   (Firefox'ta süreyi çizgi sayısı değil, boyama sayısı belirler) */
function growth(g,night,reach,alpha=1){
 for(let k=0;k<4;k++){
 const warm=k<2;g.beginPath();
 for(const r of roots){
 if(r.at>=reach||r.c<(night?.45:.4)!==warm||r.deep!==k%2)continue;
 const n=Math.min(16,(reach-r.at)/r.L*16),m=Math.ceil(n),f=n-m+1,e=r.edge,o=(m-1)*4,tip=v=>mix(e[o+v],e[o+4+v],f);
 g.moveTo(e[0],e[1]);for(let i=1;i<m;i++)g.lineTo(e[i*4],e[i*4+1]);
 g.lineTo(tip(0),tip(1));g.lineTo(tip(2),tip(3));
 for(let i=m-1;i>=0;i--)g.lineTo(e[i*4+2],e[i*4+3]);g.closePath()}
 g.globalAlpha=alpha*(warm?[.51,.62]:[.74,.88])[k%2];g.fillStyle=night?(warm?'#e7b568':'#92c7ad'):(warm?'#b3783c':'#645032');g.fill()}
}
/* Aynı renk ve saydamlıktaki noktalar birlikte boyanır */
const bins=new Map();
function put(col,al,x,y,r,H){const q=Math.round(clip(al)*8);if(!q)return;const k=col+q+(H?'k':'');let b=bins.get(k);if(!b)bins.set(k,b={col,al:q/8,box:!!H,at:[]});b.at.push(x,y,r,H||0)}
function flush(group=1,ctx=main2d){
 for(const b of bins.values()){ctx.globalAlpha=clip(b.al*group);ctx.fillStyle=b.col;const a=b.at;
 if(b.box){for(let i=0;i<a.length;i+=4)ctx.fillRect(a[i],a[i+1],a[i+2],a[i+3])}
 else{ctx.beginPath();for(let i=0;i<a.length;i+=4){ctx.moveTo(a[i]+a[i+2],a[i+1]);ctx.arc(a[i],a[i+1],a[i+2],0,pi*2)}ctx.fill()}}
 bins.clear()}
/* Yapraklar: renk başına üç katman */
const heap=new Map();
function leaf(col,layer,x,y,angle,r,top,bottom){const k=col+layer;let b=heap.get(k);if(!b)heap.set(k,b={col,at:[]});const C=Math.cos(angle),S=Math.sin(angle);
 b.at.push(x-C*r,y-S*r,x-.1*r*C+top*S,y-.1*r*S-top*C,x+C*r,y+S*r,x+.1*r*C-bottom*S,y+.1*r*S+bottom*C)}
function sweep(alpha){ctx.globalAlpha=clip(alpha);for(const b of heap.values()){const a=b.at;ctx.fillStyle=b.col;ctx.beginPath();for(let i=0;i<a.length;i+=8){ctx.moveTo(a[i],a[i+1]);ctx.quadraticCurveTo(a[i+2],a[i+3],a[i+4],a[i+5]);ctx.quadraticCurveTo(a[i+6],a[i+7],a[i],a[i+1])}ctx.fill()}heap.clear()}
function size(){
 d=Math.max(.7,Math.min(2,devicePixelRatio||1,Math.sqrt(2.6e6/(w*h)))*(rest?1:quality));
 canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
}
function measure(){
 const W=canvas.clientWidth,H=canvas.clientHeight;
 start=main.getBoundingClientRect().top+scrollY-parseFloat(getComputedStyle(q('.view')).top);
 max=Math.max(1,main.offsetHeight-H);
 if(W!==w||H!==h){w=W;h=H;small=w<=760;size()}
 request()
}
(function(){
 seed=773529810;
 function root(x,y,a,L,depth,at,thick){
 let points=[[x,y]],b=a;
 for(let i=1;i<=16;i++){b+=(rand()-.5)*.43+(a-b)*.14;x+=L/16*Math.sin(b);y+=L/16*Math.cos(b);points.push([x,y]);
 if(depth>0&&[6,11,15].includes(i))root(x,y,b*.71+(i===11?-1:1)*(.39+rand()*.85),L*(.32+rand()*.32),depth-1,at+i/16*L,thick*.52)}
 roots.push({points,L,at,thick,c:rand()})}
 for(let i=-6;i<=6;i++)root(400+i*4,523+Math.abs(i)*2,i*.235,142+rand()*92,4,rand()*28,3+rand()*6);
 for(const r of roots){
 r.deep=+(r.c<.45?r.c>.21:r.c>.7);r.edge=[];
 for(let i=0;i<=16;i++){const a=r.points[Math.max(0,i-1)],b=r.points[Math.min(16,i+1)],v=r.points[i],n=Math.hypot(b[0]-a[0],b[1]-a[1])||1,z=Math.max(.29,r.thick*(1-i/18))/2,dx=(b[1]-a[1])/n*z,dy=(a[0]-b[0])/n*z;r.edge.push(v[0]+dx,v[1]+dy,v[0]-dx,v[1]-dy)}}
})();
/* Biçimlerin satırları (y, x0, x1): toz bir biçimden kalkıp ötekine konar. bulut ve öküzü tools/gorsel/sahne.mjs yazar, kule elle ölçüldü */
const hulls={
cloud:[-321,-58,46,-321,54,64,-303,-129,-122,-303,-97,102,-303,106,115,-285,-151,-144,-285,-143,119,-267,-171,-21,-267,0,139,-249,-181,-29,-249,7,143,-231,-195,-106,-231,-75,-28,-231,8,60,-231,89,153,-213,-206,-104,-213,-69,-28,-213,9,54,-213,89,161,-195,-226,-99,-195,-63,-28,-195,11,50,-195,86,170,-177,-224,-163,-177,-149,-96,-177,-58,-27,-177,12,45,-177,83,185,-159,-230,-166,-159,-134,-90,-159,-52,-25,-159,13,41,-159,79,185,-141,-246,-239,-141,-231,-157,-141,-122,-85,-141,-46,-24,-141,14,36,-141,76,194,-123,-234,-148,-123,-110,-80,-123,-40,-22,-123,15,32,-123,73,204,-105,-241,-139,-105,-98,-76,-105,-33,-25,-105,70,213,-87,-248,-129,-87,66,223,-69,-236,-120,-69,64,226,-51,-238,-113,-51,63,135,-51,163,231,-51,235,243,-33,-239,-109,-33,65,118,-33,165,236,-15,-244,-107,-15,68,101,-15,153,246,3,-244,-106,3,141,241,21,-245,-105,21,130,240,39,-245,-104,39,120,236,57,-243,-100,57,112,230,75,-241,-95,75,101,230,93,-235,-89,93,86,215,111,-229,-80,111,70,203,129,-224,-71,129,59,186,147,-210,-63,147,52,170,165,-196,-58,165,48,162,183,-178,-56,183,49,160,201,-160,-58,201,52,145,219,-144,-63,219,58,132,237,-128,-68,237,64,116,255,-108,-75,255,74,85],
ox:[-157,118,130,-144,106,123,-144,231,243,-131,100,120,-131,237,256,-118,98,122,-118,237,260,-105,99,130,-105,231,260,-92,-186,143,-92,221,256,-79,-211,165,-79,203,247,-66,-248,232,-53,-257,-244,-53,-233,212,-40,-261,-251,-40,-239,213,-27,-263,-254,-27,-243,217,-14,-265,-256,-14,-245,224,-1,-267,-259,-1,-245,233,12,-269,-261,12,-244,246,25,-271,-263,25,-241,255,38,-273,-265,38,-236,254,51,-275,-267,51,-232,142,51,217,237,64,-277,-269,64,-225,134,77,-282,-268,77,-216,-123,77,-94,124,90,-289,-271,90,-205,-126,90,-57,116,103,-294,-278,103,-201,-122,103,-9,116,116,-206,-119,116,39,80,116,87,116,129,-211,-165,129,-148,-112,129,43,77,129,88,121,142,-215,-177,142,-138,-104,142,43,71,142,94,128,155,-212,-188,155,-127,-96,155,42,69,155,104,136,168,-214,-190,168,-118,-88,168,42,68,168,115,143,181,-217,-192,181,-107,-80,181,41,66,181,125,155,194,-221,-195,194,40,66,207,-225,-190,207,37,73],
};
function spread(name,turn){const a=hulls[name],step=16,sum=[];let all=0;for(let i=0;i<a.length;i+=3)sum.push(all+=a[i+2]-a[i+1]);
 return leaves.map((l,i)=>{const u=(l.u*31+i*turn)%1,k=sum.findIndex(v=>v>=u*all)*3;return [mix(a[k+1],a[k+2],(l.f*17+i*.618)%1),a[k]+(l.v-.5)*step]})}
function pair(from,to,order){const a=spread(from,.377).sort(order),b=spread(to,.711).sort(order);return a.map((v,i)=>[...v,...b[i]])}
const flights={ox:pair('cloud','ox',(a,b)=>a[0]-b[0])};
const clouds=spread('cloud',.529);
/* Yığındaki tuğlaların sırası: aynı işaret ya da iki sırlı tuğla yan yana ve üst üste gelmez (tuglalar.svg'deki göz numaraları) */
const pile=(()=>{const o=[],glazed=[1,3,8,11],row=r=>r*10-r*(r-1)/2;
for(let r=0;r<7;r++)for(let j=0;j<10-r;j++){const near=[j?o[row(r)+j-1]:-1,r?o[row(r-1)+j]:-1,r?o[row(r-1)+j+1]:-1],by=near.some(n=>glazed.includes(n));
 if(r===4&&(j===2||j===3))near.push(1);let best=0,low=1e9;for(let n=0;n<12;n++){if(near.includes(n)||by&&glazed.includes(n))continue;const used=o.filter(v=>v===n).length+leaves[r*97+j*13+n].f;if(used<low){low=used;best=n}}
 o.push(best)}return o})();
/* Sahnelerin resimleri: kökler hazır olunca sırayla iner, sayfa dururken bir kez ekran boyunda çizilip saklanır.
   Kaydırırken yalnızca hazır resimler yer değiştirir. [en, boy, ekrandaki birim ölçeği] */
const art={},plates={
dunya:[800,800,m=>small?1.4/d:2/d],duvar:[1600,1000,m=>m.wide/1600*.7],duvargece:[1600,1000,m=>m.wide/1600*.7],el:[900,840,m=>m.hu],okuzcizgi:[600,430,m=>m.hu],okuzboya:[600,430,m=>m.hu],tablet:[1000,820,m=>m.tab],tuglalar:[1760,780,m=>m.bw/440*1.9],kule:[1092,618,m=>m.tu]};
function wanted(){const night=theme()==='night';return Object.keys(plates).filter(n=>n!==(night?'duvar':'duvargece'))}
function ask(i){const n=wanted()[i];if(!n){warm();return}const next=()=>idle(()=>ask(i+1));if(art[n])return next();
 const im=new Image();art[n]=im;im.onload=()=>{im.ok=true;request();next()};im.onerror=()=>{im.bad=(im.bad||0)+1;if(im.bad<3)setTimeout(()=>{im.src=im.src},900);else next()};im.src='/assets/img/grove/'+n+'.svg'+version}
function warm(){const n=wanted().find(n=>art[n]?.ok&&!store[n]);if(!n)return;if(last)setTimeout(warm,250);else idle(()=>{if(!last)plate(n);warm()})}
function plate(n,m=plan()){const [W,H,unit]=plates[n],k=Math.min(2.4,unit(m)*d),wall=n.startsWith('duvar'),shape=wall?m.high/m.wide:H/W,old=store[n];if(old&&old.k>=k*.97&&old.k<k*2.6&&Math.abs(old.shape-shape)<.02)return old;
 if(!art[n]){ask(0);return null}if(!art[n].ok)return old||null;
 const a=sheet(W*k,shape*W*k),g=a.getContext('2d');a.k=k;a.shape=shape;g.imageSmoothingQuality='high';
 if(wall){const t=Math.max(a.width/W,a.height/H);g.drawImage(art[n],(a.width-W*t)/2,(a.height-H*t)/2,W*t,H*t);
 g.globalCompositeOperation='destination-in';g.scale(a.width/2,a.height/2);const v=g.createRadialGradient(1,1,.45,1,1,1);[1,.93,.7,.36,.1,0].forEach((o,i)=>v.addColorStop(i/5,'rgba(0,0,0,'+o+')'));g.fillStyle=v;g.fillRect(0,0,2,2)}
 else g.drawImage(art[n],0,0,a.width,a.height);
 return store[n]=a}
/* Ölçüler: yüz, el ve öküz, kule; öküz duvarda elin `apart` kadar sağındadır */
function plan(){const tall=small&&h>w*1.2,hu=Math.min(w/(tall?620:640),h/760),apart=(tall?450:540)*hu,wide=Math.max(w*1.15,900*hu)+apart;
 return{tall,hu,apart,wide,high:Math.max(wide/1.6,h*1.08),bu:Math.min(w/(tall?585:640),h/730),tu:Math.min(w/1250,h*.6/618)*(tall?0:1)||(w-32)/1092,tab:Math.min(w*.92/1000,h*.78/820),bw:Math.min(w*.092,h*.142)}}
/* Öküz başından A'ya: aynı üç çizgi. Biçimler öküzün burnu aşağıdayken yazılı; dönünce Fenike alefi, sonra A olur.
   [bacak: burundan boynuz ucuna, alın çizgisinin yüksekliği, yarı genişliği] */
const signs=(()=>{const n=16,bend=(a,q,b,t)=>(1-t)*(1-t)*a+2*t*(1-t)*q+t*t*b,leg=f=>Array.from({length:n+1},(_,i)=>f(i/n));
return[[leg(t=>t<.5?[t*96,98-t*250]:[bend(48,112,84,t*2-1),bend(-27,-34,-108,t*2-1)]),-27,48],[leg(t=>[t*72,95-t*190]),4,95],[leg(t=>[t*84,95-t*190]),-31,56]]})();
function universe(night,unit){
const m=plan(),{tall,hu,bu,tu,apart}=m;
const key=night?'night':'day';
const c=ctx,W=w/2,H=h*.46,L=Math.min(w,h),D=Math.hypot(w,h),tau=2*pi;
const sin=Math.sin,cos=Math.cos,stage=(a,b,u,v)=>s(a,b)*(1-s(u,v));
const set=(v)=>c.globalAlpha=clip(v);
function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
function path(str,fill,stroke,line=1){let a=new Path2D(str);if(fill){c.fillStyle=fill;c.fill(a)}if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke(a)}}
function aura(x,y,r,co){let g=c.createRadialGradient(x,y,0,x,y,r);co.forEach((v,i)=>g.addColorStop(i/(co.length-1),v));c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function gradient(x,y,a,b,colors){let g=c.createLinearGradient(x,y,a,b);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function cached(name,u,W,H,paint){
 const k=Math.min(2.2,u*d),id=key+name,old=store[id];if(old&&old.k>=k*.97&&old.k<k*2.6)return old;
 const m=sheet(W*k,H*k),g=m.getContext('2d');m.k=k;g.scale(k,k);
 const set=v=>g.globalAlpha=clip(v),path=(str,fill,stroke,line=1)=>{const a=new Path2D(str);if(fill){g.fillStyle=fill;g.fill(a)}if(stroke){g.strokeStyle=stroke;g.lineWidth=line;g.stroke(a)}},
 dot=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,tau);g.fill()},loop=(x,y,rx,ry,col,l,rot=0)=>{g.beginPath();g.ellipse(x,y,rx,ry,rot,0,tau);g.strokeStyle=col;g.lineWidth=l;g.stroke()},
 gradient=(x,y,a,b,colors)=>{const q=g.createLinearGradient(x,y,a,b);colors.forEach((v,i)=>q.addColorStop(i/(colors.length-1),v));return q};
 g.save();paint(g,1,set,path,dot,loop,gradient);return store[id]=m}
/* Basamaklı kenar: çizginin bir yanı silinir ya da belirir, tuğla tuğla */
function jag(across,at,after,amp,step){const far=across?w:h,side=after?far+60:-60,end=across?h:w;
 c.beginPath();c.moveTo(...(across?[side,0]:[0,side]));
 for(let k=0;k*step<end;k++){const n=leaves[k*37%1209].u-.5,v=at+(step<8?n:Math.round(n*6)/6)*amp;for(const e of [k*step,(k+1)*step])across?c.lineTo(v,e):c.lineTo(e,v)}
 across?c.lineTo(side,end+step):c.lineTo(end+step,side);c.closePath();c.clip()}
/* Fırça kenarı: `at` çizgisinin solu, az noktalı düzensiz bir kenarla */
function brush(at){c.beginPath();c.moveTo(-60,-9);for(let i=0;i<=22;i++)c.lineTo(at+(leaves[i*53%1209].u-.5)*L*.09,h*i/22+(i?0:-9));c.lineTo(-60,h+9);c.closePath();c.clip()}
const line=(a,b,from,to)=>({at:mix(from,to,clip((p-a)/(b-a))),when:v=>a+(b-a)*clip((v-from)/(to-from))});
const base=h*.782,foot=H+618*tu*.56,toTower=line(6.5,6.92,foot+L*.06,foot-600*tu-L*.06);
const amp=L*.06,brick=Math.max(12,30*tu),sunR=Math.min(h*.46,w*.52);
/* Öküzün başı (burnun üstü) ve işaretin oradaki boyu, öküz resminin birimiyle */
const head=[187,-62],headSize=.8;
/* Kamera: soluk veren yüz sola çıkar, mağara duvarı sağdan gelir; sonra duvar boyunca öküze kayar */
const pan=s(3.7,4.1)*w,cam=apart*s(4.24,4.62)-(w-pan),cave=W-cam,inOx=[cave+apart+20*hu,H+12*hu,hu],inTower=[W-(tall?546:550)*tu,foot-618*tu,tu];
let gold=night?'#fed393':'#a96231',teal=night?'#83cbc4':'#246669',ink=night?'#fff6cb':'#1c455a';
c.save();
const darkSky=night?['#091e30','#251d37','#114148']:['#e9f4f1','#fffaf1','#fcdfc1'];
set(stage(1.05,1.51,2.23,2.7));c.fillStyle=gradient(0,0,w,h,darkSky);c.fillRect(0,0,w,h);
let center=H,core=s(1.28,1.51),blast=s(1.51,1.88);
if(p<1.57){
 for(let i=0;i<leaves.length;i++){
 let l=leaves[i],x=targets[i][0]*unit,y=targets[i][1]*unit-.033*h;
 /* Yazı iki ucundan çözülür */
 let g=ease((p-1.02-(1-Math.min(1,Math.abs(x)/(w*.4)))*.15-l.f*.08)/.2);
 let v=g*(2.2+2*l.f),X=W+(1-g)*(x*cos(v)-y*sin(v)),Y=center+(1-g)*(y*cos(v)+x*sin(v)*.6);
 let r=(10+8*l.u)*unit*(1-g*.9),ang=l.a+(l.f-.48)*8+g*7;
 leaf(g>.5?gold:night?['#86af88','#d5d99a','#f4cb80','#7cc5aa'][i%4]:['#164c39','#405e28','#806128','#265242'][i%4],i%3,X,Y,ang,r,r*(.48+.28*l.v),r*(.42+.245*l.v))
 }
 sweep((1-s(1.49,1.54))*.96)
}
if(p>1.26&&p<2.65){
 let t=stage(1.1,1.4,2.23,2.63),pulse=stage(1.45,1.56,1.59,1.83);
 set(t);aura(W,center,L*(.05+.48*core+.2*pulse),night?['#fffada','#ffbc6ca8','#d65a4233','#824dad00']:['#fffed5','#f4a74f88','#e9632c1a','#d8764b00']);
 let e=1-(1-s(1.505,1.895))**2,k=s(1.64,2.14),zoom=1+s(1.95,2.48)*1.9;
 if(e>0){const many=quality<1?2200:3800,fade=t*(1-s(2.02,2.46)*.6),fan=[gold,ink,teal,night?'#ef9a75':'#bc623f'],lines=[[],[],[],[]],CR=cos(-.32),SR=sin(-.32),n=p<1.76?(1-s(1.58,1.76))*.22:0;
 for(let i=0;i<many;i++){
 let l=leaves[i%1209],v=(l.u*37+i*.61803)%1,b=(l.v*22+i*.1482)%1,f=(l.f*48+i*.9183)%1;
 let R=L*zoom*e*(.007+v*v*1.05),ang=tau*(b*(1-k*.94)+k*(i%4)/4)+k*(v*6.7+f*.5)+p*.76;
 let x0=cos(ang)*R,y0=sin(ang)*R*(1-k*.48)+(f-.5)*L*.085*e,x=W+x0*CR-y0*SR,y=H+x0*SR+y0*CR;
 if(x<-9||x>w+9||y<-9||y>h+9)continue;
 let size=(.65+f*f*2.35)*Math.min(1.35,L/600);
 if(n&&i%5===0)lines[i%4].push(x,y,x-(x-W)*n,y-(y-H)*n);else put(fan[i%4],.39+.61*b,x,y,size,size)}
 flush(fade);
 if(n)lines.forEach((a,j)=>{c.strokeStyle=fan[j];set(fade*.7);c.lineWidth=1.3;c.beginPath();for(let i=0;i<a.length;i+=4){c.moveTo(a[i],a[i+1]);c.lineTo(a[i+2],a[i+3])}c.stroke()})}
 set(t);aura(W,center,L*(.08+.28*pulse),['#fff','#ffdf88','#ff932800']);
}
/* Dünya yaklaşır, kenarı düzleşir ve denizin ufku olur */
const flat=s(2.46,2.8),near=s(2.275,2.56),R=L*(s(1.96,2.255)*(tall?.4:.31)+near*near*2.35)/(1-.985*flat),horizon=h*.59,bow=W*W/(2*Math.max(R,L*.3));
if(p>1.96&&p<2.68){
const v=mix(H,horizon+R,s(2.3,2.5));
set(stage(1.96,2.16,2.5,2.66));
c.save();c.translate(W,v);c.rotate(mix(-.42,.05,s(1.96,2.5)));c.scale(R/320,R/320);
const rim=26*320/R,ring=c.createRadialGradient(0,0,316,0,0,320+rim);ring.addColorStop(0,night?'#81ecfa99':'#669a9c88');ring.addColorStop(1,night?'#81ecfa00':'#669a9c00');c.fillStyle=ring;c.beginPath();c.arc(0,0,320+rim,0,tau);c.fill();const e=plate('dunya',m);if(e)c.drawImage(e,-320,-320,640,640);else dot(0,0,320,'#1b7f8c');
c.restore();
}
const bend=p<2.82?x=>bow*((x-W)/W)**2:()=>0;
let sea=stage(2.48,2.63,3.78,4.04),land=s(2.82,3.2);
if(sea>0){
set(sea);
let top=h*mix(.59,.78,land),sun=top+L*(.17-.265*s(2.5,2.9)+.27*s(2.98,3.4)),rise=s(2.55,2.86);
aura(W-pan*.3,sun,L*.63,night?['#fcaf714d','#aa646839','#45697700']:['#fbc66e70','#ffe1b460','#ffeebe00']);
c.save();c.beginPath();c.rect(0,0,w,top);c.clip();dot(W-pan*.3,sun,L*.144,night?'#f0cf98':'#ee9661');c.restore();
const shore=(c,E,t,full)=>{
for(let i=0;i<4;i++){
c.globalAlpha=clip(full*(.12+.09*i));c.fillStyle=night?'#2d5364':`rgb(${43+147*land},${120+9*land},${121-37*land})`;
c.beginPath();c.moveTo(0,h);for(let x=0;x<E+10;x+=6){
let y=top+L*(.008+i*.028)-(Math.min(.62,Math.abs(x-W)/w)*L*.34)*rise+L*.03*(1-rise)+bend(x)+L*rise*(.024*sin(x/L*13+i*3+t*2)+.008*cos(x/L*34+i*4)+.004*sin(x/L*101+i));c.lineTo(x,y)}
c.lineTo(E,h);c.fill()}
c.globalAlpha=clip(full);
let grd=gradient(0,top,0,h,night?['#448e96','#0b4157','#081b2a']:['#8ac8c1','#337979','#0e454a']);
c.fillStyle=grd;c.beginPath();c.moveTo(0,h);c.lineTo(0,top-2+bend(0));c.quadraticCurveTo(W,top-2-bend(0),w,top-2+bend(0));c.lineTo(E,top-2);c.lineTo(E,h);c.fill();
c.globalAlpha=clip(full*land);c.fillStyle=gradient(0,top,0,h,night?['#bb6e46','#663c32','#271f28']:['#e6ab72','#b3663c','#5f392d']);c.fillRect(0,top-3,E,h-top+3);
for(let j=0;j<58;j++){
let f=j/58,y=top+(h-top)*f*f;
c.beginPath();for(let x=-5;x<=E+11;x+=11)c.lineTo(x,y+bend(x)*(1-f)+f*(sin(x*.029+f*18+t*31)+sin(x*.052+f*15-t*12))*5);
c.strokeStyle=j%3?'#ffe1a8':'#e3ffff';c.lineWidth=.5+f*1.35;c.globalAlpha=clip(full*(.17+.32*(1-land)));c.stroke()}
};
/* Kum yerleşince iki ekran eninde tek resimdir; kamera onun üstünde kayar */
if(p<3.2)shore(c,w,p,sea);else{const lid=top-L*.36,k=d;let a=store[key+'kum'];if(!a||a.k<k*.97||a.k>k*2.6||a.w!==w||a.h!==h){a=store[key+'kum']=sheet(w*2*k,(h-lid)*k);a.k=k;a.w=w;a.h=h;const g=a.getContext('2d');g.scale(k,k);g.translate(0,-lid);shore(g,w*2,3.2,1)}set(sea);c.drawImage(a,-pan,lid,w*2,h-lid)}
if(p<3.2)for(let l of leaves.slice(0,460)){
let a=l.v,b=l.u;
put('#ffe2a5',.2+l.f*.6,W+(a-.5)*L*.33+sin(b*9+p*38)*b*L*.05,top+b*(h-top)+bend(W+(a-.5)*L*.33),L*.023*l.f,1.4)}
flush(sea*(1-land))
}
if(p>2.89&&p<4.12){
let birth=s(2.91,3.43),eye=s(3.43,3.59),u=bu;
c.save();c.translate(W-(tall?325:300)*u-pan,base-570*u);c.scale(u,u);
const bust="M30 570Q114 545 190 477Q217 442 191 382C158 323 117 307 116 210C111 98 206 33 321 51C412 64 442 101 450 170Q454 197 444 218C453 246 471 267 487 284Q491 296 476 300L454 303Q446 310 457 324Q462 330 444 337Q458 345 446 354Q440 358 442 373C447 410 423 413 394 408L354 402Q328 466 377 500Q428 535 559 570Z";
let a=s(2.9,3.1);
set(a);c.save();c.beginPath();c.rect(-30,0,700,571);c.clip();c.translate(0,530*(1-birth));
c.drawImage(cached('bust',u,640,592,(c,a,set,path)=>{
const clay=gradient(123,245,464,157,['#653d32','#a65434','#c9774b','#e5a56d','#f2c58b']);
path(bust,clay,'#8e4b33',1.5);
c.save();c.clip(new Path2D(bust));
path('M140 286Q171 177 290 287Q282 380 394 408L358 416Q340 511 432 557L227 582L124 565Z','#69362871');
path('M350 405Q309 389 271 339Q288 396 344 438Z','#613529');
path('M363 250Q389 230 438 218L474 286L432 287Q404 308 375 301Q412 293 410 274Z','#b05c37');
path('M330 229Q375 178 441 213Q425 225 407 221Q372 213 330 229','#583025');
path('M429 230Q468 282 479 286L442 286Z','#ffdfa6');
path('M415 295Q423 278 442 299Q427 293 415 295','#703721');
path('M399 333Q428 319 453 323L461 330L441 338Q421 332 399 333','#9b442a');
path('M403 334Q434 336 445 338Q430 358 403 334','#d47d52');
path('M405 355Q430 349 442 356L437 362Z','#914828');
path('M116 240Q89 98 205 62Q319 -10 445 103Q380 110 341 153C310 199 292 215 273 269Q245 214 223 246Q188 299 268 315L217 355Z','#713d2d');
for(let i=0;i<45;i++){
 let l=leaves[i],x=133+l.u*278,y=53+l.f*183;if(x>310&&y>145-(x-310)*.39)continue;
 set(a*(.35+l.v*.6));c.strokeStyle='#db9155';c.lineWidth=1.5;c.beginPath();for(let j=0;j<75;j++){let v=j*.145,r=j*.48;c.lineTo(x+cos(v+i)*r,y+sin(v+i)*r*.76)}c.stroke()}
set(a);path('M271 268C246 217 199 254 232 292Q247 305 261 302M244 276Q253 263 262 286',null,'#7b3c26',4);
for(let i=0;i<1500;i++){let l=leaves[i%1209];set(.12+l.v*.31);c.fillStyle=i%2?'#522d1e':'#fbd9a2';c.fillRect(l.f*510,l.u*589,1.5+l.v,1.2)}
for(let j=0;j<120;j++){let y=68+j*4.3;set(a*.24);c.strokeStyle='#fff3ca';c.lineWidth=.85;c.beginPath();for(let i=40;i<=520;i+=8)c.lineTo(i,y+sin(i*.024+y*.015)*6+sin(i*.04-y*.024)*3);c.stroke()}
set(a);c.restore();
}),0,0,640,592);c.restore();
c.save();c.translate(0,530*(1-birth));set(a*ease((birth-.39)/.16));let lid='M355 246Q387 '+(258-eye*34)+' 417 240Q388 259 355 246Z';
path(lid,'#fbe4b2','#62321e',3);c.save();c.clip(new Path2D(lid));dot(398,242,12,'#255654');dot(400,242,7,'#271d1b');dot(403,237,3,'#fff');c.restore();
c.restore();if(eye>0){set(a*eye);aura(415,243,65,['#ffeba5aa','#f4ab4100']);}
if(birth<1)for(let j=0;j<480;j++){let l=leaves[j],z=(l.f*2-1),e=l.v*5+2;put(j%2?'#ba6b3d':'#9d5e3d',1,286+z*(140+l.v*104),545+l.u*38-54*l.v,e,e)}
flush((1-birth)*a)
c.restore()
}
halo(c,night,s(5.4,5.9),W,H,sunR);
if(p>3.7){
/* Duvar, üstündeki el ve öküz; öküz boyanınca kamera başına yaklaşır */
if(p<5.62){
const near=s(5.05,5.45),hx=inOx[0]+head[0]*hu,hy=inOx[1]+head[1]*hu,z=1+near*.9,see=1-s(5.38,5.62);
c.save();if(near>0){c.translate(mix(hx,W,near),mix(hy,H,near));c.scale(z,z);c.translate(-hx,-hy)}
const wall=plate(night?'duvargece':'duvar',m),hand=p>3.9&&p<5.4&&plate('el',m);
if(wall){set(s(3.7,3.88)*see);c.drawImage(wall,cave+apart/2-m.wide/2,H-m.high/2,m.wide,m.high)}
if(hand){set(s(3.92,4.17)*(1-s(5.05,5.3)));c.drawImage(hand,cave-450*hu,H-420*hu,900*hu,840*hu)}
/* Öküz soldan sağa boyanır: önce çizgisi, arkasından boyası */
const stroke=(name,a,b,gone)=>{if(p<=a||gone<=0)return;const m1=plate(name,m);if(!m1)return;
 c.save();if(p<b)brush(inOx[0]+mix(-320,330,(p-a)/(b-a))*hu);set(gone);c.drawImage(m1,inOx[0]-315*hu,inOx[1]-190*hu,600*hu,430*hu);c.restore()};
stroke('okuzboya',4.56,4.95,1-s(5.12,5.34));stroke('okuzcizgi',4.42,4.82,1-s(5.2,5.44));
c.restore()}
/* Yığının tuğla boyu ve ortası: önce yakından, sonra uzaktan, en sonunda kulenin yerinde */
const settle=s(6.42,6.66),bw=m.bw*mix(mix(1.9,1,s(6.12,6.44)),955*tu/(10*m.bw),settle),bh=bw*.578,oy=mix(H,foot-6*tu-3.5*bh,settle),fade=y=>1-clip((p-toTower.when(y))/.05);
/* Duvar kil tablete döner; öküz başı işareti dönerek harf olur, tablet yığının ortasındaki tuğla olarak kalır */
function clayTablet(){
const near=s(5.05,5.45),shrink=s(6.02,6.24),grow=mix(1.5,1,s(5.36,5.62)),gone=fade(oy),tw=mix(1000*m.tab*grow,bw*1.12,shrink),th=mix(820*m.tab*grow,bw*.655,shrink);
const sx=mix(inOx[0]+head[0]*hu,W,near),sy=mix(mix(inOx[1]+head[1]*hu,H,near),oy,shrink);
const clay=p>5.36&&plate('tablet',m);if(clay){set(s(5.36,5.5)*gone);c.drawImage(clay,W-tw/2,sy-th/2,tw,th)}
const one=s(5.56,5.72),two=s(5.8,5.96),turn=(one+two)*pi/2,k=mix(headSize*hu*(1+near*.9),Math.min(tw/1000,th/820)*2.35,s(5.36,5.56)),cut=s(5.4,5.56);
const [P,Q,R]=signs,at=(a,b,d)=>mix(mix(a,b,one),d,two),ca=cos(turn),sa=sin(turn),drawn=clip((p-5.12)/.2);
const lines=[-1,1].map(e=>P[0].map((v,i)=>[e*at(v[0],Q[0][i][0],R[0][i][0]),at(v[1],Q[0][i][1],R[0][i][1])]));
const by=at(P[1],Q[1],R[1]),bx=at(P[2],Q[2],R[2]);lines.push([[-bx,by],[bx,by]]);
const carve=(o,wide,col,a)=>{set(a*gone);c.strokeStyle=col;c.lineWidth=wide*k;c.lineCap=c.lineJoin='round';c.beginPath();
 lines.forEach((l,n)=>{const len=n<2?l.length*clip(drawn*1.5-n*.2):drawn>.8?2:0;for(let i=0;i<len;i++){const x=l[i][0]*ca-l[i][1]*sa,y=l[i][0]*sa+l[i][1]*ca;c[i?'lineTo':'moveTo'](sx+x*k+o*k,sy+y*k+o*k)}});c.stroke()};
c.save();
if(cut>0){carve(2.4,17,'#fff0cf',cut*.85);carve(-1.4,17,'#6d3a1e',cut);carve(.6,12.5,'#a8683a',cut)}
if(cut<1)carve(0,15,night?'#f0c88c':'#4a1f14',1-cut);
c.restore();
/* Kazınan kilin kırıntısı */
const work=sin(one*pi)+sin(two*pi);if(work>.02){for(let i=0;i<150;i++){const l=leaves[i],t=(l.f*7+p*6)%1,a=l.a+turn;put(i%3?'#b87a48':'#e9c793',work*(1-t),sx+cos(a)*k*95*l.u+(l.v-.5)*t*k*60,sy+sin(a)*k*95*l.u+t*t*k*110,(1.5+l.v*3.5)*k*.6)}flush()}}
/* Her yandan başka yazıların "a" işaretini taşıyan tuğlalar gelir, basamaklı yığın kulenin yerine oturur */
if(p>6.12&&p<6.96){const b=plate('tuglalar',m);if(b){const iw=b.width/4,ih=b.height/3;
for(let r=0,i=0;r<7;r++)for(let j=0;j<10-r;j++,i++){const l=leaves[r*41+j*7];if(r===3&&j===3)continue;
 const t=clip((p-6.12-r*.022-l.f*.08)/.16),e=1-(1-t)**3,x=W+(j-(9-r)/2)*bw,y=oy+(3-r)*bh,a=Math.min(1,t*5)*fade(y);if(a<=0)continue;
 const n=pile[i],far=(1-e)*D*.62;
 c.save();c.translate(x+cos(l.a)*far,y+sin(l.a)*far-sin(t*pi)*bh*.5);if(e<1)c.rotate((1-e)*(l.v-.5)*3);set(a);
 c.drawImage(b,n%4*iw,Math.floor(n/4)*ih,iw,ih,-bw/2,-bw*.2955,bw,bw*.591);c.restore()}}}
if(p>5.12&&p<6.96)clayTablet();
if(p>6.48){const b=plate('kule',m);if(b){c.save();if(p<6.94)jag(false,toTower.at,true,amp*.4,brick);set(1);c.drawImage(b,inTower[0],inTower[1],1092*tu,618*tu);c.restore()}}
}
/* Soluk boya tozuna döner ve elin çevresine konar */
if(p>3.46&&p<4.24){const mx=W+(tall?129:154)*bu-pan,my=base-238*bu;
 for(let i=0;i<leaves.length;i++){const l=leaves[i],v=clouds[i],t=(p-3.47-(i*.618%1)*.46)/.27;if(t<=0||t>=1)continue;
 const e=1-(1-t)**1.7,k=sin(t*pi),x=mix(mx,cave+v[0]*hu,e),y=mix(my,H+v[1]*hu,e)-k*L*.05+k*(l.f-.5)*L*.2,r=(1.6+l.v*3.2)*hu*(.6+e*.6);
 put(i%4?(i%2?'#b5512c':'#8f3f26'):'#d98a52',Math.min(1,t*7)*(.55+.45*l.u),x,y,r*.6)}flush()}
if(p>4.24&&p<5){for(let i=0;i<leaves.length;i+=2){const l=leaves[i],v=flights.ox[i],from=4.25+l.u*.2,to=4.56+.39*clip((v[2]+320)/650),t=(p-from)/(to-from);if(t<=0||t>=1)continue;
 const e=ease(t),k=sin(t*pi),r=(1.6+l.v*3)*hu;put(i%3?'#a8482a':'#5a2f20',Math.min(1,t*8),mix(cave+v[0]*hu,inOx[0]+v[2]*hu,e),mix(H+v[1]*hu,inOx[1]+v[3]*hu,e)+k*sin(l.v*9+t*3)*L*.05,r*.6)}flush()}
c.restore()
}
function request(){if(!queued){queued=true;requestAnimationFrame(draw)}}
function draw(now){
 queued=false;
 const night=theme()==='night',key=night?'night':'day';load(key);
 /* Tekerleğin basamakları yumuşatılır; uzak atlamalar doğrudan gider */
 const goal=low.matches?0:scene((scrollY-start)/max),gap=last?Math.min(120,Math.max(8,now-last)):16;
 if(p<0||low.matches||Math.abs(goal-p)>1.2||Math.abs(goal-p)<.0008)p=goal;else p+=(goal-p)*(1-Math.exp(-gap/75));
 const moving=p!==goal;
 /* Art arda yavaş kareler gelirse çözünürlük bir basamak düşer */
 if(last&&moving){slow.push(now-last);if(slow.length>=14){const mean=slow.reduce((a,b)=>a+b)/14;slow=[];if(mean>(d>1.05?23:32)&&d>.72){quality=Math.max(.4,quality*.78);rest=false;size()}}}
 /* Hareket ederken hafif, durunca tam çözünürlük */
 clearTimeout(still);if(quality<1){if(moving&&rest){rest=false;size()}else if(!moving&&!rest)still=setTimeout(()=>{rest=true;size();request()},160)}
 last=moving?now:0;if(moving)request();
 const A=s(.015,.265),B=s(.31,.605),C=s(.61,.94),rootTime=s(.055,.32),shine=s(.38,.6);
 const scale=mix(mix(Math.min(w*(small?.99:.575)/800,h*(small?.54:.92)/740),Math.min(w/365,h/300),A),Math.min(w/410,h/330),B);
 const x=w*mix(small?.5:.714,.5,A),y=h*mix(mix(small?.62:.474,.305,A),.48,B);
 const cy=mix(mix(360,553,A),247,B);
 const X=v=>x+(v-400)*scale,Y=v=>y+(v-cy)*scale;
 ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
 const close=p>.65;let opacity=close?(h>420?s(6.88,7.06):0):1-s(.012,.085);fall.hidden=p>.05;
 words.classList.toggle('finish',close);words.style.top=close?Math.round(h*.46+618*plan().tu*.56+10)+'px':'';words.style.opacity=opacity;words.inert=opacity<.5;words.style.visibility=opacity<.01?'hidden':'visible';
 guide.style.transform=p>END-.04?'rotate(180deg)':'none';
 guide.setAttribute('aria-label',p>END-.04?hkT('Back to top','Başa dön'):hkT('Scroll','Kaydır'));
 if(p>=1){universe(night,Math.min(w*(small?1.05:.91)/1600,h*.36/520));return}
 const fog=A*(1-C);
 if(fog>0){const glow=ctx.createRadialGradient(w*.5,h*.54,0,w*.5,h*.54,Math.max(w,h)*.69);glow.addColorStop(0,night?'#52614a':'#fff4d7');glow.addColorStop(1,night?'#103335':'#fff');ctx.globalAlpha=fog*.78;ctx.fillStyle=glow;ctx.fillRect(0,0,w,h)}
 ctx.save();ctx.translate(X(0),Y(0));ctx.scale(scale,scale);
 if(rootTime>0&&Y(523)<h&&p<.77){
 const veil=s(.03,.12)*(1-s(.567,.77)),reach=rootTime*515;
 if(rootTime>=1&&store[key+'roots']){ctx.globalAlpha=veil;ctx.drawImage(fit(store[key+'roots'],RW*d*scale),RX,RY,RW,RH)}
 else{growth(ctx,night,reach,veil);
 for(const r of roots){const t=(reach-r.at)/r.L;if(t<=0||t>=1)continue;const n=t*16,i=Math.floor(n),a=r.points[i],b=r.points[i+1];put(night?'#fff2bd':'#d08b29',.75,mix(a[0],b[0],n-i),mix(a[1],b[1],n-i),1.45)}
 flush(veil)}
 }
 halo(ctx,night,1-s(.015,.22));
 ctx.globalAlpha=1-s(.567,.77);
 tree(ctx,key);
 ctx.restore();
 const unit=Math.min(w*(small?1.05:.91)/1600,h*.36/520);
 const dark=['#86af88','#d5d99a','#f4cb80','#7cc5aa'],day=['#164c39','#405e28','#806128','#265242'],veins=[];
 for(let i=0;i<leaves.length;i++){
 const l=leaves[i],t=ease((p-.566-l.v*.11)/.283),u=Math.sin(t*pi),target=targets[i];
 let a=mix(X(l.x),w*.5+target[0]*unit,t)+u*(Math.sin(l.u*15+t*5)*.17*w);
 let b=mix(Y(l.y),h*.427+target[1]*unit,t)+u*(Math.cos(l.f*21+t*4)*.32*h);
 let r=mix(8*scale,(10+8*l.u)*unit,t)*(1+u*l.f*1.8);
 if(a < -r||a>w+r||b< -r||b>h+r)continue;
 let angle=l.a+t*(l.f-.48)*8+u*2.2;
 let wide=r*(.24+.14*l.v)*(.93+.35*u*Math.sin(t*10+l.a));
 leaf(night?dark[i%4]:t>.5?day[i%4]:l.color,i%3,a,b,angle,r,wide*2,wide*1.75);
 if(r>9)veins.push(a-r*Math.cos(angle),b-r*Math.sin(angle),a+.84*r*Math.cos(angle),b+.84*r*Math.sin(angle),r)
 }
 sweep(.94);
 if(veins.length){ctx.globalAlpha=.54;ctx.strokeStyle=night?'#fff3bd':'#ebdf9f';ctx.lineWidth=Math.max(.6,veins[4]*.045);ctx.beginPath();for(let i=0;i<veins.length;i+=5){ctx.moveTo(veins[i],veins[i+1]);ctx.lineTo(veins[i+2],veins[i+3])}ctx.stroke()}
 ctx.globalAlpha=1;ctx.setTransform(d,0,0,d,0,0);
}
guide.addEventListener('click',()=>{let next=[.28,.565,.98,1.5,2.26,2.86,3.6,4.2,5.02,5.5,5.98,6.5,END-.01].find(t=>t>p+.028)||0;scrollTo({top:start+max*place(next),behavior:'smooth'})});
main.classList.add('animated');
const fall=document.createElement('div');fall.className='fall';fall.setAttribute('aria-hidden','true');for(let i=0;i<7;i++)fall.appendChild(document.createElement('i'));words.before(fall);
addEventListener('resize',measure);addEventListener('scroll',request,{passive:true});addEventListener('hk:theme',request);low.addEventListener('change',measure);load(theme());measure();document.fonts.ready.then(measure);
})();
