
// 可直接发给同学的镜头链接。只写视角和季节，不带昵称、角色外观、行走记录或本地路径。
const campusLink='https://swust-walk.gabledhill32.chatgpt.site/';
const stepPages={steps:stairStart,cascade:stairStart+1,dance:15,east6:23,east7:24};
const modelName=i=>Object.keys(stepPages).find(k=>stepPages[k]===i)||'look-'+i;
function encodeStudy(v=roomView){
 const id=studies[v.k][0],base='#'+modelName(id);
 let opts=[];
 if(v.angle!==0||v.slope!==roomAngles[0][1])opts.push('a='+short(v.angle),'p='+short(v.slope));
 if(v.zoom!==1){
  opts.push('z='+short(v.zoom));
  if(v.dx)opts.push('x='+short(v.dx/max(1,roomCanvas.clientWidth)));
  if(v.dy)opts.push('y='+short(v.dy/max(1,roomCanvas.clientHeight)))
 }
 if(season!==0)opts.push('s='+season);
 return [base,...opts].join('&')
}
function parseStudy(hash){
 if(!hash||hash.length>155||hash[0]!=='#')return;
 const [key,...args]=hash.slice(1).split('&');
 const id=Object.prototype.hasOwnProperty.call(stepPages,key)?stepPages[key]:/^look-\d{1,3}$/.test(key)?Number(key.slice(5)):-1;
 if(!studyPlaces.has(id))return;
 let state={a:0,p:roomAngles[0][1],z:1,x:0,y:0,s:0},seen=new Set();
 const limits={a:[0,1],p:[.045,.946],z:[1,3.5],x:[-1.13,1.13],y:[-1.06,1.06],s:[0,3]};
 for(let v of args){
  if(!/^[apzxys]=-?\d(?:\.\d{1,5})?$/.test(v))return;
  const name=v[0],num=Number(v.slice(2));
  const [a,b]=limits[name];
  if(seen.has(name)||num<a||num>b||name==='s'&&!Number.isInteger(num))return;
  seen.add(name);state[name]=num
 }
 return {id,...state}
}
let pendingScene=0;
function showLinkedScene(hash,initial){
 const scene=parseStudy(hash),request=++pendingScene;
 if(!scene){
  if(room.open)closeStudy(false);
  if(hash)receiveView(hash,initial);
  return
 }
 const {id,a,p,z,x,y,s}=scene;
 if(roam.active)leaveWalk(true);
 if(closet.open)closet.close();
 if(room.open)closeStudy(false,true);
 const [,cx,cy,cz]=sites[id];
 receiveView('#'+[cx,cy,cz].join(',')+'&s='+s+'&t=16.4&w=0&l=0&o=0',initial);
 const enter=()=>{
  if(request!==pendingScene||hash!==location.hash||roam.active||closet.open||panel||room.open)return;
  if(!activeLayer||firstPaint||transit||activeLayer.season!==season||!canDraw(activeLayer)||activeLayer.mini){
   requestAnimationFrame(enter);return
  }
  clearTimeout(toastTimer);$('toast').hidden=true;
  openStudy(id);
  Object.assign(roomView,{angle:a,slope:p,zoom:z,dx:x*roomCanvas.clientWidth,dy:y*roomCanvas.clientHeight});
  repaintStudy()
 };
 requestAnimationFrame(enter)
}
function copyLinkValue(input){
 input.focus({preventScroll:true});input.select();input.setSelectionRange(0,input.value.length)
}
let shareFlash=0;
async function copyCampusLink(model){
 const hash=model?encodeStudy():encodeView(),url=campusLink+hash;
 const button=$(model?'copyModel':'copyMap'),field=$(model?'modelUrl':'sceneCode');
 let done=false;
 try{await navigator.clipboard.writeText(url);done=true}catch{
  field.hidden=false;field.value=url;copyLinkValue(field);
  try{done=document.execCommand('copy')}catch{}
  if(done){
   if(model)field.hidden=true;else viewField();
   button.focus({preventScroll:true})
  }
 }
 if(model){
  if(!room.open)return;
  const msg=$('linkState');
  msg.hidden=false;msg.textContent=done?'已复制近看链接':'请长按或选中下方链接复制';
  clearTimeout(shareFlash);shareFlash=setTimeout(()=>msg.hidden=true,2600)
 }else toast(done?'已复制地图链接，朋友打开就能看到这个视角':'已选中地图链接，可直接复制',2600)
}
$('copyModel').onclick=()=>copyCampusLink(true);
$('copyMap').onclick=()=>copyCampusLink(false);
$('modelUrl').onfocus=e=>copyLinkValue(e.target);
$('modelUrl').onblur=e=>{e.target.hidden=true};
window.addEventListener('hashchange',()=>showLinkedScene(location.hash,false));

