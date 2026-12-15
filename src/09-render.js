// 地图底图、遮挡图和发光图分别缓存。拖动不重画整座校园。
let overview=null,detail=null,activeLayer=null,redrawAt=0,cam={x:1194,y:866,zoom:1.235},scale=1,baseScale=1,fitScale=.5;
let worldLeft=0,worldTop=0,worldWidth=1,worldHeight=1;
let renderTimes=[],transit=null,previous=0,lastPaint=0,simTime=0;
function slab(area,q,read=true){
 let canvas=makeCanvas(ceil(area.w*q),ceil(area.h*q)),ctx=use(canvas,read);
 ctx.setTransform(q,0,0,q,-area.x*q,-area.y*q);ctx.imageSmoothingEnabled=false;ctx.lineJoin='round';ctx.lineCap='round';return ctx
}
function bake(area,q,mini=false,walking=false){
 const t=performance.now();
 quality=q;box=area;
 const mq=min(q,mini?.426:1.8,sqrt(760000/(area.w*area.h))),lq=min(q,2.6);
 c=slab(area,q);glow=slab(area,lq);mask=slab(area,mq);
 const ribbons=[];
 drawGround();courtLighting();coastGlow(ribbons);
 let visibleList=objects.filter(o=>visible(o.x,o.y,o.w+24,o.h+19));
 const solar=collectSunGeometry(area,q,mini);solar.ribbons=ribbons;
 const sq=min(q,2.15,sqrt(750000/(area.w*area.h)));
 let soil=null;
 if(walking&&!mini&&q>1.1){
  soil=makeCanvas(ceil(area.w*sq),ceil(area.h*sq));
  use(soil).drawImage(c.canvas,0,0,c.canvas.width*sq/q,c.canvas.height*sq/q)
 }
 for(let o of visibleList){
  if(visible(o.x,o.y,o.w,o.h)){seed(o.id*369);o.draw()}
 }
 reflectSurface(area,q,lq);
 const data=mask?mask.getImageData(0,0,mask.canvas.width,mask.canvas.height):null;
 const out={area,q,lq,mq,base:c.canvas,night:glow.canvas,soil,sq,data,solar,mini};
 if(mask)mask.canvas.width=1;
 glow=null;mask=null;c=screenCtx;
 renderTimes.push(round(performance.now()-t));if(renderTimes.length>12)renderTimes.shift();
 return out
}
// 通过独立线程分批绘制当前视野。先回传眼前的一片，再生成校园缩略图。
function prepareWorld(){geography();sportsPlan();campusBlocks();landscaping();placeStreets();campusLamps();fieldDetails();sortedObjects()}
function trunkList(){
 const trunks=new Int16Array(woods.length*3);
 for(let [i,o] of woods.entries()){trunks[3*i]=floor(o.x);trunks[3*i+1]=floor(o.order);trunks[3*i+2]=round(o.w)}
 return trunks
}
function workerEntry(){
 let first=true,lastSeason=-1;
 self.onmessage=({data:req})=>{
  try{
   const initial=first;
   if(first){prepareWorld();first=false}
   season=req.season;weather=req.weather;
   if(season!==lastSeason){textures();spriteBank.clear();lastSeason=season}
   if(req.orbit){
    const m=orbitTerrain(req.q);
    m.base=m.base.transferToImageBitmap();m.atlas=m.atlas.transferToImageBitmap();
    const transfer=[m.base,m.atlas,m.trees.buffer];
    if(initial){m.trunks=trunkList();transfer.push(m.trunks.buffer)}
    self.postMessage({...m,orbit:true},transfer);return
   }
   let start=performance.now();
   let out=bake(req.area,req.q,req.mini,req.walking);
   let day=out.base.transferToImageBitmap(),night=out.night.transferToImageBitmap();
   let message={...out,base:day,night,season,elapsed:round(performance.now()-start),ticket:req.ticket};
   let transfer=[day,night];if(out.data)transfer.push(out.data.data.buffer);
   if(out.soil){message.soil=out.soil.transferToImageBitmap();transfer.push(message.soil)}
   const when=lightTick(out,sunState(req.minutes,season,weather),req.minutes);
   message.sunFrame=sendLight(castTime(out,when),transfer);
   message.elapsed=round(performance.now()-start);
   if(initial){message.trunks=trunkList();transfer.push(message.trunks.buffer)}
   self.postMessage(message,transfer)
  }catch(e){self.postMessage({failure:e.message+' '+e.stack})}
 }
}
// UI ENTRY
const pageCode=document.currentScript?.textContent||"";
let walkTrees=null,painter=null,busy=null,ticket=0,fallback=false;
const layerCache=[];
const maxPixels=innerWidth<760?17200000:29300000;
function release(l){
 trimSun(l,0);for(let img of [l.base,l.night,l.soil])disposeImage(img);
 if(l.bloom)for(let item of l.bloom)disposeImage(item);
 l.data=null;l.solar=null;l.bloom=null
}
function cached(l){let j=layerCache.indexOf(l);if(j>=0)layerCache.splice(j,1);layerCache.unshift(l);return l}
function prune(){
 let total=0;
 for(let j=0;j<layerCache.length;j++){
  let layer=layerCache[j];
  // 计入地块的遮挡图、两层光照图、占用率及缓存的光晕，并在释放后扣除。
  const cost=layer.base.width*layer.base.height+layer.night.width*layer.night.height*(layer.bloom?1.335:1)+(layer.soil?layer.soil.width*layer.soil.height:0)+(layer.data?layer.data.width*layer.data.height*(layer.fields?.size?3.25:1):0);
  total+=cost;
  if(total>maxPixels&&layer!==detail&&layer!==overview&&layer!==activeLayer&&j>0){
   release(layer);total-=cost;layerCache.splice(j,1);j--
  }
 }
}
function useFallback(reason){
 if(fallback)return;fallback=true;
 console.warn('使用本机画布渲染',reason);if(painter)painter.terminate();painter=null;
 busy=null;
 ensureBlocks();landscaping();placeStreets();campusLamps();fieldDetails();sortedObjects();walkTrees=trunkList();textures();spriteBank.clear();
 dirty=true;redrawAt=0
}
function createDrawingWorker(entry){
 const end=pageCode.indexOf('// UI ENTRY');
 if(end<0)throw Error('脚本加载模式');
 const positions=entry==='workerEntry'?'\nreserveLandings('+JSON.stringify([...startingSpots,islandStart])+');':'';
 const url=URL.createObjectURL(new Blob([pageCode.slice(0,end),positions,'\n'+entry+'();'],{type:'text/javascript'}));
 try{return new Worker(url)}finally{URL.revokeObjectURL(url)}
}
function initLandscape(){
 geography();configureGateRoads();seed(662);initLife();
 if(typeof Worker==='undefined'||!window.OffscreenCanvas||!OffscreenCanvas.prototype.transferToImageBitmap){useFallback('兼容模式');return}
 try{
  painter=createDrawingWorker('workerEntry');
  painter.onerror=e=>{e.preventDefault();useFallback(e.message)};
  painter.onmessage=({data:layer})=>{
   if(layer.failure){useFallback(layer.failure);return}
   const task=busy;busy=null;
   if(layer.trunks){walkTrees=layer.trunks;delete layer.trunks}
   if(layer.orbit){finishOrbitMap(layer);return}
   if(!layer.mini&&task)typicalBake=lerp(typicalBake,clamp(layer.elapsed,48,520),.53);
   if(layer.sunFrame){rememberLight(layer,layer.sunFrame);delete layer.sunFrame}
   cached(layer);renderTimes.push(layer.elapsed);if(renderTimes.length>14)renderTimes.shift();
   if(layer.season===season){
    if(layer.mini)overview=layer;else if(!detail||!task?.ahead)detail=layer
   }
   dirty=true;prune();

  }
 }catch(err){useFallback(err.message)}
}
function requestLayer(req){
 if(!painter||busy)return;
 lastPaintRequest=performance.now();
 busy={...req,minutes,weather,walking:roam.active,ticket:++ticket};painter.postMessage(busy)
}
function rebuild(){

 if(fallback){
  textures();spriteBank.clear();if(detail)release(detail);if(overview)release(overview);detail=overview=null
 }
 redrawAt=0;dirty=true
}


