
// 从地图平面反求建筑的两条局部轴。导航保留水平投影，画面按实际脚底标高抬升。
function localXY(x,y,X,Y,r){
 const a=cos(r),b=sin(r),dx=x-X,dy=(y-Y)/.578;
 return [dx*a+dy*b,-dx*b+dy*a]
}
const eightInner=[[1.8,15.2,4.22,1.24,13]],eightOuter=[[16.18,21.97,1.24,0,5]];
function eightStairHeight(x,y){
 // 立柱间是沿段间曲线逐级展开的踏面。局部反算保持弧形，避免把弧廊抽成直线。
 let t=clamp(.475+(x-1128)*.0035-(y-834)*.00385,.17,.79),f=1;
 for(let k=0;k<4;k++){
  const a=eightPlan(t,0),b=eightPlan(t,1),p=mixPoint(a,b,f),q=eightPlan(t+.001,f);
  const ax=q[0]-p[0],ay=q[1]-p[1],bx=b[0]-a[0],by=b[1]-a[1],det=ax*by-ay*bx;
  const dx=x-p[0],dy=y-p[1];
  if(abs(det)<1e-5)return 0;
  t+=.001*(dx*by-dy*bx)/det;f+=(dy*ax-dx*ay)/det;
  if(t<.11||t>.86||f< -1.3||f>2.48)return 0
 }
 if(f<-.22||t<.225||t>.728||f>1.374)return 0;
 const d=f*16;
 if(f>=1)return stepZ(eightOuter,d)*clamp(min(t-.225,.728-t)/.011);
 const cover=clamp(min(t-.381,.565-t)/.013)*clamp((f+.22)/.288);
 return stepZ(eightInner,d)*cover
}
function axisLevel(d,v){
 const a=abs(d),t=abs(v);
 if(a>=64||t>=31.6)return 0;
 const z=stepZ(d>=0?eastFlights:innerFlights,a);
 return z*clamp((lerp(31.6,24.7,clamp((a-13)/5))-t)/2.76)
}
function surfaceHeight(x,y){
 if(x>1100&&x<1231&&y>610&&y<671)return diningSurface(...diningUV(x,y));
 if(x>620&&x<653&&y>475&&y<492){
  const [u,v]=localXY(x,y,641,478,.739);
  if(v>=8.94&&v<15.98&&abs(u-2)<12)return stepZ(labFlights,v)*clamp((12-abs(u-2))/.83)
 }
 if(x>784&&x<916&&y>598&&y<708)return hillsideLevel(...localXY(x,y,827.5,641.5,hillAxis));
 if(x>1078&&x<1223&&y>799&&y<889){
  if(x>1150&&y>845){
   const dx=x-1186,dy=(y-866.5)/.575;
   return danceLevel(hypot(dx,dy),mod(atan2(dy,dx),TAU))
  }
  if(x<1178&&y<865)return eightStairHeight(x,y)
 }
 if(x>1558&&x<1729&&y>1080&&y<1176){
  const [d,v]=localXY(x,y,1643,1128,.749);
  return max(axisLevel(d,v),twinHeight(d,v))
 }
 if(x>1528&&x<1572&&y>1072&&y<1098){
  const [u,v]=localXY(x,y,1550,1085,.76);
  const t=max(abs(u),abs(v)),s=(14.2-t)/.91;
  return .49*clamp(floor(s)+clamp((s-floor(s))/.28),0,4)
 }
 if(x>1575&&x<1608&&y>1002&&y<1020){
  const [u,v]=localXY(x,y,1614,994,.69);
  return stepZ(libFlights,v)*clamp((8.18-abs(u))/1.53)*clamp((v-29)/2.45)
 }
 if(x>590&&x<644&&y>551&&y<588){
  const [u,v]=localXY(x,y,645.8,583,-.721);
  return stepZ(westFlights,-v)*clamp((19.78-abs(u+9))/10.88)*clamp((-v-14.9)/4.1)
 }
 if(x>1911&&x<1987&&y>1045&&y<1089){
  const [u,v]=localXY(x,y,1994,1044,-.72),a=abs(v);
  const crest=stepZ(gymFlights,-u);
  return crest*clamp((a-5.38)/1.18)*clamp((34.81-a)/5.53)*clamp((-u-46.3)/2.05)
 }
 return 0
}
function floorY(x,y){return y-surfaceHeight(x,y)}
function targetGroundY(x,screenY){
 // 一条竖向视线上可能同时有踏面与坡脚。取最靠近观察者的可通行面。
 if(x<591||x>1987||screenY<532||screenY>1172)return screenY;
 let best=screenY,err=.21;
 const lo=x>1148&&x<1224&&screenY>842?-6.72:0;
 const hi=x<916?hillTop:x>1568&&x<1720?gateRise:5.5;
 for(let h=hi;h>=lo-.08;h-=.15){
  const y=screenY+h,z=surfaceHeight(x,y);
  if(z===0||abs(z-h)>=err||!canStep(x,y))continue;
  best=y;err=abs(z-h);
  if(err<.076)return best
 }
 return best
}

