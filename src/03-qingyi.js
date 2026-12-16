// 按青义校界图估算，模型底面每单位约一米。先还原原画的纵轴压缩再量距。
// 绘图、导航、航拍和近景都从同一组平面坐标及标高生成。
// 校界反投影约 249.5 万平方单位，按参考图经纬度估算的 249 万平方米折算线性比例。
const AXIS_Y=.578,AXIS_Z=Math.sqrt(1-AXIS_Y**2),metresPerUnit=.999;
const planMetres=m=>m/metresPerUnit,zPerMetre=AXIS_Z/metresPerUnit;
function groundDistance(dx,dy){return hypot(dx,dy/AXIS_Y)*metresPerUnit}
function pitchPlan(x,y,r,lanes,elevation){
 const radius=36.5,straight=84.39,half=radius+lanes*1.22;
 const w=planMetres(lanes?half+straight/2:44.5),d=planMetres(lanes?half:36);
 const p=project(x,y,r);
 return {x,y,r,w,d,lanes,elevation,p,local:(u,v)=>localXY(u,v,x,y,r)}
}
const trackWest=pitchPlan(866,576,-.78,6,528),trackEast=pitchPlan(1914,1006,-.72,8,470);
const practicePitch=pitchPlan(1085,691,-.94,0,490.5);
const sportsFields=[trackWest,trackEast,practicePitch];
// 七食堂正面朝小场。局部 v 从宿舍一侧朝露台前缘递增，u 沿两翼展开。
const diningPlan=project(1165,611.2,-.024);
const diningUV=(x,y)=>localXY(x,y,1165,611.2,-.024);
const diningLow=490.5,diningHigh=495.6;
const diningArc=(angle,r,z=0)=>diningPlan(r*sin(angle),r*cos(angle),z);
function diningBand(a,b,r,s,z=0,n=12){
 return [...range(a,b,n,t=>diningArc(t,r,z)),...range(b,a,n,t=>diningArc(t,s,z))]
}
const wingStart=.155,wingEnd=.687,wingInside=49.4,wingOutside=77.6;
const bridgeHalfWidth=v=>5.1+.095*(v-29);
const bridgePlan=(lo=29,hi=82,z=0)=>[diningPlan(-bridgeHalfWidth(lo),lo,z),diningPlan(bridgeHalfWidth(lo),lo,z),diningPlan(bridgeHalfWidth(hi),hi,z),diningPlan(-bridgeHalfWidth(hi),hi,z)];
function onDiningDeck(u,v){
 const r=hypot(u,v);
 return (r<=36&&r>=19&&v>abs(u)*.79)||(v>=26&&v<=82.02&&abs(u)<=bridgeHalfWidth(v))||(v>=82&&v<=96.01&&abs(u-3.3)<5.5)
}
// 全景中校医院旁的直阶，和通往二食堂、中央有绿篱的双阶是两条独立通道。
const clinicAxis=1.018,clinicStair=project(1008,574,clinicAxis);
const clinicUV=(x,y)=>localXY(x,y,1008,574,clinicAxis);
const clinicHigh=524.4,clinicLow=495.6,clinicLength=66;
const slopeBlend=t=>{t=clamp(t);return t*t*(3-2*t)};
function stairProfile(start,finish,top,bottom,flights,steps,landing){
 const span=(finish-start-(flights-1)*landing)/flights;
 const result=[];
 for(let k=0;k<flights;k++){
  const a=start+k*(span+landing);
  result.push([a,a+span,lerp(top,bottom,k/flights),lerp(top,bottom,(k+1)/flights),steps]);
 }
 return result
}
const clinicRuns=stairProfile(2,64,clinicHigh,clinicLow,10,17,1.66);
const diningRuns=stairProfile(82,95,diningHigh,diningLow,3,10,1.55);
function terraceElevation(list,u,stepped=true){
 for(const [a,b,hi,lo,n] of list){
  if(u<=a)return hi;
  if(u<b){
   const k=(u-a)/(b-a);
   return lerp(hi,lo,stepped?floor(k*n)/n:k)
  }
 }
 return list[list.length-1][3]
}
function eachTread(runs,lo,hi,fn){
 let prev=lo;
 for(const [a,b,top,bottom,n] of runs){
  if(a>prev)fn(prev,a,top,false);
  for(let j=0;j<n;j++)fn(lerp(a,b,j/n),lerp(a,b,(j+1)/n),lerp(top,bottom,j/n),true);
  prev=b
 }
 if(prev<hi)fn(prev,hi,runs[runs.length-1][3],false)
}
const diningZ=(diningHigh-diningLow)*zPerMetre;
function diningSurface(u,v){
 const r=hypot(u,v);
 if(v>=82&&v<=96.01&&abs(u-3.3)<=5.52)return (stepZ(diningRuns,v)-diningLow)*zPerMetre;
 if(v>=26&&v<82&&abs(u)<=bridgeHalfWidth(v))return diningZ;
 if(v>abs(u)*.79&&r>10&&r<=36.03)return diningZ*slopeBlend((r-10)/9);
 return 0
}
function clinicContains(x,y,extra=0){
 if(x<985||x>1067||y<561||y>624)return false;
 const [u,v]=clinicUV(x,y);return u>=-extra&&u<=clinicLength+extra&&abs(v)<=3.72+extra
}
function fieldContains(field,x,y,pad=0){
 const [u,v]=field.local(x,y);
 return field.lanes?hypot(max(0,abs(u)-field.w+field.d),v)<=field.d+pad:
  abs(u)<=field.w+pad&&abs(v)<=field.d+pad
}