// 去掉西侧地块后，给临界道路留出可取景的纸面。预绘和实际镜头使用同一边界。
function viewCenterX(x,span){
 const inset=.41*span;
 const west=leftEdge+max(.065*span,inset-86);
 return clamp(x,min(middleX,west),max(middleX,rightEdge-inset))
}
function viewport(){
 if(orbit.active){orbitBounds();return}
 scale=baseScale*cam.zoom;
 worldWidth=view.width/scale;worldHeight=view.height/scale;
 const paddingY=worldHeight*.09;
 cam.x=viewCenterX(cam.x,worldWidth);
 cam.y=clamp(cam.y,min(722,99+worldHeight*.5-paddingY),max(722,1353-worldHeight*.5+paddingY));
 worldLeft=cam.x-worldWidth/2;worldTop=cam.y-worldHeight/2;if(cam.overall&&innerWidth<590&&innerHeight>innerWidth)worldTop+=worldHeight*48/innerHeight;
}
// 嵌入窗口刚创建、最小化或切换布局时可能短暂为零，保持上一次有效相机。
function hasViewport(){return (view.clientWidth||innerWidth)>=24&&(view.clientHeight||innerHeight)>=24}
function resize(){
 if(!hasViewport())return;
 let width=view.clientWidth||innerWidth,height=view.clientHeight||innerHeight;
 let ratio=min(max(1,window.devicePixelRatio||1),1950/width,1750/height,sqrt(2700000/width/height));
 view.width=round(width*ratio);view.height=round(height*ratio);
 baseScale=max(view.width/556,view.height/382);
 if(width<height)baseScale=min(baseScale,view.width/292);
 fitScale=min(view.width/(W+110),view.height/1468,view.height*max(.48,1-140/height)/1240);
 if(cam.overall){cam.zoom=fitScale/baseScale;cam.x=middleX;cam.y=715}
 cam.zoom=clamp(cam.zoom,minMapZoom(),5);
 viewport();redrawAt=0
}
function canDraw(layer){
 if(!layer)return false;let a=layer.area;
 return a.x<=worldLeft+.001&&a.y<=worldTop+.001&&a.x+a.w>=worldLeft+worldWidth-.001&&a.y+a.h>=worldTop+worldHeight-.001
}
function blocked(x,y){
 const l=activeLayer;if(!l||!l.data)return false;
 let X=floor((x-l.area.x)*l.mq),Y=floor((y-l.area.y)*l.mq);
 return X>=0&&Y>=0&&X<l.data.width&&Y<l.data.height&&l.data.data[(Y*l.data.width+X)*4+3]>129
}
// 镜头行进时优先生成目的地画面，沿途沿用小比例全景。
function cameraPlan(x,y,z){
 const k=baseScale*z,ww=view.width/k,wh=view.height/k;
 if(k<.94||ww>=1590)return null;
 // 竖屏时让窄边多预画一些，两侧可移动的实际距离会更接近上下两端。
 const tall=clamp((wh/ww-1.14)*1.08),padX=1.27+.16*tall,padY=1.27-.104*tall;
 const q=min(6.5,max(1.04,round(k*.95*4)/4),sqrt(3400000/(ww*wh*max(1.62,padX*padY))));
 x=viewCenterX(x,ww);
 y=clamp(y,min(722,99+wh*.41),max(722,1353-wh*.41));
 let w=ceil(ww*padX),h=ceil(wh*padY),area={x:floor(x-w/2),y:floor(y-h/2),w,h};
 return {x,y,ww,wh,q,area}
}
function layerReady(l,p){
 if(!l||!p||l.mini||l.season!==season||l.q<=p.q*.78||l.q>=p.q*1.35)return false;
 // 进入漫游后补绘旧缓存缺少的地面层，穿过楼后时才有路面可以显示。
 if(roam.active&&l.q>1.1&&!l.soil)return false;
 const a=l.area;
 return a.x<=p.x-p.ww/2+.01&&a.y<=p.y-p.wh/2+.01&&a.x+a.w>=p.x+p.ww/2-.01&&a.y+a.h>=p.y+p.wh/2-.01
}
// 自动步行已有路线。沿折线找下一处尚无底图的位置，让同一块底图覆盖转弯前后。
// 只读路径，不改小人的落点、速度和镜头。预绘使用地面的实际高度，避免上台阶时漏掉上沿。
function trailAhead(p,l){
 const speed=walkPace(roam.fast);
 const seconds=clamp(.00155*max(typicalBake,l.elapsed||0)+.32,1.18,2.22);
 const lead=seconds*speed;
 // 长边不多画，窄边至多补到能容纳一次预绘所需的距离。
 const reach=min(lead,1.8*speed);
 const spanX=max(p.area.w-p.ww,reach+6),spanY=max(p.area.h-p.wh,.73*reach+6);
 const stride=clamp(min(spanX,spanY/.73)*.088,1.2,6);
 const limit=lead+1.35*hypot(spanX,spanY/.73);
 let x=roam.x,y=roam.y,dist=0,prev=p,opening=false;
 let left,right,top,bottom;
 scan:for(let j=roam.next;j<roam.route.length;j++){
  const [a,b]=roam.route[j],dx=a-x,dy=b-y,leg=hypot(dx,dy/.73);
  const n=ceil(leg/stride);
  for(let i=1;i<=n;i++){
   dist+=leg/n;
   if(!opening&&dist>lead+stride)return;
   if(dist>limit)break scan;
   const u=x+dx*i/n,v=y+dy*i/n;
   const at=cameraPlan(u,floorY(u,v)-3.4,cam.zoom);
   if(!opening){
    if(layerReady(l,at)||layerCache.some(tile=>tile!==l&&layerReady(tile,at))){prev=at;continue}
    // 下一帧可能刚好跨过一级台阶，先保证缺图处在预绘范围内。
    left=right=abs(at.x-prev.x)<=spanX-3?prev.x:at.x;
    top=bottom=abs(at.y-prev.y)<=spanY-3?prev.y:at.y;
    opening=true
   }
   const L=min(left,at.x),R=max(right,at.x),T=min(top,at.y),B=max(bottom,at.y);
   if(R-L>spanX-3||B-T>spanY-3)break scan;
   left=L;right=R;top=T;bottom=B
  }
  x=a;y=b
 }
 if(!opening)return;
 requestWalkLayer(p,left,top,right,bottom,true)
}
// 首块地面在方向未知时给四边留出起跑余量。后续地块只按前方路径的范围扩展。
function requestWalkLayer(p,left,top,right,bottom,ahead){
 const w=max(p.area.w,ceil(p.ww+right-left+3)),h=max(p.area.h,ceil(p.wh+bottom-top+3));
 const area={x:floor((left+right-w)*.5),y:floor((top+bottom-h)*.5),w,h};
 requestLayer({area,q:min(p.q,sqrt(3400000/(w*h))),season,mini:false,ahead})
}
// 跟随时在当前缓存用完前，按最近的移动方向预画下一块，避免经过边界短暂退回全校缩略图。
function walkAhead(p,detail){
 if(!p||!roam.active||!roam.follow||!roam.moving||transit||!painter||!detail)return;
 if(roam.goal&&!roam.search&&roam.next<roam.route.length)return trailAhead(p,detail);
 let vx=roam.vx,vy=roam.vy;
 const seek=clamp((max(typicalBake,detail.elapsed||150)*1.27+178)*.001,.33,1.04);
 const dx=clamp(vx*seek,-p.ww*.27,p.ww*.27),dy=clamp(vy*seek,-p.wh*.18,p.wh*.18);
 if(abs(dx)+abs(dy)<.8)return;
 let next=cameraPlan(cam.x+dx,cam.y+dy,cam.zoom);
 if(!next||layerReady(detail,next)||layerCache.some(l=>l!==detail&&layerReady(l,next)))return;
 const u=max(abs(vx)/(p.area.w-p.ww),abs(vy)/(p.area.h-p.wh));
 const target=cameraPlan(cam.x+.45*vx/u,cam.y+.45*vy/u,cam.zoom);
 if(!target||layerCache.some(l=>layerReady(l,target)))return;
 requestLayer({area:target.area,q:target.q,season,mini:false,ahead:true})
}

