
// 实时太阳投影。先做楼体投影并集，再画树冠斑驳、灯柱和接触边界。
// 把结果缓存在地块坐标系，平移、缩放和小人移动不会让影子在屏幕上滑动。
let sunBuildMs=0,solarCache=null;

// 每块底图保留其静止时刻的光影，只有播放中的视野会预留相邻时刻。
// 返回旧视野时无需重新投影。回收底图时同步关闭 ImageBitmap。
let movingLight=null,lightThread=null,lightJob=null,lightQueued=null,lightSource=-1;
let lightFailed=false,seekingLight=false,playLight=false;
const lightStats={jobs:0,miss:0,sync:0,last:0};
function disposeImage(img){
 if(!img)return;
 if(img.close)img.close();else img.width=1
}
function releaseMaps(m){
 if(!m)return;
 disposeImage(m.mul);disposeImage(m.sky)
}
function trimSun(layer,limit=1,keep=null){
 const items=layer?.fields;
 if(!items)return;
 for(let [key,item] of items){
  if(items.size<=limit)break;
  if(keep===item)continue;
  releaseMaps(item);items.delete(key)
 }
}
function rememberLight(layer,item){
 if(!layer.fields)layer.fields=new Map();
 const old=layer.fields.get(item.key);
 if(old){if(old!==item)releaseMaps(item);return old}
 layer.fields.set(item.key,item);
 const keep=layer===activeLayer?solarCache?.source:null;
 trimSun(layer,layer===activeLayer?4:1,keep);
 return item
}
function stopLightMix(){
 if(movingLight)releaseMaps(movingLight);
 movingLight=null
}
function endSunWorker(error){
 if(lightThread)lightThread.terminate();
 lightThread=null;lightJob=lightQueued=null;lightSource=-1;lightFailed=true;
 dirty=true;
 console.warn('改用本机光照计算',error)
}
function setupSunWorker(){
 if(lightThread)return true;
 if(fallback||lightFailed||!painter)return false;
 try{
  lightThread=createDrawingWorker('sunlightWorker');
  lightThread.onerror=e=>{e.preventDefault();endSunWorker(e.message)};
  lightThread.onmessage=({data})=>{
   const job=lightJob;lightJob=null;
   if(data.error){endSunWorker(data.error);return}
   const l=job?.layer;
   if(!l?.data||job.s!==season||job.w!==weather){releaseMaps(data.frame)}
   else{
    lightStats.last=round(data.elapsed);
    rememberLight(l,data.frame);
    if(l===activeLayer)dirty=true
   }
   const queued=lightQueued;lightQueued=null;
   if(queued&&queued.layer===activeLayer&&queued.s===season&&queued.w===weather&&queued.layer.data)
    askSun(queued.layer,queued.m,queued.preview)
  }
  return true
 }catch(e){endSunWorker(e);return false}
}
function askSun(layer,m,preview=false){
 const key=lightKey(m)+(preview?'~':'');
 if(layer.fields?.has(key))return;
 if(lightJob&&lightJob.layer===layer&&lightJob.key===key){lightQueued=null;return}
 const job={layer,m,key,s:season,w:weather,preview};
 if(lightJob){lightQueued=job;return}
 lightJob=job;lightStats.jobs++;
 let scene;
 if(lightSource!==layer.ticket){
  const {area,mq,data,solar,mini}=layer;
  scene={area,mq,data,solar,mini};lightSource=layer.ticket
 }
 try{lightThread.postMessage({m,s:season,w:weather,scene,preview})}catch(e){endSunWorker(e)}
}
function nearestLight(layer,m){
 let best=null,dist=Infinity;
 for(let item of layer.fields?.values()||[]){
  let d=item.minute===m?0:item.minute===-1||m===-1?120:abs(item.minute-m);
  if(item.key!==lightKey(item.minute)+(item.preview?'~':''))d+=1440;
  if(d<=dist){best=item;dist=d}
 }
 return best
}
function clockField(layer,m){
 const key=lightKey(m);
 let frame=layer.fields?.get(key);
 if(!frame){
  const t=performance.now();lightStats.sync++;
  frame=rememberLight(layer,castTime(layer,m));sunBuildMs=round(performance.now()-t)
 }
 return frame
}
function useField(layer,maps){
 if(solarCache?.source!==maps||solarCache.layer!==layer){
  solarCache={...maps,layer,source:maps}
 }
 return solarCache
}
function mixFields(layer,a,b,f){
 if(!movingLight||movingLight.layer!==layer){
  stopLightMix();
  let {width:w,height:h}=a.mul;
  movingLight={layer,mul:makeCanvas(w,h),sky:makeCanvas(w,h)}
 }
 let pair=movingLight;
 if(pair.a===a&&pair.b===b&&pair.ratio===f)return solarCache=pair;
 for(let name of ['mul','sky']){
  const g=use(pair[name],false);
  g.globalAlpha=1;g.drawImage(a[name],0,0);
  g.globalAlpha=f;g.drawImage(b[name],0,0);g.globalAlpha=1
 }
 pair.visibility=a.visibility;pair.nextVisibility=b.visibility;
 pair.a=a;pair.b=b;pair.ratio=f;pair.key='moving-'+minutes;
 return solarCache=pair
}
function advanceSun(layer,L){
 const step=layer.mini?12:L.sun>.25?3:2,base=floor(minutes/step)*step;
 const f=(minutes-base)/step;
 const a=layer.fields?.get(lightKey(base)),b=layer.fields?.get(lightKey(base+step));
 if((playLight||tourHandle===2)&&setupSunWorker()){
  let next=base+step*2;
  if(!a)askSun(layer,base);
  else if(!b)askSun(layer,base+step);
  else if(!layer.fields.has(lightKey(next)))askSun(layer,next);
  if(a&&b)return mixFields(layer,a,b,f);
  let frame=a||b||nearestLight(layer,minutes);
  if(frame){lightStats.miss++;return useField(layer,frame)}
 }
 return mixFields(layer,clockField(layer,base),clockField(layer,base+step),f)
}
function bakeSun(layer,L){
 const swapped=solarCache?.layer&&solarCache.layer!==layer;
 if(swapped){
  trimSun(solarCache.layer,1,solarCache.source||solarCache.b);
  stopLightMix();solarCache=null
 }
 const m=lightTick(layer,L,minutes);
 if((auto||tourHandle===2&&!tourPaused&&!transit)&&m!==-1)return advanceSun(layer,L);
 if(movingLight)stopLightMix();
 let key=lightKey(m),item=layer.fields?.get(key);
 // 在镜头移动中偶尔需要借用另一片缓存。它可能来自不同时间，
 // 不在主线程重算整座校园的阴影，优先显示已有帧并异步校正。
 const movingCamera=transit||roam.active&&roam.moving||pointers.size||performance.now()<redrawAt;
 if(!item&&(seekingLight||swapped&&(movingCamera||layer.mini&&!cam.overall))&&setupSunWorker()){
  seekingLight=true;
  const quick=previewLight&&m!==-1;
  askSun(layer,m,quick);
  const prior=nearestLight(layer,m);
  if(prior)return useField(layer,prior)
 }
 seekingLight=false;
 if(!item)item=clockField(layer,m);
 if(layer.fields.size>1)trimSun(layer,1,item);
 return useField(layer,item)
}
function drawSolar(layer,L,ctx=c,prepared){
 if(!layer.solar||!layer.data)return;
 const {mul,sky,mq=layer.mq}=prepared||bakeSun(layer,L);
 let a=layer.area;
 ctx.save();ctx.imageSmoothingEnabled=true;
 ctx.globalCompositeOperation='multiply';ctx.drawImage(mul,a.x,a.y,mul.width/mq,mul.height/mq);
 ctx.globalCompositeOperation='screen';ctx.drawImage(sky,a.x,a.y,sky.width/mq,sky.height/mq);
 ctx.restore()
}
// 由实际窗光做多尺度柔光，深夜降低窗户亮度，路灯仍保留高光。
function haloLayers(layer){
 if(layer.bloom)return layer.bloom;
 const mips=[];
 let next=layer.night;
 for(let i=0;i<5;i++){
  let w=max(1,round(next.width*.5)),h=max(1,round(next.height*.5));
  let k=use(makeCanvas(w,h),false);k.imageSmoothingEnabled=true;k.imageSmoothingQuality='medium';
  k.drawImage(next,0,0,w,h);mips.push(k.canvas);next=k.canvas
 }
 layer.bloom=mips;return mips
}
function lampPass(layer,L){
 const k=smooth01((.88-L.depth)/1.42);
 if(k<.001)return;
 const i=1-.21*smooth01((max(L.h,27-L.h)-22)/1.95);
 const a=layer.area,imgs=haloLayers(layer);
 c.save();c.imageSmoothingEnabled=true;c.globalCompositeOperation='screen';
 for(let [j,p] of [[4,.57],[3,.54],[1,.38]]){
  c.globalAlpha=k*i*p;
  c.drawImage(imgs[j],a.x,a.y,a.w,a.h)
 }
 c.globalCompositeOperation='source-over';c.globalAlpha=clamp(k*1.21)*i;
 drawLayer(layer,true);c.restore()
}
function solarWater(L,t){
 if(activeLayer.mini||scale<1.01||weather===2)return;
 c.save();c.globalCompositeOperation='screen';
 let dx=L.ux*36;
 for(let [x0,y0,x1,y1,water] of reflectionZones){
  if(x1<worldLeft||y1<worldTop||x0>worldLeft+worldWidth||y0>worldTop+worldHeight)continue;
  let x=(x1+x0)*.5+.83*dx,y=(y0+y1)*.5;
  let color=L.gold>.3?'#ffcb78':L.n>.57?'#86dff3':'#dcfbff';
  let amt=(.26+.65*L.gold)*L.sun+.106*L.n;
  c.save();c.clip(path(water),'evenodd');
  c.globalAlpha=amt*.52;halo(x,y,45+L.gold*10,color,c,1.06);
  for(let j=0;j<132;j++){
   let seed0=j*19+x0,yy=y0+(y1-y0)*hash(seed0+117),wx=48*(.2+hash(seed0+99)*.9);
   let xx=x+wx*(hash(seed0)-.5)*2+(yy-y)*L.ux*.27;
   if(blocked(xx,yy)||!wet(xx,yy)||!visible(xx,yy,4))continue;
   let f=sin(j*1.68+t*(.91+hash(seed0+91)*1.83)+yy*.068)*.5+.5;
   if(f<.16)continue;
   let u=xx+.61*sin(t*.77+j),width=(.88+hash(seed0+9)*3.65)*f;
   c.globalAlpha=clamp(amt*(.42+.97*f)*(.19+.81*incidentAt(xx,yy)));
   rect(u-width/2,yy,width,.18+.42*f,color);
   if(f>.92&&j%7===0){c.globalAlpha=amt*.8;halo(u,yy,2.47,color,c,.82);rect(u-.12,yy-.42,.27,1.24,'#fff3d7')}
  }
  c.restore()
 }
 c.restore()
}
// 遮光只轻压四角，避免整幅发灰。暖色空气光从与地面阴影相反的一侧进入。
function lightAir(L){
 if(cam.overall||activeLayer.mini)return;
 c.save();c.resetTransform();
 const w=view.width,h=view.height;
 const sunX=w*(.5+.53*L.ux),sunY=h*(.18+.37*L.uy);
 if(L.sun>.015||L.dusk>.014){
  let fog=c.createRadialGradient(sunX,sunY,0,sunX,sunY,max(w,h)*.87);
  let hue=L.am?'#ffd3ab':'#ffac51';
  fog.addColorStop(0,hue);fog.addColorStop(.41,hue+'5a');fog.addColorStop(1,hue+'00');
  c.globalCompositeOperation='screen';c.globalAlpha=clamp(L.sun*(.042+.284*L.gold)+L.dusk*.18);
  rect(0,0,w,h,fog);
  let sky=c.createLinearGradient(0,0,0,h*.69);
  sky.addColorStop(0,L.dusk>.34?'#d48aab':'#c3ddfa');sky.addColorStop(1,'#bdddf800');
  c.globalAlpha=.066+L.haze*.145+L.dusk*.05;rect(0,0,w,h*.69,sky)
 }
 c.globalCompositeOperation='multiply';
 let vignette=c.createRadialGradient(w*.5,h*.48,min(w,h)*.32,w*.5,h*.48,hypot(w,h)*.55);
 vignette.addColorStop(0,'#ffffff00');vignette.addColorStop(.56,'#39497244');vignette.addColorStop(1,'#162443c7');
 c.globalAlpha=.19+.14*L.n+.078*L.gold;rect(0,0,w,h,vignette);c.restore()
}
function sunlightPass(L,field){
 drawSolar(activeLayer,L,c,field);
 solarWater(L,simTime);lightAir(L);lampPass(activeLayer,L);shimmerLamps(L,simTime);wetStreets(L,simTime)
}


