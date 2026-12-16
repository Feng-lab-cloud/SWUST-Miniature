// 参考校方航拍。半圆平台接宿舍街，两侧弧楼的内缘留出天井。
// 中间露台的铺地、树池和外阶在俯视、漫游、碰撞中共用这些尺寸。
const deckBeds=[40.5,47.5,54.5,61.5,68.5];
const plazaTrees=[-1,1].flatMap(s=>range(.205,.764,4,a=>a*s));
const diningRoof=8.28;
function roofLights(side,fn){
 fn(side*.183,side*.666,69.8,74.28,17);
 if(side<0)fn(-.284,-.631,54.9,59,10)
}
function clinicPath(){
 const base=polygonAt(clinicStair,69,9.14,0,33);
 occupied.push(base);
 ground(1025,590,46,34,()=>{
  const p=clinicStair;
  const [tint,edge,shade]=stepPalette('ochre');
  polygon(base,shade);
  eachTread(clinicRuns,0,66,(a,b,h,tread)=>{
   polygon(polygonAt(p,b-a+.035,7.4,0,(a+b)*.5),tread?tint:'#e2dacc');
   if(tread&&quality>1.3)line([p(b,-3.72),p(b,3.72)],.093,shade)
  });
  for(const k of [-1,1]){
   const a=p(0,3.87*k),b=p(66,3.87*k);
   line([a,b],.87,edge);line([a,b],.38,'#f0f0e8');
   for(let m=0;m<=66;m+=3)oval(...p(m,3.86*k),.31,.24,'#767f76')
  }
  line([p(66,0),p(73,0)],4.3,tint)
 })
}
function diningPlaza(){
 const p=diningPlan,a=diningArc,z=diningZ;
 const court=diningBand(-.91,.91,36,18.87,z,22);
 polygon(diningBand(-.91,.91,36.25,18.5,0,22),'#716759');
 polygon(court,'#e8e6db','#968f84',.61);
 for(let r of [22.2,31,35.2])line(range(-.90,.90,28,t=>a(t,r,z)),.28,'#b1aa98');
 for(let t of plazaTrees){
  line([a(t,20,z),a(t,36,z)],.18,'#b5ad9c');
  oval(...a(t,26.5,z),1.96,1.18,'#9e9e89');
  oval(...a(t,26.5,z+.68),1.91,1.12,'#fffeec');
  oval(...a(t,26.5,z+.86),1.27,.74,'#749150')
 }
 polygon(bridgePlan(32,82,z),'#eeebe7','#918983',.37);
 for(let v=36;v<=82;v+=7)line([p(-bridgeHalfWidth(v),v,z),p(bridgeHalfWidth(v),v,z)],.32,'#9ca4a6');
 for(let u of [-.67,.63])line([p(bridgeHalfWidth(34)*u,34,z),p(bridgeHalfWidth(82)*u,82,z)],.24,'#969598');
 for(const v of deckBeds){
  roofBox(p,-2.25,v,z,2.2,2.3,.72,['#817768','#6d726d','#faf3d9']);
  roofBox(p,-2.25,v,z+.75,1.9,2.1,.6,['#566331','#4d6b36','#88a852'])
 }
 eachTread(diningRuns,82,96,(a,b,h,tread)=>{
  const y=(h-diningLow)*zPerMetre;
  polygon(polygonAt(p,11,b-a,0,3.3,(a+b)*.5).map(q=>rise(q,y)),tread?'#e9d9c2':'#f6eddb','#8f836e',.19)
 });
 for(const u of [-2.2,3.3,8.8]){
  const points=range(82,95,49,v=>p(u,v,diningSurface(3.3,v)+.89));
  line(points,.44,'#737b79');line(points,.16,'#f9f8e8')
 }
 for(const i of [-1,1])for(let k=0;k<3;k++){
  line([p(bridgeHalfWidth(33)*i,33,z+.24*k),p(bridgeHalfWidth(75)*i,75,z+.24*k)],.16,'#73685c')
 }
}
function diningWing(side){
 const a=diningArc,h=diningRoof,o=wingOutside;
 const band=(r,s,z)=>diningBand(wingStart*side,wingEnd*side,r,s,z,18);
 const front=[...range(wingStart,wingEnd,22,t=>a(t*side,o)),...range(wingEnd,wingStart,22,t=>a(t*side,o,h))];
 polygon(front,'#e4cb9d');occlude(front);
 for(let t of [wingStart,wingEnd]){
  const i=side*t;
  const q=[a(i,wingInside),a(i,o),a(i,o,h),a(i,wingInside,h)];
  polygon(q,'#d1bd96');occlude(q);
  for(let r=49;r<79;r+=3.75)for(let z of [1,5])
   polygon([a(i,r,z),a(i,r+2.67,z),a(i,r+2.67,z+2.58),a(i,r,z+2.58)],'#66777c')
 }
 for(let k=0;k<14;k++){
  const t=lerp(wingStart,wingEnd,k/14)*side,b=t+.034*side;
  for(const z of [.36,4.63]){
   const q=[a(t,o,z),a(b,o,z),a(b,o,z+2.81),a(t,o,z+2.81)];
   polygon(q,k%3?'#536d73':'#81999e','#efe7c9',.18);
   line([a((t+b)*.5,o,z),a((t+b)*.5,o,z+2.8)],.22,'#e8e1c5');
   if(glow&&(k+z)%3<1.35)polygon(q,'#ffe496',null,0,glow)
  }
 }
 polygon(band(o+.39,o-1,diningZ),'#fff1c2');
 const roof=band(o+.51,wingInside-.35,h);
 polygon(roof,'#aca7a2','#ece1c9',.76);occlude(roof);
 polygon(roof,pattern(noiseCanvas,.19));
 for(let i=1;i<14;i++){
  const t=lerp(wingStart,wingEnd,i/14)*side;
  line([a(t,wingInside,h),a(t,o,h)],.136,'#827b7373')
 }
 roofLights(side,(start,end,r,s,n)=>{
  polygon(diningBand(start,end,r,s,h+.96,n),'#557282','#e1e8df',.33);
  polygon(diningBand(start,end,r,(r+s)*.5,h+1,n),'#93b9c4');
  for(const t of range(start,end,n,t=>t))line([a(t,r,h+1.08),a(t,s,h+1.08)],.27,'#e8e9dd')
 });
 if(side>0)roofBox(diningPlan,20.6,51,h,6,4.4,1.7);
 if(quality>1.27&&side<0){
  c.save();c.translate(...a(-.33,81,h-1.15));c.rotate(.165);
  c.fillStyle='#b94a29';c.textAlign='center';c.font='bold 2.54px Microsoft YaHei,sans-serif';c.fillText('五 洲 苑',0,0);c.restore()
 }
}
function wuzhouCourt(){
 clinicPath();
 const first=buildings.length,p=diningPlan;
 const square=[p(-64,46),p(-42,27),p(41,27),p(64,46),p(58,70),p(23,102),p(-28,92),p(-60,73)];
 occupied.push(square,diningBand(-1,1,37,14),bridgePlan());
 ground(1165,646,85,49,()=>{
  polygon(square,season===3?'#eae6db':'#d7cbb7','#c6b599',.77);
  polygon(square,pattern(noiseCanvas,.31));
  for(let s of [-1,1])line([diningArc(s*.88,33),diningArc(s*.64,47)],3,'#d7cdbe');
  polygon(diningBand(-.87,.87,46,35),'#8eaa59');
  polygon(bridgePlan(30,82),'#b4a38b')
 });
 item(1165,631,53,40,diningPlaza,648);
 for(let side of [-1,1]){
  const base=diningBand(side*wingStart,side*wingEnd,wingOutside,wingInside,0,18);
  item(1165+side*30,641,45,35,()=>diningWing(side),655,base,()=>shadeGround(base,diningRoof)).actualHeight=diningRoof
 }
 item(1179,650,11,21,()=>{
  const p=diningPlan;
  roofBox(p,11.9,76,0,4.82,13,11.42,['#b7b2ac','#7a7e80','#e1dfd6']);
  for(let h of [.72,4.2,7.75])polygon(polygonAt((u,z)=>p(u,82.5,z),3.91,2.66,0,11.9,h+1.3),'#627887');
  for(let i=0;i<7;i++)roofBox(p,-8.43+i*2.67,76,diningZ+.09,2.14,2.7,.38,['#527283','#3c5062','#86acbc'])
 },657);
 markBuildings(first,'五洲苑',diningRoof);commonFooting(first)
}
