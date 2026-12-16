// 图集的上半部沿用地图树冠，底部补上路人步态、单车和鸭群。
// 天气、时刻和人物动作可以独立变化，无需再烘焙一次道路。
function finishOrbitMap(surface){
 const bmp=surface.atlas,atlas=makeCanvas(512,512),save=c;
 try{
  c=use(atlas,false);c.drawImage(bmp,0,0);
  for(let i=0;i<80;i++){
   const walk={color:walkColors[i%10],hair:['#302431','#503333','#252136'][i%3],phase:(i%10)/10,speed:1,start:0,pack:i%3>0,bike:i>=40&&i<60};
   c.save();c.translate((i%20)*25+12.5,Math.floor(i/20)*31+414);c.scale(3.29,3.29);
   person(0,0,walk,i%20<10?0:PI/5.4,1,true);
   if(i>=20&&i<40){
    rect(.72,-6,.28,3,'#363343');oval(0,-5.8,2.8,1.52,'#383847');oval(-.17,-6.18,2.72,1.43,walk.color);
    oval(-.64,-6.51,1.15,.68,'#fffceb52');rect(-.16,-7.9,.34,.55,'#4d4850')
   }
   if(i>=60){line([[.91,-3.1],[1.82,-3.9],[1.62,-4.97]],.57,'#ffce92');oval(1.63,-4.94,.39,.44,'#ffe1bc')}
   c.restore()
  }
  for(let k=0;k<2;k++){
   c.save();c.translate(506,400+k*18);c.scale(3.06,3.06);
   oval(0,-.57,1.31,.73,k?'#ffe69a':'#fff6db');rect(.45,-1.73,1,1.17,k?'#f2cc5b':'#376951');rect(1.27,-1.27,.62,.44,'#fc8942');c.restore()
  }
  orbitLettering(c);
  surface.atlas=atlas;disposeImage(bmp)
 }finally{c=save}
 if(orbit.land){disposeImage(orbit.land.atlas);disposeImage(orbit.land.base)}
 orbit.land=surface;orbit.imageKey='';orbit.ready=false;dirty=true
}
function orbitBusy(now){
 return !!orbit.ease||now<orbit.hot||!!transit||pointers.size>0||!!roam.moving||!!seekingLight
}
function orbitReady(){
 if(orbit.ready&&orbit.land?.season===season&&overview?.season===season)return true;
 const fresh=orbit.land?.season===season;
 if(!busy&&!fresh){
  const q=innerWidth<730?1.24:1.83;
  if(fallback)finishOrbitMap(orbitTerrain(q));
  else requestLayer({orbit:true,q,season})
 }
 if(overview?.season!==season&&!busy){
  const area={x:leftEdge,y:0,w:W,h:H};
  const same=layerCache.find(l=>l.mini&&l.season===season);
  if(same)overview=cached(same);
  else if(fallback){overview=bake(area,.72,true);overview.season=season}
  else requestLayer({area,q:.72,season,mini:true})
 }
 if(orbit.land?.season!==season||overview?.season!==season)return false;
 if(!orbit.scene){
  const m=orbitCampus();m.data=new Float32Array(m.data);
  for(const p of m.flat)if(p.x==null)[p.x,p.y]=orbitCenter(p.base);
  orbit.scene=m
 }
 if(!orbit.software&&!orbit.ready){
  try{
   if(!orbit.gpu)orbit.gpu=orbitGL();
   if(orbit.gpu)orbit.gpu.upload(orbit.land,orbit.scene);else orbit.software=true
  }catch(e){orbitCompat(e)}
 }
 orbit.ready=true;orbit.imageKey='';return true
}
function orbitCompat(error){
 orbit.software=true;orbit.imageKey='';console.warn('立体视角切换到画布绘制',error?.message||'')
}
function orbitActors(p,L){
 const live=orbitMesh(),shade=orbitMesh();
 if(roam.active&&bridgeOn)orbitPlanks(live);
 if(p.look&&roam.active)routeArrows(live);
 // 锁定身高时，用小人脚下的透视深度换算同排路人的比例。贴墙缩短镜臂时也有效。
 // 保留远近关系和脚底接地点，远处不放大人物。第一人称与随地图缩放模式保持原尺寸。
 let reference=0,bodyScale=1;
 if(p.look&&!p.eye&&roam.active&&myLook.lockPx!==0){
  const h=playerPixelSize(view.width/view.clientWidth)*30;
  reference=max(.25,p.depth(roam.x,roam.y,surfaceHeight(roam.x,roam.y)));
  bodyScale=clamp(h*reference/(pedestrianHeight*p.focal),.025,1)
 }
 const within=(x,y,w=12)=>{
  const [a,b]=p.project(x,y);
  const pad=p.look?min(290,p.focal/max(.25,p.depth(x,y))):scale;
  return a>-w*pad&&a<view.width+w*pad&&b>-w*pad&&b<view.height+(w+16)*pad
 };
 function walk(x,y,a,angle,dir,t,pad=0){
  if(!within(x,y))return;
  const r=hypot(x-roam.x,(y-roam.y)*1.34);
  const hello=roam.active&&roam.wave>0&&roam.responses<3&&!a.bike&&r>4&&r<35;
  if(hello)roam.responses++;
  const i=(a.bike?40:weather===1?20:hello?60:0)+(abs(sin(t*a.speed*2.7+a.start))>.54?10:0)+walkColors.indexOf(a.color);
  const flipped=(p.a*cos(angle)-p.b*sin(angle)/AXIS_Y)*dir<0;
  const foot=surfaceHeight(x,y)+pad;
  const size=reference?bodyScale*clamp(1.14*p.depth(x,y,foot)/reference):p.eye?planMetres(1.72)/pedestrianHeight:1;
  const d=p.look?hypot(p.cx-x,(p.cy-y)/AXIS_Y,(p.z-floorZ(x,y))/AXIS_Z):Infinity;
  if(p.look&&(!size||d<3.8||roam.active&&r<2.12))return;
  liveShadow(shade,x,y,foot,(a.bike?2.31:1.51)*size,3.32*size,L);
  if(d<112){nearPedestrian(live,x,y,foot+.03,a,angle,dir,t,hello,size);return}
  orbitSprite(live,x,y,foot+.15,7.6*size,8.5*size,(i%20)*25,386+floor(i/20)*31,25,28,flipped,11)
 }
 function drive(x,y,r,a){
  if(!within(x,y,18))return;
  const v=project(x,y,atan2(sin(r)/AXIS_Y,cos(r))),bus=a.bus,w=bus?17.8:8.9,d=bus?5.5:4.55,h=bus?5.04:2.84;
  liveShadow(shade,x,y,0,bus?5.12:3.47,h,L);
  live.tile(v,0,0,w,d,.3,1.38,a.color);
  live.tile(v,bus?0:-.3,0,w-(bus?.31:2.71),d-.26,1.35,h-.39,bus?'#b8dad1':'#486275','#496675',bus?2:0);
  live.tile(v,bus?0:-.3,0,w-(bus?.03:2.56),d-.15,h-.39,h,bus?'#fff0cc':a.color);
  for(const k of [-1,1]){
   live.tile(v,w*.5,k*d*.32,.38,.9,.61,1.16,'#fff8d9','#ffffec',9);
   for(let s of [-1,1])live.tile(v,w*.28*s,d*.45*k,1.62,.69,.05,1.05,'#303643')
  }
 }
 function duck(x,y,angle,j){
  if(within(x,y))orbitSprite(live,x,y,.22,3.89,3.23,500,390+(j?18:0),12,10,p.a*cos(angle)-p.b*sin(angle)/AXIS_Y<0,11)
 }
 function ball(x,y,t){
  if(!within(x,y))return;
  const r=p.look?.125:.46,h=.15+r+abs(sin(t*2))*.39;
  live.circle(x,y,r,h-r,h+r,'#ebe9df','#fffdee',0,1,7)
 }
 return {walk,drive,duck,ball,data:live.data,shadow:shade.data}
}
// 主视图和导览始终共用一套相机投影。近景的高光、头像和天气最后合成。
function paintOrbit(now){
 const ready=orbitReady();
 if(orbit.software&&relief.on){relief.on=false;relief.lines=false;orbit.controlKey='';viewport()}
 if(freeCam.mode&&orbit.software){closeFree();toast('此设备未启用 WebGL 2，已回到地图旋转');return}
 syncOrbit(ready);updateRelief();
 if(!ready)return;
 viewport();activeLayer=overview;c=screenCtx;c.resetTransform();quality=scale;
 const p=orbit.pose,L=frameLight=lighting(),quick=orbitBusy(now);
 const bounds=[[0,0],[view.width,0],[0,view.height],[view.width,view.height]].map(([x,y])=>p.ground(x,y));
 const xs=bounds.map(a=>a[0]),ys=bounds.map(a=>a[1]);
 const left=min(...xs)-64,top=min(...ys)-52;
 box={x:left,y:top,w:max(...xs)-left+64,h:max(...ys)-top+52};
 if(p.look)box={x:p.tx-620,y:p.ty-370,w:1240,h:740};
 const moving=ambient||roam.active&&roam.wave>0;
 const key=[cam.x,cam.y,scale,orbit.yaw,orbit.pitch,relief.on,relief.lines,cam.overall,p.cx,p.cy,p.s,p.focal,p.eye,p.z,view.width,view.height,season,minutes,weather,useTilt,quick,bridgeOn,roam.active,roam.x,roam.y,p.look&&roam.route.length,roam.next,myLook.lockPx,moving&&simTime,roam.wave].join(',');
 const flat=orbit.software;
 if(orbit.imageKey!==key){
  const start=performance.now();
  const live=orbitActors(p,L);
  if(scale>.74&&!cam.overall&&!flat){drawLife(simTime,L,live);drawGames(simTime,L,live)}
  if(!flat){
   try{
    orbit.gpu.draw(p,L,live,quick);
    const elapsed=performance.now()-start;
    if(quick)orbit.gpu.setDensity(orbit.scale=clamp(orbit.scale*(elapsed>29?.91:elapsed<13?1.038:1),.53,1))
   }catch(e){orbitCompat(e)}
  }
  if(orbit.software&&p.look){closeFree();return}
  if(orbit.software)softOrbit(p,L,quick);
  if(!p.look)lens();
  if(!orbit.ink)orbit.ink=makeCanvas(view.width,view.height);
  if(orbit.ink.width!==view.width||orbit.ink.height!==view.height){orbit.ink.width=view.width;orbit.ink.height=view.height}
  // 暂停环境动画时缓存底图，人物挥手、标签、截图无需重复绘制整个校园。
  if(!moving&&!quick){
   use(orbit.ink,false).drawImage(view,0,0);orbit.imageKey=key
  }else orbit.imageKey=''
 }else c.drawImage(orbit.ink,0,0);
 if(!p.look)orbitTracks(p);
 if(p.eye)$('myPin').hidden=true;else walkInk(directionalLight(L));
 paintWeather(simTime,L);displayUi(now,L);
 orbit.lastFrame=now;orbit.settled=!quick
}
