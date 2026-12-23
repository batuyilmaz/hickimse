(()=>{
const q=s=>document.querySelector(s),canvas=q('canvas'),ctx=canvas.getContext('2d'),main=q('.grove'),words=q('.words'),guide=q('.guide'),low=matchMedia('(prefers-reduced-motion:reduce)'),img={};
if(!ctx || !window.foliage?.length)return;
const version=new URL(document.currentScript.src).search;
let w,h,d,small,targets=[],roots=[],p=0,start=0,max=0,queued=false,seed=5;
const rand=()=> (seed=seed*16807%2147483647)/2147483647,pi=Math.PI,clip=t=>Math.min(1,Math.max(0,t)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>(t=clip(t),t*t*(3-2*t)),s=(a,b)=>ease((p-a)/(b-a));
const leaves=window.foliage.map(([x,y,a,color],i)=>({x,y,a:a*pi/180,color,v:rand(),u:rand(),f:rand()}));
for(let name of ['daybare','dayframe','nightbare','nightframe']){let im=img[name]=new Image();im.onload=request;im.src='/assets/img/grove/'+name+'.svg'+version}
function measure(){
 w=canvas.clientWidth;h=canvas.clientHeight;d=Math.min(2,devicePixelRatio);small=w<=760;
 canvas.width=w*d;canvas.height=h*d;
 start=main.getBoundingClientRect().top+scrollY-parseFloat(getComputedStyle(q('.view')).top);
 max=Math.max(1,main.offsetHeight-h);seed=53;
 const mask=document.createElement('canvas');mask.width=1600;mask.height=520;const g=mask.getContext('2d');g.fillStyle='#000';g.font='500 330px "IBM Plex Sans"';g.textAlign='center';g.letterSpacing='-17px';g.fillText(q('.hero__word').dataset.cycle.split('|')[0],800,340);
 const pixels=g.getImageData(0,0,1600,520).data;
 targets=[];for(let i=0;i<60000 && targets.length<leaves.length;i++){let x=rand()*1600|0,y=rand()*520|0;if(pixels[(y*1600+x)*4+3]>120)targets.push([x-800,y-235])}
 if(targets.length<leaves.length)targets=leaves.map(l=>[l.x-400,l.y-300]);
 targets.sort((a,b)=>a[0]-b[0]);leaves.sort((a,b)=>a.x-b.x);
 roots=[];
 function root(x,y,a,L,depth,at,thick){
 let points=[[x,y]],b=a;
 for(let i=1;i<=16;i++){b+=(rand()-.5)*.43+(a-b)*.14;x+=L/16*Math.sin(b);y+=L/16*Math.cos(b);points.push([x,y]);
 if(depth>0&&[6,11,15].includes(i))root(x,y,b*.71+(i===11?-1:1)*(.39+rand()*.85),L*(.32+rand()*.32),depth-1,at+i/16*L,thick*.52)}
 roots.push({points,L,at,thick,c:rand()})}
 for(let i=-6;i<=6;i++)root(400+i*4,523+Math.abs(i)*2,i*.235,142+rand()*92,4,rand()*28,3+rand()*6);
 request()
}
const globe=document.createElement('canvas');globe.width=1280;globe.height=640;
function planet(){
 const g=globe.getContext('2d'),a=g.createImageData(1280,640),data=a.data;
 const n=new Float32Array(65536);for(let i=0;i<n.length;i++)n[i]=rand();
 function noise(x,y){const i=Math.floor(x),j=Math.floor(y),u=ease(x-i),v=ease(y-j),k=(i+256*j)&65535;
 return mix(mix(n[k],n[(k+1)&65535],u),mix(n[(k+256)&65535],n[(k+257)&65535],u),v)}
 for(let y=0;y<640;y++)for(let x=0;x<1280;x++){
 let X=x/90,Y=y/90,z=0,m=0,t=.54;
 for(let i=0;i<7;i++){z+=t*noise(X,Y);m+=t*noise(X*1.4+83,Y*2.8+z*5);X*=2.05;Y*=2.05;t*=.52}
 let k=(y*1280+x)*4,cloud=ease((m-.59)*5),beach=ease((z-.53)*34);
 let rock=mix(0,1,ease((z-.56)*6));
 data[k]=mix(mix(9+z*65,202-rock*136,beach),249,cloud);
 data[k+1]=mix(mix(48+z*180,163-rock*65,beach),242,cloud);
 data[k+2]=mix(mix(80+z*137,95-rock*30,beach),220,cloud);data[k+3]=255}
 g.putImageData(a,0,0)
}
function universe(night,unit){
const key=night?'night':'day';
const c=ctx,W=w/2,H=h*.46,L=Math.min(w,h),D=Math.hypot(w,h),tau=2*pi;
const sin=Math.sin,cos=Math.cos,stage=(a,b,u,v)=>s(a,b)*(1-s(u,v));
const set=(v)=>c.globalAlpha=clip(v);
function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
function path(str,fill,stroke,line=1){let a=new Path2D(str);if(fill){c.fillStyle=fill;c.fill(a)}if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke(a)}}
function aura(x,y,r,co){let g=c.createRadialGradient(x,y,0,x,y,r);co.forEach((v,i)=>g.addColorStop(i/(co.length-1),v));c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function loop(x,y,rx,ry,col,l,rot=0){c.beginPath();c.ellipse(x,y,rx,ry,rot,0,tau);c.strokeStyle=col;c.lineWidth=l;c.stroke()}
function gradient(x,y,a,b,colors){let g=c.createLinearGradient(x,y,a,b);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
let gold=night?'#fed393':'#a96231',teal=night?'#83cbc4':'#246669',ink=night?'#fff6cb':'#1c455a';
c.save();
const darkSky=night?['#091e30','#251d37','#114148']:['#e9f4f1','#fffaf1','#fcdfc1'];
set(stage(1.05,1.51,2.23,2.7));c.fillStyle=gradient(0,0,w,h,darkSky);c.fillRect(0,0,w,h);
let drop=s(1,1.34),center=H+(h*.79-H)*drop*(1-s(1.28,1.51)),core=s(1.28,1.51),blast=s(1.51,1.88);
if(p<1.57){
 for(let i=0;i<leaves.length;i++){
 let l=leaves[i],a=ease((p-1-l.v*.19)/.19),g=ease((p-1.252-l.f*.069)/.19);
 let x=targets[i][0]*unit,y=targets[i][1]*unit-.033*h*(1-drop);
 x+=a*(l.f-.5)*w*.28+sin(a*8+l.u*20)*a*(1-a)*L*.18;
 y=mix(y,(l.u-.5)*.085*h,a)-(.79*h-H)*drop*(1-a)*(1-s(1.28,1.51));
 let v=g*(3+3*l.f),X=W+(1-g)*(x*cos(v)-y*sin(v)),Y=center+(1-g)*(y*cos(v)+x*sin(v)*.47);
 let r=(10+8*l.u)*unit*(1-g*.93),ang=l.a+(l.f-.48)*8+a*l.u*7+g*9;
 set((1-s(1.49,1.54))*.96);c.translate(X,Y);c.rotate(ang);
 c.fillStyle=g>.22?gold:night?['#86af88','#d5d99a','#f4cb80','#7cc5aa'][i%4]:['#164c39','#405e28','#806128','#265242'][i%4];
 c.beginPath();c.moveTo(-r,0);c.quadraticCurveTo(-r*.1,-r*(.48+.28*l.v),r,0);c.quadraticCurveTo(.1*r,r*(.42+.245*l.v),-r,0);c.fill();
 c.setTransform(d,0,0,d,0,0)
 }
}
if(p>1.26&&p<2.65){
 let t=stage(1.26,1.48,2.23,2.63),pulse=stage(1.45,1.56,1.59,1.83);
 set(t);aura(W,center,L*(.05+.48*core+.2*pulse),night?['#fffada','#ffbc6ca8','#d65a4233','#824dad00']:['#fffed5','#f4a74f88','#e9632c1a','#d8764b00']);
 let e=1-(1-s(1.505,1.895))**2,k=s(1.64,2.14),zoom=1+s(1.95,2.48)*1.9;
 c.save();c.translate(W,H);c.rotate(-.32);
 for(let j=0;j<9;j++){let a=ease((p-1.51-j*.011)/.38);set(.45*(1-a)*t);loop(0,0,a*D*.85,a*D*.85*(1-j*.057),gold,.65)}
 if(e>0)for(let i=0;i<5400;i++){
 let l=leaves[i%1209],v=(l.u*37+i*.61803)%1,b=(l.v*22+i*.1482)%1,f=(l.f*48+i*.9183)%1;
 let R=L*zoom*e*(.007+v*v*1.05),ang=tau*(b*(1-k*.94)+k*(i%4)/4)+k*(v*6.7+f*.5)+p*.76;
 let x=cos(ang)*R,y=sin(ang)*R*(1-k*.48)+(f-.5)*L*.085*e;
 let size=(.65+f*f*2.35)*Math.min(1.35,L/600);
 set(t*(.39+.61*b)*(1-s(2.02,2.46)*.6));c.fillStyle=[gold,ink,teal,night?'#ef9a75':'#bc623f'][i%4];
 if(p<1.76&&i%5===0){let n=(1-s(1.58,1.76))*.22;c.strokeStyle=c.fillStyle;c.lineWidth=size;c.beginPath();c.moveTo(x,y);c.lineTo(x*(1-n),y*(1-n));c.stroke()}else c.fillRect(x,y,size,size)
 }
 c.restore();set(t);aura(W,center,L*(.08+.28*pulse),['#fff','#ffdf88','#ff932800']);
 set(pulse*.85);loop(W,center,L*.17*e,L*.17*e,'#ffdd89',2);
}
if(p>1.96&&p<2.73){
const q=s(1.96,2.255),z=s(2.275,2.72),R=L*(q*.31+z*z*2.35),v=H+z*R*.8;
set(stage(1.96,2.16,2.38,2.63));
c.save();c.translate(W,v);c.rotate(-.3);c.scale(R/320,R/320);
c.shadowBlur=25;c.shadowColor=night?'#81ecfa':'#669a9c';dot(0,0,320,'#164350');c.shadowBlur=0;
c.clip();c.drawImage(globe,-320-(p-1.96)*220,-320,1280,640);
aura(-120,-158,525,['#f6da8e20','#04677900','#03263745','#051625f9']);
c.restore();
set(stage(2.01,2.2,2.37,2.58)*.6);
for(let j=0;j<3;j++)loop(W,v,R*(1.15+j*.19),R*(1.15+j*.19),gold,1);
}
let sea=stage(2.37,2.7,3.83,4.1),land=s(2.82,3.2);
if(sea>0){
set(sea);
let top=h*mix(.59,.78,land),sun=top-L*.095;
aura(W,sun,L*.63,night?['#fcaf714d','#aa646839','#45697700']:['#fbc66e70','#ffe1b460','#ffeebe00']);
dot(W,sun,L*.144,night?'#f0cf98':'#ee9661');
for(let i=0;i<4;i++){
set(sea*(.12+.09*i));c.fillStyle=night?'#2d5364':`rgb(${43+147*land},${120+9*land},${121-37*land})`;
c.beginPath();c.moveTo(0,h);for(let x=0;x<w+10;x+=6){
let y=top+L*(.008+i*.028)-Math.abs(x-W)/w*L*.34+L*(.024*sin(x/L*13+i*3+p*2)+.008*cos(x/L*34+i*4)+.004*sin(x/L*101+i));c.lineTo(x,y)}
c.lineTo(w,h);c.fill()}
set(sea);
let grd=gradient(0,top,0,h,night?['#448e96','#0b4157','#081b2a']:['#8ac8c1','#337979','#0e454a']);
c.fillStyle=grd;c.fillRect(0,top-2,w,h-top+2);
set(sea*land);c.fillStyle=gradient(0,top,0,h,night?['#bb6e46','#663c32','#271f28']:['#e6ab72','#b3663c','#5f392d']);c.fillRect(0,top-3,w,h-top+3);
for(let j=0;j<58;j++){
let f=j/58,y=top+(h-top)*f*f;
c.beginPath();for(let x=-5;x<=w+5;x+=6)c.lineTo(x,y+f*(sin(x*.029+f*18+p*31)+sin(x*.052+f*15-p*12))*5);
c.strokeStyle=j%3?'#ffe1a8':'#e3ffff';c.lineWidth=.5+f*1.35;set(sea*(.17+.32*(1-land)));c.stroke()}
for(let l of leaves.slice(0,580)){
let a=l.v,b=l.u;
set(sea*(1-land)*(.2+l.f*.6));c.fillStyle='#ffe2a5';c.fillRect(W+(a-.5)*L*.33+sin(b*9+p*38)*b*L*.05,top+b*(h-top),L*.023*l.f,1.4)}
}
if(p>2.89&&p<4.16){
let birth=s(2.91,3.43),eye=s(3.43,3.59),dis=s(3.75,4.13),u=Math.min(w/640,h/730),base=h*.782;
c.save();c.translate(W-300*u,base-570*u);c.scale(u,u);
const bust="M30 570Q114 545 190 477Q217 442 191 382C158 323 117 307 116 210C111 98 206 33 321 51C412 64 442 101 450 170Q454 197 444 218C453 246 471 267 487 284Q491 296 476 300L454 303Q446 310 457 324Q462 330 444 337Q458 345 446 354Q440 358 442 373C447 410 423 413 394 408L354 402Q328 466 377 500Q428 535 559 570Z";
let a=stage(2.9,3.1,3.78,4.1);
set(a);c.save();c.beginPath();c.rect(-30,0,700,571);c.clip();c.translate(0,530*(1-birth));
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
for(let i=0;i<1500;i++){let l=leaves[i%1209];set(a*(.12+l.v*.31));c.fillStyle=i%2?'#522d1e':'#fbd9a2';c.fillRect(l.f*510,l.u*589,1.5+l.v,1.2)}
for(let j=0;j<120;j++){let y=68+j*4.3;set(a*.24);c.strokeStyle='#fff3ca';c.lineWidth=.85;c.beginPath();for(let i=40;i<=520;i+=8)c.lineTo(i,y+sin(i*.024+y*.015)*6+sin(i*.04-y*.024)*3);c.stroke()}
set(a);c.restore();c.restore();
c.save();c.translate(0,530*(1-birth));set(a*ease((birth-.39)/.16));let lid='M355 246Q387 '+(258-eye*34)+' 417 240Q388 259 355 246Z';
path(lid,'#fbe4b2','#62321e',3);c.save();c.clip(new Path2D(lid));dot(398,242,12,'#255654');dot(400,242,7,'#271d1b');dot(403,237,3,'#fff');c.restore();
c.restore();if(eye>0){set(a*eye);aura(415,243,65,['#ffeba5aa','#f4ab4100']);for(let i=0;i<7;i++){
 set(a*.8*eye);let end=454+s(3.43,3.99)*550;
 c.beginPath();for(let x=454;x<=end;x+=4){let b=(x-454)/120;c.lineTo(x,332+b*(i-4)*14-55*b+sin(b*5+p*12+i*.28)*20*b)}
 c.strokeStyle=gold;c.lineWidth=1.4;c.stroke()}}
for(let j=0;j<700;j++){let l=leaves[j],z=(l.f*2-1);set((1-birth)*a);dot(286+z*(140+l.v*104),545+l.u*38-54*l.v,l.v*3+1,j%2?'#ba6b3d':'#9d5e3d')}
c.restore()
}
if(p>3.74){
const palm=stage(3.74,4.08,4.29,4.61),u=Math.min(w/640,h/760),shrink=s(4.26,4.68);
c.save();c.translate(W,H);c.scale(u,u);
let paint='M-72 267Q-62 201 -90 148L-193 21Q-224 -16 -198 -22Q-179 -31 -137 5L-100 38Q-87 38 -97 -10L-143 -173Q-149 -200 -129 -202Q-115 -207 -104 -181L-54 -49Q-42 -25 -38 -50L-63 -240Q-64 -270 -42 -269Q-23 -270 -19 -243L8 -65Q16 -32 26 -60L34 -261Q37 -289 56 -285Q74 -282 73 -256L70 -57Q75 -27 88 -57L132 -207Q143 -236 159 -222Q173 -215 165 -188L126 -12Q125 86 81 161L84 267Z';
if(palm>0){
set(palm);aura(0,0,324,night?['#a05b3d88','#b9704130','#b9704100']:['#d1844f66','#da9a5533','#eeba7200']);
c.save();c.rotate((1-palm)*.27-.14);c.translate(0,(1-palm)*85);
set(palm*.92);path(paint,gradient(-130,-140,150,260,night?['#ffc577','#d57942','#954c2b']:['#df915c','#ac552d','#693626']));
c.save();c.clip(new Path2D(paint));
for(let i=0;i<leaves.length;i++){let l=leaves[i];set(palm*l.v*.65);dot(l.u*410-215,l.f*580-300,1+l.v*3,i%2?'#743f28':'#fff2c2')}
for(let i=0;i<38;i++){set(palm*.5);loop(8,61,8+4*i,11+i*5,night?'#ffebbe':'#ffe3b5',1.4,.26)}
c.restore();c.restore();
for(let j=0;j<3;j++){set(palm*.78);loop(0,0,288+j*9,288+j*9,gold,1)}
}
if(p>4.14&&p<5.39){
const progress=s(4.2,4.96),fade=stage(4.14,4.57,5.04,5.39);
set(fade);aura(0,10,530,night?['#5a3835','#362e2a99','#15172700']:['#f0d1a4','#f7e5c593','#fffaff00']);
c.save();c.translate(0,12);
for(let j=0;j<1209;j++){
 let l=leaves[j];set(fade*l.v*.44);dot((l.f-.5)*980,(l.u-.5)*610,l.v*2,night?'#dba777':'#97512c')
}
let ox='M-244 -42Q-216 -96 -131 -102C-60 -109 9 -172 78 -152Q118 -151 149 -112L176 -77Q223 -77 224 -33L245 4L258 26Q267 44 247 47L210 42L210 68L189 57L179 77L160 61Q138 96 84 100L75 152L87 211L63 211L42 157L41 96Q-23 103 -103 69L-146 102L-178 124L-189 195L-213 199L-208 122L-186 65Q-242 23 -244 -42Z';
let soot=night?'#ffc47c':'#562f21',sienna=night?'#c57245':'#bb522b';
c.lineCap='round';c.lineJoin='round';
set(fade);c.setLineDash([1900*progress,2300]);path(ox,null,soot,6);c.setLineDash([]);
c.save();c.clip(new Path2D(ox));
for(let j=0;j<270;j++){
 let x=-253+j*2;if(x>mix(-265,270,s(4.53,4.9)))break;
 set(fade*(.38+leaves[j].f*.56));c.lineWidth=2+leaves[j].u*4;c.strokeStyle=j>190?soot:sienna;c.beginPath();c.moveTo(x,-165);c.lineTo(x-34+leaves[j].v*12,223);c.stroke()}
for(let l of leaves){set(fade*progress*l.v*.7);dot(540*l.u-270,l.f*343-160,l.v*3,soot)}
c.restore();set(fade*s(4.47,4.69));
path('M-228 -71Q-272 -85 -280 -6L-297 52M-297 52l-10 20m10-20 5 17M-178 56L-129 116L-95 185L-76 184L-112 105L-112 77M113 90L135 134L186 181L166 184L110 142L85 99',null,soot,5);
path('M181 -58Q217 -121 180 -151Q245 -121 196 -48M160 -59Q117 -94 143 -136Q144 -102 181 -74',soot,soot,3);
dot(213,-20,6,night?'#271e19':'#fbd290');dot(247,29,4,night?'#271e19':'#fbd290');
for(let i=0;i<16;i++){let x=92+i*6;path('M'+x+' '+(66-i*1.4)+'l-9 '+(21+sin(i)*8),null,soot,2.4)}
c.restore();
}
if(p>4.81&&p<5.57){
 const grow=s(4.81,5.25);set(stage(4.81,5.15,5.22,5.57)*.8);
 c.save();c.translate(0,155);c.scale(1,.46);
 for(let j=-8;j<=8;j++){c.strokeStyle=gold;c.lineWidth=2;c.beginPath();for(let i=0;i<180*grow;i++){let x=i*j*.28,y=i*(.95-Math.abs(j)*.1)+i*.07*sin(j+i*.09);c.lineTo(x,y)}c.stroke()}
 c.restore()
}
let z=s(5.07,5.69);
for(let i=0;i<leaves.length;i++){
 const l=leaves[i],r=l.u*220,b=l.f*tau+(p-3.8)*4,arr=ease((p-3.76-l.v*.17)/.36);
 set(arr*(1-z)*(.21+.7*shrink)*(1-s(4.41,4.73)+s(4.94,5.14)));dot(mix(190-l.u*230,cos(b)*r,arr)*(1-shrink),mix(50-l.f*340,sin(b)*r,arr)*(1-shrink)+shrink*159,1.4+l.v*2.5,i%2?gold:teal)}
if(z>0){
set(z);aura(0,140,100,['#e4ad5255','#dda96300']);c.scale(.76,.76);c.translate(-400,-370);
let f=img[key+'bare'];if(f.naturalWidth){c.save();c.beginPath();c.rect(0,580-580*z,800,600*z);c.clip();c.drawImage(f,0,0,800,740);c.restore()}
for(let l of leaves){set(ease((z-.46-l.v*.32)/.21));c.fillStyle=night?'#e4d290':l.color;c.beginPath();c.ellipse(l.x,l.y,7,2.5,l.a,0,tau);c.fill()}
if(img[key+'frame'].naturalWidth){set(s(5.55,5.77));c.drawImage(img[key+'frame'],0,0,800,740)}
}
c.restore()
}
c.restore()
}
function request(){if(!queued){queued=true;requestAnimationFrame(draw)}}
function draw(){
 queued=false;p=low.matches?0:5.8*clip((scrollY-start)/max);
 const night=document.documentElement.dataset.theme==='dark',key=night?'night':'day';
 const A=s(.015,.265),B=s(.31,.605),C=s(.61,.94),rootTime=s(.055,.32),shine=s(.38,.6);
 const scale=mix(mix(Math.min(w*(small?.99:.575)/800,h*(small?.54:.92)/740),Math.min(w/365,h/300),A),Math.min(w/410,h/330),B);
 const x=w*mix(small?.5:.714,.5,A),y=h*mix(mix(small?.62:.474,.305,A),.48,B);
 const cy=mix(mix(360,553,A),247,B);
 const X=v=>x+(v-400)*scale,Y=v=>y+(v-cy)*scale;
 ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
 let opacity=1-s(.05,.173);
 words.classList.toggle('finish',p>.65);words.style.opacity=opacity;words.inert=opacity<.5;words.style.visibility=opacity<.01?'hidden':'visible';
 q('.meter i').style.transform='scaleX('+(p/5.8)+')';guide.style.transform=p>5.76?'rotate(180deg)':'none';
 guide.setAttribute('aria-label',p>5.76?hkT('Back to top','Başa dön'):hkT('Scroll','Kaydır'));
 if(p>=1){universe(night,Math.min(w*(small?1.05:.91)/1600,h*.36/520));return}
 const fog=A*(1-C);
 if(fog>0){const glow=ctx.createRadialGradient(w*.5,h*.54,0,w*.5,h*.54,Math.max(w,h)*.69);glow.addColorStop(0,night?'#52614a':'#fff4d7');glow.addColorStop(1,night?'#103335':'#fff');ctx.globalAlpha=fog*.78;ctx.fillStyle=glow;ctx.fillRect(0,0,w,h)}
 ctx.save();ctx.translate(X(0),Y(0));ctx.scale(scale,scale);
 if(rootTime>0&&Y(523)<h&&p<.77){
 ctx.globalAlpha=A*.45*(1-s(.567,.77));ctx.strokeStyle=night?'#deb677':'#b69560';ctx.lineWidth=.35;
 for(let k=0;k<9;k++){ctx.beginPath();for(let i=-200;i<=1000;i+=4){let v=570+k*10+Math.cos(i*.018+k*.26)*6+Math.sin(i*.04+k*.18)*2;ctx.lineTo(i,v)}ctx.stroke()}
 for(const r of roots){
 const t=clip((rootTime*515-r.at)/r.L);if(!t)continue;
 ctx.strokeStyle=night?(r.c<.45?'#e7b568':'#92c7ad'):(r.c<.4?'#b3783c':'#645032');ctx.globalAlpha=(.46+r.c*.5)*s(.03,.12)*(1-s(.567,.77));ctx.lineCap='round';
 const n=t*16;let a=r.points[0];for(let i=1;i<=Math.ceil(n);i++){let b=r.points[i],f=Math.min(1,n-i+1);ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(mix(a[0],b[0],f),mix(a[1],b[1],f));ctx.lineWidth=Math.max(.29,r.thick*(1-i/18));ctx.stroke();a=b}
 if(t<1){ctx.fillStyle=night?'#fff2bd':'#d08b29';ctx.beginPath();ctx.arc(...a,1.45,0,pi*2);ctx.fill()}}
 }
 ctx.globalAlpha=1-s(.015,.22);
 if(img[key+'frame'].naturalWidth)ctx.drawImage(img[key+'frame'],0,0,800,740);
 ctx.globalAlpha=1-s(.567,.77);
 if(img[key+'bare'].naturalWidth)ctx.drawImage(img[key+'bare'],0,0,800,740);
 ctx.restore();
 const unit=Math.min(w*(small?1.05:.91)/1600,h*.36/520);
 const dark=['#86af88','#d5d99a','#f4cb80','#7cc5aa'],day=['#164c39','#405e28','#806128','#265242'];
 for(let i=0;i<leaves.length;i++){
 const l=leaves[i],t=ease((p-.566-l.v*.11)/.283),u=Math.sin(t*pi),target=targets[i];
 let a=mix(X(l.x),w*.5+target[0]*unit,t)+u*(Math.sin(l.u*15+t*5)*.17*w);
 let b=mix(Y(l.y),h*.427+target[1]*unit,t)+u*(Math.cos(l.f*21+t*4)*.32*h);
 let r=mix(8*scale,(10+8*l.u)*unit,t)*(1+u*l.f*1.8);
 if(a < -r||a>w+r||b< -r||b>h+r)continue;
 let angle=l.a+t*(l.f-.48)*8+u*2.2;
 ctx.setTransform(d*Math.cos(angle),d*Math.sin(angle),-d*Math.sin(angle),d*Math.cos(angle),d*a,d*b);
 ctx.globalAlpha=.94;ctx.fillStyle=night?dark[i%4]:t>.5?day[i%4]:l.color;
 let wide=r*(.24+.14*l.v)*(.93+.35*u*Math.sin(t*10+l.a));
 ctx.beginPath();ctx.moveTo(-r,0);ctx.quadraticCurveTo(-.1*r,-wide*2,r,0);ctx.quadraticCurveTo(.1*r,wide*1.75,-r,0);ctx.fill();
 if(r>9){ctx.globalAlpha=.54;ctx.fillStyle=night?'#fff3bd':'#ebdf9f';ctx.beginPath();ctx.moveTo(-r,0);ctx.quadraticCurveTo(0,-.09*r,.84*r,0);ctx.fill()}
 }
 ctx.globalAlpha=1;ctx.setTransform(d,0,0,d,0,0);
}
guide.addEventListener('click',()=>{let next=[.28,.565,.99,1.25,1.5,1.88,2.26,2.78,3.61,4.21,4.97,5.79].find(t=>t>p+.028)||0;scrollTo({top:start+max*next/5.8,behavior:'smooth'})});
main.classList.add('animated');
addEventListener('resize',measure);addEventListener('scroll',request,{passive:true});addEventListener('hk:theme',request);low.addEventListener('change',measure);measure();document.fonts.ready.then(measure);
if('requestIdleCallback' in window)requestIdleCallback(planet,{timeout:800});else setTimeout(planet,0);
})();
