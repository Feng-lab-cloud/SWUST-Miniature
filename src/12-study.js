// 建筑近看使用地图上的同一批几何函数，改动局部投影角度。近看的场地只作比例参照。
const studies=[
 // 地点编号、观察方向、主体包围盒、朝观察者的一侧
 [2,'library',[-33,33,-28,43,38.4],'临湖正面'],
 [0,'eight',[-60,58,-13,28,20.7],'中央门廊'],
 [12,'lake',[-29,36,-11,11,26.7],'临湖一端'],
 [20,'lake',[-30,36.5,-11,11,26.7],'临湖一端'],
 [21,'lake',[-33,40,-11,11,26.7],'临湖一端'],
 [22,'lake',[-35,42,-11,11,26.7],'临湖一端'],
 [7,'admin',[-50,66,-41,11,35],'玻璃转角'],
 [3,'arena',[-77,66,-36,36,39.9],'草坡入口'],
 [13,'lab',[-61,59,-34,24,24.8],'蓝窗正厅'],
 [11,'stacks',[-42,42,-51,31,21.4],'林荫路入口'],
 [stairStart,'hill',[-6,92,-24,24,36.2],'林荫双阶'],
 [stairStart+1,'watersteps',[-59,66,-29,29,19.2],'东门一侧'],
 [15,'dance',[-39,39,-39,26,0],'下沉看台'],
 [23,'east6',[-50,50,-53,24,42.95],'平台一侧'],
 [24,'east7',[-50,50,-53,24,42.95],'平台一侧'],
 ...annexSites.map((_,j)=>[annexStart+j,'annex',[-15.4,18.5,-11.5,11.5,10.48],'临湖一侧的低入口'])
];
const studyPlaces=new Map(studies.map((t,k)=>[t[0],k]));
function studyProjection(type,angle,slope){
 if(directSteps(type))return stepView(type,angle,slope);
 const r=type==='east6'||type==='east7'?PI+angle*(type==='east6'?.902:-.902):type==='arena'?-PI/2+angle*.872:type==='lake'||type==='admin'||type==='annex'?PI/2-angle*1.187:type==='stacks'?PI+angle*.97:type==='eight'?angle*.39:angle*.952;
 const co=cos(r),si=sin(r);
 const p=(u,v,z=0)=>[u*co-v*si,(u*si+v*co)*slope-z];
 p.turn=r;p.slope=slope;
 // 在局部世界中旋转，而非对既有画面作二维拉伸。
 return p
}
function studyEight(p){
 const origin=eightPlan(.475,.51),r=-.706047585;
 const point=([x,y],z=0)=>{
  let u=x-origin[0],v=(y-origin[1])/.578;
  return p(u*cos(r)+v*sin(r),-u*sin(r)+v*cos(r),z)
 };
 const plan=(t,f,z=0)=>point(eightPlan(t,f),z);
 const hole=z=>[...plan(.475,.51,z),6.62,6.62*p.slope,0];
 const [x,y]=point([1085,807]);
 // 从门廊只能看到后方圆厅的一部分。
 if(p.slope<.45){
  const rim=(a,z=0,k=1)=>[x+20*k*cos(a),y+20*p.slope*k*sin(a)-z];
  c.save();
  const aperture=[plan(.394,0),plan(.554,0),plan(.554,0,18.95),plan(.394,0,18.95)];
  c.clip(path(aperture));eightHallBody(x,y,rim,17.5,p.slope);c.restore()
 }
 for(let t of eightPillars){
  const col=plan(t,.963);
  line([col,shift(col,8.22,-6.5*p.slope)],1.5,'#29413f30')
 }
 eightColonnade(plan,hole,true)
}
function studyLab(p){
 const draw=(u,a,b,idx)=>{
  const q=(k,v,z)=>p(u+k,(a+b)*.5+v,z);
  labWingBody(q,polygonAt(q,17,b-a),b-a,idx)
 };
 draw(2,-35,-6,2);draw(-52,-19,23,0);labMain(p);draw(50,-12,22,1)
}
function studyWest(p){
 const h=18.6,base=stackRoof(p);
 const order=base.map((a,k)=>[a,base[(k+1)%8],k]).filter(([a,b])=>a[0]>b[0]+.001);
 order.sort(([a,b],[l,r])=>a[1]+b[1]-l[1]-r[1]);
 for(const [a,b,k] of order){
  const n=max(1,round(hypot(a[0]-b[0],(a[1]-b[1])/p.slope)/5.04));
  stackWindows(a,b,n,k===0,k)
 }
 westLid(p,h);
 westSteps(p);westDoor(p)
}
function studyAdmin(p){
 const f=(u,v=0,z=0)=>p(u,-28+v-.0034*(u-10)**2,z);
 const slab=(z,a=-17,b=45)=>[...range(a,b,22,u=>f(u,-9,z)),...range(b,a,22,u=>f(u,9,z))];
 adminPod(p,f,slab);adminMain(p)
}
function studyModel(p,which,type){
 if(directSteps(type)){studyStaircase(p,type);return}
 switch(type){
  case 'east6':case 'east7':studyTwin(p);break;
  case 'library':yifuStacks(p);yifuBay(p,-1);yifuBay(p,1);yifuEntry(p);break;
  case 'lab':studyLab(p);break;
  case 'admin':studyAdmin(p);break;
  case 'arena':gymBank(p);gymArena(p);break;
  case 'stacks':studyWest(p);break;
  case 'eight':studyEight(p);break;
  case 'annex':drawShoreAnnex(p,which-annexStart);break;
  case 'lake':{
   const i=[12,20,21,22].indexOf(which);
   const a=lakeClassrooms[i][3]/2;
   studyLakeRear(p,a,i);lakeClassroom(p,a,lakeDepth,lakeRoofHeight,i);break
  }
 }
}
function studyBox(p,bounds,type){
 const [lo,hi,left,right,height]=bounds;
 let pts=[];
 const add=(u,v,h)=>{pts.push(p(u,v),p(u,v,h))};
 if(directSteps(type))stepSceneBounds(p,type,add);
 else if(type==='east6'||type==='east7'){
  for(let u of [-1,1])for(let v of [-1,1]){pts.push(p(u*30,v*19,42.94),p(u*50,v*16,32.46),p(u*46,24,21.57),p(u*49,-47,gateRise))}
 }
 else if(type==='arena'){
  for(let j=0;j<84;j++)pts.push(gymEdge(p,j*TAU/84));
  for(let s of [-1,1]){add(-77,34*s,0);add(56,29*s,6)}
 }else if(type==='library'){
  for(let u of [-33,33])for(let v of [-28,32])add(u,v,25.4);
  for(let i=0;i<36;i++)add(-3.08+22.9*cos(i*TAU/36),-2.16+22.9*sin(i*TAU/36),36.25);
  add(0,0,height);add(7,43,0)
 }else if(type==='lake'){
  const a=hi-8;
  for(const u of [-a-1.6,a+6.25])for(const v of [-11.92,11.92])add(u,v,height);
  for(const side of [-1,1])for(const [u,v] of lakeWingPlan(a,side))add(u,v,11.8);
  for(let j=0;j<20;j++)add(-a-5.9+6.47*cos(j*PI/10),6.47*sin(j*PI/10),20.86)
 }else if(type==='admin'){
  for(let u of [-50,50])for(let v of [-10.5,10.5])add(u,v,32.6);
  for(let v of [-26,-7]){add(66,v,4);add(59,v,9)}
  for(let u of [-17,45])add(u,-41,11.6);
  add(12,4,35)
 }else{
  for(let u of [lo,hi])for(let v of [left,right])add(u,v,height)
 }
 const x=pts.map(a=>a[0]),y=pts.map(a=>a[1]);
 return [min(...x),max(...x),min(...y),max(...y)]
}