function incidentAt(x,y){
 const l=activeLayer;
 if(!solarCache||solarCache.layer!==l||!l?.data)return 1;
 const q=solarCache.mq||l.mq;
 const i=floor((x-l.area.x)*q)+solarCache.mul.width*floor((y-l.area.y)*q);
 let light=solarCache.visibility[i]??255;
 if(solarCache.nextVisibility)light=lerp(light,solarCache.nextVisibility[i]??255,solarCache.ratio);
 return light/255
}

// 路面潮湿时的光迹随灯位和视角移动。只画在道路与铺装上，避免跨到屋顶。
function wetStreets(L,t){
 if(weather!==1||L.n<.09||activeLayer.mini)return;
 const list=activeLayer.solar.poles;
 c.save();c.globalCompositeOperation='screen';
 for(let i=0;i<activeLayer.solar.lampEnd;i+=3){
  let x=list[i],y=list[i+1],z=list[i+2];if(!visible(x,y,15)||blocked(x,y+.55))continue;
  let d=hash(floor(x*29+y*43));
  c.globalAlpha=L.n*.21;halo(x,y+1.2,1.49+d*.9,'#ffd38b',c,1.72);
  for(let j=0;j<8;j++){
   let dy=.32+j*.56,wx=sin(t*2.84+j+d*12)*.27;
   if(blocked(x,y+dy)||wet(x,y+dy))break;
   c.globalAlpha=L.n*(.26+.11*d)*(1-j/8);
   rect(x-.42+wx,y+dy,.64+.53*hash(i+j),.42,'#ffdc9e')
  }
 }
 c.restore()
}

