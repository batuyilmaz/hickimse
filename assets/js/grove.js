(()=>{
const q=s=>document.querySelector(s),canvas=q('canvas'),ctx=canvas.getContext('2d'),main2d=ctx,main=q('.grove'),words=q('.words'),guide=q('.guide'),low=matchMedia('(prefers-reduced-motion:reduce)'),img={};
if(!ctx || !window.foliage?.length || !window.leafTargets?.length)return;
/* Akıcılık (Firefox ve LibreWolf tuvali işlemcide çizer): ağaç ve kökler bir kez resme çizilir, benzer
   parçalar tek seferde boyanır, tuval büyüklüğü sınırlıdır ve cihaz yetişemezse çözünürlük kendiliğinden düşer. */
const version=new URL(document.currentScript.src).search;
let w,h,d,small,still=0,rest=true,p=-1,start=0,max=0,queued=false,seed=5,quality=1,last=0,slow=[],ready=false;
const roots=[],targets=window.leafTargets;
const rand=()=> (seed=seed*16807%2147483647)/2147483647,pi=Math.PI,clip=t=>Math.min(1,Math.max(0,t)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>(t=clip(t),t*t*(3-2*t)),s=(a,b)=>ease((p-a)/(b-a));
const leaves=window.foliage.map(([x,y,a,color],i)=>({x,y,a:a*pi/180,color,v:rand(),u:rand(),f:rand()}));
leaves.sort((a,b)=>a.x-b.x);
const theme=()=>document.documentElement.dataset.theme==='dark'?'night':'day';
/* Kaydırmanın temposu: [buraya kadar, ağırlık]; ağırlığı büyük bölümde sahne daha uzun durur */
const END=6.1,pace=[[.955,.64],[1.005,3],[1.25,.8],[3.6,1],[3.72,1.3],[END,1]],total=pace.reduce((a,[e,k],i)=>a+(e-(i?pace[i-1][0]:0))*k,0);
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
function grown(key){const k=(small?1900:3000)/RW,m=sheet(RW*k,RH*k),g=m.getContext('2d');g.scale(k,k);g.translate(-RX,-RY);growth(g,key==='night',1e9);store[key+'roots']=steps(m);request();idle(fetchBabel)}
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
/* Biçimlerin satırları (y, x0, x1): toz bir biçimden kalkıp ötekine konar. tools/gorsel/kule_govde.py üretir; kule elle ölçüldü */
const hulls={
bust:[58,220,357,78,179,403,98,155,424,118,140,437,138,129,444,158,122,448,178,118,451,198,116,450,218,116,444,238,118,453,258,121,465,278,126,482,298,135,481,318,147,453,338,161,446,358,176,443,378,189,442,398,197,439,418,202,349,438,204,345,458,200,347,478,189,355,498,165,375,518,137,409,538,105,457,558,63,517],
hand:[-277,39,68,-261,-59,-26,-261,34,73,-245,-63,-19,-245,33,73,-229,-62,-17,-229,33,73,-213,-60,-15,-213,32,72,-213,135,167,-197,-140,-114,-197,-57,-12,-197,31,72,-197,129,167,-181,-144,-104,-181,-55,-10,-181,31,72,-181,125,164,-165,-141,-98,-165,-53,-7,-165,30,72,-165,120,160,-149,-136,-92,-149,-51,-5,-149,30,71,-149,115,156,-133,-132,-86,-133,-49,-2,-133,29,71,-133,110,153,-117,-127,-80,-117,-47,0,-117,28,71,-117,106,149,-101,-123,-74,-101,-45,2,-101,28,71,-101,101,146,-85,-118,-68,-85,-43,5,-85,27,70,-85,96,142,-69,-114,-62,-69,-41,7,-69,26,70,-69,92,139,-53,-109,-56,-53,-38,12,-53,23,71,-53,86,135,-37,-105,-45,-37,-43,132,-21,-200,-178,-21,-100,128,-5,-209,-150,-5,-96,126,11,-201,-131,11,-94,125,27,-189,-113,27,-93,124,43,-176,122,59,-163,119,75,-150,116,91,-137,111,107,-124,106,123,-111,100,139,-98,93,155,-87,85,171,-80,81,187,-75,82,203,-72,82,219,-70,83,235,-69,83,251,-70,84,267,-72,84],
ox:[-149,9,96,-136,-28,124,-123,-59,139,-110,-93,150,-97,-164,160,-84,-201,170,-71,-220,204,-58,-233,218,-45,-242,223,-32,-243,224,-19,-241,232,-6,-238,239,7,-234,247,20,-227,254,33,-219,260,46,-208,210,46,237,253,59,-194,188,59,192,210,72,-189,-106,72,-97,152,72,173,182,85,-194,-123,85,-60,136,98,-199,-140,98,41,102,111,-204,-159,111,41,82,124,-208,-177,124,41,80,137,-209,-180,137,42,78,150,-210,-182,150,42,75,163,-211,-184,163,44,77,176,-211,-186,176,49,80,189,-212,-188,189,54,82,202,59,85],
tower:[60,405,690,100,375,700,140,360,780,180,335,780,220,300,800,260,270,850,300,225,870,340,215,875,380,175,960,420,140,970,460,130,970,500,130,970,540,130,965,580,135,900]
};
function spread(name,turn){const a=hulls[name],step=name==='tower'?40:name==='bust'?20:16,sum=[];let all=0;for(let i=0;i<a.length;i+=3)sum.push(all+=a[i+2]-a[i+1]);
 return leaves.map((l,i)=>{const u=(l.u*31+i*turn)%1,k=sum.findIndex(v=>v>=u*all)*3;return [mix(a[k+1],a[k+2],(l.f*17+i*.618)%1),a[k]+(l.v-.5)*step]})}
function pair(from,to,order){const a=spread(from,.377).sort(order),b=spread(to,.711).sort(order);return a.map((v,i)=>[...v,...b[i]])}
const flights={hand:pair('bust','hand',(a,b)=>a[1]-b[1]),ox:pair('hand','ox',(a,b)=>a[0]-b[0]),tower:pair('ox','tower',(a,b)=>b[1]-a[1])};
const eight=['#f39961','#72baf2','#55d4bd','#f6c452','#eb95bf','#a2c868','#b49bf5','#f17470'];
/* Kule, kökler hazır olunca yüklenir; yüklenemezse sahnesine gelince yeniden denenir */
const babel=new Image();let babelAsked=false,babelReady=false;babel.onload=()=>{babelReady=true;request()};babel.onerror=()=>{babelAsked=false};
function fetchBabel(){if(!babelAsked){babelAsked=true;babel.src='/assets/img/grove/kule.svg'+version}}
const globe=document.createElement('canvas');globe.width=1280;globe.height=640;
function planet(){
 const g=globe.getContext('2d'),a=g.createImageData(1280,640),data=a.data;
 const n=new Float32Array(65536);for(let i=0;i<n.length;i++)n[i]=rand();
 function noise(x,y){const i=Math.floor(x),j=Math.floor(y),u=ease(x-i),v=ease(y-j),k=(i+256*j)&65535;
 return mix(mix(n[k],n[(k+1)&65535],u),mix(n[(k+256)&65535],n[(k+257)&65535],u),v)}
 let y=0;(function rows(){
 /* Sayfa kayarken bekler, dünya sahnesi yaklaşınca beklemez */
 if(last&&p<1.2){setTimeout(rows,150);return}
 const until=performance.now()+7;let done=0;
 for(;y<640&&done<24&&(done<4||performance.now()<until);y++,done++)for(let x=0;x<1280;x++){
 let X=x/90,Y=y/90,z=0,m=0,t=.54;
 for(let i=0;i<7;i++){z+=t*noise(X,Y);m+=t*noise(X*1.4+83,Y*2.8+z*5);X*=2.05;Y*=2.05;t*=.52}
 let k=(y*1280+x)*4,cloud=ease((m-.59)*5),beach=ease((z-.53)*34);
 let rock=mix(0,1,ease((z-.56)*6));
 data[k]=mix(mix(9+z*65,202-rock*136,beach),249,cloud);
 data[k+1]=mix(mix(48+z*180,163-rock*65,beach),242,cloud);
 data[k+2]=mix(mix(80+z*137,95-rock*30,beach),220,cloud);data[k+3]=255}
 if(y<640)setTimeout(rows,4);else{g.putImageData(a,0,0);request()}
 })()
}
function universe(night,unit){
const key=night?'night':'day';
const c=ctx,W=w/2,H=h*.46,L=Math.min(w,h),D=Math.hypot(w,h),tau=2*pi;
const tall=small&&h>w*1.2;
const sin=Math.sin,cos=Math.cos,stage=(a,b,u,v)=>s(a,b)*(1-s(u,v));
const set=(v)=>c.globalAlpha=clip(v);
function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
function path(str,fill,stroke,line=1){let a=new Path2D(str);if(fill){c.fillStyle=fill;c.fill(a)}if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke(a)}}
function aura(x,y,r,co){let g=c.createRadialGradient(x,y,0,x,y,r);co.forEach((v,i)=>g.addColorStop(i/(co.length-1),v));c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function gradient(x,y,a,b,colors){let g=c.createLinearGradient(x,y,a,b);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function cached(name,u,W,H,paint){
 const k=Math.min(2.2,u*d),id=key+name,old=store[id];if(old&&Math.abs(old.k-k)<.02)return old;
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
/* Toz: çizgi üzerinden geçince kalkar, öteki çizgi vardığında konar. A ve B: [x, y, ölçek, açı] */
function fly(list,A,B,leave,land,look){const ca=cos(A[3]||0),sa=sin(A[3]||0),cb=cos(B[3]||0),sb=sin(B[3]||0);
 for(let i=0;i<list.length;i++){const v=list[i],l=leaves[i],ax=A[0]+(v[0]*ca-v[1]*sa)*A[2],ay=A[1]+(v[0]*sa+v[1]*ca)*A[2],bx=B[0]+(v[2]*cb-v[3]*sb)*B[2],by=B[1]+(v[2]*sb+v[3]*cb)*B[2];
 const from=leave(ax,ay)+l.f*.03,to=Math.max(from+.1,land(bx,by)),t=(p-from)/(to-from);if(t<=0||t>=1)continue;
 const e=ease(t),k=sin(t*pi);look(i,l,t,mix(ax,bx,e)+k*sin(l.u*9+t*4)*L*.07,mix(ay,by,e)+k*(cos(l.v*11+t*3)*.05-.03)*L)}}
const line=(a,b,from,to)=>({at:mix(from,to,clip((p-a)/(b-a))),when:v=>a+(b-a)*clip((v-from)/(to-from))});
const bu=Math.min(w/(tall?540:640),h/730),base=h*.782,hu=Math.min(w/(tall?612:640),h/760)*(tall?1+.3*(1-s(4.16,4.5)):1),tu=Math.min(w/(tall?980:1250),h*.6/618),foot=H+618*tu*.56;
const amp=L*.09,brick=Math.max(11,26*tu),grain=Math.max(2.5,L/240),gap=L*.03,sunR=Math.min(h*.46,w*.52);
const inBust=[W-300*bu,base-570*bu,bu],inHand=[W,H,hu,-.14],inOx=[W,H+12*hu,hu],inTower=[W-550*tu,foot-618*tu,tu];
const toHand=line(3.76,4.16,base-540*bu,Math.max(base,H+290*hu)+amp+gap),toOx=line(4.27,4.6,W-245*hu,W+215*hu),paintOx=line(4.5,4.9,W-265*hu,W+270*hu),toTower=line(5.12,5.86,foot+amp,foot-600*tu-amp);
let gold=night?'#fed393':'#a96231',teal=night?'#83cbc4':'#246669',ink=night?'#fff6cb':'#1c455a';
c.save();
const darkSky=night?['#091e30','#251d37','#114148']:['#e9f4f1','#fffaf1','#fcdfc1'];
set(stage(1.05,1.51,2.23,2.7));c.fillStyle=gradient(0,0,w,h,darkSky);c.fillRect(0,0,w,h);
let drop=s(1.005,1.3),center=H+(h*.79-H)*drop*(1-s(1.28,1.51)),core=s(1.28,1.51),blast=s(1.51,1.88);
if(p<1.57){
 for(let i=0;i<leaves.length;i++){
 let l=leaves[i],a=ease((p-1-l.v*.19)/.19),g=ease((p-1.252-l.f*.069)/.19);
 let x=targets[i][0]*unit,y=targets[i][1]*unit-.033*h*(1-drop);
 x+=a*(l.f-.5)*w*.28+sin(a*8+l.u*20)*a*(1-a)*L*.18;
 y=mix(y,(l.u-.5)*.085*h,a)-(.79*h-H)*drop*(1-a)*(1-s(1.28,1.51));
 let v=g*(3+3*l.f),X=W+(1-g)*(x*cos(v)-y*sin(v)),Y=center+(1-g)*(y*cos(v)+x*sin(v)*.47);
 let r=(10+8*l.u)*unit*(1-g*.93),ang=l.a+(l.f-.48)*8+a*l.u*7+g*9;
 leaf(g>.22?gold:night?['#86af88','#d5d99a','#f4cb80','#7cc5aa'][i%4]:['#164c39','#405e28','#806128','#265242'][i%4],i%3,X,Y,ang,r,r*(.48+.28*l.v),r*(.42+.245*l.v))
 }
 sweep((1-s(1.49,1.54))*.96)
}
if(p>1.26&&p<2.65){
 let t=stage(1.26,1.48,2.23,2.63),pulse=stage(1.45,1.56,1.59,1.83);
 set(t);aura(W,center,L*(.05+.48*core+.2*pulse),night?['#fffada','#ffbc6ca8','#d65a4233','#824dad00']:['#fffed5','#f4a74f88','#e9632c1a','#d8764b00']);
 let e=1-(1-s(1.505,1.895))**2,k=s(1.64,2.14),zoom=1+s(1.95,2.48)*1.9;
 if(e>0){const many=quality<1?3000:5400,fade=t*(1-s(2.02,2.46)*.6),fan=[gold,ink,teal,night?'#ef9a75':'#bc623f'],lines=[[],[],[],[]],CR=cos(-.32),SR=sin(-.32),n=p<1.76?(1-s(1.58,1.76))*.22:0;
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
c.save();c.translate(W,v);c.rotate(-.3);c.scale(R/320,R/320);
const rim=26*320/R,ring=c.createRadialGradient(0,0,316,0,0,320+rim);ring.addColorStop(0,night?'#81ecfa99':'#669a9c88');ring.addColorStop(1,night?'#81ecfa00':'#669a9c00');c.fillStyle=ring;c.beginPath();c.arc(0,0,320+rim,0,tau);c.fill();dot(0,0,320,'#164350');
c.clip();c.drawImage(globe,-320-(p-1.96)*220,-320,1280,640);
aura(-120,-158,525,['#f6da8e20','#04677900','#03263745','#051625f9']);
c.restore();
}
const bend=p<2.82?x=>bow*((x-W)/W)**2:()=>0;
let sea=stage(2.48,2.63,3.83,4.12),land=s(2.82,3.2);
if(sea>0){
set(sea);
let top=h*mix(.59,.78,land),sun=top+L*(.17-.265*s(2.5,2.9)),rise=s(2.55,2.86);
aura(W,sun,L*.63,night?['#fcaf714d','#aa646839','#45697700']:['#fbc66e70','#ffe1b460','#ffeebe00']);
c.save();c.beginPath();c.rect(0,0,w,top);c.clip();dot(W,sun,L*.144,night?'#f0cf98':'#ee9661');c.restore();
for(let i=0;i<4;i++){
set(sea*(.12+.09*i));c.fillStyle=night?'#2d5364':`rgb(${43+147*land},${120+9*land},${121-37*land})`;
c.beginPath();c.moveTo(0,h);for(let x=0;x<w+10;x+=6){
let y=top+L*(.008+i*.028)-(Math.abs(x-W)/w*L*.34)*rise+L*.03*(1-rise)+bend(x)+L*rise*(.024*sin(x/L*13+i*3+p*2)+.008*cos(x/L*34+i*4)+.004*sin(x/L*101+i));c.lineTo(x,y)}
c.lineTo(w,h);c.fill()}
set(sea);
let grd=gradient(0,top,0,h,night?['#448e96','#0b4157','#081b2a']:['#8ac8c1','#337979','#0e454a']);
c.fillStyle=grd;c.beginPath();c.moveTo(0,h);c.lineTo(0,top-2+bend(0));c.quadraticCurveTo(W,top-2-bend(0),w,top-2+bend(0));c.lineTo(w,h);c.fill();
set(sea*land);c.fillStyle=gradient(0,top,0,h,night?['#bb6e46','#663c32','#271f28']:['#e6ab72','#b3663c','#5f392d']);c.fillRect(0,top-3,w,h-top+3);
for(let j=0;j<58;j++){
let f=j/58,y=top+(h-top)*f*f;
c.beginPath();for(let x=-5;x<=w+11;x+=11)c.lineTo(x,y+bend(x)*(1-f)+f*(sin(x*.029+f*18+p*31)+sin(x*.052+f*15-p*12))*5);
c.strokeStyle=j%3?'#ffe1a8':'#e3ffff';c.lineWidth=.5+f*1.35;set(sea*(.17+.32*(1-land)));c.stroke()}
for(let l of leaves.slice(0,580)){
let a=l.v,b=l.u;
put('#ffe2a5',.2+l.f*.6,W+(a-.5)*L*.33+sin(b*9+p*38)*b*L*.05,top+b*(h-top)+bend(W+(a-.5)*L*.33),L*.023*l.f,1.4)}
flush(sea*(1-land))
}
if(p>2.89&&p<4.2){
let birth=s(2.91,3.43),eye=s(3.43,3.59),u=bu;
c.save();if(p>3.75)jag(false,toHand.at,true,amp,grain);c.translate(W-300*u,base-570*u);c.scale(u,u);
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
c.restore();if(eye>0){set(a*eye);aura(415,243,65,['#ffeba5aa','#f4ab4100']);for(let i=0;i<7;i++){
 set(a*.8*eye*(1-s(3.84,4.04)));let end=454+s(3.43,3.99)*550;
 c.beginPath();for(let x=454;x<=end;x+=4){let b=(x-454)/120;c.lineTo(x,332+b*(i-4)*14-55*b+sin(b*5+p*12+i*.28)*20*b)}
 c.strokeStyle=gold;c.lineWidth=1.4;c.stroke()}}
for(let j=0;j<700;j++){let l=leaves[j],z=(l.f*2-1);if(birth<1)put(j%2?'#ba6b3d':'#9d5e3d',1,286+z*(140+l.v*104),545+l.u*38-54*l.v,l.v*3+1)}
flush((1-birth)*a)
c.restore()
}
halo(c,night,s(3.9,4.25),W,H,sunR);
if(p>3.74){
const u=Math.min(w/(tall?612:640),h/760),painted=p>3.74&&p<4.64;
let paint='M-72 267Q-62 201 -90 148L-193 21Q-224 -16 -198 -22Q-179 -31 -137 5L-100 38Q-87 38 -97 -10L-143 -173Q-149 -200 -129 -202Q-115 -207 -104 -181L-54 -49Q-42 -25 -38 -50L-63 -240Q-64 -270 -42 -269Q-23 -270 -19 -243L8 -65Q16 -32 26 -60L34 -261Q37 -289 56 -285Q74 -282 73 -256L70 -57Q75 -27 88 -57L132 -207Q143 -236 159 -222Q173 -215 165 -188L126 -12Q125 86 81 161L84 267Z';
if(painted){
c.save();
if(p<4.2)jag(false,toHand.at-gap,false,amp,grain);
if(p>4.26)jag(true,toOx.at,true,amp,grain);
c.translate(W,H);c.scale(hu,hu);c.rotate(-.14);
set(.95);c.drawImage(cached('palm',tall?u*1.3:u,420,600,(c,palm,set,path,dot,loop,gradient)=>{c.translate(230,300);
set(.97);path(paint,gradient(-130,-140,150,260,night?['#ffc577','#d57942','#954c2b']:['#df915c','#ac552d','#693626']));
c.save();c.clip(new Path2D(paint));
for(let i=0;i<leaves.length;i++){let l=leaves[i];set(palm*l.v*.65);dot(l.u*410-215,l.f*580-300,1+l.v*3,i%2?'#743f28':'#fff2c2')}
for(let i=0;i<38;i++){set(palm*.5);loop(8,61,8+4*i,11+i*5,night?'#ffebbe':'#ffe3b5',1.4,.26)}
c.restore();
}),-230,-300,420,600);c.restore();
}
if(p>4.14&&p<5.9){
const progress=s(4.2,4.96),fade=s(4.14,4.57),air=fade*(1-s(5.12,5.5));
c.save();c.translate(W,H);c.scale(hu,hu);set(air);aura(0,10,530,night?['#5a3835','#362e2a99','#15172700']:['#f0d1a4','#f7e5c593','#fffaff00']);
c.translate(0,12);
for(let j=0;j<1209;j++){
 let l=leaves[j];put(night?'#dba777':'#97512c',l.v*.44,(l.f-.5)*980,(l.u-.5)*610,l.v*2)
}
flush(air);c.restore();c.save();
if(p>5.1)jag(false,toTower.at-gap,false,amp,brick);
c.translate(W,H+12*hu);c.scale(hu,hu);
let ox='M-244 -42Q-216 -96 -131 -102C-60 -109 9 -172 78 -152Q118 -151 149 -112L176 -77Q223 -77 224 -33L245 4L258 26Q267 44 247 47L210 42L210 68L189 57L179 77L160 61Q138 96 84 100L75 152L87 211L63 211L42 157L41 96Q-23 103 -103 69L-146 102L-178 124L-189 195L-213 199L-208 122L-186 65Q-242 23 -244 -42Z';
let soot=night?'#ffc47c':'#562f21',sienna=night?'#c57245':'#bb522b';
const bison=(c,set,path,dot)=>{
c.lineCap='round';c.lineJoin='round';
set(fade);c.setLineDash([1900*progress,2300]);path(ox,null,soot,6);c.setLineDash([]);
c.save();c.clip(new Path2D(ox));
for(let j=0;j<270;j++){
 let x=-253+j*2;if(x>mix(-265,270,s(4.53,4.9)))break;
 set(fade*(.38+leaves[j].f*.56));c.lineWidth=2+leaves[j].u*4;c.strokeStyle=j>190?soot:sienna;c.beginPath();c.moveTo(x,-165);c.lineTo(x-34+leaves[j].v*12,223);c.stroke()}
for(let l of leaves)put(soot,l.v*.7,540*l.u-270,l.f*343-160,l.v*3);
flush(fade*progress,c);
c.restore();set(fade*s(4.47,4.69));
path('M-228 -71Q-272 -85 -280 -6L-297 52M-297 52l-10 20m10-20 5 17M-178 56L-129 116L-95 185L-76 184L-112 105L-112 77M113 90L135 134L186 181L166 184L110 142L85 99',null,soot,5);
path('M181 -58Q217 -121 180 -151Q245 -121 196 -48M160 -59Q117 -94 143 -136Q144 -102 181 -74',soot,soot,3);
dot(213,-20,6,night?'#271e19':'#fbd290');dot(247,29,4,night?'#271e19':'#fbd290');
for(let i=0;i<16;i++){let x=92+i*6;path('M'+x+' '+(66-i*1.4)+'l-9 '+(21+sin(i)*8),null,soot,2.4)}};
/* Çizim bitince öküz tek resimdir */
if(p>4.97)set(1),c.drawImage(cached('ox',hu,600,430,(c,a,set,path,dot)=>{c.translate(315,190);bison(c,set,path,dot)}),-315,-190,600,430);else bison(c,set,path,dot);
c.restore();
}
/* Boya tuğlaya dönüşür: çizginin altında kule yükselir, üstünde öküz çözülür */
if(p>3.4)fetchBabel();
if(p>5.1&&babelReady){
 const k=Math.min(2.2,tu*d);let m=store.babel;if(!m||Math.abs(m.k-k)>.02){m=store.babel=sheet(1092*k,618*k);m.k=k;const g=m.getContext('2d');g.drawImage(babel,0,0,m.width,m.height)}
 c.save();if(p<5.88)jag(false,toTower.at,true,amp,brick);set(1);c.drawImage(m,inTower[0],inTower[1],1092*tu,618*tu);c.restore()}
}
if(p>3.74&&p<4.4){fly(flights.hand,inBust,inHand,(x,y)=>toHand.when(y),(x,y)=>toHand.when(y+gap)+.03,(i,l,t,x,y)=>put(i%3?'#ba6b3d':'#8f5233',Math.min(1,t*9),x,y,(1.2+l.v*2.4)*bu));flush()}
if(p>4.24&&p<5){fly(flights.ox,inHand,inOx,x=>toOx.when(x),x=>paintOx.when(x),(i,l,t,x,y)=>put(night?(i%3?'#d57942':'#ffc47c'):i%3?'#bb522b':'#562f21',Math.min(1,t*9),x,y,(1.1+l.v*2.2)*hu));flush()}
if(p>5.08&&p<6){fly(flights.tower,inOx,inTower,(x,y)=>toTower.when(y+gap),(x,y)=>toTower.when(y),(i,l,t,x,y)=>{const g=ease(t*2.4),a=mix(3,14+l.v*12,g)*Math.max(.6,tu),b=mix(3,8.5+l.f*2.5,g)*Math.max(.6,tu);put(t<.22?(night?'#c57245':'#bb522b'):eight[i%8],Math.min(1,t*9),x-a/2,y-b/2,a,b)});flush()}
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
 let opacity=1-s(.012,.085);fall.hidden=p>.05;
 words.classList.toggle('finish',p>.65);words.style.opacity=opacity;words.inert=opacity<.5;words.style.visibility=opacity<.01?'hidden':'visible';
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
guide.addEventListener('click',()=>{let next=[.28,.565,.98,1.25,1.5,1.88,2.26,2.88,3.65,4.2,5.02,END-.01].find(t=>t>p+.028)||0;scrollTo({top:start+max*place(next),behavior:'smooth'})});
main.classList.add('animated');
const fall=document.createElement('div');fall.className='fall';fall.setAttribute('aria-hidden','true');for(let i=0;i<7;i++)fall.appendChild(document.createElement('i'));words.before(fall);
addEventListener('resize',measure);addEventListener('scroll',request,{passive:true});addEventListener('hk:theme',request);low.addEventListener('change',measure);load(theme());measure();document.fonts.ready.then(measure);
idle(planet);
})();