function studyLot(p,bounds,type){
 const [lo,hi,a,b]=bounds;
 if(type==='dance'){
  // 上口顺着看台转弯，坡脚一侧收短，避免舞池后方出现穿过地平线的整块铺装。
  return range(0,TAU,92,t=>p(42.6*cos(t),(sin(t)<0?42.6:25.8)*sin(t)))
 }
 if(type==='lake')return polygonAt(p,2*(hi-8)+45,54,0,-7,0);
 return polygonAt(p,hi-lo+21,b-a+21,0,(lo+hi)/2,(a+b)/2)
}
function studyFloor(p,bounds,type,A,paving,which){
 const [lo,hi,a,b,h]=bounds;
 const winter=season===3;
 polygon(paving,winter?'#e2e4df':'#e4d8c0','#fcf5dd',min(.46,p.slope*.99));
 clip(paving,()=>{
  if(p.slope>=.084){
   for(let i=lo-9;i<hi+10;i+=4.78)line([p(i,a-12),p(i,b+12)],.115,'#8d897a59');
   for(let j=a-9;j<b+10;j+=4.78)line([p(lo-12,j),p(hi+12,j)],.13,'#fff7de99')
  }
 });
 if(type==='lake')shorePaving(p,bounds);
 const shadow=(u,v,w,d,z)=>{
  const base=polygonAt(p,w,d,0,u,v),tip=base.map(t=>shift(t,z*A.dx,z*A.dy*p.slope));
  // 阴影止于檐口外缘。表面颜色由材料决定，不将远处山形带入近看。
  c.save();c.globalAlpha=(A.night?.55:1)*(.49+clamp((p.slope-.08)*2.5)*.46);
  polygon(tip,'#32424d2b');
  for(let j=0;j<4;j++){
   const k=(j+1)%4,dx=base[k][0]-base[j][0],dy=base[k][1]-base[j][1];
   if(dx*(z*A.dy*p.slope)-dy*(z*A.dx)<0)polygon([base[j],base[k],tip[k],tip[j]],'#3d4e5b2a')
  }
  line([...base,base[0]],max(.43,p.slope*1.96),'#303f4238');c.restore()
 };
 switch(type){
  case 'hill':case 'watersteps':case 'dance':break;
  case 'east6':case 'east7':break;
  case 'library':shadow(0,0,65,55,22);break;
  case 'lab':shadow(0,0,96,18,22);shadow(50,5,17,34,22);shadow(-52,2,17,42,22);break;
  case 'admin':shadow(0,0,100,21,31);shadow(12,-27,60,21,12);break;
  case 'stacks':shadow(0,0,84,38,18.6);break;
  case 'eight':{
   const a=p(-58,21),m=p(0,9),b=p(54,22);
   line([a,m,b],2.61,'#3b43452f');break
  }
  case 'arena':shadow(-1,0,110,57,16);break;
  case 'lake':case 'annex':shoreShade(p,bounds,type,A,which);break;
  default:shadow(0,0,hi-8-lo,21.2,h)
 }
}

