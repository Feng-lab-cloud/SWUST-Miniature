function setWalkMode(mode){roam.mode=mode;syncWalkerUI()}
function setupWalkControls(){
 $('tinyPencil').innerHTML=svg('edit');
 $('thumb').innerHTML=svg('move');
 $('quitWalk').onclick=()=>leaveWalk();
 $('modeWalk').onclick=()=>setWalkMode('walk');
 $('modeJump').onclick=()=>setWalkMode('jump');
 $('followMe').onclick=()=>{
  if(roam.follow){detachWalker();toast('自由看图 · 拖动查看，移动小人恢复跟随')}
  else centerWalker();
  view.focus({preventScroll:true})
 };
 $('chooseGoal').onclick=()=>toggle('tour');
 $('cancelTrail').onclick=()=>{stopTrail();stopInputs();savePlayer()};
 $('goRun').onclick=()=>{roam.run=!roam.run;syncWalkerUI();view.focus({preventScroll:true})};
 $('sayHello').onclick=()=>{waveToFriends();view.focus({preventScroll:true})};
 const pad=$('stick');
 function vector(e){
  if(e.pointerId!==roam.stickId)return;
  let box=pad.getBoundingClientRect(),r=box.width*.32;
  let dx=(e.clientX-box.left-box.width*.5)/r,dy=(e.clientY-box.top-box.height*.5)/r;
  let d=hypot(dx,dy),f=d<.12?0:min(1,d)/d;
  roam.padX=dx*f;roam.padY=dy*f;
  $('thumb').style.transform='translate('+(roam.padX*r)+'px,'+(roam.padY*r)+'px)';
  dirty=true
 }
 pad.onpointerdown=e=>{
  if(!roam.active||roam.stickId!==null)return;
  e.preventDefault();requestManual();roam.stickId=e.pointerId;
  pad.classList.add('engaged');pad.setPointerCapture(e.pointerId);vector(e)
 };
 pad.onpointermove=vector;
 pad.onlostpointercapture=pad.onpointerup=pad.onpointercancel=e=>{if(e.pointerId===roam.stickId){clearStick();dirty=true}};
 const movement=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright']);
 function keyName(e){
  if(/^Key[WASD]$/.test(e.code))return e.code.slice(-1).toLowerCase();
  return e.key.toLowerCase()
 }
 document.addEventListener('keydown',e=>{
  if(closet.open||room.open||e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return;
  let key=keyName(e),target=e.target;
  if(target.id==='placeQuery'||target.id==='sceneCode'||target.type==='range'&&key.startsWith('arrow'))return;
  if(!roam.active&&key!=='p')return;
  let use=()=>{e.preventDefault();e.stopImmediatePropagation()};
  if(key==='p'){use();if(!e.repeat)openCloset();return}
  if(key==='escape'&&orbit.reel){use();stopOrbitReel();return}
  if(key==='escape'&&!panel&&$('show').hidden){
   use();if(e.repeat)return;
   if(roam.goal){stopTrail();stopInputs();toast('已停止步行')}
   else leaveWalk();
   return
  }
  if(key==='shift'||movement.has(key)){
   use();
   if(key!=='shift')requestManual();
   roam.keys.add(key);dirty=true;return
  }
  if(key==='f'||key==='e'||key==='x'){
   use();if(e.repeat)return;
   if(key==='f')centerWalker();
   if(key==='e')waveToFriends();
   if(key==='x'){stopTrail();stopInputs()}
  }
 },true);
 document.addEventListener('keyup',e=>{if(roam.keys.delete(keyName(e)))dirty=true},true);
 window.addEventListener('blur',()=>{if(roam.active){stopInputs();savePlayer(true)}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&roam.active){stopInputs();savePlayer(true)}});
 window.addEventListener('pagehide',()=>{if(roam.active)savePlayer(true)});
 prepareCloset()
}
function beginWalkTap(e){
 if(!roam.active)return;
 const closed=!!panel;
 if(panel)toggle();
 if(pointers.size||e.button!==0){roam.pointer=null;return}
 roam.pointer={x:e.clientX,y:e.clientY,id:e.pointerId,closed};
}
function updateWalkTap(e){
 if(!roam.active)return false;
 const point=roam.pointer;
 if(point&&point.id===e.pointerId){
  if(hypot(e.clientX-point.x,e.clientY-point.y)<6)return true;
  roam.pointer=null
 }
 detachWalker();interact();return false
}
function endWalkTap(e){
 if(!roam.active||!roam.pointer||e.pointerId!==roam.pointer.id)return;
 let p=roam.pointer;roam.pointer=null;
 if(p.closed||e.type!=='pointerup'||hypot(p.x-e.clientX,p.y-e.clientY)>9)return;
 let [x,y]=pointToWorld(p.x,p.y);
 if(cam.overall){chooseWalkTarget([x,y]);return}
 if(orbit.active){
  const i=pickSite(p.x,p.y,true);
  if(i>=0)startTrail(...siteSpot(i),walkLabel(i));else startTrail(...orbitWalkPoint(p.x,p.y));
  return
 }
 const contact=targetGroundY(x,y);
 if(abs(contact-y)>.115){startTrail(x,contact);return}
 const i=buildingAt(x,y,true);
 if(i>=0)startTrail(...siteSpot(i),walkLabel(i));else startTrail(x,y)
}