// 拖图和缩放时，根据前几帧的相机位移、前一块底图耗时估计落点。
// 提前铺好下一片底图，已经在缓存中的视野不会再次进队。
let flight=null,lastPaintRequest=0,typicalBake=180;
// 缩放以两指中心或滚轮落点为锚点。预测其他倍率时仍使用同一点，
// 只在手势同时快速平移时限制预绘距离，防止整个地块越过当前视野。
function zoomPlan(p,next){
 const {dx,dy,dz}=flight;
 const limit=min(.46*p.ww/(abs(dx)||.00001),.38*p.wh/(abs(dy)||.00001));
 const anchor=clamp((1-cam.zoom/next)/dz,0,limit);
 return cameraPlan(cam.x+dx*anchor,cam.y+dy*anchor,next)
}
function survey(now,p){
 if(!p||transit||cam.overall||!painter){
  flight=null;return null
 }
 const x=cam.x,y=cam.y,z=cam.zoom,old=flight;
 const dt=old?now-old.time:0;
 const dragging=now<redrawAt||pointers.size>0;
 if(!old||!dragging||dt<=0||dt>230){
  flight={x,y,z,time:now,dx:0,dy:0,dz:0};return null
 }
 const factor=1-Math.exp(-dt/38);
 const dx=lerp(old.dx,(x-old.x)/dt,factor),dy=lerp(old.dy,(y-old.y)/dt,factor);
 const dz=lerp(old.dz,Math.log(z/old.z)/dt,factor);
 // 比较连续帧的速度变化，区分加速扫动与匀速微调。
 const gain=max((abs(dx)-abs(old.dx))/p.ww,(abs(dy)-abs(old.dy))/p.wh)/dt;
 const acceleration=abs(dz)<.000035&&gain>.00000046;
 flight={x,y,z,time:now,dx,dy,dz,acceleration};
 if(max(abs(dx)/p.ww,abs(dy)/p.wh,abs(dz))<(acceleration?.000023:.000054))return null;
 const horizon=clamp(typicalBake*2.1+270,380,1020);
 // 各方向按同一段时间外推，避免横纵轴分别截断时改变拖动方向。
 const dtAhead=min(horizon*(p.wh>p.ww?1.34:1),.46*p.ww/(abs(dx)||.00001),.38*p.wh/(abs(dy)||.00001));
 // 缩小需要画更多的地物，上一帧近景的耗时会低估远景开销。
 const lead=dz<0?clamp(typicalBake*2.32+660,918,1540):horizon*.41;
 const k=clamp(z*Math.exp(clamp(dz*lead,-.83,.42)),fitScale/baseScale,5);
 const next=dz<0?max(k,1.04/baseScale):k;
 return abs(dz)>.00009?zoomPlan(p,next):cameraPlan(x+dx*dtAhead,y+dy*dtAhead,next)
}
function steerLayer(now,p,aim,ready){
 if(!p||!aim||now-lastPaintRequest<80)return false;
 // 起拖时速度尚未稳定。只沿手势方向多看一段，避免等到接缝才开始预绘。
 const panning=abs(flight.dz)<.000035;
 let probe=aim;
 if(panning){
  // 小幅微调如果仍能由当前图覆盖，避免为轻触或找准门口空画一大块。
  const {dx:vx,dy:vy}=flight;
  const pace=max(abs(vx)/(p.area.w-p.ww),abs(vy)/(p.area.h-p.wh));
  const accelerating=flight.acceleration;
  if(ready&&pace<.000342&&!accelerating){
   const lead=clamp(typicalBake*1.26+80,270,670);
   const near=cameraPlan(p.x+vx*lead,p.y+vy*lead,cam.zoom);
   if(layerCache.some(l=>layerReady(l,near)))return false
  }
  const dx=aim.x-p.x,dy=aim.y-p.y;
  const r=max(abs(dx)/p.ww,abs(dy)/p.wh);
  if(r>(accelerating?.012:.034)&&r<.23){
   const t=min(accelerating?15:2.71,.23/r);
   probe=cameraPlan(p.x+dx*t,p.y+dy*t,cam.zoom)||aim
  }
 }
 // 连续缩小时，若中间倍率已经有图，提前接上下一档。反向放大时仍可复用它。
 if(ready&&flight.dz<-.00025&&aim.ww>p.ww*1.23){
  const portrait=p.wh>p.ww*1.2;
  const ratio=portrait?2.67:p.ww<400?2.95:2.33;
  const mid=zoomPlan(p,cam.zoom/1.55);
  if(mid&&layerCache.some(l=>layerReady(l,mid))){
   const next=zoomPlan(p,max((portrait?1.31:1.19)/baseScale,cam.zoom/ratio));
   if(next&&!layerCache.some(l=>layerReady(l,next))){
    requestLayer({area:next.area,q:next.q,season,mini:false,ahead:true});return true
   }
  }
 }
 const readyAhead=layerCache.some(l=>layerReady(l,probe));
 if(readyAhead){
  // 快速反向时，未来位置可能命中缓存，但眼前的区域还没画好。
  // 连续缩小时，已有一张可覆盖当前画面的相邻倍率，不重复预绘刚刚离开的近景。
  if(ready||canDraw(detail)||flight.dz<0&&layerCache.some(l=>!l.mini&&l.season===season&&l.q>=p.q*.66&&canDraw(l)))return false;
  requestLayer({area:p.area,q:p.q,season,mini:false,ahead:true});return true
 }
 const {x,y,ww,wh}=p;
 let target=aim;
 if(aim.ww>ww*1.15){
  const f=min(1.48,1+(aim.ww/ww-1)*(wh>ww*1.2?.94:.55));
  const k=max(1.05,view.width/(aim.ww*f))/baseScale;
  const wider=zoomPlan(p,k);
  if(wider&&!layerCache.some(l=>layerReady(l,wider)))target=wider
 }else if(abs(aim.ww/ww-1)<.09){
  const dx=probe.x-x,dy=probe.y-y;
  const fraction=max(abs(dx)/ww,abs(dy)/wh);
  if(fraction<.002)return false;
  // 沿运动方向留出一块视野余量，避免慢拖频繁换图。
  const mx=(p.area.w-ww)*.5-ww*.014,my=(p.area.h-wh)*.5-wh*.014;
  const extra=min(mx/(abs(dx)||.001),my/(abs(dy)||.001));
  let q=ready?min(1+extra,.555/fraction):min(.77,extra+.03/fraction);
  // 当拖动较快时，让新旧底图可以切换的范围仍有交叠。
  if(ready&&detail){
   const a=detail.area;
   for(let [pos,d,span,lo,hi,gap] of [[x,dx,ww,a.x,a.x+a.w,mx],[y,dy,wh,a.y,a.y+a.h,my]]){
    if(abs(d)<.01)continue;
    const edge=(d>0?hi-pos:pos-lo)-span*.5;
    q=min(q,(max(0,edge)+gap)/abs(d))
   }
  }
  target=cameraPlan(x+dx*q,y+dy*q,cam.zoom);
  if(!target||layerCache.some(l=>layerReady(l,target)))return false;
  // 在前方多画一小段。保留后方的相交区，斜拖时按轴向分配额外面积。
  if(ready&&panning){
   const a=target.area;
   const stretch=flight.acceleration&&ww>wh&&fraction<.26?.106:clamp(fraction*1.26,.12,.175);
   const dw=ceil(stretch*abs(dx)/fraction),dh=ceil(stretch*abs(dy)/fraction);
   const budget=min(1,sqrt(3400000/((a.w+dw)*(a.h+dh)))/target.q);
   if(budget>.93){
    if(dx<0)a.x-=dw;if(dy<0)a.y-=dh;
    a.w+=dw;a.h+=dh;target.q*=budget
   }
  }
 }
 requestLayer({area:target.area,q:target.q,season,mini:false,ahead:true});return true
}
function cameraLayer(now){
 const p=cameraPlan(cam.x,cam.y,cam.zoom),need=!!p;
 const full={x:leftEdge,y:0,w:W,h:H};
 let goal=transit?cameraPlan(transit.toX,transit.toY,transit.toZ):p;
 let ready=layerReady(detail,p);
 const aim=survey(now,p);
 if(!ready&&need){let l=layerCache.find(l=>layerReady(l,p));if(l){detail=cached(l);ready=true}}
 if(overview?.season!==season){let l=layerCache.find(l=>l.mini&&l.season===season);if(l)overview=cached(l)}
 if(fallback){
  if(need&&!ready&&!transit&&now>=redrawAt){
   if(detail)release(detail);detail=bake(p.area,p.q,false,roam.active);detail.season=season;ready=true
  }else if(overview?.season!==season&&(!need||ready||transit)){
   overview=bake(full,.72,true);overview.season=season
  }
 }else if(!busy){
  const available=transit?layerCache.some(l=>layerReady(l,goal)):ready;
  if(goal&&!available&&now>=redrawAt){
   if(roam.active&&roam.follow)requestWalkLayer(goal,goal.x-32,goal.y-26,goal.x+32,goal.y+26,false)
   else requestLayer({area:goal.area,q:goal.q,season,mini:false})
  }else if(overview?.season!==season){
   requestLayer({area:full,q:.72,season,mini:true})
  }else if(!transit&&aim)steerLayer(now,p,aim,ready);
  else if(ready&&now>=redrawAt)walkAhead(p,detail)
 }
 // 视图超出首选地块时，优先找仍能覆盖屏幕的邻近细节图。
 let found=need&&canDraw(detail)&&(detail.season===season||overview?.season!==season)?detail:null;
 if(need&&!found)found=layerCache.find(l=>!l.mini&&l.season===season&&canDraw(l));
 if(!found)found=overview||detail;
 $('drawing').hidden=!found||found.season===season;
 return found
}
function drawLayer(layer,isNight=false){
 const target=isNight?layer.night:layer.base, q=isNight?layer.lq:layer.q;
 c.imageSmoothingEnabled=layer.mini&&scale<q||scale<q*.82;
 c.drawImage(target,layer.area.x,layer.area.y,target.width/q,target.height/q)
}

