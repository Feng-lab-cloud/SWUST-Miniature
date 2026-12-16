const roam={
 active:false,x:1186,y:866.5,face:0,phase:0,moving:false,run:false,fast:false,wave:0,
 follow:true,mode:'walk',keys:new Set(),padX:0,padY:0,stickId:null,
 prints:[],footAt:0,rightFoot:true,responses:0,goal:null,goalTitle:'',route:[],search:null,next:0,nearest:-1,pointer:null,walkZoom:1.9,
 ticks:0,shade:0,steps:0,remaining:0,distance:0,pct:-1,vx:0,vy:0,stall:0,blockedHint:-8
};
function nearestSpot(){
 let who=0,dist=Infinity;
 for(let [i,[x,y]] of startingSpots.entries()){
  let d=hypot(x-roam.x,(y-roam.y)*1.3);
  if(d<dist){dist=d;who=i}
 }
 if(roam.nearest>=0&&roam.nearest!==who){
  let [x,y]=startingSpots[roam.nearest];if(hypot(x-roam.x,(y-roam.y)*1.3)<dist+6)who=roam.nearest
 }
 return [who,dist]
}
function displayWalkPlace(){
 const [i,d]=nearestSpot();
 let text=d<134?walkLabel(i)+(d>23?'附近':''):(roam.x<935?'西区':roam.y<510?'北侧林间':'东区');
 roam.nearest=i;
 if($('walkerPlace').textContent!==text)$('walkerPlace').textContent=text
}
function syncWalkerUI(){
 const on=roam.active;
 document.body.classList.toggle('walking',on);
 $('avatarLaunch').hidden=on;$('walkerBar').hidden=$('walkPad').hidden=!on;
 $('followMe').setAttribute('aria-pressed',String(roam.follow));
 $('followMe').title=roam.follow?'跟随中 · 点按自由看图':'回到小人身边';
 $('followMe').setAttribute('aria-label',$('followMe').title);
 $('goRun').setAttribute('aria-pressed',String(roam.run));
 $('walkRoute').hidden=!on||!roam.goal;
 if(on&&roam.goal)$('routeLabel').textContent=(roam.search?'规划路线…':(roam.goalTitle?'前往 '+roam.goalTitle:'正在前往所选位置'));
 $('myPin').hidden=!on||freeCam.mode===2;
 syncViewActions();
 $('tourHeading').textContent=on?'小人去哪里':'校园导览';
 $('chooseMode').hidden=!on;
 $('bridgeMode').hidden=!on;
 $('bridgeMode').setAttribute('aria-pressed',String(bridgeOn));
 $('bridgeMode').textContent=bridgeOn?'虚构栈桥 · 开':'虚构栈桥 · 关';
 const name=on?walkLabel(1):sites[1][0];
 $('places').children[1].lastChild.textContent=name;
 $('labels').children[1].textContent=name;
 $('labels').children[1].title=$('places').children[1].title=siteHint(1);
 $('walkTour').hidden=$('seasonTour').hidden=on;
 $('chart').setAttribute('aria-label',on?'选择小人的目的地':'点击小地图前往相应地点');
 $('modeWalk').setAttribute('aria-pressed',String(roam.mode==='walk'));
 $('modeJump').setAttribute('aria-pressed',String(roam.mode==='jump'));
 $('nameTag').textContent=myLook.nick;
 if(on)displayWalkPlace();
 dirty=true
}
function walkerScale(){
 return clamp((innerWidth<600?3.85:5.3)/(baseScale*innerWidth/view.width),1.62,3.7)
}
function enterWalk(spot,keep=false){
 let starting=!roam.active;
 if(starting&&freeCam.mode){freeCam.range=78;freeCam.held.clear()}
 if(!keep){
  stopInputs();stopTrail();stopTour();roam.active=true;
  roam.x=spot[0];roam.y=spot[1];roam.face=0;roam.phase=0;roam.moving=false;
  roam.prints.length=0;roam.footAt=0;roam.nearest=-1;roam.shade=0;roam.stall=0;roam.wave=0;roam.ticks=0;roam.blockedHint=-8;
  if(starting){roam.run=false;roam.mode='walk';roam.walkZoom=walkerScale()}
  centerWalker();
 }else if(!roam.follow)centerWalker();
 syncWalkerUI();
 view.focus({preventScroll:true});
 if(freeCam.mode){freeCam.face={dir:roam.face,yaw:orbit.yaw};freeStatus()}
 if(starting)toast(matchMedia('(pointer: coarse), (max-width:820px), (max-width:1024px) and (max-height:540px)').matches?'按住摇杆移动，同时滑动画面转头':'WASD 移动 · 右键拖动转头 · C 切换镜头',3500)
}
function leaveWalk(quiet=false){
 if(freeCam.mode)closeFree();
 stopOrbitReel(true);
 if(!roam.active)return;
 savePlayer(true);stopInputs();stopTrail();roam.active=false;switchBridge(false);
 roam.follow=false;roam.moving=false;roam.wave=0;transit=null;
 clearTimeout(toastTimer);$('toast').hidden=true;
 if(panel)toggle();syncWalkerUI();
 if(!quiet)travel(roam.x,floorY(roam.x,roam.y),min(1.28,cam.zoom<.7?1:cam.zoom));
 view.focus({preventScroll:true})
}
function centerWalker(instant=false){
 stopOrbitReel(true);
 if(!roam.active)return;
 const z=clamp(roam.walkZoom,1.15,5);
 roam.follow=true;
 if(instant||freeCam.mode){
  transit=null;cam.overall=false;cam.x=roam.x;cam.y=floorY(roam.x,roam.y)-3.4;cam.zoom=z;viewport();redrawAt=0
 }else travel(roam.x,floorY(roam.x,roam.y)-3.4,z);
 syncWalkerUI()
}
function detachWalker(){
 if(freeCam.mode)closeFree();
 if(!roam.active||!roam.follow)return;
 if(orbit.active&&orbit.pose&&!cam.overall){[cam.x,cam.y]=orbit.pose.ground(view.width*.5,view.height*.5)}
 roam.follow=false;if(orbit.active)viewport();syncWalkerUI()
}
function chooseWalkTarget(pos,label=''){
 if(!roam.active)return;
 if(panel)toggle();
 if(!bridgeOn&&onIsland(...pos)){toast('岛与湖岸之间没有步道。点小旗可开启虚构栈桥',3700);return}
 let spot=closestFloor(...pos,42);
 if(!spot){toast('请选择校园内的路面或空地');return}
 if(roam.mode==='jump'){
  enterWalk(spot);pendingImplicitSpot=false;savePlayer(true);announceArrival(label)
 }else startTrail(...spot,label)
}
$('bridgeMode').onclick=()=>{
 if(!roam.active)return;
 stopInputs();stopTrail();switchBridge(!bridgeOn);createWalkMap();
 const landed=!canStep(roam.x,roam.y);
 if(landed){
  [roam.x,roam.y]=siteSpot(1);roam.prints.length=0;roam.nearest=-1;centerWalker(true);savePlayer(true)
 }
 syncWalkerUI();
 toast(bridgeOn?'已可步行上岛。栈桥为游玩虚构':landed?'栈桥已关闭，小人已返回岸边':'已关闭虚构栈桥',3000)
};
function clearStick(){
 roam.stickId=null;roam.padX=0;roam.padY=0;
 $('thumb').style.transform='translate(0,0)';$('stick').classList.remove('engaged')
}
function stopInputs(){
 roam.keys.clear();clearStick();roam.pointer=null;roam.stall=0;
 dirty=true
}
function waveToFriends(){
 if(!roam.active)return;
 stopTrail();stopInputs();roam.face=0;roam.wave=1.65;roam.moving=false;roam.phase=0;
 if(!roam.follow)centerWalker();dirty=true
}
function requestManual(){
 stopOrbitReel(true);
 if(roam.goal)stopTrail();
 if(panel)toggle();
 if(!roam.follow||transit)centerWalker(true);
 roam.wave=0;dirty=true
}
function shiftPlayer(dx,dy,sliding){
 let x=roam.x,y=roam.y;
 if(clearSegment([x,y],[x+dx,y+dy])){roam.x+=dx;roam.y+=dy;return true}
 if(!sliding)return false;
 if(dx&&clearSegment([x,y],[x+dx,y])){roam.x+=dx;return true}
 if(dy&&clearSegment([x,y],[x,y+dy])){roam.y+=dy;return true}
 // 遇到斜墙，试着沿边缘滑过，不跳过阻挡格。
 for(let v of [-1,1]){
  let a=.62*(dx+v*dy),b=.62*(dy-v*dx);
  if(clearSegment([x,y],[x+a,y+b])){roam.x+=a;roam.y+=b;return true}
 }
 return false
}
function walkPace(fast){return fast?28:13.6}
function moveSteps(dt){
 if(!roam.active)return;
 if(closet.open||panel||transit){roam.moving=false;return}
 dt=min(dt,.075);roam.ticks+=dt;
 if(roam.prints.length){
  dirty=true;
  while(roam.prints.length&&(roam.prints[0].w!==weather||roam.ticks-roam.prints[0].t>(weather===1?.65:2.8)))roam.prints.shift()
 }
 if(roam.wave>0){roam.wave=max(0,roam.wave-dt);dirty=true}
 if(roam.search)computeTrail();
 let held=(a,b)=>Number(roam.keys.has(a)||roam.keys.has(b));
 let dx=roam.padX+held('d','arrowright')-held('a','arrowleft'),dy=roam.padY+held('s','arrowdown')-held('w','arrowup');
 let input=hypot(dx,dy),manual=input>.055,beforeX=roam.x,beforeY=roam.y;
 if(manual){if(roam.goal||!roam.follow)requestManual();dx/=input;dy/=input}
 let fast=roam.run||roam.keys.has('shift'),budget=walkPace(fast)*dt*(manual?min(1,input):1);
 if(manual){
  [dx,dy]=panDelta(dx,dy);
  let proj=groundDistance(dx,dy);
  while(budget>.00001){
   let part=min(.44,budget);budget-=part;
   if(!shiftPlayer(dx*part/proj,dy*part/proj,true))break
  }
 }else if(roam.goal&&!roam.search){
  roam.remaining=max(0,roam.remaining-budget);showTrailProgress(1-roam.remaining/max(.01,roam.distance));
  while(budget>.00001&&roam.next<roam.route.length){
   let [a,b]=roam.route[roam.next],rx=a-roam.x,ry=b-roam.y,d=groundDistance(rx,ry);
   if(d<=budget+1e-7){
    budget-=d;roam.x=a;roam.y=b;roam.next++;
   }else{
    roam.x+=rx*budget/d;roam.y+=ry*budget/d;budget=0
   }
  }
  if(roam.next>=roam.route.length){
   let title=roam.goalTitle;stopTrail();savePlayer();
   if(title)announceArrival(title)
  }
 }
 const sx=roam.x-beforeX,sy=roam.y-beforeY,d=groundDistance(sx,sy),moved=d>.0001;
 if(moved){
  // 等档时的默认出生点只保留到第一次真正迈步，原地等候仍可接回上次位置。
  if(pendingImplicitSpot){pendingImplicitSpot=false;takeRoamPoint()}
  roam.stall=0;roam.steps+=d;
  roam.vx=sx/max(dt,.001);roam.vy=sy/max(dt,.001);
  roam.phase=mod(roam.phase+d*(fast?1.04:1.49),8);roam.fast=fast;rememberFeet(sx,sy,d);
  const p=orbit.active&&orbit.pose;
  const fx=p?p.a*sx-p.b*sy/AXIS_Y:sx,fy=p?(p.b*sx+p.a*sy/AXIS_Y)*(p.look?1:p.s):sy;
  if(abs(fx)>.01||abs(fy)>.01)roam.face=abs(fx)>abs(fy)*.94?(fx>0?1:3):(fy>0?0:2);
  if(freeCam.mode)freeCam.face={dir:roam.face,yaw:orbit.yaw};
  roam.wave=0;dirty=true;
  if(roam.follow){
   let destX=roam.x,destY=floorY(roam.x,roam.y)-3.4;
   let f=matchMedia('(prefers-reduced-motion: reduce)').matches?1:1-Math.exp(-dt*13);
   cam.x=lerp(cam.x,destX,f);cam.y=lerp(cam.y,destY,f)
  }
  displayWalkPlace()
 }else{
  if(manual){
   roam.stall+=dt;
   if(roam.stall>.32&&roam.ticks-roam.blockedHint>3.4){
    toast('前方不能通过，点空地可自动绕行',1700);roam.blockedHint=roam.ticks
   }
  }else roam.stall=0;
  if(roam.moving){roam.phase=0;savePlayer();dirty=true}
 }
 roam.moving=moved
}
