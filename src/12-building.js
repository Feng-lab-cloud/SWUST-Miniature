// 用模型的实际投影轮廓做点选。先查所在分格，再判断屋顶和外墙；移动镜头不重算多边形。
let buildingCells=null;
const siteIndex=new Map(sites.map(([name],i)=>[name,i]));
const cellID=(x,y)=>Math.floor(y/64)*128+Math.floor(x/64);
function indexBuildings(){
 if(buildingCells)return;
 ensureBlocks();
 const ellipse=(name,x,y,w,d,h,order)=>attachOutline(name,range(0,TAU,36,t=>[x+w*cos(t),y+d*sin(t)]),h,order);
 // 补入不参与地面碰撞的楼顶、校名石和架空门廊。
 attachOutline('东门',polygonAt(project(1750,1192,-.715),88,11),6.3,1200);
 attachOutline('逸夫图书馆',yifuLid(yifuLidHeight-2.8),2.8,1018);
 attachOutline('逸夫图书馆',polygonAt(project(1614,994,.69),65,4.1,0,0,29.36),18.9,1019);
 attachOutline('东区体育馆',gymEave(project(1994,1044,-.72)).map(a=>rise(a,-1.91)),1.91,1071);
 const p=project(1361,1099,.741);
 attachOutline('东5行政楼',adminShade(p,7.95),.76,1124);
 attachOutline('东5行政楼',range(0,TAU,24,t=>p(47.55+6.05*cos(t),-15.86+6.05*sin(t))),26.9,1116);
 attachOutline('西1教学楼',labPorch(project(641,478,.739),5.25),1.48,502);
 // 总称只覆盖楼间空地。具体楼号有更高的点选顺序。
 ellipse('西苑宿舍区',470,714,18,8.25,0,-3);
 ellipse('东苑宿舍区',1408,772,12,12*AXIS_Y,0,-3);
 ellipse('东八舞池',1186,866.5,36,20.6,0,-2);
 attachOutline('台阶路口',[-1,1].flatMap(s=>range(s<0?-6:87,s<0?87:-6,30,d=>hillP(d,13.26*s,hillsideLevel(d,12)))),0,-2);
 attachOutline('东门叠水台阶',[-1,1].flatMap(s=>range(s<0?-59:64,s<0?64:-59,36,d=>axisPool(d,17.6*s,axisLevel(d,17.6)))),0,-2);
 attachOutline('龙山长阶',polygonAt(clinicStair,66.4,8.16,0,33),0,-1);
 attachOutline('五洲苑',bridgePlan(),0,-1);
 attachOutline('五洲苑',polygonAt(diningPlan,11,14,0,3.3,89),0,-1);
 attachOutline('五洲苑',diningBand(-.9,.9,36,19),0,-1);
 ellipse('科技之光',1550,1085,8,5.5,27,1099);
 attachOutline('东8楼',[...range(.39,.56,17,t=>eightPlan(t,0)),...range(.56,.39,17,t=>eightPlan(t,1))],eightHeight,852);
 buildingCells=new Map();
 for(const b of buildingOutlines.slice().sort((a,b)=>b.order-a.order)){
  const i=siteIndex.get(b.name);
  if(i===undefined)continue;
  const shape=path(b.base);shape.closePath();
  const hit={...b,i,shape};
  for(let row=floor(b.top/64);row<=floor(b.bottom/64);row++){
   for(let col=floor(b.left/64);col<=floor(b.right/64);col++){
    const k=row*128+col;
    if(!buildingCells.has(k))buildingCells.set(k,[]);
    buildingCells.get(k).push(hit)
   }
  }
 }
}
function onBuilding(b,x,y){
 if(x<b.left||x>b.right||y<b.top||y>b.bottom)return false;
 if(hitCtx.isPointInPath(b.shape,x,y,'evenodd'))return true;
 if(!b.height)return false;
 if(hitCtx.isPointInPath(b.shape,x,y+b.height,'evenodd'))return true;
 // 薄墙面的顶和底可能分别命中轮廓的两侧，补查垂直投影穿过的边。
 for(let k=0,l=b.base.length-1;k<b.base.length;l=k++){
  const [a,c]=b.base[l],[u,v]=b.base[k];
  if((a>x)===(u>x))continue;
  const edge=c+(x-a)*(v-c)/(u-a);
  if(edge>=y&&edge<=y+b.height)return true
 }
 return false
}
function buildingAt(x,y,wallsOnly=false){
 indexBuildings();
 const group=buildingCells.get(cellID(x,y));
 if(group)for(const b of group)if((!wallsOnly||b.height>0)&&onBuilding(b,x,y))return b.i;
 if(!wallsOnly){
  if(x>1140&&x<1320&&y>875&&y<970&&hitCtx.isPointInPath(path(islet),x,y,'evenodd'))return 1;
  if(x>1340&&x<1660&&y>935&&y<1090&&hitCtx.isPointInPath(path(libraryLake),x,y,'evenodd'))return 19;
  if(y<430&&x>1070&&x<1350&&hitCtx.isPointInPath(path(practiceStrip),x,y,'evenodd'))return 17
 }
 return -1
}
function closeBuilding(){
 const el=$('buildingCard');if(el.hidden)return;
 el.hidden=true;$('buildingMark').hidden=true;view.classList.remove('pointing');
 if(el.contains(document.activeElement))view.focus({preventScroll:true})
}
function startFromBuilding(i){
 closeBuilding();openCloset();$('spawn').value=String(i)
}
function approachSite(i){
 closeBuilding();const [,x,y,z]=sites[i];
 const near=min(5,max(z,cam.zoom*1.45,innerWidth<600?1.58:2.35));
 if(!orbit.active||!orbit.scene){focusPlace(x,y,near);return}
 // 旋转时按楼体的三维中心构图，避免沿用原画的视角偏移。大体量楼群只做适度放大。
 const target=reelTarget(i),[cx,cy,fit]=reelFrame(target,orbit.pitch,orbit.yaw);
 const zoom=min(near,max(fit,cam.zoom)*1.12);
 travel(cx,cy,zoom);
 transit.pivot={i,target,zoom:transit.toZ};insetFocus=i
}
function inspectSite(a,b){
 const i=pickSite(a,b);
 if(i<0){closeBuilding();return}
 const [name]=sites[i],[type,note]=siteInfo(i),card=$('buildingCard'),mark=$('buildingMark');
 clearTimeout(toastTimer);$('toast').hidden=true;
 const north=name.startsWith('北苑');
 const base=north?buildings.find(b=>b.badge===name&&b.volume)?.volume:null;
 $('buildingName').textContent=siteTitle(i);$('buildingKind').textContent=type;
 $('buildingNote').textContent=note+(base?' 模型楼基海拔约 '+round(altitude(base.x,base.y))+' 米。':'');
 $('walkFrom').textContent=i===1?'从湖岸出发':'从这里出发';
 const central=new Map([[4,[338,31,3.35]],[5,[43,51,2.5]],[29,[322,28,3.51]],[practiceIndex,[40,62,3.3]],[clinicStepsIndex,[32,34,3.7]]]);
 const angle=central.get(i)??(north?[332,43,3.35]:null);
 $('showFront').hidden=!angle&&!studyPlaces.has(i);
 $('showFront').textContent=angle?'看地势':i===15||stairSite(i)?'看台阶':'看正面';
 $('showFront').onclick=()=>{
  if(!angle)return openStudy(i);
  if(orbit.software){toast('需要启用 WebGL 2 才能查看立体地形');return}
  if(freeCam.mode)closeFree();
  prepareTurn();setRelief(true);configureOrbit(angle[0],angle[1]);
  const [,x,y]=sites[i];
  travel(x,y,angle[2]*(innerHeight>innerWidth?.68:1));insetFocus=i
 };
 $('circleBuilding').onclick=()=>beginOrbitReel(i);
 $('walkFrom').onclick=()=>startFromBuilding(i);
 $('seeBuilding').onclick=()=>approachSite(i);
 mark.style.left=a+'px';mark.style.top=b+'px';mark.hidden=false;
 card.classList.toggle('high',b>innerHeight*.55);card.hidden=false
}
$('closeBuilding').onclick=closeBuilding;
document.addEventListener('pointerdown',e=>{
 if(!$('buildingCard').hidden&&!$('buildingCard').contains(e.target))closeBuilding()
},true);
window.addEventListener('resize',closeBuilding);
view.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||e.buttons)return;
 const ok=!orbit.reel&&!roam.active&&!panel&&!transit&&!cam.overall&&!tourHandle&&!firstPaint&&!document.body.classList.contains('clean');
 if(!ok){view.classList.remove('pointing');hideTip();return}
 const hit=pickSite(e.clientX,e.clientY);
 view.classList.toggle('pointing',hit>=0);pointTip(hit,e.clientX,e.clientY)
});
view.addEventListener('pointerleave',()=>view.classList.remove('pointing'));