function paint(now){
 if(orbit.active){paintOrbit(now);return}
 viewport();activeLayer=cameraLayer(now);if(!activeLayer)return;c=screenCtx;
 c.setTransform(scale,0,0,scale,-worldLeft*scale,-worldTop*scale);
 box={x:worldLeft,y:worldTop,w:worldWidth,h:worldHeight};quality=scale;
 rect(worldLeft-1,worldTop-1,worldWidth+2,worldHeight+2,paper);
 drawLayer(activeLayer);revealGround(activeLayer);drawPrints();
 let L=lighting();frameLight=L;
 const field=activeLayer.data&&activeLayer.solar?bakeSun(activeLayer,L):null;
 if(scale>.79&&!activeLayer.mini){drawLife(simTime,L);drawGames(simTime,L);drawBirds(simTime,L)}
 if(roam.active&&bridgeOn&&visible(1225.5,910.5,30))drawDeck(...optionalDeck);
 if(weather===3)drawClouds(simTime);
 sunlightPass(L,field);
 drawAfterDark(simTime,L);frameMap(L.n,simTime);
 c.resetTransform();lens();walkInk(L);paintWeather(simTime,L);displayUi(now,L)
}
function frame(t){
 requestAnimationFrame(frame);if(document.hidden||room.open||!hasViewport())return;
 let dt=clamp((t-previous)/1000,0,.12);
 previous=t;
 if(!transit&&!dirty&&!orbit.ease&&t-lastPaint<13)return;
 if(orbit.active&&!dirty&&!transit&&!auto&&!roam.active&&!orbit.ease&&!orbit.reel&&t-lastPaint<(orbit.software?53:23))return;
 if(orbit.ease)stepOrbitTween(t);
 dt=clamp((t-lastPaint)/1000,0,.15);lastPaint=t;
 if(orbit.reel)stepOrbitReel(dt);
 if(tourHandle)updateTour(dt);
 if(ambient)simTime+=dt;
 if(auto)minutes=mod(minutes+dt*17,1440);
 if(transit){moveCamera(t);dirty=true}
 if(freeCam.mode)freeStep(dt);
 if(roam.active)moveSteps(dt);
 if(!ambient&&!auto&&!transit&&!dirty&&t>redrawAt+170&&activeLayer&&!busy&&activeLayer.season===season&&overview?.season===season){
  if(orbit.active&&orbit.ready&&orbit.land?.season===season&&orbit.lastFrame>=orbit.hot&&orbit.settled)return;
  let target=cameraPlan(cam.x,cam.y,cam.zoom);
  if(target?layerReady(activeLayer,target):activeLayer.mini)return
 }
 paint(t);dirty=false
}



