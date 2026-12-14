'use strict';
/*
 微缩西科大 · 青义校区
 地图坐标为斜视插画坐标，非经纬度。所有像素均由 Canvas 和内联矢量指令绘出。
 无外部字体、底图、贴图、网络请求或运行库。
*/
const $ = id=>document.getElementById(id), view=typeof document==='undefined'?null:$('view'), screenCtx=view&&view.getContext('2d',{alpha:false});
const PI=Math.PI,TAU=2*PI,{abs,floor,ceil,max,min,round,cos,sin,sqrt,hypot,atan2,pow}=Math;
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a=0,b=1)=>max(a,min(b,x)), mixPoint=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
const mod=(a,m)=>((a%m)+m)%m;
let randomSeed=501;
function seed(s){randomSeed=s|0}
function rand(){randomSeed=(Math.imul(randomSeed,1664525)+1013904223)>>>0; return randomSeed/4294967296}
const pick=a=>a[floor(rand()*a.length)];
function hash(n){n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return ((n^(n>>>16))>>>0)/4294967296}
function color(a,b,t){let rgb=0; for(let i=0;i<3;i++)rgb=(rgb<<8)+round(lerp(parseInt(a.slice(i*2+1,i*2+3),16),parseInt(b.slice(i*2+1,i*2+3),16),clamp(t)));return '#'+rgb.toString(16).padStart(6,'0')}
function makeCanvas(w,h){if(typeof document==='undefined')return new OffscreenCanvas(w,h);const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv}
function use(canvas,read=true){return canvas.getContext('2d',read?{willReadFrequently:true}:{})}
let c,glow,mask,quality=1,box={x:0,y:0,w:2160,h:1490},season=0,weather=0,minutes=1031,auto=false,ambient=true;
const leftEdge=270,rightEdge=2190,W=rightEdge-leftEdge,H=1490,middleX=(rightEdge+leftEdge)/2;
const gridIndex=(x,y)=>floor(y)*W+floor(x)-leftEdge;
const visible=(x,y,w=0,h=w)=>x+w>=box.x&&x-w<=box.x+box.w&&y+h>=box.y&&y-h<=box.y+box.h;
const paths=new Map();
function path(a){if(a instanceof Path2D)return a;if(typeof a==='string'){if(!paths.has(a))paths.set(a,new Path2D(a));return paths.get(a)}
 const p=new Path2D();for(let i=0;i<a.length;i++)p.lineTo(a[i][0],a[i][1]);return p}
