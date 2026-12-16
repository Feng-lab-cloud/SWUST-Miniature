// 透视镜头沿用校图的平面单位。水平转向只改变前、右向量，抬头时行走方向也保持水平。
const freeCam={
 mode:0,tilt:22,range:86,zoom:1,saved:null,anchor:null,
 touch:null,held:new Set(),face:null,returnTilt:22
};
// 第一人称按地面以上约 1.62 米取景，俯视图标的显示高度不参与计算。
const eyeHeight=1.62*zPerMetre;
function freeFocal(){
 // 竖屏保留足够的横向视野。横屏约为 62° 垂直视场。
 return min(view.height*.833,view.width*1.08)*(freeCam.mode===2?freeCam.zoom:1)
}
// 求线段与建筑实体的第一次相交。先剔除不在射线附近的包围盒，再交顶面、底面和侧面。
function campusRay(x,y,z,dx,dy,dz,limit,solids,boom=false){
 let end=limit,hit=null;
 const endX=x+dx*limit,endY=y+dy*limit;
 const left=min(x,endX),right=max(x,endX),top=min(y,endY),bottom=max(y,endY);
 const minZ=min(z,z+dz*limit),maxZ=max(z,z+dz*limit);
 for(const part of solids){
  const {base,h,lo}=part;
  if(h<minZ||lo>maxZ||boom&&h-lo<.46)continue;
  const r=part.r??90;
  if(part.x<left-r||part.x>right+r||part.y<top-r*AXIS_Y||part.y>bottom+r*AXIS_Y)continue;
  let near=0,far=end;
  if(abs(dz)>1e-8){
   const a=(lo-z)/dz,b=(h-z)/dz;
   near=max(near,min(a,b));far=min(far,max(a,b));
   if(near>=far)continue;
   if(near>.02&&hitCtx.isPointInPath(path(base),x+dx*near,y+dy*near,'evenodd')){
    end=near;hit=part;continue
   }
  }
  for(let j=0,k=base.length-1;j<base.length;k=j++){
   const [a,b]=base[k],[u,v]=base[j],ex=u-a,ey=v-b,det=dx*ey-dy*ex;
   if(abs(det)<1e-8)continue;
   const t=((a-x)*ey-(b-y)*ex)/det;
   if(t<near||t<.02||t>far||t>=end)continue;
   const s=((a-x)*dy-(b-y)*dx)/det;
   if(s<0||s>1)continue;
   end=t;hit=part
  }
 }
 return {t:end,hit}
}
function walkBoom(x,y,z,dx,dy,dz,length){
 if(!orbit.scene)return length;
 // 一次计算所有可挡住视线的主体，雨棚、柱廊、悬挑都保留自身的底标高。
 const model=solidScene();
 if(!model.walls)model.walls=model.flat.filter(f=>f.h-f.lo>=.46).map(f=>{
  if(f.r==null)f.r=max(...f.base.map(a=>orbitLen(a,[f.x,f.y])));
  return f
 });
 const wall=campusRay(x,y,z,dx,dy,dz,length,model.walls,true);
 if(wall.hit)length=max(1.2,wall.t-.75);
 // 同时检查脚底到镜头的线段，处理伸出外墙的雨棚和廊道。
 const feet=campusRay(x,y,z-1.39,dx,dy,dz+1.39/max(.25,length),length,model.walls,true);
 if(feet.hit)length=max(1.2,feet.t-.75);
 for(let t=1.4;t<length;t+=1.6){
  if(z+dz*t>(relief.on?95:32))break;
  if(floorZ(x+dx*t,y+dy*t)+.95>z+dz*t)return max(.85,t-1.2)
 }
 return length
}
function freeView(){
 const yaw=orbit.yaw*PI/180,pitch=freeCam.tilt*PI/180;
 const a=cos(yaw),b=sin(yaw),s=sin(pitch),c=cos(pitch),focal=freeFocal();
 const eye=freeCam.mode===2,walking=roam.active||freeCam.anchor;
 const [tx,ty]=roam.active?[roam.x,roam.y]:[cam.x,cam.y];
 const floor=floorZ(tx,ty),tz=floor+(walking?1.55:0);
 let cx=tx,cy=ty,z=floor+eyeHeight;
 let range=freeCam.range;
 if(!eye){
  const lift=max(0,s),arm=freeCam.tilt<0?1:c;
  const dx=b*arm,dy=a*arm*AXIS_Y,dz=max(AXIS_Z*lift,(eyeHeight-(tz-floor))/range);
  if(walking)range=walkBoom(tx,ty,tz,dx,dy,dz,range);
  cx+=dx*range;cy+=dy*range;z=max(floor+(tz-floor)*min(1,range/28)+dz*range,floorZ(cx,cy)+.68)
 }
 let bias=0;
 if(walking&&!eye){
  // 贴墙时收短镜臂，并保持人物脚底在画面下方。越过平视继续仰望时视线自然离开人物。
  const side=hypot(cx-tx,(cy-ty)/AXIS_Y),rise=(z-floor)/AXIS_Z;
  const q=s>=0?(rise*c-side*s)/max(.25,side*c+rise*s):rise/max(.25,side);
  bias=-.27+2*focal/view.height*clamp(q,-.4,1.55)
 }
 const mx=view.width*.5,my=view.height*.5*(1-bias);
 const zoom=focal/(eye?55:max(5,range));
 function depth(x,y,h=0){
  return -(b*(x-cx)+a*(y-cy)/AXIS_Y)*c-(h+landZ(x,y)-z)*s/AXIS_Z
 }
 function project(x,y,h=0){
  const dx=x-cx,dy=(y-cy)/AXIS_Y,t=b*dx+a*dy,k=(h+landZ(x,y)-z)/AXIS_Z;
  const d=-t*c-k*s;
  if(d<.25)return [-1e6,-1e6];
  return [mx+focal*(a*dx-b*dy)/d,my+focal*(t*s-k*c)/d]
 }
 function ray(x,y){
  const u=(x-mx)/focal,v=(y-my)/focal,w=v*s-c;
  return [a*u+b*w,(-b*u+a*w)*AXIS_Y,(-s-v*c)*AXIS_Z]
 }
 function ground(x,y,h=0){
  const [u,v,w]=ray(x,y),t=abs(w)>.00001?(h-z)/w:-1;
  const r=t>0?min(3200,t):3200;
  return [cx+u*r,cy+v*r]
 }
 function flat(dx,dy){return [a*dx+b*dy,(-b*dx+a*dy)*AXIS_Y]}
 return {look:true,eye,a,b,s,c,cx,cy,z,mx,my,bias,zoom,focal,tx,ty,range,depth,project,ray,ground,flat}
}
// 点击建筑按离镜头最近的表面取点。台阶、下沉舞池按实际标高求交，天空没有目的地。
function freeHit(sx,sy){
 const p=orbit.pose;
 if(!p||!orbit.ready)return null;
 const a=sx*view.width/view.clientWidth,b=sy*view.height/view.clientHeight;
 let {cx:x,cy:y,z}=p,dx,dy,dz;
 if(p.look)[dx,dy,dz]=p.ray(a,b);
 else{
  const [u,v]=p.flat((a-p.mx)/p.zoom,(b-p.my)/p.zoom+(145-z)*p.c/AXIS_Z);
  x+=u;y+=v;z=145;dx=-p.b*p.c;dy=-p.a*p.c*AXIS_Y;dz=-p.s*AXIS_Z
 }
 const {t,hit}=campusRay(x,y,z,dx,dy,dz,3000,solidScene().flat);
 let at=Infinity;
 if(dz<-.00001||z<(relief.on?91:22)){
  // 粗采样确定最前方交点区间，然后二分到路网格内。
  const gap=d=>z+dz*d-floorZ(x+dx*d,y+dy*d);
  for(let d=.26;d<t+.95;d+=.95){
   if(dz>=0&&z+d*dz>91)break;
   if(gap(d)>0)continue;
   let l=max(.25,d-.95),r=d;
   for(let j=0;j<11;j++){const m=(l+r)*.5;if(gap(m)>0)l=m;else r=m}
   at=r;break
  }
 }
 if(hit&&t<at-.26)return {id:hit.id,x:x+dx*t,y:y+dy*t,h:z+dz*t,wall:!stairSite(hit.id)};
 if(!Number.isFinite(at)||at<.25)return null;
 const u=x+dx*at,v=y+dy*at;
 if(!hitCtx.isPointInPath(path(campus),u,v,'evenodd'))return null;
 // 射线已命中真实地面。台阶用水平投影判定，不能再次按插画里的竖向偏移量拾取。
 return {id:groundSite(u,v),x:u,y:v,h:surfaceHeight(u,v),wall:false}
}
function groundSite(x,y){
 if(clinicContains(x,y,.3))return clinicStepsIndex;
 if(x>1100&&x<1228&&y>615&&y<669&&onDiningDeck(...diningUV(x,y)))return 4;
 if(x>784&&x<916&&y>598&&y<708){
  const [d,v]=localXY(x,y,827.5,641.5,hillAxis);
  if(d>=-9&&d<=82.33&&abs(v)<=13.26)return stairStart
 }
 if(x>1558&&x<1729&&y>1080&&y<1176){
  const [d,v]=localXY(x,y,1643,1128,.749);
  if(abs(d)<=13&&abs(v)<=28.25||d>=-59&&d<=64&&abs(v)<=17.88)return stairStart+1
 }
 // 楼面和墙体已由前面的三维求交判定，只查广场、水域及楼间区域。
 for(const b of buildingCells.get(cellID(x,y))||[])if(!b.height&&!stairSite(b.i)&&onBuilding(b,x,y))return b.i;
 if(hitCtx.isPointInPath(path(libraryLake),x,y,'evenodd'))return 19;
 if(hitCtx.isPointInPath(path(islet),x,y,'evenodd'))return 1;
 if(hitCtx.isPointInPath(path(practiceStrip),x,y,'evenodd'))return 17;
 return -1
}