// 注脚中的比例参照物都在近看局部坐标中。使用全校图现有的像素树、人形和季节色。
const studyTrees=new Map();
function studyFoliage(kind,index){
 const key=(season*10+kind)*20+index;
 if(!studyTrees.has(key)){
  const bank=spriteBank;
  try{spriteBank=new Map();studyTrees.set(key,foliage(kind,index))}finally{spriteBank=bank}
 }
 return studyTrees.get(key)
}
function studyFringe(p,frame){
 const width=frame[1]-frame[0],rise=frame[3]-frame[2];
 const factor=clamp((.47-p.slope)/.266);
 if(!factor)return;
 c.save();c.imageSmoothingEnabled=false;
 for(const side of [-1,1]){
  const rim=side<0?frame[0]:frame[1];
  for(let j=0;j<8;j++){
   const w=hash(737*j+side*280+414),s=hash(161*j+145*side+233);
   const kind=[5,2,1,0,2,3,1,2][j],ind=(j+side+5)%10;
   const img=studyFoliage(kind,ind);
   const h=(j===6?1:j===7?.77:.36+s*.39)*min(16.6,max(8.2,rise*.51));
   const x=rim+side*(j>=6?(j===6?width*.082:0):width*(w*.67+.008)+j*1.14);
   const y=frame[3]-p.slope*(j<6?17+19*w:j===7?9:4)-.2;
   c.globalAlpha=factor*(j<6?.54:.92);
   oval(x+h*.12,y,h*.375,h*(.023+p.slope*.125),'#273f3252');
   c.drawImage(img,x-h*.353,y-h*.966,h*.706,h)
  }
 }
 c.restore()
}
function guestSpots(type,bounds){
 const [lo,hi,a,b]=bounds;
 // 站在入口侧的铺装上，给玻璃分格、门洞和台阶提供身高参照。
 return type==='east6'||type==='east7'?[[9,-23,gateRise],[-13,-29,gateRise],[-14.61,-27.88,gateRise]]:directSteps(type)?sceneGuests(type):type==='library'?[[14,39.8],[-19,36.9],[-17.65,37.7]]:
  type==='annex'?[[19.63,-4.4],[20.64,5.57],[21.51,6.38]]:
  type==='lake'?[[hi+3,-5],[hi+4,6.6],[hi+4.8,5.49]]:
  type==='admin'?[[63,1],[63,-22],[63.6,-23.6]]:
  type==='stacks'?[[19,-25],[-24,-29],[-25.43,-29.7]]:
  type==='arena'?[[-79,9],[-78.4,-12],[-79.1,-13.64]]:
  [[-16,b+1.5],[20,b+3],[21.36,b+2.36]];
}
function studyVisitors(p,type,bounds,photo=null){
 const coords=guestSpots(type,bounds);
 for(let j=0;j<coords.length;j++){
  const [x,y]=p(...coords[j]);
  c.save();c.translate(x,y);
  oval(.48,-.16*p.slope,.99,.088+.31*p.slope,'#15353547');
  if(photo&&j===0){drawPortrait(photo);c.restore();continue}
  const f=directSteps(type)?.526*p.factor(...coords[j]):.345;
  c.scale(f,f);
  person(0,0,{hair:'#413637',color:['#df6449','#286581','#fffcdf'][j],pack:j!==2,phase:j?.36:.72,speed:1,start:2.8+j*3.25},1.3,j===0?1:-1,true);
  c.restore()
 }
}
// 临湖正面按同一帧的建筑、窗灯和倒影位置采样，用一组确定的细水纹打散反射。
function studyLake(ctx,p,type,state,level,w,h,dpi,A){
 if(type!=='library')return;
 const amount=clamp((.24-state.angle)/.194)*clamp((.19-p.slope)/.087);
 const y=round(level*dpi)/dpi;
 if(amount<=0||y>h-1||y<1)return;
 const depth=min(h-y,y*.86);
 const {water,night,beam,rim,x}=A;
 ctx.save();ctx.globalAlpha=amount;
 const grad=ctx.createLinearGradient(0,y,0,h);
 grad.addColorStop(0,color(water,rim,night?.08:.18));
 grad.addColorStop(.44,water);grad.addColorStop(1,color(water,A.top,.46));
 rect(0,y,w,h-y,grad,ctx);
 if(depth>1){
  const dh=round(depth*dpi),mirror=studioBuffer('water',ctx.canvas.width,dh);
  mirror.translate(0,dh);mirror.scale(1,-1);
  mirror.drawImage(ctx.canvas,0,round(y*dpi)-dh,ctx.canvas.width,dh,0,0,ctx.canvas.width,dh);
  ctx.save();ctx.globalAlpha=amount*(night?.63:beam?.57:.41);
  const step=max(1,round(dpi*1.16));
  for(let j=0;j<dh;j+=step){
   const a=j/dh,dy=min(step,dh-j),shift=(sin(j*.57)*.62+sin(j*.202)*.96+hash(j)*2-1)*(1+a*4.3);
   ctx.drawImage(mirror.canvas,0,j,ctx.canvas.width,dy,shift,y+j/dpi,w,dy/dpi)
  }
  ctx.restore()
 }
 rect(0,y-3,w,4,night?'#22324c':'#6d7765',ctx);
 rect(0,y-4.7,w,1.7,night?'#788da3':'#fcf1cb',ctx);
 for(let j=0;j<min(760,w*(h-y)/275);j++){
  const ix=w*hash(j*9+55),r=hash(736*j+111);
  ctx.globalAlpha=amount*(.08+.36*hash(215*j+912))*(1-r*.67);
  ctx.fillStyle=j%5===0?water:night?'#7ac9e9':'#fffbdd';
  ctx.fillRect(ix,y+1+r*r*(h-y-1),(.003+.019*hash(117*j+312))*w,.4+1.15*r)
 }
 if(beam||night){
  ctx.globalCompositeOperation='screen';
  for(let j=0;j<67;j++){
   const r=hash(924*j+674),xx=x+(hash(903*j+44)-.5)*w*(.057+.086*r);
   ctx.globalAlpha=amount*(.17+.64*hash(918*j+26))*(night?.43:1);
   rect(xx,y+2+r*(h-y),(.005+.024*hash(j+88))*w,.88,night?'#abbfeb':'#ffe28b',ctx)
  }
 }
 ctx.restore()
}