function rect(x,y,w,h,f,ctx=c){ctx.fillStyle=f;ctx.fillRect(x,y,w,h)}
function oval(x,y,w,h,f,t=0,ctx=c){ctx.beginPath();ctx.ellipse(x,y,w,h,t,0,TAU);ctx.fillStyle=f;ctx.fill()}
function fill(p,f,ctx=c){ctx.fillStyle=f;ctx.fill(path(p),'evenodd')}
function line(p,w,f,ctx=c){ctx.strokeStyle=f;ctx.lineWidth=w;ctx.stroke(path(p))}
function dash(p,w,f,d,ctx=c){ctx.setLineDash(d);line(p,w,f,ctx);ctx.setLineDash([])}
function polygon(p,f,stroke,width=.5,ctx=c){const a=path(p);a.closePath();fill(a,f,ctx);if(stroke)line(a,width,stroke,ctx)}
function clip(p,fn){c.save();c.clip(path(p),'evenodd');fn();c.restore()}
function local(x,y,r,sx,sy,fn){c.save();c.translate(x,y);c.scale(sx,sy);c.rotate(r);fn();c.restore()}
// 角色进入树荫、萤火虫与水面星点首次出现时，复用小幅径向渐变。
// 保留地图纹理和近看本身的精度，仅在主画布上为动态光斑复用像素。
const haloSprites=new Map();
function halo(x,y,r,tint,ctx=glow,ratio=.64){
 if(!ctx)return;
 if(ctx===screenCtx&&r<=48){
  let sprite=haloSprites.get(tint);
  if(!sprite){
   sprite=makeCanvas(96,96);halo(48,48,48,tint,use(sprite),1);
   if(haloSprites.size>=16)haloSprites.delete(haloSprites.keys().next().value);
   haloSprites.set(tint,sprite)
  }
  ctx.save();ctx.imageSmoothingEnabled=true;
  ctx.drawImage(sprite,x-r,y-r*ratio,2*r,2*r*ratio);ctx.restore();return
 }
 ctx.save();ctx.translate(x,y);ctx.scale(1,ratio);
 let l=ctx.createRadialGradient(0,0,0,0,0,r);
 l.addColorStop(0,tint+'bf');l.addColorStop(.35,tint+'59');l.addColorStop(1,tint+'00');
 rect(-r,-r,r*2,r*2,l,ctx);ctx.restore()
}
function light(x,y,w=1,h=1,f='#ffdb83'){if(glow)rect(x,y,w,h,f,glow)}
function occlude(p){if(mask)fill(p,facing(p),mask);if(glow){glow.globalCompositeOperation='destination-out';fill(p,'#000',glow);glow.globalCompositeOperation='source-over'}}
function ballMask(x,y,w,h,r=0){let p=new Path2D();p.ellipse(x,y,w,h,r,0,TAU);occlude(p)}
function range(a,b,n,fn){let out=[];for(let i=0;i<=n;i++)out.push(fn(lerp(a,b,i/n)));return out}
const samples=new Map();
// 使用二、三次贝塞尔曲线的弦长表，避免逐帧解析 SVG 及反复测量路径。
function curve(d){
 if(samples.has(d))return samples.get(d);
 const tokens=d.match(/[MLHVQTCZS]|-?(?:\d+(?:\.\d*)?|\.\d+)/gi);
 let old=[0,0],ctrl=null,initial=null,points=[],lengths=[],len=0,i=0,op='';
 const next=()=>Number(tokens[i++]),pair=()=>[next(),next()];
 function add(p){let dist=hypot(p[0]-old[0],p[1]-old[1]);if(!points.length||dist>.00001){if(points.length)len+=dist;points.push(p);lengths.push(len);old=p}}
 while(i<tokens.length){
  if(/^[A-Z]$/.test(tokens[i]))op=tokens[i++];
  const a=old,mirror=ctrl?[2*a[0]-ctrl[0],2*a[1]-ctrl[1]]:a;ctrl=null;
  if(op==='M'){initial=pair();add(initial);op='L'}
  else if(op==='L')add(pair());
  else if(op==='H')add([next(),a[1]]);
  else if(op==='V')add([a[0],next()]);
  else if(op==='Z')add(initial);
  else if(op==='Q'||op==='T'){
   let b=op==='T'?mirror:pair(),p=pair(),N=clamp(ceil((hypot(p[0]-b[0],p[1]-b[1])+hypot(b[0]-a[0],b[1]-a[1]))/3.5),3,128);
   for(let j=1;j<=N;j++){let t=j/N;add(mixPoint(mixPoint(a,b,t),mixPoint(b,p,t),t))}
   ctrl=b
  }else if(op==='C'||op==='S'){
   let b=op==='S'?mirror:pair(),u=pair(),p=pair();
   for(let j=1;j<=70;j++)add(cubic(a,b,u,p,j/70));ctrl=u
  }else throw Error('不支持的路径 '+op)
 }
 if(!len)throw Error('空路径 '+d);
 const N=ceil(len/1.14),coords=new Float32Array((N+1)*2);
 let k=1;
 for(let j=0;j<=N;j++){
  let u=j*len/N;while(k<lengths.length-1&&lengths[k]<u)k++;
  let f=(u-lengths[k-1])/(lengths[k]-lengths[k-1]);
  coords[j*2]=lerp(points[k-1][0],points[k][0],f);coords[j*2+1]=lerp(points[k-1][1],points[k][1],f)
 }
 let ax=Infinity,ay=Infinity,bx=-Infinity,by=-Infinity;
 for(let i=0;i<coords.length;i+=2){
  const x=coords[i],y=coords[i+1];ax=min(ax,x);bx=max(bx,x);ay=min(ay,y);by=max(by,y)
 }
 const sampler={len,ax,ay,bx,by,at(t,offset=0){const u=clamp(t/len)*N,i=min(N-1,floor(u)),k=i*2,t0=u-i;
 const dx=coords[k+2]-coords[k],dy=coords[k+3]-coords[k+1],f=offset/(hypot(dx,dy)||1);
 return [coords[k]+dx*t0-dy*f,coords[k+1]+dy*t0+dx*f,atan2(dy,dx)]}};
 samples.set(d,sampler);return sampler
}

function along(d,gap,fn,offset=0,pad=0){let a=curve(d);for(let i=pad;i<a.len-pad;i+=gap){let [x,y,r]=a.at(i,offset);fn(x,y,r,i)}}
const S0=['春','夏','秋','冬'], seasonColor=(...args)=>args[season],
landColor=()=>seasonColor('#98be65','#84b255','#b1ab56','#d3dfd9'),
lawnColor=()=>seasonColor('#b6d876','#adcf62','#d9bf69','#e9f0ed');
const features=[],buildings=[],woods=[],fixtures=[],objects=[],ponds=[],lampList=[],occupied=[],roads=[],walks=[],alleys=[],spines=[],ripples=[];
let itemNumber=0;
function item(x,y,w,h,draw,order=y,footprint=null,shadow=null){
 let o={id:++itemNumber,x,y,w,h,draw,order,footprint,shadow};objects.push(o);
 if(footprint){occupied.push(footprint);buildings.push(o)}return o
}
function ground(x,y,w,h,draw){features.push({id:++itemNumber,x,y,w,h,draw})}
function sortedObjects(){objects.sort((a,b)=>a.order-b.order||a.id-b.id)}

