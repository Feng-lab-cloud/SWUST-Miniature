// 导览入口与桌面小地图。季节图只缩绘一次，平移、缩放时仅刷新视口框。
const miniMedia=matchMedia('(min-width:1021px) and (min-height:653px)');
const miniScreen=$('miniPlot'),mapCache=makeCanvas(miniScreen.width,miniScreen.height);
const miniCtx=use(miniScreen,false),miniCacheCtx=use(mapCache,false);
const iiWidth=miniScreen.width,iiHeight=miniScreen.height;
const iiRatio=min((iiWidth-16)/W,(iiHeight-14)/H),iiX=(iiWidth-W*iiRatio)/2,iiY=(iiHeight-H*iiRatio)/2;
let insetImage=null,lastMapXY=null,insetRoute=null;
// 记录定位对象。靠近校园边界时镜头会受到限制，不能只根据画面中心猜测楼名。
let insetFocus=-1;
function rememberInset(x,y){
 insetFocus=sites.findIndex(site=>site[1]===x&&site[2]===y)
}
function insetCaption(){
 if(roam.active){
  if(roam.goal)return roam.goalTitle?'去 '+roam.goalTitle:'前往所选位置';
  if(roam.follow&&roam.nearest>=0)return $('walkerPlace').textContent
 }
 if(!transit&&!roam.active&&cam.zoom>=1){
  if(insetFocus>=0)return siteTitle(insetFocus);
  if(cam.zoom>=1.6){
   const i=orbit.active?pickSite(view.clientWidth*.5,view.clientHeight*.5):buildingAt(cam.x,cam.y);
   if(i>=0)return siteTitle(i)
  }
 }
 return areaName(cam.x,cam.y)
}
function areaName(x,y){
 if(x>1126&&x<1296&&y>267&&y<386)return '驾校训练场';
 if(y<394&&x>974)return '北侧林地';
 if(x<786&&y>921)return '科大花园';
 if(x<776&&y>583)return '西苑';
 if(x<810&&y<570)return '西区教学区';
 if(x<935&&y<526)return '北苑';
 if(clinicContains(x,y,2))return '龙山长阶';
 if(x>1021&&x<1151&&y>653&&y<727&&fieldContains(practicePitch,x,y,4))return '中区足球场';
 if(x>=1108&&x<1222&&y>624&&y<667)return '五洲苑';
 if(x<976&&y<680)return '龙山体育场';
 if(x>=970&&x<1041&&y>=513&&y<=575)return '校医院附近';
 if(x<1018)return '西区山林';
 if(x>=1600&&x<1809&&y>869&&y<958)return '东苑';
 if(x>=1755&&y>792&&y<1119)return '东区运动区';
 if(x>1620&&y>1102)return '东门';
 if(x>=1320&&x<1370&&y>990&&y<1058)return '九洲湖畔';
 if(x<1370&&y>776&&y<1011)return '四海湖畔';
 if(x>1354&&x<1670&&y>937&&y<1062)return '九洲湖畔';
 if(y<916)return '东苑';
 if(x<1145)return '四海湖畔';
 return '东区'
}
function updateInset(){
 if(!overview||!miniMedia.matches||cam.overall||panel==='tour'||panel==='info'||document.body.classList.contains('clean'))return;
 const sx=x=>iiX+(x-leftEdge)*iiRatio,sy=y=>iiY+y*iiRatio;
 const x=round(sx(worldLeft)),y=round(sy(worldTop)),w=round(worldWidth*iiRatio),h=round(worldHeight*iiRatio);
 const a=roam.active?round(sx(roam.x)):x+round(w/2),b=roam.active?round(sy(roam.y)):y+round(h/2);
 if(insetImage!==overview){
  const g=miniCacheCtx;
  g.fillStyle=paper;g.fillRect(0,0,iiWidth,iiHeight);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.drawImage(overview.base,iiX,iiY,W*iiRatio,H*iiRatio);
  insetImage=overview;lastMapXY=null;$('inset').hidden=false
 }
 const caption=insetCaption();
 const key=[x,y,w,h,a,b,caption,orbit.active,orbit.yaw,orbit.pitch,roam.active,roam.next,roam.goal?.[0],roam.goal?.[1],roam.route.length,roam.nearest].join(',');
 if(key===lastMapXY&&insetRoute===roam.route)return;
 insetRoute=roam.route;
 lastMapXY=key;
 const g=miniCtx;g.drawImage(mapCache,0,0);
 g.fillStyle='#16302e20';g.beginPath();g.rect(0,0,iiWidth,iiHeight);mapFrame(g,x,y,iiRatio);g.fill('evenodd');
 g.beginPath();mapFrame(g,x,y,iiRatio);
 g.lineWidth=7;g.strokeStyle='#15382bc7';g.stroke();
 g.lineWidth=4;g.strokeStyle='#fffbe8';g.stroke();
 if(roam.active&&roam.goal){
  const [u,v]=[sx(roam.goal[0]),sy(roam.goal[1])];
  if(roam.route.length){
   g.beginPath();g.moveTo(a,b);
   for(let j=roam.next;j<roam.route.length;j++)g.lineTo(sx(roam.route[j][0]),sy(roam.route[j][1]));
   g.lineCap='round';g.lineJoin='round';g.strokeStyle='#163f39';g.lineWidth=8;g.stroke();
   g.strokeStyle='#ffe47e';g.lineWidth=4.5;g.stroke()
  }
  oval(u,v,8.5,8.5,'#fffdf1',0,g);oval(u,v,5.8,5.8,'#de5c32',0,g)
 }
 g.strokeStyle='#fffbe8';g.beginPath();g.arc(a,b,7,0,TAU);g.fillStyle=roam.active?'#f2a32b':'#ef6d45';g.fill();g.lineWidth=3;g.stroke();
 const label=$('miniZone');
 if(label.textContent!==caption){label.textContent=caption;label.title=caption}
}
$('miniTitle').onclick=fullView;
$('miniJump').onclick=e=>{
 if(e.detail===0){fullView();return}
 const r=miniScreen.getBoundingClientRect(),x=leftEdge+((e.clientX-r.left)*iiWidth/r.width-iiX)/iiRatio,y=((e.clientY-r.top)*iiHeight/r.height-iiY)/iiRatio;
 if(!hitCtx.isPointInPath(path(campus),x,y,'evenodd')){toast('点小地图里的校园区域定位');return}
 if(roam.active){chooseWalkTarget([x,y]);return}
 stopTour();focusPlace(x,y,max(1.1,cam.zoom))
};
function findBuilding(){
 closeBuilding();if(panel!=='tour')toggle('tour');
 $('tour').scrollTop=0;
 $('placeQuery').focus({preventScroll:true});$('placeQuery').select()
}
$('quickFind').onclick=findBuilding;
document.addEventListener('keydown',e=>{
 if(closet.open||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,textarea,select,[contenteditable]'))return;
 if(e.key==='/'){e.preventDefault();clearUi(false);findBuilding()}
});
function hideTip(){if(!$('toolTip').hidden)$('toolTip').hidden=true}
function pointTip(i,x,y){
 const tip=$('toolTip');if(i<0||innerWidth<=590||!$('buildingCard').hidden){hideTip();return}
 const title=siteTitle(i);if(tip.textContent!==title)tip.textContent=title;
 tip.style.left=(x>innerWidth-163?x-140:x+15)+'px';tip.style.top=(y<97?y+24:y-42)+'px';tip.hidden=false
}
view.addEventListener('pointerdown',hideTip);
view.addEventListener('pointerleave',hideTip);
view.addEventListener('wheel',hideTip,{passive:true});
window.addEventListener('blur',hideTip);
document.addEventListener('keydown',hideTip);
document.addEventListener('pointerdown',e=>{if(e.target!==view)hideTip()},true);

