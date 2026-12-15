// 树冠或高墙前景逐渐变淡，露出真实绘制的地面与影子。只处理角色周围的一小块。
let revealCanvas,falloff;
function revealGround(layer){
 if(!roam.active||!layer.soil||cam.overall||!visible(roam.x,roam.y,30))return;
 const x=roam.x,y=floorY(roam.x,roam.y);
 const under=blocked(x,y-.6)&&blocked(x,y-2.4);
 // 场景暂停时静止帧不会重绘，直接显示对应遮挡状态。
 roam.shade=ambient?lerp(roam.shade,under?1:0,roam.moving?.30:.49):Number(under);
 if(roam.shade<.015)return;
 if(!revealCanvas){
  revealCanvas=use(makeCanvas(128,128));
  falloff=revealCanvas.createRadialGradient(64,64,18,64,64,64);
  falloff.addColorStop(0,'#fff');falloff.addColorStop(.30,'#fffffff5');falloff.addColorStop(.68,'#ffffff67');falloff.addColorStop(1,'#ffffff00')
 }
 const ratio=view.width/view.clientWidth,foot=(34*playerPixelSize(ratio))/scale;
 const radius=clamp(max(53*ratio/scale,foot*1.7),9.5,22),d=radius*2;
 const px=x-radius,py=y-radius-min(foot*.42,6),k=layer.sq,g=revealCanvas;
 g.clearRect(0,0,128,128);
 g.drawImage(layer.soil,(px-layer.area.x)*k,(py-layer.area.y)*k,d*k,d*k,0,0,128,128);
 g.globalCompositeOperation='destination-in';g.fillStyle=falloff;g.fillRect(0,0,128,128);
 g.globalCompositeOperation='source-over';
 c.save();c.globalAlpha=.95*roam.shade;c.imageSmoothingEnabled=false;
 c.drawImage(g.canvas,px,py,d,d);c.restore()
}
// 角色和目标点同地图一起投影，姓名牌留在界面层，照片可保留人物。
// 从鞋底到短发发顶为 30 像素。人物身高与路人共用地图单位，锁定时使用 CSS 像素。
function playerPixelSize(dpr){
 const fixed=myLook.lockPx??(freeCam.mode?clamp(walkerScale()*baseScale/dpr*pedestrianHeight,18,34):0);
 if(fixed>0)return fixed*dpr/30;
 return (freeCam.mode?min(156*dpr,view.height*.31,pedestrianHeight*scale):pedestrianHeight*scale)/30
}
// 在限定视野内按楼体和树冠的遮挡层拆分路线。小地图和远景保留全线。
function drawGroundTrail(dpr,far){
 const underlay=new Path2D(),pavement=far?null:new Path2D();
 let x=roam.x,y=roam.y,[X,Y]=mapPoint(x,y,surfaceHeight(x,y));
 const nearSq=(34*dpr)**2,margin=6*dpr+20*scale;
 underlay.moveTo(X,Y);
 for(let i=roam.next;i<roam.route.length;i++){
  const [u,v]=roam.route[i],[U,V]=mapPoint(u,v,surfaceHeight(u,v));
  const visiblePart=min(U,X)<view.width+margin&&max(U,X)>-margin&&min(V,Y)<view.height+margin&&max(V,Y)>-margin;
  if(!visiblePart){underlay.lineTo(U,V)}
  else{
   const dx=u-x,dy=v-y,n=max(1,ceil(hypot(dx,dy)*(far?.34:min(activeLayer.mq||1,1.5))));
   let on=false,a=X,b=Y,prevHeight=surfaceHeight(x,y);
   for(let j=1;j<=n;j++){
    const px=x+dx*j/n,py=y+dy*j/n,height=surfaceHeight(px,py);
    const [nextA,nextB]=mapPoint(px,py,height);
    const elevated=height>.01||height<-.01||abs(prevHeight)>.01;
    if(elevated||j===n)underlay.lineTo(nextA,nextB);
    if(!far){
     const bright=((px-roam.x)**2+(py-roam.y)**2)*scale*scale<=nearSq||orbit.active||!blocked(px,py-height);
     if(on!==bright){if(bright)pavement.moveTo(a,b);else pavement.lineTo(a,b);on=bright}
     if(on&&(elevated||j===n))pavement.lineTo(nextA,nextB)
    }
    a=nextA;b=nextB;prevHeight=height
   }
  }
  x=u;y=v;X=U;Y=V
 }


 const strokePath=(p,opacity)=>{
  c.setLineDash([]);c.globalAlpha=.74*opacity;c.lineWidth=(far?3:4.4)*dpr;c.strokeStyle='#183f36';c.stroke(p);
  c.setLineDash([1.4*dpr,6*dpr]);c.lineDashOffset=-mod(roam.ticks*12,7.4)*dpr;
  c.strokeStyle='#ffe794';c.globalAlpha=opacity;c.lineWidth=2.6*dpr;c.stroke(p);
 };
 c.save();strokePath(underlay,far?1:.18);if(!far)strokePath(pavement,1);c.restore()
}
function walkInk(L){
 if(!roam.active)return;
 let x=roam.x,y=floorY(roam.x,roam.y);
 const dpr=view.width/view.clientWidth;
 const [locX,locY]=mapPoint(x,roam.y,surfaceHeight(x,roam.y));
 const onMap=locX>-49*dpr&&locX<view.width+49*dpr&&locY>-20*dpr&&locY<view.height+80*dpr;
 const far=cam.overall||scale/dpr<1.25;
 const px=playerPixelSize(dpr);
 const hidden=!orbit.active&&blocked(x,y-.3)&&blocked(x,y-2.65);
 c.save();c.resetTransform();c.lineJoin='round';c.lineCap='round';
 if(roam.goal&&!orbit.pose?.look){
  if(roam.route.length)drawGroundTrail(dpr,far);
  let [tx,ty]=mapPoint(...roam.goal,surfaceHeight(...roam.goal));
  c.save();c.translate(tx,ty);c.scale(dpr,dpr);
  oval(0,0,10.5,4.5,'#1948358c');oval(0,-.5,8,3.4,'#ffea83');oval(0,-.5,4.3,1.74,'#257956');
  rect(-1,-21,2,20,'#183a31');polygon([[0,-22],[16,-18],[.4,-12]],'#ffb434','#27453c',1.5);c.restore()
 }
 if(onMap){
  c.translate(round(locX),round(locY));c.scale(px,px);
  const bulb=orbit.active?orbitLamp(x,roam.y,L):lampAt(x,y,L),lightAtFoot=far?1:incidentAt(x,y);
  if(!hidden&&!far)pedestrianShadow(0,0,30,L,false,lightAtFoot,bulb);
  if(hidden){
   halo(0,-14,19,'#fffcdb',c,1)
  }
  if(L.n>.22){c.globalAlpha=min(1,.36+(bulb?.power||0)*.86);halo(0,-5,23,'#ffd282',c,.63);c.globalAlpha=1}
  oval(1,.15,10,3.25,'#16362e80');oval(0,-.3,9.6,3.55,'#ffdf69');
  oval(0,-.3,7.7,2.4,'#2549369e');oval(0,-.3,6.1,1.65,'#4e735c');
  let wave=roam.wave>0?1+floor(roam.wave*6)%2:0;
  let blink=ambient&&mod(simTime,4.72)>4.58;
  const face=freeCam.mode&&freeCam.face&&roam.wave<=0?mod(freeCam.face.dir-round((orbit.yaw-freeCam.face.yaw)/90),4):roam.face;
  let image=avatarTile(myLook,face,roam.moving?floor(roam.phase):0,blink,roam.fast,wave);
  c.imageSmoothingEnabled=px<.88;if(px<.88)c.imageSmoothingQuality='high';c.globalAlpha=1;
  if(weather===1){c.save();if(face===3)c.scale(-1,1);c.drawImage(umbrellaTile(),-21,-44-(roam.moving&&floor(roam.phase)%4===2?1:0));c.restore()}
  c.drawImage(far?image:lightAvatar(image,L,lightAtFoot,bulb),-16,-34,32,36);
  // 远景只加定位环，保留全身，不再替换成放大头像。
  if(far&&!myLook.lockPx&&!document.body.classList.contains('clean')){
   c.setTransform(dpr,0,0,dpr,round(locX),round(locY));
   c.beginPath();c.arc(0,-1.5,7.2,0,TAU);c.lineWidth=3.9;c.strokeStyle='#164437';c.stroke();
   c.lineWidth=2;c.strokeStyle='#ffe47b';c.stroke()
  }
 }
 c.restore();
 let pin=$('myPin'),a=locX/dpr,b=(locY-(weather===1?45.5:34.5)*px)/dpr;
 const compact=innerHeight<420&&innerWidth>innerHeight&&a<340&&b<158;
 pin.hidden=compact||!onMap||far||a<35||a>innerWidth-35||b<44||b>innerHeight-10;
 if(!pin.hidden){
  pin.style.left=round(a)+'px';pin.style.top=round(b)+'px';
  pin.classList.toggle('obscured',hidden)
 }
}
function markWalkOnChart(g){
 if(!roam.active)return;
 let point=([x,y])=>[(x-leftEdge)*miniScale+miniLeft,floorY(x,y)*miniScale+miniTop];
 let p=point([roam.x,roam.y]);
 if(roam.goal){
  let pts=[p,...roam.route.slice(roam.next).map(point),point(roam.goal)];
  line(pts,5,'#325647',g);line(pts,2.9,'#ffe486',g);
  oval(...point(roam.goal),6,6,'#dc632a',0,g)
 }
 for(let [r,col] of [[10,'#fff8d9'],[8,'#214d41'],[5.5,'#ffbc3f']])oval(...p,r,r,col,0,g)
}

