// 最多保存十二个视角。缩略图仅用地图画布或近看场景，不采集昵称与界面。
const pinStore='swust.qingyi.camera.v1',pinLimit=12;
let savedPins=[],removedPin=null,temporaryPins=false;
function readPins(){
 try{
  const raw=localStorage.getItem(pinStore);
  if(!raw||raw.length>720000)return [];
  const list=JSON.parse(raw);
  if(!Array.isArray(list))return [];
  const seen=new Set(),out=[];
  for(const item of list){
   const {code,thumb}=item||{};
   if(typeof code!=='string'||code.length>211||!/^#[^#]+$/.test(code)||seen.has(code))continue;
   if(!parseStudy(code)&&!decodeView(code))continue;
   if(typeof thumb!=='string'||thumb.length>56000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(thumb))continue;
   out.push({code,thumb});seen.add(code);
   if(out.length===pinLimit)break
  }
  return out
 }catch{return []}
}
function writePins(){
 try{localStorage.setItem(pinStore,JSON.stringify(savedPins));temporaryPins=false}
 catch{temporaryPins=true}
}
function pinTitle(code){
 const scene=parseStudy(code);
 const pos=scene||decodeView(code);
 if(!pos)return ['校园','地图'];
 let spot=scene?.id,dist=Infinity;
 if(!scene&&!pos.o){
  for(let [j,[,x,y]] of sites.entries()){
   let d=(x-pos.x)**2+((y-pos.y)/.65)**2;
   if(d<dist){dist=d;spot=j}
  }
 }
 // 收藏卡标题与地点列表、出发提示共用 siteTitle，北苑上层楼号会带「（暂定）」。
 const title=scene?siteTitle(spot):pos.o?'全校鸟瞰':dist<190**2?siteTitle(spot):'校园一角';
 const s=(pos.f===2?'第一人称':pos.f?'自由视角':pos.g===2?'等高线':pos.g?'地形':'春夏秋冬'[pos.s])+' · ';
 return [title,s+(scene?(pos.h===undefined?'近看':timesOfDay[pos.h][0]+'近看'):stamp(round(pos.t*60)))]
}
function sceneThumb(source){
 const thumb=makeCanvas(224,128),g=thumb.getContext('2d',{alpha:false});
 const {width:w,height:h}=source;
 const k=max(224/w,128/h),sw=224/k,sh=128/k;
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 g.drawImage(source,(w-sw)*.5,(h-sh)*.5,sw,sh,0,0,224,128);
 return thumb.toDataURL('image/jpeg',.77)
}
function modelNotice(msg){
 clearTimeout(shareFlash);
 const el=$('linkState');el.textContent=msg;el.hidden=false;
 shareFlash=setTimeout(()=>el.hidden=true,2400)
}
function refreshStudyPin(){
 const isSaved=savedPins.some(v=>v.code===encodeStudy());
 $('pinStudy').setAttribute('aria-pressed',String(isSaved));
 const label=isSaved?'已收藏此视角':'收藏近看视角';
 $('pinStudy').title=label;$('pinStudy').setAttribute('aria-label',label);
 $('pinStudy').lastElementChild.textContent=isSaved?'已收藏':'收藏'
}
function pinScene(model){
 const notify=msg=>model?modelNotice(msg):toast(msg,2500);
 if(model?roomFrame||!room.open:(!activeLayer||orbit.ease||transit||seekingLight||activeLayer.season!==season||(orbit.active?(!orbit.ready||orbit.land.season!==season):activeLayer.mini&&!cam.overall&&!!cameraPlan(cam.x,cam.y,cam.zoom)))){
  notify('画面正在加载，请稍后收藏');return
 }
 const code=model?encodeStudy():encodeView();
 if(savedPins.some(x=>x.code===code)){notify('已收藏这个角度');return}
 if(savedPins.length===pinLimit){notify('收藏已满，请先移除一个视角');return}
 const item={code,thumb:sceneThumb(model?roomCanvas:view)};
 removedPin=null;savedPins.unshift(item);writePins();
 if(model)refreshStudyPin();else{viewField();renderPins()}
 notify(temporaryPins?'仅在本次打开期间保留':model?'已收藏，回地图后打开“收藏”查看':'已收藏当前视角')
}
function renderPins(){
 const root=$('pinGrid');root.replaceChildren();
 const count=savedPins.length;
 $('pinCount').textContent=count+' / '+pinLimit;
 $('undoPin').hidden=!removedPin;
 $('pinMessage').textContent=temporaryPins?'无法使用本机存储，收藏仅在本次打开期间有效。':
   count?'':'收藏地图或建筑近看后，在这里点缩略图就能回到原来的位置。';
 for(const [index,pin] of savedPins.entries()){
  const [label,sub]=pinTitle(pin.code);
  const row=document.createElement('div'),go=document.createElement('button'),img=new Image(),del=document.createElement('button');
  const title=document.createElement('b'),caption=document.createElement('small');
  img.alt='';img.draggable=false;img.src=pin.thumb;
  title.textContent=label;caption.textContent=sub;
  row.className='sceneCard';go.className='sceneGo';del.className='sceneDrop';
  go.title='前往'+label+' · '+sub;go.append(img,title,caption);
  go.onclick=()=>openLocalCode(pin.code);
  del.title='移除 '+label+' · '+sub;del.setAttribute('aria-label',del.title);del.innerHTML=svg('close');
  del.onclick=()=>{
   const i=savedPins.indexOf(pin);if(i<0)return;
   removedPin={pin,index:i};savedPins.splice(i,1);writePins();renderPins();
   $('undoPin').focus({preventScroll:true})
  };
  row.append(go,del);root.append(row)
 }
}
$('undoPin').onclick=()=>{
 if(!removedPin||savedPins.length>=pinLimit)return;
 savedPins.splice(removedPin.index,0,removedPin.pin);removedPin=null;writePins();renderPins()
};
$('pinStudy').onclick=()=>pinScene(true);
$('pinMap').onclick=()=>pinScene(false);
savedPins=readPins();
window.addEventListener('storage',e=>{
 if(e.key!==pinStore||temporaryPins)return;
 savedPins=readPins();removedPin=null;
 if(panel==='info')renderPins();
 if(room.open)refreshStudyPin()
});
