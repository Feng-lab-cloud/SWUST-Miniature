// 合影占用原来一位路人的位置，在建筑的局部坐标中投影。只给当前近看生效。
// 镜头可复制，昵称、外观和合影开关不在视角码里。
const portrait={on:false,original:null,height:0,foot:null};
function portraitButton(type){
 const b=$('photoActor');
 b.hidden=!type||directSteps(type);
 b.setAttribute('aria-pressed',String(portrait.on));
 b.textContent=portrait.on?'结束合影':'小人合影';
 b.title=portrait.on?'还原合影前的镜头（G）':'用小人漫游里保存的造型合影（G）'
}
function resetPortrait(type=''){
 portrait.on=false;portrait.original=null;portrait.height=0;portrait.foot=null;
 portraitButton(type)
}
function guestFrame(v){
 const width=roomCanvas.clientWidth,height=roomCanvas.clientHeight;
 const [,type,bounds]=studies[v.k],camera=studyCamera(type,bounds,width,height,v);
 const {p,tx,ty,k,cosine}=camera;
 const [x,y]=p(...guestSpots(type,bounds)[0]);
 return {width,height,x:tx+x*k,y:ty+y*k*cosine,natural:pedestrianHeight*.345*k*cosine}
}
function switchPortrait(){
 const v=roomView,[,type]=studies[v.k];
 if(!room.open||directSteps(type)||roomPointers.size)return;
 if(portrait.on){
  Object.assign(v,portrait.original);
  resetPortrait(type)
 }else{
  const {angle,slope,zoom,dx,dy}=v;
  portrait.original={angle,slope,zoom,dx,dy};
  portrait.on=true;
  // 对准入口，留出上方的建筑和下方的地面。初次入镜与旁边路人等高。
  const full=guestFrame({...v,zoom:1,dx:0,dy:0});
  const target=clamp(full.height*.073,23,36);
  v.zoom=clamp(max(zoom,target/max(1,full.natural)),1,3.5);
  v.dx=(full.width*.5-full.x)*v.zoom;
  v.dy=(full.height*.5-full.y)*v.zoom+full.height*.19;
  portrait.height=full.natural*v.zoom;
  portraitButton(type)
 }
 repaintStudy()
}
// 缩放和拖动时允许左右重新构图，保留人物与取景框的边距。
function placePortrait(v){
 const g=guestFrame(v),h=myLook.lockPx===0?g.natural:portrait.height;
 const mx=min(g.width*.4,max(13,h*.5));
 const y0=min(g.height*.59,h+54),y1=max(y0,g.height-52);
 const x=clamp(g.x,mx,g.width-mx),y=clamp(g.y,y0,y1);
 const ox=v.dx,oy=v.dy;
 const dx=g.width*(v.zoom-1)*.45,dy=g.height*(v.zoom-1)*.42;
 v.dx=clamp(v.dx+x-g.x,-dx,dx);v.dy=clamp(v.dy+y-g.y,-dy,dy);
 portrait.foot={...g,x:g.x+v.dx-ox,y:g.y+v.dy-oy,h}
}
function drawPortrait(camera){
 const h=myLook.lockPx===0?pedestrianHeight*.345*camera.k*camera.cosine:portrait.height;
 const unit=h/(30*camera.k);
 c.scale(unit,unit/camera.cosine);
 c.imageSmoothingEnabled=h<23;
 c.drawImage(avatarTile(myLook,0,0,false,false,1),-16,-34)
}
$('photoActor').onclick=switchPortrait;
