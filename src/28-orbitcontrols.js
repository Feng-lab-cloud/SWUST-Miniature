// 鼠标右键、Shift + 拖动、双指和工具条调用同一组相机操作。
const defaultPitch=35.31;
const orbitTools=['orbitLeft','orbitRight','orbitUp','orbitDown','orbitReset'];
function syncOrbit(ready){
 const on=orbit.active,plan=!freeCam.mode&&orbit.pitch>=89.999,deg=round(orbit.yaw)%360,tilt=round(freeCam.mode?freeCam.tilt:orbit.pitch);
 const key=[on,deg,tilt,plan,ready,!!orbit.reel,freeCam.mode].join('/');
 if(orbit.controlKey===key)return;
 orbit.controlKey=key;
 for(const id of orbitTools)$(id).hidden=!on;
 const toggle=$('orbitToggle');
 toggle.setAttribute('aria-pressed',String(on));
 toggle.setAttribute('aria-busy',String(on&&!ready));
 $('orbitPad').setAttribute('aria-label',on?'地图旋转 '+deg+' 度，俯角 '+tilt+' 度':'地图旋转与俯仰');
 toggle.dataset.reel=String(!!orbit.reel);
 toggle.title=orbit.reel?'停止环看 · O':on?'方位 '+deg+'° · 俯角 '+tilt+'° · 拖动调整，轻点转 45°':'旋转地图 · 右键拖动或双指旋转';
 toggle.setAttribute('aria-label',toggle.title);
 $('orbitDegrees').textContent=orbit.reel?'停止':on?(ready?deg+'°':'载入'):'旋转';
 // 与左下角总图、日照方位使用同一个北向量，随俯仰重算其屏幕角。
 const a=deg*PI/180;
 const north=atan2(.678*cos(a)+.735*sin(a),(.735*cos(a)-.678*sin(a))*(freeCam.mode?1:sin(tilt*PI/180)));
 $('orbitNeedle').setAttribute('transform','rotate('+(north*180/PI)+' 14 14)');
 $('topView').textContent=plan?'回斜视':'正俯视';
 $('topView').title=plan?'回到之前的斜视角度 · V':'垂直向下看地图 · V';
 $('topView').setAttribute('aria-pressed',String(plan));
 $('orbitUp').disabled=freeCam.mode?freeCam.tilt>=90:orbit.pitch>=90;$('orbitDown').disabled=freeCam.mode?freeCam.tilt<=-90:orbit.pitch<=22
}
function configureOrbit(yaw,pitch=defaultPitch){
 const on=yaw!=null;
 orbit.active=on;orbit.yaw=on?mapHeading(yaw):0;orbit.pitch=on?clamp(pitch,22,90):defaultPitch;
 if(!on){
  if(relief.on)setRelief(false);
  orbit.planBack=null;orbit.pivot=null;orbit.pose=null;
  cam.zoom=cam.overall?fitScale/baseScale:max(cam.zoom,fitScale/baseScale);
  if(cam.overall){cam.x=middleX;cam.y=723}
 }
 syncOrbit(orbit.ready&&orbit.land?.season===season);viewport();
 chartView=labelsView=lastMapXY=null;dirty=true;redrawAt=0
}
// 只有点按方向键和罗盘时补间。拖动与双指始终跟手，开始平移时接管当前角度。
function startOrbitTween(dx,dy){
 const prev=orbit.ease;
 const from=[orbit.yaw,orbit.pitch],to=[(prev?.yaw??from[0])+dx,clamp((prev?.pitch??from[1])+dy,22,90)];
 const diff=mod(to[0]-from[0]+180,360)-180;
 orbit.ease={from,dx:diff,yaw:to[0],pitch:to[1],time:0,duration:180+min(208,max(abs(diff),abs(to[1]-from[1]))*3.5)};
 if(!orbit.active)configureOrbit(...from);
 dirty=true
}
function stepOrbitTween(t){
 const e=orbit.ease;
 if(!e)return;
 if(!e.time&&orbit.ready&&orbit.land?.season===season)e.time=t;
 const k=e.time?clamp((t-e.time)/e.duration):0;
 const ease=k*k*(3-2*k);
 configureOrbit(e.from[0]+e.dx*ease,lerp(e.from[1],e.pitch,ease));
 if(k===1)orbit.ease=null
}
function orbitFocus(i,x,y){
 if(!orbit.active||!orbit.pose)return [x,y];
 const pin=orbit.scene?.pins.get(i);
 if(!pin||[0,1,4,6,8,15,16,17,19,25,clinicStepsIndex].includes(i))return [x,y];
 const p=orbit.pose;
 const up=pin.h*.48*p.c/(p.s*AXIS_Z);
 return [pin.x-p.b*up,pin.y-p.a*up*AXIS_Y]
}
function prepareTurn(){
 stopOrbitReel();
 hideTip();closeBuilding();if(panel)toggle();transit=null;
 if(tourHandle)stopTour();
 previewTap=roofTap=previousPress=null;doubleInView=false;roam.pointer=null
}
function turnMap(delta,tilt=0,dragging=false){
 if(freeCam.mode){if(panel)toggle();freeTurn(delta,tilt);return}
 prepareTurn();
 if(dragging||matchMedia('(prefers-reduced-motion: reduce)').matches){
  orbit.ease=null;configureOrbit(orbit.yaw+delta,orbit.pitch+tilt)
 }else startOrbitTween(delta,tilt);
 orbit.hot=performance.now()+(dragging?138:57);redrawAt=orbit.hot;
 if(!dragging&&!orbit.opened){
  orbit.opened=true;
  toast(matchMedia('(pointer: coarse)').matches?'双指旋转 · 拖动罗盘调整俯仰':'右键拖动旋转和俯仰 · 0 回正',2650)
 }
}
function resetOrbit(){
 if(freeCam.mode){closeFree();return}
 if(!orbit.active)return;
 endTurn();prepareTurn();orbit.ease=null;
 if(orbit.pivot){
  const [x,y,h]=orbit.pivot.target;cam.x=x;cam.y=y-h
 }
 configureOrbit(null);orbit.hot=0
}
function startTurn(e,knob=false){
 if(!knob&&(e.pointerType==='touch'||!(e.button===2||e.button===0&&e.shiftKey)))return false;
 if(!knob){stopOrbitReel();e.preventDefault()}
 orbit.ease=null;
 if(orbit.drag||pointers.size)return true;
 const el=e.currentTarget;
 el.setPointerCapture(e.pointerId);
 orbit.drag={id:e.pointerId,x:e.clientX,y:e.clientY,knob,el,moved:false};
 if(!knob)view.focus({preventScroll:true});
 return true
}
function dragTurn(e){
 const d=orbit.drag;
 if(!d||d.id!==e.pointerId)return false;
 const dx=e.clientX-d.x,dy=e.clientY-d.y;
 if(!d.moved&&hypot(dx,dy)<3)return true;
 if(!d.moved){d.moved=true;document.body.classList.add('turning')}
 d.x=e.clientX;d.y=e.clientY;
 turnMap(dx*(d.knob?.62:.38),-dy*.23,true);
 return true
}
function endTurn(e){
 const d=orbit.drag;
 if(!d||e&&d.id!==e.pointerId)return false;
 orbit.drag=null;
 if(d.knob&&d.moved)orbit.noKnobUntil=performance.now()+420;
 if(d.el.hasPointerCapture(d.id))d.el.releasePointerCapture(d.id);
 document.body.classList.remove('turning');
 orbit.hot=0;redrawAt=0;dirty=true;return true
}
function twistTouch(a,b,e){
 const angle=t=>atan2(t.clientY-b.clientY,t.clientX-b.clientX);
 const gap=k=>hypot(k.clientX-b.clientX,k.clientY-b.clientY);
 const d0=gap(a),d1=gap(e);
 let delta=mod((angle(e)-angle(a))*180/PI+180,360)-180;
 if(min(d0,d1)<24){delta=0;orbit.twist=null}
 const gesture=orbit.twist||(orbit.twist={turn:0,span:max(24,d0),rotating:false});
 gesture.turn+=delta;
 // 两指大幅张开时允许少量歪斜，避免普通缩放意外切入旋转。
 const twistLimit=(orbit.active?3.5:6)+min(18,abs(Math.log(max(24,d1)/gesture.span))*29);
 if(!gesture.rotating&&abs(gesture.turn)>twistLimit){
  gesture.rotating=true;delta=gesture.turn
 }
 const mid=t=>[(t.clientX+b.clientX)*.5,(t.clientY+b.clientY)*.5];
 const anchor=pointToWorld(...mid(a));
 interact();
 const minZoom=orbit.active?min(orbitScale(),fitScale/baseScale):fitScale/baseScale;
 cam.zoom=clamp(cam.zoom*max(12,d1)/max(12,d0),minZoom,5);
 if(gesture.rotating)turnMap(delta,0,true);else viewport();
 const now=pointToWorld(...mid(e));
 cam.x+=anchor[0]-now[0];cam.y+=anchor[1]-now[1];viewport();
 redrawAt=performance.now()+130;dirty=true
}
// 正俯视保留当前中心。转回斜视时沿用进入前的俯角，原始机位可直接恢复。
function togglePlan(){
 if(room.open||closet.open||orbit.drag||pointers.size||firstPaint)return;
 if(freeCam.mode)closeFree();
 const pitch=orbit.ease?.pitch??orbit.pitch;
 if(pitch>=89.999){
  const back=orbit.planBack;
  orbit.planBack=null;
  if(back&&!back.active&&orbit.yaw===0&&!orbit.pivot&&!orbit.ease){resetOrbit();return}
  turnMap(0,(back?.pitch??defaultPitch)-pitch)
 }else{
  orbit.planBack={active:orbit.active,pitch};
  turnMap(0,90-pitch)
 }
}
function faceNorth(){
 if(room.open||closet.open||orbit.drag||pointers.size||firstPaint)return;
 // 取自校园主图的指北及太阳方位坐标，选择最近的旋转方向。
 const north=atan2(-.678,.735)*180/PI;
 const delta=mod(north-(orbit.ease?.yaw??orbit.yaw)+180,360)-180;
 turnMap(delta)
}
function mapKeys(e){
 const k=e.key;
 if(k.toLowerCase()==='y'){if(!e.repeat)nextRelief()}
 else if(k.toLowerCase()==='v'){if(!e.repeat)togglePlan()}
 else if(k.toLowerCase()==='n'){if(!e.repeat)faceNorth()}
 else if(k.toLowerCase()==='o'){
  if(!e.repeat){if(!$('buildingCard').hidden)$('circleBuilding').click();else beginOrbitReel()}
 }else if(k==='0'){if(!orbit.active)return false;resetOrbit()}
 else if(k==='['||k===']')turnMap(k==='['?-15:15);
 else if(k===','||k==='.')turnMap(0,k===','?-5:5);
 else return false;
 e.preventDefault();return true
}
function setupOrbitControls(){
 const knob=$('orbitToggle');
 knob.onpointerdown=e=>{if(e.button===0)startTurn(e,true)};
 knob.onpointermove=dragTurn;
 knob.onpointerup=knob.onpointercancel=knob.onlostpointercapture=endTurn;
 knob.onclick=e=>{if(e.detail&&performance.now()<orbit.noKnobUntil)return;if(orbit.reel)stopOrbitReel();else turnMap(orbit.active?45:30)};
 $('orbitLeft').onclick=()=>turnMap(-15);
 $('orbitRight').onclick=()=>turnMap(15);
 $('orbitUp').onclick=()=>turnMap(0,7);
 $('orbitDown').onclick=()=>turnMap(0,-7);
 $('orbitReset').onclick=resetOrbit;
 $('topView').onclick=togglePlan;$('northUp').onclick=faceNorth;
 view.oncontextmenu=e=>e.preventDefault();
 window.addEventListener('blur',()=>{endTurn();orbit.twist=null});
 syncOrbit(false)
}
