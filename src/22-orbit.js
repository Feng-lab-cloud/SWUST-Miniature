// 屏幕、校图平面和建筑高度之间的可逆投影。平面坐标与原始寻路网格不变。
const orbit={ease:null,settled:false,active:false,yaw:0,pitch:35.31,scene:null,land:null,gpu:null,software:false,
 pose:null,drag:null,twist:null,hot:0,opened:false,ready:false,imageKey:'',lastFrame:0,ink:null,scale:1};
function mapHeading(degrees){
 const a=mod(degrees,360);return a<.00001||a>359.99999?0:a
}
function orbitView(){
 const ang=orbit.yaw*PI/180,tilt=orbit.pitch*PI/180;
 const a=cos(ang),b=sin(ang),s=sin(tilt),c=cos(tilt);
 let cx=cam.x,cy=cam.y,z=0,bias=0;
 if(roam.active&&roam.follow&&!cam.overall){
  z=surfaceHeight(roam.x,roam.y)+3.4;
  cy+=z
 }else if(cam.overall){
  const fits=orbitFit(a,b,s,c);
  cx=fits.x;cy=fits.y;bias=fits.bias
 }
 const mx=view.width*.5,my=view.height*.5*(1-bias),zoom=scale;
 function project(x,y,h=0){
  const dx=x-cx,dy=(y-cy)/AXIS_Y;
  return [mx+(a*dx-b*dy)*zoom,my+((b*dx+a*dy)*s-(h-z)*c/AXIS_Z)*zoom]
 }
 function flat(dx,dy){
  return [a*dx+b*dy/s,(-b*dx+a*dy/s)*AXIS_Y]
 }
 function ground(x,y,h=0){
  const [dx,dy]=flat((x-mx)/zoom,(y-my)/zoom+(h-z)*c/AXIS_Z);
  return [cx+dx,cy+dy]
 }
 function depth(x,y,h=0){return (b*(x-cx)+a*(y-cy)/AXIS_Y)*c+(h-z)*s/AXIS_Z}
 return {a,b,s,c,cx,cy,z,mx,my,bias,zoom,project,ground,flat,depth}
}
let borderSamples=null;
function orbitFit(a,b,s,c){
 if(!borderSamples){
  const d=curve(campus);borderSamples=range(0,d.len,312,t=>d.at(t))
 }
 let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
 for(const [u,v] of borderSamples){
  const x=u*a-v/AXIS_Y*b,y=(u*b+v/AXIS_Y*a)*s;
  left=min(left,x);right=max(right,x);top=min(top,y);bottom=max(bottom,y)
 }
 top-=28*c;
 const x=(left+right)*.5,y=(top+bottom)*.5/s;
 const tall=innerHeight>innerWidth;
 const pad=innerHeight<475?78:tall?215:138;
 const factor=min(view.width*max(.60,1-112/max(400,innerWidth))/(right-left),view.height*max(.43,1-pad/innerHeight)/(bottom-top));
 return {x:x*a+y*b,y:(y*a-x*b)*AXIS_Y,bias:tall?.125:0,factor}
}
function minMapZoom(){
 if(!orbit.active)return fitScale/baseScale;
 return min(fitScale/baseScale,orbitScale())
}
function orbitScale(){
 const t=orbit.yaw*PI/180,u=orbit.pitch*PI/180;
 return orbitFit(cos(t),sin(t),sin(u),cos(u)).factor/baseScale
}
function orbitBounds(){
 if(cam.overall)cam.zoom=orbitScale();
 else{
  cam.x=clamp(cam.x,leftEdge,rightEdge);cam.y=clamp(cam.y,45,H-33)
 }
 scale=baseScale*cam.zoom;
 worldWidth=view.width/scale;worldHeight=view.height/scale;
 orbit.pose=orbitView();
 worldLeft=orbit.pose.cx-worldWidth*.5;
 worldTop=orbit.pose.cy-worldHeight*.5
}
function mapPoint(x,y,z=0){
 if(orbit.active&&orbit.pose)return orbit.pose.project(x,y,z);
 return [(x-worldLeft)*scale,(y-z-worldTop)*scale]
}
function orbitPoint(x,y,z=0){
 const p=orbit.pose||orbitView();
 return p.ground(x*view.width/view.clientWidth,y*view.height/view.clientHeight,z)
}
function panDelta(u,v){
 return orbit.active?(orbit.pose||orbitView()).flat(u,v):[u,v]
}
function mapFrame(g,x,y,r){
 if(!orbit.active){g.rect(x,y,worldWidth*r,worldHeight*r);return}
 const pose=orbit.pose||orbitView();
 for(const [i,[u,v]] of [[0,0],[view.width,0],[view.width,view.height],[0,view.height]].entries()){
  const [a,b]=pose.ground(u,v);
  g[i?'lineTo':'moveTo'](x+(a-worldLeft)*r,y+(b-worldTop)*r)
 }
 g.closePath()
}
// 楼群和阶梯的标记落在可见空地上。前排实体仍按自身的轮廓响应点击。
function openOrbitSpot(i,choices){
 const p=orbit.pose;
 for(const [x,y,z=0] of choices){
  const [a,b]=p.project(x,y,z);
  if(a<0||a>view.width||b<0||b>view.height)continue;
  if(onOrbitBuilding(a*view.clientWidth/view.width,b*view.clientHeight/view.height)===i)return [a,b]
 }
 return p.project(...choices[0])
}
function orbitSpot(i,u,v){
 if(!orbit.active)return mapPoint(u,v);
 if(i===8)return openOrbitSpot(i,[[1408,772],[1404,770],[1400,768],[1384,764]]);
 if(i===16)return openOrbitSpot(i,[[470,714],[470,712],[472,714],[468,712]]);
 if(i===stairStart+1)return openOrbitSpot(i,[0,13,-13,20,-20].map(v=>[...axisPool(0,v),gateRise+.02]));
 if(i===0)return mapPoint(...eightPlan(.475,.53),19.55);
 if(i===15)return mapPoint(1186,866.5,-6.42);
 const pin=orbit.scene?.pins.get(i);
 if(!pin||[6,19,25].includes(i))return mapPoint(u,v);
 return mapPoint(pin.x,pin.y,pin.h+1.8)
}
function onOrbitBuilding(sx,sy,wallsOnly=false){
 if(!orbit.ready||!orbit.pose)return -1;
 const p=orbit.pose,px=sx*view.width/view.clientWidth,py=sy*view.height/view.clientHeight;
 let best=-Infinity,id=-1;
 const floor=p.ground(px,py);
 const limit=65*p.c/(AXIS_Z*p.s);
 for(const part of orbit.scene.picks){
  const {x,y,r,base,h,lo}=part;
  if(wallsOnly&&(part.id===15||stairSite(part.id)))continue;
  if(part.id<0||abs(floor[0]-x)>r+limit||abs(floor[1]-y)>(r+limit)*AXIS_Y)continue;
  const a=p.ground(px,py,lo),b=p.ground(px,py,h);
  let t=-1;
  if(hitCtx.isPointInPath(path(base),b[0],b[1],'evenodd'))t=1;
  else{
   const rx=b[0]-a[0],ry=b[1]-a[1];
   for(let j=0,k=base.length-1;j<base.length;k=j++){
    const f=base[k],g=base[j],dx=g[0]-f[0],dy=g[1]-f[1],det=rx*dy-ry*dx;
    if(abs(det)<.000001)continue;
    const u=((f[0]-a[0])*dy-(f[1]-a[1])*dx)/det;
    const v=((f[0]-a[0])*ry-(f[1]-a[1])*rx)/det;
    if(u>=0&&u<=1&&v>=0&&v<=1)t=max(t,u)
   }
  }
  if(t>=0&&lerp(lo,h,t)>best){best=lerp(lo,h,t);id=part.id}
 }
 if(id>=0||wallsOnly)return id;
 // 水域、操场和广场没有竖直外墙。
 const [x,y]=floor;
 if(hypot(x-1186,(y-866.5)/.575)<36)return 15;
 if(hypot(x-1408,(y-772)/AXIS_Y)<12)return 8;
 for(const q of buildingCells.get(cellID(x,y))||[])if(!q.height&&onBuilding(q,x,y))return q.i;
 if(hitCtx.isPointInPath(path(libraryLake),x,y,'evenodd'))return 19;
 if(hitCtx.isPointInPath(path(islet),x,y,'evenodd'))return 1;
 if(hitCtx.isPointInPath(path(practiceStrip),x,y,'evenodd'))return 17;
 return -1
}
function pickSite(x,y,wallsOnly=false){
 return orbit.active?onOrbitBuilding(x,y,wallsOnly):buildingAt(...pointToWorld(x,y),wallsOnly)
}
function orbitWalkPoint(x,y){
 const point=orbitPoint(x,y);
 const [u,v]=point;
 if(u<500||u>2110||v<412||v>1324)return point;
 let best=.32,found=point;
 for(let h=hillTop;h>=-6.7;h-=.16){
  const q=orbitPoint(x,y,h),z=surfaceHeight(...q),dist=abs(z-h);
  if(z===0||dist>best||!canStep(...q))continue;
  found=orbitPoint(x,y,z);best=dist;
  if(dist<.084)break
 }
 return found
}
