// C 切换环绕、第一人称和原地图。镜头与路线、摇杆各自保存输入状态。
function syncViewActions(){
 const mode=freeCam.mode;
 const name=mode===2?'第一人称':mode?roam.active?'第三人称':'环绕视角':'自由视角';
 const action=mode===2?'返回地图':mode?'切换到第一人称':roam.active?'切换到第三人称':'进入环绕视角';
 const homeAction=mode?'重置镜头俯仰':roam.active?'回到小人身边':'回到四海湖畔';
 if($('freeLabel').textContent!==name)$('freeLabel').textContent=name;
 for(const [btn,title,text] of [[$('home'),homeAction,homeAction],[$('freeLook'),name+' · '+action+' · C',action]]){
  const hint=btn.querySelector('.ux-set-tip');
  if(btn.title!==title)btn.title=title;
  if(btn.getAttribute('aria-label')!==title)btn.setAttribute('aria-label',title);
  if(hint&&hint.textContent!==text)hint.textContent=text
 }
}
function freeStatus(){
 syncViewActions();
 const mode=freeCam.mode;
 $('freeLook').setAttribute('aria-pressed',String(!!mode));
 document.body.classList.toggle('freeView',!!mode);
 document.body.classList.toggle('eyeView',mode===2);
 const back=$('orbitReset');
 $('orbitResetLabel').textContent=mode?'地图':'回正';
 back.title=mode?'回到原地图 · 0 / Esc':'恢复原始方向与俯仰 · 0';
 const tip=back.querySelector('.ux-set-tip');
 if(tip)tip.textContent=back.title;
 $('freeCapture').hidden=!mode||!view.requestPointerLock||matchMedia('(pointer: coarse)').matches;
 if(mode===2)$('myPin').hidden=true
}
function freeMotion(){
 orbit.hot=performance.now()+133;redrawAt=orbit.hot;dirty=true;
 orbit.imageKey='';viewport();syncOrbit(orbit.ready&&orbit.land?.season===season)
}
function freeTurn(yaw,tilt=0){
 orbit.yaw=mapHeading(orbit.yaw+yaw);
 freeCam.tilt=clamp(freeCam.tilt+tilt,-90,90);
 freeMotion()
}
function zoomFree(factor){
 if(freeCam.mode===2)freeCam.zoom=clamp(freeCam.zoom*factor,.68,2.8);
 else freeCam.range=clamp(freeCam.range/factor,roam.active?12:8,roam.active?245:2600);
 freeMotion()
}
function cancelFreeTouch(){
 freeCam.touch=null;
 for(const [id] of pointers)if(view.hasPointerCapture(id))view.releasePointerCapture(id);
 pointers.clear();roam.pointer=null;orbit.twist=null;
 document.body.classList.remove('turning')
}
function exitCapture(){
 if(document.pointerLockElement===view)document.exitPointerLock()
}
function closeFree(){
 if(!freeCam.mode)return;
 exitCapture();endTurn();cancelFreeTouch();
 const saved=freeCam.saved;
 freeCam.mode=0;freeCam.saved=null;freeCam.anchor=false;freeCam.held.clear();orbit.ease=null;
 if(roam.active){
  cam.x=roam.x;cam.y=floorY(roam.x,roam.y)-3.4;
  cam.zoom=clamp(roam.walkZoom,1.15,5);cam.overall=false
 }else Object.assign(cam,saved.cam);
 setRelief(saved.relief,saved.lines);
 orbit.planBack=saved.planBack;
 orbit.pivot=!roam.active?saved.pivot:null;
 orbit.hot=0;orbit.controlKey='';
 configureOrbit(saved.active?saved.yaw:null,saved.pitch);
 freeStatus();if(roam.active)syncWalkerUI();
 view.focus({preventScroll:true})
}
// 独立使用第一人称时沿用小人的路网，避免把观察点放在建筑内部。
// 从收藏恢复时保留原有机位，在第一次移动之前检查脚下是否通行。
function landEye(){
 if(!walkTrees||roam.active)return;
 createWalkMap();
 if(canStep(cam.x,cam.y))return;
 const spot=closestFloor(cam.x,cam.y,85);
 if(spot){[cam.x,cam.y]=spot;return}
 let dist=Infinity,p=siteSpot(15);
 for(let i=0;i<sites.length;i++){
  const q=siteSpot(i),r=hypot(q[0]-cam.x,(q[1]-cam.y)/AXIS_Y);
  if(r<dist){dist=r;p=q}
 }
 ;[cam.x,cam.y]=p
}
function moveEye(dx,dy){
 if(!walkTrees)return;
 landEye();
 const from=[cam.x,cam.y];
 for(const [u,v] of [[dx,dy],[dx,0],[0,dy]]){
  if(!u&&!v)continue;
  if(clearSegment(from,[cam.x+u,cam.y+v])){cam.x+=u;cam.y+=v;return}
 }
}
function faceLevel(){
 if(!freeCam.mode)return false;
 freeCam.tilt=freeCam.mode===2?0:roam.active?19:34;
 if(freeCam.mode===2)freeCam.zoom=1;
 if(roam.active&&freeCam.mode===1)freeCam.range=clamp(freeFocal()*view.clientWidth/view.width/7.2,51,103);
 freeMotion();return true
}
function enterFree(mode=1,silent=false,restoring=false){
 if(room.open||closet.open||orbit.drag)return;
 if(orbit.software){toast('此设备无法开启透视镜头，可拖动罗盘旋转地图');return}
 if(!mode){closeFree();return}
 if(!freeCam.mode){
  const f=freeCam;
  stopOrbitReel();
  f.saved={relief:relief.on,lines:relief.lines,cam:{...cam},active:orbit.active,yaw:orbit.yaw,pitch:orbit.pitch,planBack:orbit.planBack,pivot:orbit.pivot};
  const target=orbit.pivot?.target;
  if(!relief.on)setRelief(true);
  prepareTurn();orbit.ease=null;orbit.pivot=null;
  f.mode=mode;f.tilt=roam.active?19:min(48,orbit.pitch);
  f.zoom=1;f.range=roam.active?clamp(freeFocal()*view.clientWidth/view.width/7.2,51,103):clamp(freeFocal()/max(.01,scale),48,1590);
  f.face=roam.active?{dir:roam.face,yaw:orbit.yaw}:null;f.anchor=false;
  if(roam.active)centerWalker(true);
  else if(target){cam.x=target[0];cam.y=target[1]}
  cam.overall=false;
  configureOrbit(orbit.yaw,orbit.pitch)
 }
 if(mode===2){
  if(!restoring&&!roam.active)landEye();
  freeCam.returnTilt=freeCam.tilt;
  freeCam.tilt=5
 }else if(freeCam.mode===2)freeCam.tilt=freeCam.returnTilt;
 freeCam.mode=mode;orbit.controlKey='';
 freeStatus();freeMotion();view.focus({preventScroll:true});
 if(!silent){
  const phone=matchMedia('(pointer: coarse), (max-width:820px), (max-width:1024px) and (max-height:540px)').matches;
  const tip=phone?(roam.active?'左手摇杆走路 · 右手滑动看四周':'单指转视角 · 双指缩放'):(roam.active?'WASD 走路 · 拖动转头':'WASD 移动 · 拖动环绕');
  toast((mode===2?'第一人称':'自由视角')+' · '+tip+(phone?'':mode===2?' · 0 返回':' · C 第一人称'),3050)
 }
}
function nextFree(){
 if(firstPaint||pointers.size||orbit.drag)return;
 enterFree((freeCam.mode+1)%3)
}
function freeDown(e){
 // 跟随中按右键可直接接管视角。摇杆在独立元素捕获，不参与双指缩放。
 if(!freeCam.mode&&roam.active&&roam.follow&&!orbit.software&&!firstPaint&&(e.button===2||e.pointerType==='touch'&&roam.stickId!==null))enterFree(1,true);
 if(!freeCam.mode)return false;
 if(document.pointerLockElement===view||orbit.drag||e.button>2)return true;
 const closed=!!panel;
 hideTip();closeBuilding();if(panel)toggle();
 if(!pointers.size)freeCam.touch={id:e.pointerId,x:e.clientX,y:e.clientY,tap:e.button===0&&!closed};
 else freeCam.touch=null;
 doubleInView=false;previousPress=null;
 view.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);
 view.focus({preventScroll:true});return true
}
function freeMove(e){
 if(!freeCam.mode)return false;
 if(document.pointerLockElement===view){
  if(e.movementX||e.movementY)freeTurn(-e.movementX*.174,e.movementY*.174);
  return true
 }
 const a=pointers.get(e.pointerId);if(!a)return false;
 const b=[...pointers.values()].find(v=>v!==a);
 if(b){
  const span=t=>max(16,hypot(t.clientX-b.clientX,t.clientY-b.clientY));
  zoomFree(span(e)/span(a))
 }else{
  const tap=freeCam.touch;
  if(tap&&hypot(tap.x-e.clientX,tap.y-e.clientY)<5)return true;
  freeCam.touch=null;document.body.classList.add('turning');
  const speed=e.pointerType==='touch'?clamp(164/view.clientWidth,.27,.55):.31;
  freeTurn((a.clientX-e.clientX)*speed,(e.clientY-a.clientY)*speed*.79)
 }
 pointers.set(e.pointerId,e);return true
}
function freeUp(e){
 if(!freeCam.mode||!pointers.has(e.pointerId))return false;
 const tap=freeCam.touch;freeCam.touch=null;
 pointers.delete(e.pointerId);
 if(!pointers.size){document.body.classList.remove('turning');orbit.hot=0;redrawAt=0;dirty=true}
 if(e.type==='pointerup'&&tap?.tap&&hypot(tap.x-e.clientX,tap.y-e.clientY)<6){
  if(!roam.active)inspectSite(tap.x,tap.y);
  else{
   const item=freeHit(tap.x,tap.y);
   if(item?.wall&&item.id>=0)chooseWalkTarget(siteSpot(item.id),walkLabel(item.id));
   else if(item)chooseWalkTarget([item.x,item.y])
  }
 }
 return true
}
function freeStep(dt){
 const held=freeCam.held;
 if(!freeCam.mode||!held.size||closet.open||room.open||panel)return;
 const key=k=>Number(held.has(k));
 const yaw=key('arrowleft')-key('arrowright'),tilt=key('arrowdown')-key('arrowup');
 if(!roam.active&&orbit.pose){
  if(held.has('w')||held.has('s')||held.has('a')||held.has('d'))freeCam.anchor=false;
  const speed=clamp(freeCam.mode===2?18:freeCam.range*.71,15,400);
  const [u,v]=orbit.pose.flat(key('d')-key('a'),key('s')-key('w'));
  const d=speed*min(.065,dt)/max(1,hypot(u,v/AXIS_Y));
  if(freeCam.mode===2){if(u||v)moveEye(u*d,v*d)}
  else{cam.x+=u*d;cam.y+=v*d}
 }
 freeTurn(yaw*dt*111,tilt*dt*78)
}
function setupFreeLook(){
 $('freeLook').onclick=nextFree;
 $('freeCapture').onclick=async()=>{
  if(!freeCam.mode||pointers.size)return;
  try{await view.requestPointerLock()}catch{toast('当前窗口不支持锁定鼠标，按住画面拖动即可转头')}
 };
 document.addEventListener('pointerlockchange',()=>{
  const on=document.pointerLockElement===view;
  if(on&&!freeCam.mode){exitCapture();return}
  document.body.classList.toggle('captured',on);
  if(on){view.focus({preventScroll:true});toast('移动鼠标转头 · Esc 释放鼠标')}
 });
 document.addEventListener('pointerlockerror',()=>{if(freeCam.mode)toast('可按住画面拖动转头')});
 // 在普通方向键步行之前处理自由视角，WASD 与方向键能同时保持。
 document.addEventListener('keydown',e=>{
  if(room.open||closet.open||e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.target.matches?.('input,textarea,select,[contenteditable]'))return;
  const key=e.key.toLowerCase();
  if(key==='c'){if(!e.repeat)nextFree()}
  else if(!freeCam.mode)return;
  else if(key==='escape'&&!panel&&$('buildingCard').hidden&&$('show').hidden){
   if(!e.repeat){if(document.pointerLockElement===view)exitCapture();else closeFree()}
  }else if(key==='home'||key==='f'){if(!e.repeat)faceLevel()}
  else if(key==='g'){if(!e.repeat&&!$('freeCapture').hidden)$('freeCapture').click()}
  else if(key.startsWith('arrow')||(!roam.active&&/^[wasd]$/.test(key))){
   if(panel)return;
   freeCam.held.add(key);dirty=true
  }else return;
  e.preventDefault();e.stopImmediatePropagation()
 },true);
 document.addEventListener('keyup',e=>{if(freeCam.held.delete(e.key.toLowerCase()))dirty=true},true);
 const stop=()=>{if(freeCam.mode){freeCam.held.clear();cancelFreeTouch();exitCapture()}};
 window.addEventListener('blur',stop);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 freeStatus()
}