// 人走近路灯时，使用灯杆的地面位置计算衰减和影子的方向。远处的灯不逐一求光。
function lampAt(x,y,L){
 if(L.n<.018||activeLayer?.mini||!activeLayer?.solar)return null;
 const pts=activeLayer.solar.poles;
 let best=0,dx=0,dy=0,height=0;
 for(let i=0;i<activeLayer.solar.lampEnd;i+=3){
  let z=pts[i+2];
  if(z<=0)continue;
  let u=pts[i]-x,v=pts[i+1]-y;
  if(abs(u)>18||abs(v)>12)continue;
  let w=(u*u+v*v*2.75)/(z*z);
  if(w>=3.82)continue;
  let strength=smooth01(1-w/3.82)/(1+.49*w);
  if(strength>best){best=strength;dx=u;dy=v;height=z}
 }
 if(!best)return null;
 return {power:best*L.n,u:dx/height,v:dy/height}
}
// 金色倒影在同一组灯的水中投影上缓慢起伏，使用固定的岸线位置，缩放不改变光带间距。
function shimmerLamps(L,t){
 const traces=activeLayer?.solar?.ribbons;
 if(!traces?.length||L.n<.09||activeLayer.mini)return;
 c.save();c.globalCompositeOperation='screen';
 for(let [y,x,h,w,tone,amount] of traces){
  if(!visible(x,y,28))continue;
  const phase=x*.27+y*.31;
  for(let j=0;j<9;j++){
   let a=phase+2.73*j,progress=(.52+j+.2*sin(a+t*1.1))/9.29;
   let v=y+progress*h,u=x+w*(.28*sin(a*1.8+t*1.53)+.08*cos(1.92*a-t));
   const rip=.5+.5*sin(a+2.2*t+.86*cos(t+j));
   if(rip<.19||!wet(u,v)||blocked(u,v))continue;
   let width=(.23+.47*rip)*(.75+progress)*w;
   if(!wet(u-width*.5,v)||!wet(u+width*.5,v))continue;
   c.globalAlpha=L.n*amount*(1-progress)*rip*(weather===1?.88:1.18);
   rect(u-width*.5,v,width,.26+.24*rip,tone);
   if(rip>.75){c.globalAlpha*=.78;rect(u-width*.22,v-.22,width*.46,.31,'#fff1aa')}
  }
 }
 c.restore()
}