function studyCamera(type,bounds,width,height,state){
 const p=studyProjection(type,state.angle,state.slope);
 const frame=studyBox(p,bounds,type),cosine=1/sqrt(1+state.slope**2);
 const k=min(width*.868/(frame[1]-frame[0]),height*.745/((frame[3]-frame[2])*cosine))*state.zoom;
 const tx=width*.5+state.dx-k*(frame[0]+frame[1])*.5;
 const ty=height*.5+state.dy-k*cosine*(frame[2]+frame[3])*.5;
 return {p,frame,cosine,k,tx,ty}
}
// 导出和收藏使用同一帧几何，时段独立于地图。拖动时临时减少超采样，松手重新精绘。
function drawStudyCanvas(canvas,state){
 const [i,type,bounds]=studies[state.k];
 const width=canvas.clientWidth,height=canvas.clientHeight;
 if(width<2||height<2)return;
 const moving=canvas===roomCanvas&&roomPointers.size>0;
 const dpi=min(clamp(max(window.devicePixelRatio||1,1.4),1,moving?1.25:2.5),sqrt((moving?990000:2520000)/(width*height)));
 const w=round(width*dpi),h=round(height*dpi);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const ctx=canvas.getContext('2d',{alpha:false});
 const camera=studyCamera(type,bounds,width,height,state);
 const {p,frame,cosine,k,tx,ty}=camera;
 const saved=[c,mask,glow,quality,randomSeed];
 const paving=studyLot(p,bounds,type);
 const rear=ty+k*cosine*min(...paving.map(pt=>pt[1]));
 const A=studySkyData(width,height,ty,state.slope,state.h??2,rear-height*.028);
 const ink=studioBuffer('foreground',w,h);
 ctx.save();ink.save();
 try{
  ctx.scale(dpi,dpi);c=ink;quality=4.5;seed(396+i);
  studyBackdrop(ctx,width,height,A);
  ink.scale(dpi,dpi);studyPlain(ink,width,height,A);
  studioPaving(ink,A,type,width,height,ty+k*cosine*(frame[3]-1.29),k,state.slope);
  ink.translate(tx,ty);ink.scale(k,k*cosine);
  const layer=(key,res,read=false)=>{
   const g=studioBuffer(key,ceil(width*res),ceil(height*res),read);
   const sx=g.canvas.width/width,sy=g.canvas.height/height;
   g.setTransform(sx*k,0,0,sy*k*cosine,sx*tx,sy*ty);return g
  };
  mask=!A.night&&!directSteps(type)?layer('normal',moving?.28:.56,true):null;
  glow=A.light>.01?layer('lights',min(moving?.79:1.35,dpi)):null;
  if(glow){glow.pane=0;glow.drawPane=studioWindow}
  studyFloor(p,bounds,type,A,paving,i);
  if(type==='lake'||type==='annex')shoreGarden(p,bounds,type,A);
  else if(type!=='hill'&&type!=='east6'&&type!=='east7')studyFringe(p,frame);
  if(type==='hill')p.drawGuests=()=>studyVisitors(p,type,bounds);
  studyModel(p,i,type);studyPathLight(p,type);
  if(type!=='hill')studyVisitors(p,type,bounds,canvas===roomCanvas&&portrait.on?camera:null);
  gradeStudy(ctx,ink,A,width,height,dpi);
  if(type==='lake')studyCove(ctx,p,bounds,A,{tx,ty,k,cosine,w:width,h:height,dpi,moving});
  else studyLake(ctx,p,type,state,ty+k*cosine*(frame[3]+.83+p.slope*6.94),width,height,dpi,A);
  if(directSteps(type)&&canvas===roomCanvas){stagePlayer.view={p,k,tx,ty,cosine,dpi,A};stageActor()}
 }finally{
  ctx.restore();ink.restore();[c,mask,glow,quality,randomSeed]=saved
 }
}