// 在原始像素上计算暖边与背光颜色。保持 alpha，服装面板继续使用未经光照的原图。
const actorPixels=new WeakMap();
let actorLightTarget=null;
function lightAvatar(img,L,visibleSun,bulb){
 let pixels=actorPixels.get(img);
 if(!pixels){
  pixels=use(img).getImageData(0,0,32,36).data;
  actorPixels.set(img,pixels)
 }
 if(!actorLightTarget){
  let g=use(makeCanvas(32,36));actorLightTarget={g,frame:g.createImageData(32,36)}
 }
 const {g,frame}=actorLightTarget,dst=frame.data;
 const n=L.n,lamp=bulb?.power||0,shade=(1-visibleSun)*L.sun;
 const day=L.sun*visibleSun*(weather===1?.55:1);
 const warm=L.gold*day;
 const side=clamp(day*L.ux+lamp*(bulb?.u||0),-1,1);
 const up=clamp(day*(.25+.72*L.z-.22*L.uy)+lamp*.81);
 const cloud=L.haze;
 for(let i=0;i<dst.length;i+=4){
  dst[i+3]=pixels[i+3];if(!dst[i+3])continue;
  let x=(i>>2)&31,y=(i>>7),f=1-y/41;
  let a=side<0?i-4:i+4;
  let edge=(pixels[a+3]?0:abs(side))+(pixels[i-32*4+3]?0:up*.83);
  let facing=clamp(.47+(x-15.5)*side*.068+f*.31);
  let rim=min(edge,1)*(.36+warm*.72+lamp*.56)*(f*.6+.4);
  let p=lamp*(.31+facing*.53+f*.16);
  let sun=warm*facing;
  const dark=n*(.37-.04*f)+cloud*.063+shade*.21;
  dst[i]=pixels[i]*(1-dark+.28*p+.06*sun)+64*rim+17*sun+33*p+3*n;
  dst[i+1]=pixels[i+1]*(1-.82*dark+.19*p-.028*sun)+45*rim+6*sun+18*p+7*n;
  dst[i+2]=pixels[i+2]*(1-.46*dark+.05*p-.12*sun)+15*rim+3*p+14*n+6*shade;
 }
 g.putImageData(frame,0,0);return g.canvas
}