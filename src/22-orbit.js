// 屏幕、校图平面和建筑高度之间的可逆投影。平面坐标与原始寻路网格不变。
const orbit={pivot:null,reel:null,ease:null,settled:false,active:false,yaw:0,pitch:35.31,scene:null,land:null,gpu:null,software:false,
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
 if(relief.on)z+=cam.overall?31:landZ(cx,cy);
 const mx=view.width*.5,my=view.height*.5*(1-bias),zoom=scale;
 function project(x,y,h=0){
  const dx=x-cx,dy=(y-cy)/AXIS_Y;
  return [mx+(a*dx-b*dy)*zoom,my+((b*dx+a*dy)*s-(h+landZ(x,y)-z)*c/AXIS_Z)*zoom]
 }
 function flat(dx,dy){
  return [a*dx+b*dy/s,(-b*dx+a*dy/s)*AXIS_Y]
 }
 function ground(x,y,h=0){
  const [dx,dy]=flat((x-mx)/zoom,(y-my)/zoom+(h-z)*c/AXIS_Z);
  if(!relief.on||c<1e-6)return [cx+dx,cy+dy];
  // 反求落在地形上的点。低角度遇到陡坡时用二分求交，不采用平地时的位移近似。
  const k=c/(s*AXIS_Z),u=cx+dx,v=cy+dy;
  let lo=-17,hi=86,t=landZ(u,v);
  for(let i=0;i<29;i++){
   const z=landZ(u+b*k*t,v+a*k*t*AXIS_Y);
   if(abs(z-t)<.000005)break;
   if(z<t)hi=t;else lo=t;
   t=i<6&&z>lo&&z<hi?z:(hi+lo)*.5
  }
  return [u+b*k*t,v+a*k*t*AXIS_Y]
 }
 function depth(x,y,h=0){return (b*(x-cx)+a*(y-cy)/AXIS_Y)*c+(h+landZ(x,y)-z)*s/AXIS_Z}
 return {a,b,s,c,cx,cy,z,mx,my,bias,zoom,project,ground,flat,depth}
}
let borderSamples=null;
function scaleBarLimit(width){return width<590?85:124}
// 全校鸟瞰按控件之间的实际空隙构图。仅在视口或工具栏改变时测量一次。
function orbitWindow(){
 const w=view.clientWidth,h=view.clientHeight,edge=w<660||h<505?7:13;
 const clean=document.body.classList.contains('clean');
 const key=[w,h,roam.active,!!roam.goal,clean,tourHandle,$('snap').hidden,document.documentElement.classList.contains('ux-host-embed')].join(',');
 if(orbit.fitArea?.key===key)return orbit.fitArea;
 document.body.classList.add('aerial');
 const rows=[];
 let left=edge,right=w-edge;
 // 只给地图上实际显示的工具留空。新版主导航在桌面居上，在手机靠下。
 const selector='body>header,#uxNav,#uxHelpBtn,#uxHintBar,#uxContext,#mapScale,#avatarLaunch,#controls,#orbitPad,#walkerBar,#walkRoute,#route,#tools,#utility,#dock,#stick,#actionPair,#show';
 for(const el of document.querySelectorAll(selector)){
  // 设置面板是临时遮罩。用它里面的按钮构图会让同一视角码在关闭后得到不同缩放。
  if(el.closest('#uxSettings'))continue;
  const r=el.getBoundingClientRect();
  // 转场时标尺会暂时隐藏，旋转后刻度还会变长。预留单行标尺的最大宽度，避免拿上一帧反算缩放。
  if(el.id==='mapScale'&&!clean&&!roam.active&&!tourHandle){
   const style=getComputedStyle(el),px=k=>parseFloat(style[k])||0;
   const x=w-px('right'),y=h-px('bottom');
   const width=scaleBarLimit(w)+px('paddingLeft')+px('paddingRight')+px('borderLeftWidth')+px('borderRightWidth');
   const height=px('lineHeight')+px('paddingTop')+px('paddingBottom')+px('borderTopWidth')+px('borderBottomWidth')+4;
   rows.push({l:x-width-edge,r:x+edge,y:y-height-edge,top:false});
   continue
  }
  // 漫游时打开设置只临时隐藏操作区，关闭后仍需给同一组控件留位置。
  if(!r.width||!r.height)continue;
  if(getComputedStyle(el).visibility==='hidden'&&!(roam.active&&document.body.classList.contains('ux-settings-open')&&el.closest('#walkerBar,#walkRoute,#walkPad')))continue;
  const side=r.height>max(78,h*.19)&&r.width<w*.25;
  if(side&&r.left<=edge*3){left=max(left,r.right+edge);continue}
  if(side&&r.right>=w-edge*3){right=min(right,r.left-edge);continue}
  rows.push({l:r.left-edge,r:r.right+edge,y:r.top<h*.47?r.bottom+edge:r.top-edge,top:r.top<h*.47})
 }
 return orbit.fitArea={key,w,h,edge,left,right,rows}
}
function orbitFit(a,b,s,c){
 if(!borderSamples){
  const d=curve(campus);borderSamples=range(0,d.len,520,t=>d.at(t))
 }
 const area=cam.overall?orbitWindow():null;
 const params=[a,b,s,c,relief.on,area?.key,view.width,view.height].join('/');
 if(orbit.fit?.params===params)return orbit.fit;
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 const pts=borderSamples.map(([u,v])=>{
  const x=u*a-v/AXIS_Y*b,y=(u*b+v/AXIS_Y*a)*s;
  minX=min(minX,x);maxX=max(maxX,x);minY=min(minY,y);maxY=max(maxY,y);
  return [x,y]
 });
 const roof=(relief.on?83:23)*c,foot=(relief.on?58:8)*c;
 minY-=roof;maxY+=foot;
 let x=(minX+maxX)*.5,y=(minY+maxY)*.5;
 const span=maxX-minX,tall=maxY-minY;
 let factor;
 if(!area)factor=min(view.width*.86/span,view.height*.83/tall);
 else{
  const {left,right,w,h,edge,rows}=area,cx=(left+right)*.5;
  // 沿投影轮廓取每列上下界，尽量利用校门和运动场两侧的留白。
  const segments=96,high=new Float32Array(segments+1).fill(Infinity),low=new Float32Array(segments+1).fill(-Infinity);
  for(const [u,v] of pts){
   const k=floor(segments*(u-minX)/span);
   high[k]=min(high[k],v-y-roof);low[k]=max(low[k],v-y+foot)
  }
  const cap=min((right-left)/span,(h-2*edge)/tall);
  let start=0,end=cap,cy=h*.5;
  for(let step=0;step<=11;step++){
   const q=step?(start+end)*.5:end;
   let top=edge+tall*q*.5,bottom=h-edge-tall*q*.5;
   const f=segments/(q*span);
   for(const r of rows){
    const from=max(0,floor(segments*.5+(r.l-cx)*f)-1),to=min(segments,ceil(segments*.5+(r.r-cx)*f)+1);
    if(from>to)continue;
    if(r.top){
     let a=Infinity;
     for(let i=from;i<=to;i++)a=min(a,high[i]);
     top=max(top,r.y-a*q)
    }else{
     let b=-Infinity;
     for(let i=from;i<=to;i++)b=max(b,low[i]);
     bottom=min(bottom,r.y-b*q)
    }
   }
   if(top<=bottom){
    start=q;cy=(top+bottom)*.5;
    if(!step)break
   }else end=q
  }
  const q=start||cap*.55;
  x+=(w*.5-cx)/q;y+=(h*.5-cy)/q;
  factor=q*view.width/w
 }
 y/=s;
 return orbit.fit={x:x*a+y*b,y:(y*a-x*b)*AXIS_Y,bias:0,factor,params}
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
  if(orbit.pivot&&!roam.active&&!transit){
   const [x,y,fit]=reelFrame(orbit.pivot.target,orbit.pitch,orbit.yaw);
   cam.x=x;cam.y=y;cam.zoom=orbit.pivot.zoom??fit
  }
  cam.x=clamp(cam.x,leftEdge,rightEdge);cam.y=clamp(cam.y,45,H-33)
 }
 scale=baseScale*cam.zoom;
 worldWidth=view.width/scale;worldHeight=view.height/scale;
 orbit.pose=freeCam.mode&&!orbit.software?freeView():orbitView();
 if(orbit.pose.look){scale=orbit.pose.zoom;worldWidth=view.width/scale;worldHeight=view.height/scale}
 worldLeft=(orbit.pose.tx??orbit.pose.cx)-worldWidth*.5;
 worldTop=(orbit.pose.ty??orbit.pose.cy)-worldHeight*.5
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
 if(pose.look){
  const r0=pose.eye?119:clamp(pose.range*1.36,54,430),wide=view.width*.5/pose.focal;
  g.moveTo(x+(pose.cx-worldLeft)*r,y+(pose.cy-worldTop)*r);
  for(const u of [-wide,wide]){
   const dx=r0*(pose.a*u-pose.b),dy=r0*(-pose.b*u-pose.a)*AXIS_Y;
   g.lineTo(x+(pose.cx+dx-worldLeft)*r,y+(pose.cy+dy-worldTop)*r)
  }
  g.lineTo(x+(pose.cx-worldLeft)*r,y+(pose.cy-worldTop)*r);g.closePath();return
 }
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
 if(i===8)return openOrbitSpot(i,[[1408,772],[1417,774],[1416,772],[1414,775],[1411,767],[1404,770],[1400,768]]);
 if(i===16)return openOrbitSpot(i,[[470,714],[470,712],[472,714],[468,712]]);
 if(i===stairStart)return openOrbitSpot(i,[[42,8],[42,-8],[22,8],[63,-8],[-3,0]].map(([d,v])=>[...hillP(d,v),hillsideLevel(d,v)+.02]));
 if(i===stairStart+1)return openOrbitSpot(i,[0,13,-13,20,-20].map(v=>[...axisPool(0,v),gateRise+.02]));
 if(i===clinicStepsIndex)return openOrbitSpot(i,[33,22,42,5,60].map(d=>[...clinicStair(d,0),.11]));
 if(i===practiceIndex)return openOrbitSpot(i,[[1085,691],[1086,691],[1084,692]]);
 if(i===4)return openOrbitSpot(i,[-.34,.36,.54,-.55].map(t=>[...diningArc(t,64),8.15]));
 if(i===0)return mapPoint(...eightPlan(.475,.53),19.55);
 if(i===15)return mapPoint(1186,866.5,-6.42);
 const pin=orbit.scene?.pins.get(i);
 if(!pin||[19,25].includes(i))return mapPoint(u,v);
 return mapPoint(pin.x,pin.y,pin.h+1.8)
}
function onOrbitBuilding(sx,sy,wallsOnly=false){
 if(!orbit.ready||!orbit.pose)return -1;
 if(orbit.pose.look||relief.on){const hit=freeHit(sx,sy);return hit&&(!wallsOnly||hit.wall)?hit.id:-1}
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
 if(relief.on){const hit=freeHit(x,y);if(hit&&!hit.wall)return [hit.x,hit.y]}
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