const room=$('modelRoom'),roomCanvas=$('roomCanvas');
const roomView={k:0,h:2,angle:0,slope:.08,zoom:1,dx:0,dy:0};
const roomPointers=new Map();
const roomAngles=[[0,.069],[.593,.30],[.68,.845]],angleNames=['roomFront','roomSide','roomAbove'];
let roomFrame=0,roomPress=null,returnPanel='',roomOrigin=null;
// 桌面与手机使用相同的时段顺序。切换只改近看的光照，保留镜头和爬阶进度。
function setStudyHour(h){
 if(!Number.isInteger(h)||!timesOfDay[h])return;
 roomView.h=h;repaintStudy()
}
for(const [i,[label,top,mid,sky]] of timesOfDay.entries()){
 const button=document.createElement('button');
 button.type='button';button.textContent=label;button.dataset.hour=i;
 const chip=document.createElement('i');chip.setAttribute('aria-hidden','true');
 chip.style.background='linear-gradient('+top+','+mid+' 65%,'+sky+')';
 button.prepend(chip);button.onclick=()=>setStudyHour(i);
 $('studioHours').append(button)
}
function syncStudyHour(h){
 for(const button of $('studioHours').children){
  const i=Number(button.dataset.hour),tip=timesOfDay[i][0]+' · '+stamp(phaseMinutes()[i]);
  const active=i===h;
  if(button.title!==tip)button.title=tip;
  if(button.getAttribute('aria-pressed')!==String(active))button.setAttribute('aria-pressed',String(active))
 }
}
$('studioShot').onclick=async()=>{
 if(!room.open||roomFrame||roomPointers.size){modelNotice('画面调整中，请稍后再拍');return}
 const [id,type]=studies[roomView.k],label=sites[id][0]+'-'+timesOfDay[roomView.h][0];
 const canvas=makeCanvas(roomCanvas.width,roomCanvas.height),g=use(canvas,false);
 g.drawImage(roomCanvas,0,0);
 if(directSteps(type))g.drawImage($('stepActor'),0,0);
 $('studioShot').disabled=true;
 try{
  await saveCampusPng(canvas,'SWUST-'+label+'.png');
  if(room.open)modelNotice('已生成近看照片')
 }catch{
  if(room.open)modelNotice('未保存照片')
 }finally{canvas.width=1;$('studioShot').disabled=false}
};

