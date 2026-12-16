const closet=$('closet'),walkStorage='swust.qingyi.walk.v1',legacyWalkStorage='swust.miniature.walk.v1';
// 读档未归位前先收着：迟到的读只填草稿，不把用户已经做过的选择收回去，也不拿默认值抢着写回。
let loadState='pending',loadRev=0,baseLook=null,deferredProfile=null,draftTouched=false,draftBase=null,queuedSave=false,pointTouched=false,submitBase=null,saveEpoch=0,staleToastTimer=0;
// 云端回读失败时把记录当成“未知”，不是空档：此后只写本机，绝不拿默认值覆盖云端。
let readFailed=false,readWarned=false;
// 起点是否由用户明确指定：只有明确选过（下拉，或从建筑出发）才在提交时接管位置。
let spawnPicked=false,pendingImplicitSpot=false,spawnDefault='';
// 用户是否亲手点过“固定屏幕大小 / 与路人等比例”：点过就守住，没点过才采用读档里的定格值。
let draftLockPicked=false,submittedLockPicked=false;
// null 表示还没有选过身高。只有明确保存的等比例模式才使用 0。
function savedAvatarLook(data){
 const look=checkLook(data.look);
 if(look.lockPx===0&&data.sizeMode!=='world')look.lockPx=null;
 return look
}
// 旧文件在同一浏览器中升级时可以沿用造型。两版同站托管时各自独立，不写回原版。
function readLocalRaw(){try{return JSON.parse(localStorage.getItem(walkStorage)??(location.protocol==='file:'?localStorage.getItem(legacyWalkStorage):null)??'null')}catch(e){return null}}
function revOf(data){return data&&Number.isInteger(data.rev)&&data.rev>=0?data.rev:0}
function sameLook(a,b){return !!a&&!!b&&['nick','hair','hairDye','skin','cut','shirt','lower','addon'].every(k=>a[k]===b[k])}
function mergeLookFields(target,base,loaded){
 for(let k of ['hair','hairDye','skin','cut','shirt','lower','addon'])if(target[k]===base[k])target[k]=loaded[k];
}
// 位置统一校验：越界丢弃，退休的西侧点位退回固定起点，与正常读档同一套规则。
function safePoint(p){
 if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))return null;
 const [x,y]=p;
 if(retiredWestPoint(x,y))return startingSpots[16].slice();
 if(x>leftEdge&&x<rightEdge&&y>0&&y<H)return [x,y];
 return null
}
// 采纳别页位置后把漫游点一起挪过去；否则本页下一次被动保存又会把旧坐标写回去。
function syncRoamPoint(){
 if(!roam.active||!storedPoint)return false;
 // 采纳别页点位前先停掉本页旧路线，否则下一帧又沿原路线走回去。
 stopTrail();stopInputs();
 roam.x=storedPoint[0];roam.y=storedPoint[1];roam.moving=false;roam.phase=0;roam.nearest=-1;roam.blockedHint=-8;roam.prints.length=0;
 if(roam.follow)centerWalker(true);
 return true
}
// 与普通读档同一套校验：越界丢弃，退休的西侧点位退回固定起点。
function mergeLoadedPoint(data){
 if(pointTouched||!data)return false;
 const p=safePoint(data.point);if(!p)return false;
 storedPoint=p;syncRoamPoint();return true
}
function localProfile(){adoptProfile(readLocalRaw())}
let walkStore=null,storeLockName='',storeLockState='unknown',storedPoint=null,profileReady=false,saveTimer=0,studioAngle=0,studioGreeting=0,profileChange=0,previewActive=0,previewFrame=0;
function renderProfileFaces(){
 for(let el of [$('portrait'),$('walkerFace')]){
  const g=use(el);g.clearRect(0,0,el.width,el.height);g.imageSmoothingEnabled=false;
  g.drawImage(avatarTile(myLook),0,0,32,36,0,0,el.width,el.height)
 }
 $('walkerName').textContent=myLook.nick
}
function applyStoredProfile(data){
 // 缺 look 的旧记录只接管 rev 与位置：拿 checkLook(undefined) 的默认值覆盖会抹掉已读到的造型。
 if(data.look&&typeof data.look==='object'){
  myLook=savedAvatarLook(data);
  baseLook={...myLook}
 }else if(baseLook===null)baseLook={...myLook};
 if(!pointTouched){
  const p=safePoint(data.point);
  if(p){storedPoint=p;syncRoamPoint()}
 }
 loadRev=revOf(data);
 renderProfileFaces()
}
function refreshSavedSpawn(){
 const spawn=$('spawn');if(!spawn||roam.active)return;
 const cur=spawn.value,opt=[...spawn.options].find(o=>o.value==='saved');
 if(!storedPoint){if(opt)opt.remove();return}
 const label=onIsland(...storedPoint)?'上次停留处（虚构栈桥）':'上次停留处';
 if(opt){opt.textContent=label;return}
 spawn.prepend(new Option(label,'saved'));if(cur)spawn.value=cur
}
function fillDraftFromProfile(){
 if(!closet.open||!draftLook)return;
 draftLook={...myLook,lockPx:myLook.lockPx??currentHeightPx()};draftBase={...draftLook};draftLockPicked=false;
 $('nick').value=myLook.nick;refreshLook();refreshSavedSpawn()
}
// 提交回填与晚读回填共用：没动过的字段采用云端值，动过的保留用户选择。
function mergeProfileFields(target,base,loaded){
 mergeLookFields(target,base,loaded);
 if(target.nick===base.nick)target.nick=loaded.nick
}
function rebaseSubmitted(data){
 if(!submitBase)return;
 if(data.look&&typeof data.look==='object'){
  const loaded=savedAvatarLook(data);
  mergeProfileFields(myLook,submitBase,loaded);
  if(!submittedLockPicked&&loaded.lockPx!==null)myLook.lockPx=loaded.lockPx;
  baseLook={...loaded}
 }else if(baseLook===null)baseLook={...myLook};
 mergeLoadedPoint(data);
 loadRev=revOf(data);renderProfileFaces()
}
function adoptProfile(data){
 if(!data||typeof data!=='object')return false;
 if(revOf(data)<loadRev)return false;
 // 旧记录可能整段没有 look：只接管 rev 与位置，不拿默认造型冒充读到的档。
 if(!data.look){applyStoredProfile(data);return true}
 if(closet.open&&draftTouched){deferredProfile=data;return true}
 if(profileChange){rebaseSubmitted(data);return true}
 applyStoredProfile(data);
 if(closet.open)fillDraftFromProfile();
 return true
}
async function loadPlayer(){
 try{
  if(window.claude?.use){
   const [db,user]=await Promise.all([window.claude.use('db'),window.claude.use('user')]);
   let id=await user?.id();
   if(db&&id){
    const docPath='data/users/'+id+'/walker';
    walkStore=db.doc(docPath);storeLockName='swust-walker-save:'+docPath;
    const entry=await walkStore.get();
    if(entry.exists)adoptProfile(entry.data());
    loadState='ready';return
   }
  }
  loadState='local';localProfile()
 }catch(e){walkStore=null;readFailed=true;loadState='local';try{localProfile()}catch{}}
 finally{
  profileReady=true;
  if(loadState==='pending')loadState='ready';
  if(queuedSave&&!deferredProfile){queuedSave=false;savePlayer(true)}
 }
}
let savePending=Promise.resolve(),saveWarned=false;
function closetNotice(msg){
 if(!closet.open)return;
 let n=$('closetNotice');
 if(!n){n=document.createElement('p');n.id='closetNotice';n.setAttribute('role','alert');n.hidden=true;const top=closet.querySelector('.closetTop');if(top)top.after(n);else closet.prepend(n)}
 n.textContent=msg;n.hidden=false
}
function clearClosetNotice(){const n=$('closetNotice');if(n)n.hidden=true}
function noteStale(){
 const msg='存档已被其他页面更新，本次修改未写回';
 closetNotice(msg);
 clearTimeout(staleToastTimer);
 // leaveWalk() 保存后马上会清掉 toast；排到下一轮事件再提示，保证冲突可见。
 staleToastTimer=setTimeout(()=>toast(msg,3600),0)
}
function staleData(data){
 if(!data||typeof data!=='object')return false;
 if(revOf(data)!==loadRev)return true;
 return loadState==='ready'&&baseLook!==null&&!sameLook(checkLook(data.look),baseLook)
}
function staleEntry(entry){return !!entry&&!!entry.exists&&staleData(entry.data())}
// 固定身高按归一后的值比较：只改身高、尺寸模式没变时也算改动。
function samePx(v){return Number.isFinite(v)&&v>0?short(clamp(v,5,180)):0}
function sameSnapshot(data,snap){
 if(!data||typeof data!=='object'||!snap)return false;
 // 旧记录可能没有 look：先归一，避免直接读 data.look.lockPx 抛异常把整笔保存吞掉。
 const a=checkLook(data.look),b=checkLook(snap.look);
 if(!sameLook(a,b))return false;
 if((data.sizeMode||'world')!==(snap.sizeMode||'world'))return false;
 if(samePx(a.lockPx)!==samePx(b.lockPx))return false;
 const p=data.point,q=snap.point;
 return Array.isArray(p)&&Array.isArray(q)&&p[0]===q[0]&&p[1]===q[1]
}
// 两个标签页各自“先读再写”仍会互相覆盖：把宿主写入整段放进同源共享的 Web Locks 独占段，
// 段内重新读取最新版本、判断冲突、必要时才写回。锁不可用或被策略禁用时退回原来的版本检查路径，
// 而且只在“根本没进入临界区”时回退——绝不为了回退重跑已经执行过的写操作。
async function withStoreLock(fn){
 const locks=typeof navigator!=='undefined'?navigator.locks:null;
 if(!locks||typeof locks.request!=='function'){storeLockState='none';return fn()}
 let entered=false;
 try{
  return await locks.request(storeLockName||'swust-walker-save',async()=>{entered=true;storeLockState='locked';return fn()})
 }catch(e){
  // 已经进过临界区：异常原样上抛，写操作绝不重跑。
  if(entered)throw e;
  storeLockState='fallback';
  return fn()
 }
}
async function hostSave(snap,epoch){
 if(epoch!==saveEpoch)return;
 const cur=await walkStore.get();
 if(staleEntry(cur)){saveEpoch++;pointTouched=false;applyStoredProfile(cur.data());noteStale();return}
 // 空档没有 data()：只有确实存在的记录才谈“快照相同”，否则第一笔会漏存。
 if(cur&&cur.exists&&sameSnapshot(cur.data(),snap)){pointTouched=false;return}
 const data={...snap,rev:loadRev+1};
 await walkStore.set(data);
 loadRev=data.rev;baseLook=checkLook(data.look)
}
function saveNow(){
 const snap={look:{...myLook},sizeMode:myLook.lockPx?'fixed':'world',point:storedPoint&&storedPoint.slice()};
 const epoch=saveEpoch;
 const warn=()=>{if(!saveWarned){saveWarned=true;toast('当前环境仅在本次打开期间保留小人',3000)}};
 // 云端读不到时只写本机：既不覆盖未知记录，也要让用户知道这次没上云。
 const warnLocal=()=>{if(readFailed&&!readWarned){readWarned=true;toast('云端存档暂时读不到，本次修改只留在本机',3200)}};
 if(walkStore){
  savePending=savePending.then(async()=>{
   try{await withStoreLock(()=>hostSave(snap,epoch))}catch(e){warn()}
  })
 }else{
  warnLocal();
  let cur=null;try{cur=JSON.parse(localStorage.getItem(walkStorage)??'null')}catch(e){}
  if(staleData(cur)){saveEpoch++;pointTouched=false;applyStoredProfile(cur);noteStale();return}
  if(sameSnapshot(cur,snap)){pointTouched=false;return}
  const data={...snap,rev:loadRev+1};
  try{localStorage.setItem(walkStorage,JSON.stringify(data));loadRev=data.rev;baseLook=checkLook(data.look)}catch(e){warn()}
 }
}
// 把脚下坐标当成用户明确的位置：只有真的走了一步或原地换装才调用。
function takeRoamPoint(){storedPoint=[short(roam.x),short(roam.y)];pointTouched=true}
function savePlayer(instant=false){
 if(!profileChange&&!roam.active)return;
 if(roam.active){
  // 没指定起点：这一次只写造型，位置沿用存档里的“上次停留处”，
  // 不把脚下坐标冒充成用户的选择，也不在半路把人拽到别处。
  if(!pendingImplicitSpot)takeRoamPoint();
  else if(loadState!=='pending'){pendingImplicitSpot=false;if(!storedPoint)takeRoamPoint()}
 }
 if(loadState==='pending'){queuedSave=true;return}
 clearTimeout(saveTimer);
 if(instant)saveNow();else saveTimer=setTimeout(saveNow,600)
}
function currentHeightPx(){
 const k=view.clientWidth/max(1,view.width);
 const target=roam.active&&!cam.overall&&scale*k>=1.8?scale:baseScale*walkerScale();
 return short(clamp(target*k*pedestrianHeight,5,180))
}
function wearChoices(){
 const box=$('wardrobe');
 for(let [key,title] of [['hair','发型'],['hairDye','发色'],['skin','肤色'],['cut','服装'],['shirt','衣色'],['lower','裤色'],['addon','配饰']]){
  let group=document.createElement('fieldset'),name=document.createElement('legend'),choices=document.createElement('div');
  name.textContent=title;group.append(name);choices.className='options';
  if(key==='addon'){
   let note=document.createElement('small');note.className='note';note.textContent='可多选';name.append(note)
  }
  let painted=Array.isArray(outfitOptions[key][0]);
  if(painted){choices.classList.add('colors');group.classList.add('palette')}
  outfitOptions[key].forEach((option,j)=>{
   let label=painted?option[0]:option;
   let btn=document.createElement('button');btn.type='button';btn.dataset.kind=key;btn.dataset.value=String(j);
   btn.setAttribute('aria-label',title+' · '+label);
   if(painted){
    btn.title=label;btn.style.setProperty('--swatch',option[1]);let rgb=parseInt(option[1].slice(1),16);
    let v=(rgb>>16)*.28+((rgb>>8)&255)*.59+(rgb&255)*.13;
    btn.style.setProperty('--check',v<155?'#fff9e7':'#183c34')
   }else btn.textContent=label;
   btn.onclick=()=>{
    if(key==='addon'){
     draftLook.addon^=1<<j;
     if(j===0)studioAngle=draftLook.addon&1?2:0;else studioAngle=0
    }else{
     draftLook[key]=j;
     if(key!=='hair'||j!==2)studioAngle=0;else studioAngle=1
    }
    studioGreeting=0;refreshLook()
   };
   choices.append(btn)
  });
  group.append(choices);box.append(group)
 }
 const field=document.createElement('fieldset');field.id='bodyScale';
 field.innerHTML='<legend>地图上的人物大小</legend><div class="options"><button type="button" id="sizeScreen" title="锁定屏幕上的身高，缩放地图时保持不变">固定屏幕大小</button><button type="button" id="sizeWorld" title="与路人保持相同的身高比例">与路人等比例</button></div>';
 box.append(field);
 $('sizeWorld').onclick=()=>{draftLockPicked=true;draftLook.lockPx=0;refreshLook()};
 $('sizeScreen').onclick=()=>{draftLockPicked=true;if(!draftLook.lockPx)draftLook.lockPx=currentHeightPx();refreshLook()};
}
function refreshLook(){
 $('sizeWorld').setAttribute('aria-pressed',String(!draftLook.lockPx));
 $('sizeScreen').setAttribute('aria-pressed',String(!!draftLook.lockPx));
 for(let el of $('wardrobe').querySelectorAll('button[data-kind]')){
  let key=el.dataset.kind,i=+el.dataset.value;
  let checked=key==='addon'?!!(draftLook.addon&(1<<i)):draftLook[key]===i;
  el.setAttribute('aria-pressed',String(checked))
 }
 previewFrame=0;paintStudio(performance.now())
}
function paintStudio(now){
 if(!draftLook)return;
 const g=use($('dollStage'));g.save();g.imageSmoothingEnabled=false;g.scale(2,2);
 const px=(x,y,w,h,s)=>{g.fillStyle=s;g.fillRect(x,y,w,h)};
 px(0,0,256,200,'#a6d9df');px(0,70,256,54,'#c2e5dc');
 for(let [x,y,w] of [[23,31,60],[187,44,52],[164,15,30]]){
  px(x,y,w,8,'#fff5db');px(x+7,y-5,w*.55,5,'#fff5db');px(x+w*.33,y-10,w*.27,6,'#fff5db');px(x-4,y+8,w,3,'#dcf1e5')
 }
 for(let i=0;i<32;i++){
  let y=floor(90+10*sin(i*.4)+10*hash(i));px(i*8,y,8,43,'#81b7a1');px(i*8,y+13,8,39,'#6fa582')
 }
 px(0,115,256,85,'#a3c55d');px(0,134,256,66,'#bad36c');
 for(let i=0;i<197;i++){
  let x=floor(256*hash(i*91)),y=114+floor(86*hash(i*91+44));
  px(x,y,2+floor(hash(405+i)*4),2,i%3?'#90b650':'#d9ea9c');
  if(i%8===0){px(x,y-2,2,4,'#578f51');px(x-1,y-3,4,3,i%24===0?'#ff946e':'#fff2c0')}
 }
 g.save();g.scale(.5,.5);g.imageSmoothingEnabled=false;
 for(let [x,y,r,k] of [[58,254,88,3],[23,257,61,0],[455,247,83,2],[493,254,60,3]]){
  g.drawImage(foliage(k,2),x-r,y-r*2.9,r*2,r*2.9)
 }
 g.restore();
 const shade=(y,w,col)=>{px(128-w,y,2*w,6,col);px(133-w,y-2,2*w-10,10,col)};
 shade(154,46,'#466b4366');shade(153,27,'#27413450');
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches,t=now/1000;
 let wave=now<studioGreeting?1+floor(now/160)%2:0;
 let step=wave||still?0:floor(t*6.7)%8;
 const img=avatarTile(draftLook,studioAngle,step,!still&&mod(t,4.5)>4.36,false,wave);
 const el=g.canvas,ratio=el.clientWidth/max(1,el.clientHeight);
 const w=getComputedStyle(el).objectFit==='fill'?112*1.28/ratio:112;
 g.drawImage(img,128-w/2,36,w,126);g.restore()
}
function studioTick(t){
 if(!closet.open)return;
 if(t-previewFrame>82){paintStudio(t);previewFrame=t}
 previewActive=requestAnimationFrame(studioTick)
}
function openCloset(){
 if(freeCam.mode){exitCapture();freeCam.held.clear()}
 stopOrbitReel();
 closeBuilding();
 if(closet.open)return;
 if(panel)toggle();
 stopTour();stopInputs();transit=null;dirty=true;
 if(document.body.classList.contains('clean'))clearUi(false);
 draftLook={...myLook,lockPx:myLook.lockPx??currentHeightPx()};draftTouched=false;draftBase={...draftLook};draftLockPicked=false;clearClosetNotice();studioAngle=0;studioGreeting=0;$('nick').value=myLook.nick;
 const spawn=$('spawn');spawn.replaceChildren();
 if(roam.active)spawn.add(new Option('原地换装','here'));
 else if(storedPoint)spawn.add(new Option(onIsland(...storedPoint)?'上次停留处（虚构栈桥）':'上次停留处','saved'));
 spawn.add(new Option('当前画面附近','center'));
 let group;
 for(const [i,[name]] of sites.entries()){
  const title=i<tourTotal?'校园地标':stairSite(i)?'校园台阶':i===practiceIndex?'中区场地':i>=annexStart&&i<practiceIndex?'东区附楼':isNorthUpper(i)?'北苑宿舍（待核实）':name.slice(0,2)+'宿舍';
  if(group?.label!==title){group=document.createElement('optgroup');group.label=title;spawn.append(group)}
  const label=isNorthUpper(i)?`${name}（${northStatus(i)}）`:walkLabel(i);
  group.append(new Option(label,String(i)));
  if(i===1&&!bridgeOn)group.append(new Option('四海湖心岛（虚构栈桥）','islet'))
 }
 if(!roam.active&&!storedPoint)spawn.value=!cam.overall&&hypot(cam.x-1194,cam.y-866)<26?'15':'center';
 spawnPicked=false;spawnDefault=spawn.value;
 $('beginWalk').firstElementChild.textContent=roam.active?'继续漫游':'开始漫游';
 closet.showModal();closet.querySelector('.closetBody').scrollTop=0;$('wardrobe').scrollTop=0;
 refreshLook();cancelAnimationFrame(previewActive);previewActive=requestAnimationFrame(studioTick)
}
function finishCloset(){
 if(closet.open)closet.close();
 draftLook=null;cancelAnimationFrame(previewActive);dirty=true;
 if(deferredProfile){const d=deferredProfile;deferredProfile=null;applyStoredProfile(d);if(queuedSave){queuedSave=false;savePlayer(true)}}
 if(roam.active)view.focus({preventScroll:true})
}
function prepareCloset(){
 wearChoices();renderProfileFaces();loadPlayer();
 $('avatarLaunch').onclick=$('styleWalker').onclick=openCloset;
 $('cancelLook').onclick=finishCloset;
 closet.addEventListener('input',()=>{if(closet.open){draftTouched=true;clearClosetNotice()}});
 closet.addEventListener('change',e=>{if(closet.open){draftTouched=true;clearClosetNotice();if(e.target.id==='spawn')spawnPicked=true}});
 closet.addEventListener('click',e=>{if(closet.open&&e.target.closest('button[data-kind],#sizeWorld,#sizeScreen,#shuffle')){draftTouched=true;clearClosetNotice()}});
 closet.oncancel=e=>{e.preventDefault();finishCloset()};
 closet.onclick=e=>{if(e.target===closet){
  let r=closet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)finishCloset()
 }};
 $('shuffle').onclick=()=>{
  for(let key of Object.keys(outfitOptions))draftLook[key]=floor(Math.random()*(key==='addon'?16:outfitOptions[key].length));
  studioAngle=0;refreshLook()
 };
 for(let [id,d] of [['turnL',-1],['turnR',1]])$(id).onclick=()=>{studioAngle=mod(studioAngle+d,4);studioGreeting=0;refreshLook()};
 $('tryWave').onclick=()=>{studioAngle=0;studioGreeting=performance.now()+1600;refreshLook()};
 $('avatarForm').onsubmit=submitAvatarForm
}
function mergeDraftFromDeferred(){
 if(!deferredProfile)return;
 const d=deferredProfile;deferredProfile=null;
 const base=draftBase||{},hasLook=!!(d.look&&typeof d.look==='object'),loaded=hasLook?savedAvatarLook(d):null;
 if(hasLook){
  mergeProfileFields(draftLook,base,loaded);
  // 亲手点过大小按钮就守住这一票（含“与路人等比例”的 0）；没点过才采用读档里的定格值。
  if(!submittedLockPicked&&loaded.lockPx!==null)draftLook.lockPx=loaded.lockPx;
  if($('nick').value===base.nick)$('nick').value=loaded.nick;
  baseLook={...loaded}
 }else if(baseLook===null)baseLook={...myLook};
 loadRev=revOf(d);
 mergeLoadedPoint(d)
}
function spawnSpot(value){
 if(value==='islet'||value==='saved'&&storedPoint&&onIsland(...storedPoint))switchBridge(true);
 createWalkMap();
 let spot;
 if(value==='here')spot=[roam.x,roam.y];
 else if(value==='saved')spot=closestFloor(...storedPoint,50);
 else if(value==='center')spot=closestFloor(cam.x,cam.y,72);
 else spot=siteSpot(value==='islet'?1:+value);
 return spot||siteSpot(15)
}
// 提交时的起点：用户明确选过（下拉 change，或从建筑出发）才算接管位置。
function resolveSpawnChoice(){
 const value=$('spawn').value;
 const picked=spawnPicked||value!==spawnDefault;
 // 迟到读档里已经有位置，也算“有存档位置可让”。
 const saved=storedPoint||(deferredProfile&&safePoint(deferredProfile.point));
 // 读档还没回来时也不知道有没有存档位置，同样先按“未指定起点”处理，等读档落定再定。
 // “原地换装”就是明确站在脚下，不能被存档位置挪走。
 return {value,picked,pending:value!=='here'&&!picked&&(loadState==='pending'||!!saved)}
}
function submitAvatarForm(e){
 e.preventDefault();if(!draftLook||e.isComposing)return;
 // 首次确认按面板默认值锁定身高。读档尚未完成时，分别记住预览值和用户主动选择。
 if(!draftLockPicked)draftLook.lockPx=myLook.lockPx??currentHeightPx();
 else if(myLook.lockPx===null&&draftLook.lockPx)draftLook.lockPx=currentHeightPx();
 const choice=resolveSpawnChoice();
 if(!submitBase||loadState!=='pending')submitBase={...myLook};
 submittedLockPicked=draftLockPicked||(loadState==='pending'&&submittedLockPicked);
 pendingImplicitSpot=choice.pending;
 mergeDraftFromDeferred();
 myLook=checkLook({...draftLook,nick:$('nick').value});
 const spot=spawnSpot(choice.value);
 profileChange++;
 renderProfileFaces();
 finishCloset();
 enterWalk(spot,choice.value==='here');
 savePlayer(true)
}
