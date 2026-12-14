
// 阶梯近看与地图共用顶点。观看者位于坡脚一侧，正面有近大远小的透视，
// 转向俯视后平滑回到正交投影，逐级比较平台的相对位置。
function stepView(type,angle,slope){
 const isDance=type==='dance',isHill=type==='hill';
 let r=isDance?.49-angle*.97:PI/2-angle*1.11;
 const co=cos(r),si=sin(r);
 const ratio=clamp(1-angle*1.69)*clamp(1-slope/.56);
 const scaleAt=(u,v)=>{
  if(isDance)return 1;
  return 1/(1+((isHill?87:66)-u)*(isHill?.013:.008)*ratio)
 };
 const pitch=isDance?.145+slope*.86:slope;
 const p=(u,v,z=0)=>{
  const f=scaleAt(u,v),q=u*si+v*co,foot=isDance?0:isHill?87:66;
  return [(u*co-v*si)*f,((q-foot)*pitch-z)*f+foot*pitch]
 };
 p.turn=r;p.slope=pitch;p.factor=scaleAt;
 return p
}
const directSteps=t=>t==='hill'||t==='watersteps'||t==='dance';
const viewerFoliage=new Map();
let foliageSeason=-1;
function studyStaircase(p,type){
 if(type==='watersteps'){gateTerrace(p);return}
 if(type==='dance'){danceFloor(p);return}
 if(foliageSeason!==season){viewerFoliage.clear();foliageSeason=season}
 const mapTrees=spriteBank,oldSmooth=c.imageSmoothingEnabled;
 try{
  spriteBank=viewerFoliage;c.imageSmoothingEnabled=false;
  // 窄林道通往上一段山路，台阶之外的树带衬出坡体高度。
  for(let side of [-1,1]){
   for(let i=-1;i<14;i++){
    const u=i*7+1.7,v=side*(23.86+hash(i*13+51)*3.6);
    const h=(14.2+hash(i*72+194)*8.4)*p.factor(u,v);
    const [x,y]=p(u,v,hillsideLevel(u,v)),img=foliage(i%4===1?1:2,mod(i,9));
    c.drawImage(img,x-h*.37,y-h,h*.74,h)
   }
  }
  hillLanding(p,true)
 }finally{c.imageSmoothingEnabled=oldSmooth;spriteBank=mapTrees}
}
function stepSceneBounds(p,type,add){
 if(type==='dance'){
  for(let j=0;j<64;j++){
   const a=j*TAU/64;
   if(a>=danceStart&&a<=danceEnd)add(cos(a)*39,sin(a)*39,2);
   add(cos(a)*17,sin(a)*17,-danceDepth)
  }
 }else if(type==='hill'){
  for(let v of [-1,1]){
   for(let d of [-6,5,29,51,78,91])add(d,17.5*v,hillsideLevel(d,14)+14.6)
  }
 }else{
  for(let v of [-1,1]){
   for(let d of [-59,-13,0,13,65])add(d,23*v,axisLevel(d,16)+1.98);
   add(-5.3,19.8*v,gateRise+9.5)
  }
 }
}
function sceneGuests(type){
 if(type==='hill')return [[8,8],[43,9],[68,7.9]].map(([u,v])=>[u,v,hillsideLevel(u,v)]);
 if(type==='watersteps')return [[-7,-9],[28,13.9],[46.9,-9]].map(([u,v])=>[u,v,axisLevel(u,v)]);
 if(type==='dance')return [[17,4.84],[28.8,5.28],[30.25,5.39]].map(([r,a])=>[r*cos(a),r*sin(a),danceLevel(r,a)]);
}
// 单独的一个小人图层，走动期间无需反复绘制几百个踏面、投影和树冠。
const stagePlayer={type:'',place:0,playing:false,last:0,frame:0,view:null};
function stagePath(type,t){
 if(type==='hill'){
  // 从侧面看，靠镜头一侧的林带会遮住左梯。演示始终走另一侧，转动镜头时不换道。
  const u=lerp(87,-2.8,t),v=-8.13;
  return [u,v,hillsideLevel(u,v)]
 }
 if(type==='watersteps'){
  const u=lerp(65.2,-10.02,t),v=9.1;
  return [u,v,axisLevel(u,v)]
 }
 const a=danceGaps[1],r=lerp(35.96,6.65,t);
 return [cos(a)*r,sin(a)*r,danceLevel(r,a)]
}
function stageActor(){
 const s=stagePlayer;if(!s.view||!room.open)return;
 const {p,k,tx,ty,cosine,dpi,A}=s.view,cv=$('stepActor'),g=cv.getContext('2d');
 if(cv.width!==roomCanvas.width||cv.height!==roomCanvas.height){cv.width=roomCanvas.width;cv.height=roomCanvas.height}
 g.resetTransform();g.clearRect(0,0,cv.width,cv.height);
 const a=stagePath(s.type,s.place),b=stagePath(s.type,s.place+.01);
 const [x,y]=p(...a),[dx,dy]=p(...b);
 const look=abs(dx-x)>abs(dy-y)*1.55?(x<dx?1:3):y>dy?2:0;
 const stride=round(s.place*(s.type==='dance'?131:297))%8;
 const img=avatarTile(myLook,look,s.playing?stride:0,false,false,s.place===1?1:0);
 const unit=p.factor(...a)*k*dpi*.108;
 g.setTransform(unit,0,0,unit,dpi*(tx+x*k),dpi*(ty+y*k*cosine));
 g.beginPath();g.ellipse(2,0,10.3,1.32+3.9*p.slope,0,0,TAU);
 g.fillStyle='#13312b63';g.fill();
 g.imageSmoothingEnabled=unit<.86;
 g.drawImage(img,-16,-34);
 if(A?.night||A?.beam){
  g.save();g.globalCompositeOperation='source-atop';g.globalAlpha=A.night?.29:.14;
  rect(-17,-35,34,38,A.night?'#183061':'#ff8c36',g);g.restore()
 }
 g.resetTransform()
}
function stepAction(){
 const s=stagePlayer,button=$('stepPlay');
 button.setAttribute('aria-pressed',String(s.playing));
 button.textContent=s.playing?'暂停':s.place===1?'再走一次':s.place>0?'继续走':s.type==='dance'?'走下看台':'走上台阶'
}
function clearStage(type=''){
 const s=stagePlayer;
 cancelAnimationFrame(s.frame);s.frame=0;s.place=0;s.type=type;
 s.playing=false;s.view=null;s.last=0;
 $('stepActor').hidden=$('stepPlay').hidden=!directSteps(type);stepAction()
}
function stageTick(t){
 const s=stagePlayer;
 if(!room.open||!s.playing)return;
 if(s.last&&t-s.last>=1000/48){
  s.place=clamp(s.place+min(80,t-s.last)/(s.type==='dance'?5250:s.type==='watersteps'?8150:9650));
  s.last=t;
  if(s.place>=1){s.playing=false;stepAction()}
  stageActor()
 }else if(!s.last)s.last=t;
 s.frame=s.playing?requestAnimationFrame(stageTick):0
}
$('stepPlay').onclick=()=>{
 const s=stagePlayer;if(!s.view)return;
 s.playing=!s.playing;s.last=0;
 if(s.place===1)s.place=0;
 cancelAnimationFrame(s.frame);s.frame=s.playing?requestAnimationFrame(stageTick):0;
 stepAction();stageActor()
}