function repaintStudy(){
 if(roomFrame||!room.open)return;
 roomFrame=requestAnimationFrame(()=>{
  roomFrame=0;if(!room.open)return;
  const v=roomView;
  v.dx=clamp(v.dx,-roomCanvas.clientWidth*(v.zoom-1)*.45,roomCanvas.clientWidth*(v.zoom-1)*.45);
  v.dy=clamp(v.dy,-roomCanvas.clientHeight*(v.zoom-1)*.42,roomCanvas.clientHeight*(v.zoom-1)*.42);
  if(portrait.on)placePortrait(v);
  $('roomLess').disabled=v.zoom<=1;$('roomMore').disabled=v.zoom>=3.5;
  $('roomFit').textContent=round(v.zoom*100)+'%';
  $('roomHint').textContent=portrait.on?'拖动构图 · 点相机保存合影':v.zoom>1?'拖动查看细节 · 点击比例还原':'拖动调整角度 · 滚轮或双指缩放';
  angleNames.forEach((id,k)=>$(id).setAttribute('aria-pressed',String(v.angle===roomAngles[k][0]&&v.slope===roomAngles[k][1])));
  syncStudyHour(v.h);drawStudyCanvas(roomCanvas,v);refreshStudyPin()
 })
}
function roomPreset(n){
 roomPointers.clear();roomPress=null;
 Object.assign(roomView,{angle:roomAngles[n][0],slope:roomAngles[n][1],zoom:1,dx:0,dy:0});repaintStudy()
}
function selectStudy(k,initial=false){
 const v=roomView;
 v.k=mod(k,studies.length);
 const [i,type,box,label]=studies[v.k];
 $('linkState').hidden=$('modelUrl').hidden=true;
 resetPortrait(type);clearStage(type);$('roomTitle').textContent=directSteps(type)?'台阶近看':'建筑近看';
 $('roomSelect').value=String(v.k);
 $('roomStep').textContent=String(v.k+1).padStart(2,'0')+' / '+studies.length;
 $('roomAspect').textContent=label;
 $('roomNote').textContent=siteInfo(i)[1];
 roomCanvas.setAttribute('aria-label',sites[i][0]+'，'+label+'。拖动或按方向键观察，滚轮或双指缩放，放大后拖动平移。');
 if(initial||v.zoom>1)roomPreset(0);else repaintStudy()
}
function openStudy(i=2){
 if(closet.open||room.open||roam.active)return;
 returnPanel=panel;roomOrigin=document.activeElement;
 closeBuilding();stopTour();if(panel)toggle();hideTip();
 roomView.h=studyDay();room.showModal();
 selectStudy(studyPlaces.get(i)??0,true)
}
function closeStudy(back=true,keepLink=false){
 if(!room.open)return;
 if(!keepLink&&parseStudy(location.hash))updateFragment(encodeView());
 clearTimeout(shareFlash);$('linkState').hidden=$('modelUrl').hidden=true;
 resetPortrait();clearStage();roomPointers.clear();roomPress=null;studyTap=null;room.close();
 cancelAnimationFrame(roomFrame);roomFrame=0;flushStudio();
 if(back&&returnPanel==='tour')toggle('tour');
 if(back&&roomOrigin&&roomOrigin.isConnected&&roomOrigin.offsetWidth)roomOrigin.focus({preventScroll:true});
 else view.focus({preventScroll:true});
 returnPanel='';roomOrigin=null;dirty=true
}
function studyZoom(next,u,v){
 if(u===undefined){
  const foot=portrait.foot;
  u=foot?foot.x-foot.width*.5:0;v=foot?foot.y-foot.height*.5:0
 }
 const s=roomView,z=clamp(next,1,3.5),r=z/s.zoom;
 s.dx=u-(u-s.dx)*r;s.dy=v-(v-s.dy)*r;s.zoom=z;
 if(z===1)s.dx=s.dy=0;
 repaintStudy()
}
function studyRotate(da,dv){
 roomView.angle=clamp(roomView.angle+da,0,1);
 roomView.slope=clamp(roomView.slope+dv,.045,.946);
 repaintStudy()
}
function recordStudyTouch(){
 const pts=[...roomPointers.values()];
 if(!pts.length){roomPress=null;return}
 const [a,b=a]=pts;
 const r=roomCanvas.getBoundingClientRect();
 roomPress={...roomView,x:(a[0]+b[0])*.5,y:(a[1]+b[1])*.5,sep:hypot(b[0]-a[0],b[1]-a[1]),cx:r.x+r.width/2,cy:r.y+r.height/2,w:r.width,h:r.height}
}
for(let [k,[i]] of studies.entries())$('roomSelect').add(new Option(sites[i][0],String(k)));
$('roomSymbol').innerHTML=svg('architecture');
$('roomSelect').onchange=e=>selectStudy(+e.target.value);
$('exploreModels').onclick=()=>openStudy();
$('viewSteps').onclick=()=>openStudy(stairStart);
$('roomPrev').onclick=()=>selectStudy(roomView.k-1);
$('roomNext').onclick=()=>selectStudy(roomView.k+1);
$('roomClose').onclick=()=>closeStudy();
$('roomWalk').onclick=()=>{const i=studies[roomView.k][0];closeStudy(false);startFromBuilding(i)};
$('roomLocate').onclick=()=>{
 const i=studies[roomView.k][0];
 closeStudy(false);
 const [,x,y,z]=sites[i];focusPlace(x,y,max(z,innerWidth<600?1.85:2.48))
};
angleNames.forEach((id,k)=>$(id).onclick=()=>roomPreset(k));
$('roomMore').onclick=()=>studyZoom(roomView.zoom*1.32);
$('roomLess').onclick=()=>studyZoom(roomView.zoom/1.32);
$('roomFit').onclick=()=>studyZoom(1);
room.addEventListener('cancel',e=>{e.preventDefault();closeStudy()});
room.addEventListener('click',e=>{
 if(e.target!==room)return;
 const r=room.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeStudy()
});
room.addEventListener('keydown',e=>{
 e.stopPropagation();
 if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.target===$('roomSelect')||e.target===$('modelUrl'))return;
 const k=e.key.toLowerCase();
 if(k==='escape'){e.preventDefault();closeStudy();return}
 if(k==='g'&&!$('photoActor').hidden){e.preventDefault();if(!e.repeat)switchPortrait();return}
 if(/^[1-6]$/.test(k)){e.preventDefault();setStudyHour(Number(k)-1);return}
 const da=(k==='arrowright')-(k==='arrowleft'),dv=(k==='arrowup')-(k==='arrowdown');
 if(da||dv){e.preventDefault();studyRotate(da*.094,dv*.074);return}
 if(['=','+','-','0','home','pageup','pagedown'].includes(k)){
  e.preventDefault();
  if(k==='home'||k==='0')roomPreset(0);
  else if(k==='pageup'||k==='pagedown')selectStudy(roomView.k+(k==='pageup'?-1:1));
  else studyZoom(roomView.zoom*(k==='-'?.8:1.25))
 }
});

