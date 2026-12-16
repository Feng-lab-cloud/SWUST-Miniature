const closet=$('closet'),walkStorage='swust.qingyi.walk.v1';
// 旧文件在同一浏览器中升级时可以沿用造型。两版同站托管时各自独立，不写回原版。
function localProfile(){
 const saved=localStorage.getItem(walkStorage);
 const earlier=saved===null&&location.protocol==='file:'?localStorage.getItem('swust.miniature.walk.v1'):null;
 adoptProfile(JSON.parse(saved??earlier??'null'))
}
let walkStore=null,storedPoint=null,profileReady=false,saveTimer=0,studioAngle=0,studioGreeting=0,profileChange=0,previewActive=0,previewFrame=0;
function renderProfileFaces(){
 for(let el of [$('portrait'),$('walkerFace')]){
  const g=use(el);g.clearRect(0,0,el.width,el.height);g.imageSmoothingEnabled=false;
  g.drawImage(avatarTile(myLook),0,0,32,36,0,0,el.width,el.height)
 }
 $('walkerName').textContent=myLook.nick
}
function adoptProfile(data){
 if(!data||typeof data!=='object'||!data.look||profileChange||closet.open)return;
 myLook=checkLook(data.look);
 // 早期存档没有明确选择过随地图缩放，首次进入时按路人的身高定格。
 if(myLook.lockPx===0&&data.sizeMode!=='world')myLook.lockPx=null;
 if(Array.isArray(data.point)&&data.point.length===2&&data.point.every(Number.isFinite)){
  const [x,y]=data.point;
  if(retiredWestPoint(x,y))storedPoint=startingSpots[16].slice();
  else if(x>leftEdge&&x<rightEdge&&y>0&&y<H)storedPoint=data.point
 }
 renderProfileFaces()
}
async function loadPlayer(){
 try{
  if(window.claude?.use){
   const [db,user]=await Promise.all([window.claude.use('db'),window.claude.use('user')]);
   let id=await user?.id();
   if(db&&id){
    walkStore=db.doc('data/users/'+id+'/walker');
    const entry=await walkStore.get();if(entry.exists)adoptProfile(entry.data());
    return
   }
  }
  localProfile()
 }catch(e){walkStore=null;try{localProfile()}catch{}}
 finally{profileReady=true}
}
let savePending=Promise.resolve(),saveWarned=false;
function savePlayer(instant=false){
 if(!profileChange)return;
 if(roam.active)storedPoint=[short(roam.x),short(roam.y)];
 clearTimeout(saveTimer);
 const persist=()=>{
  saveTimer=0;
  let data={look:{...myLook},sizeMode:myLook.lockPx?'fixed':'world',point:storedPoint&&storedPoint.slice()};
  const warn=()=>{if(!saveWarned){saveWarned=true;toast('当前环境仅在本次打开期间保留小人',3000)}};
  if(walkStore){
   savePending=savePending.then(()=>walkStore.set(data)).catch(warn)
  }else{
   try{localStorage.setItem(walkStorage,JSON.stringify(data))}catch(e){warn()}
  }
 };
 if(instant)persist();else saveTimer=setTimeout(persist,600)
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
 $('sizeWorld').onclick=()=>{draftLook.lockPx=0;refreshLook()};
 $('sizeScreen').onclick=()=>{if(!draftLook.lockPx)draftLook.lockPx=currentHeightPx();refreshLook()};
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
 draftLook={...myLook,lockPx:myLook.lockPx??currentHeightPx()};studioAngle=0;studioGreeting=0;$('nick').value=myLook.nick;
 const spawn=$('spawn');spawn.replaceChildren();
 if(roam.active)spawn.add(new Option('原地换装','here'));
 else if(storedPoint)spawn.add(new Option(onIsland(...storedPoint)?'上次停留处（虚构栈桥）':'上次停留处','saved'));
 spawn.add(new Option('当前画面附近','center'));
 let group;
 for(const [i,[name]] of sites.entries()){
  const title=i<tourTotal?'校园地标':stairSite(i)?'校园台阶':i===practiceIndex?'中区场地':i>=annexStart?'东区附楼':name.slice(0,2)+'宿舍';
  if(group?.label!==title){group=document.createElement('optgroup');group.label=title;spawn.append(group)}
  group.append(new Option(walkLabel(i),String(i)));
  if(i===1&&!bridgeOn)group.append(new Option('四海湖心岛（虚构栈桥）','islet'))
 }
 if(!roam.active&&!storedPoint)spawn.value=!cam.overall&&hypot(cam.x-1194,cam.y-866)<26?'15':'center';
 $('beginWalk').firstElementChild.textContent=roam.active?'继续漫游':'开始漫游';
 closet.showModal();closet.querySelector('.closetBody').scrollTop=0;$('wardrobe').scrollTop=0;
 refreshLook();cancelAnimationFrame(previewActive);previewActive=requestAnimationFrame(studioTick)
}
function finishCloset(){
 if(closet.open)closet.close();
 draftLook=null;cancelAnimationFrame(previewActive);dirty=true;
 if(roam.active)view.focus({preventScroll:true})
}
function prepareCloset(){
 wearChoices();renderProfileFaces();loadPlayer();
 $('avatarLaunch').onclick=$('styleWalker').onclick=openCloset;
 $('cancelLook').onclick=finishCloset;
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
 $('avatarForm').onsubmit=e=>{
  e.preventDefault();if(!draftLook||e.isComposing)return;
  if(myLook.lockPx===null&&draftLook.lockPx)draftLook.lockPx=currentHeightPx();
  let value=$('spawn').value,spot;
  if(value==='islet'||value==='saved'&&storedPoint&&onIsland(...storedPoint))switchBridge(true);
  createWalkMap();
  if(value==='here')spot=[roam.x,roam.y];
  else if(value==='saved')spot=closestFloor(...storedPoint,50);
  else if(value==='center')spot=closestFloor(cam.x,cam.y,72);
  else spot=siteSpot(value==='islet'?1:+value);
  if(!spot)spot=siteSpot(15);
  myLook=checkLook({...draftLook,nick:$('nick').value});profileChange++;
  renderProfileFaces();finishCloset();enterWalk(spot,value==='here');savePlayer(true)
 }
}