// 紧接双指缩放的轻触有时只有 touchend。只在同一按钮上完成短点按时
// 触发一次原生按钮动作，滑出、长按、多指与点按选择框均由浏览器自行处理。
let studyTap=null;
room.addEventListener('touchstart',e=>{
 const t=e.changedTouches[0],el=e.target.closest('button');
 studyTap=el&&!el.disabled&&e.touches.length===1?{el,id:t.identifier,x:t.clientX,y:t.clientY,time:e.timeStamp}:null
},{passive:true});
room.addEventListener('touchcancel',()=>{studyTap=null},{passive:true});
room.addEventListener('touchend',e=>{
 const t=e.changedTouches[0],s=studyTap;studyTap=null;
 if(!s||!room.open||e.touches.length||!e.cancelable||s.id!==t.identifier||e.timeStamp-s.time>670)return;
 if(hypot(t.clientX-s.x,t.clientY-s.y)>11||!s.el.contains(document.elementFromPoint(t.clientX,t.clientY)))return;
 e.preventDefault();s.el.click()
},{passive:false});

roomCanvas.onwheel=e=>{
 e.preventDefault();const r=roomCanvas.getBoundingClientRect();
 studyZoom(roomView.zoom*Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-220,220)*.00165),e.clientX-r.x-r.width*.5,e.clientY-r.y-r.height*.5)
};
roomCanvas.onpointerdown=e=>{
 if(e.button!==0||roomPointers.size>1)return;
 roomCanvas.setPointerCapture(e.pointerId);
 roomPointers.set(e.pointerId,[e.clientX,e.clientY]);recordStudyTouch()
};
roomCanvas.onpointermove=e=>{
 if(!roomPointers.has(e.pointerId)||!roomPress)return;
 roomPointers.set(e.pointerId,[e.clientX,e.clientY]);
 const p=roomPress,v=roomView;
 if(roomPointers.size===2){
  const [a,b]=[...roomPointers.values()];
  const sep=hypot(b[0]-a[0],b[1]-a[1]),z=clamp(p.zoom*sep/max(2,p.sep),1,3.5);
  v.dx=(a[0]+b[0])*.5-p.cx-(p.x-p.cx-p.dx)*z/p.zoom;
  v.dy=(a[1]+b[1])*.5-p.cy-(p.y-p.cy-p.dy)*z/p.zoom;
  v.zoom=z
 }else if(p.zoom>1){
  v.dx=p.dx+e.clientX-p.x;v.dy=p.dy+e.clientY-p.y
 }else{
  const dx=(e.clientX-p.x)/p.w*1.65;
  v.angle=clamp(p.angle+(p.angle===0?Math.abs(dx):dx),0,1);
  v.slope=clamp(p.slope+(p.y-e.clientY)/p.h*1.32,.045,.946)
 }
 repaintStudy()
};
roomCanvas.onpointerup=roomCanvas.onpointercancel=roomCanvas.onlostpointercapture=e=>{
 if(roomPointers.delete(e.pointerId)){recordStudyTouch();if(!roomPointers.size)repaintStudy()}
};
roomCanvas.ondblclick=e=>{
 const r=roomCanvas.getBoundingClientRect();
 studyZoom(roomView.zoom===1?2.05:1,e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)
};
window.addEventListener('resize',repaintStudy);
if(window.ResizeObserver)new ResizeObserver(repaintStudy).observe(roomCanvas);

