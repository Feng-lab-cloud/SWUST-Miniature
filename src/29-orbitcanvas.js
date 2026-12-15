// 无 WebGL2 时继续使用正交相机。楼体、树、路人按相机内的深度绘制。
function softOrbit(p,L,quick){
 const land=orbit.land,mesh=orbit.scene,z=scale,w=view.width,h=view.height;
 const high=!quick&&z>1,items=[],night=L.n;
 c.save();c.resetTransform();c.imageSmoothingEnabled=true;
 rect(0,0,w,h,color('#efe1c1','#233037',night));
 c.save();
 c.setTransform(z*p.a,z*p.b*p.s,-z*p.b/AXIS_Y,z*p.a*p.s/AXIS_Y,...p.project(leftEdge,0));
 c.drawImage(land.base,0,0,W,H);
 if(roam.active&&bridgeOn){c.translate(-leftEdge,0);drawDeck(...optionalDeck)}
 c.restore();
 function screen(x,y,r=25){
  if(!visible(x,y,r+38))return false;
  const [a,b]=p.project(x,y);
  return a>-r*z&&a<w+r*z&&b>-r*z&&b<h+(r+45)*z
 }
 const shadow=new Path2D();
 for(const o of mesh.flat){
  const {x,y,lo,h:top,base}=o;
  if(top<=0||!screen(x,y,o.r||39))continue;
  if(!quick&&L.sun>.1&&top>4&&lo<=.1&&top-lo>3){
   base.forEach(([u,v],j)=>{
    const a=p.project(u+L.dx*top,v+L.dy*top);
    if(j)shadow.lineTo(...a);else shadow.moveTo(...a)
   });shadow.closePath()
  }
  items.push({d:p.depth(x,y,top),o})
 }
 if(!quick&&L.sun>.1){c.globalAlpha=.26*L.sun;c.fillStyle='#2c3854';c.fill(shadow);c.globalAlpha=1}
 for(let i=0;i<land.trees.length;i+=6){
  const s=land.trees,x=s[i],y=s[i+1];if(!screen(x,y,s[i+2]))continue;
  items.push({d:p.depth(x,y),tree:i})
 }
 if(!cam.overall&&scale>.74){
  const push=(x,y,fn)=>{if(screen(x,y))items.push({d:p.depth(x,y),draw:fn,x,y})};
  let walk=(x,y,a,r,f,t)=>push(x,y,()=>person(0,0,a,t,(p.a*cos(r)-p.b*sin(r)/AXIS_Y)*f>0?1:-1,true));
  let drive=(x,y,r,a)=>push(x,y,()=>vehicle(0,0,atan2((p.b*cos(r)+p.a*sin(r)/AXIS_Y)*p.s,p.a*cos(r)-p.b*sin(r)/AXIS_Y),a,night));
  let duck=(x,y,r,j)=>push(x,y,()=>oval(0,-.48,1.37,.79,j?'#ffe398':'#fff9cb'));
  drawLife(simTime,L,{walk,drive,duck})
 }
 const paintFace=(a,b,top,bot,o)=>{
  const dx=b[0]-a[0],dy=b[1]-a[1],ht=bot-top;
  if(dx>-.06||ht<.04)return;
  c.setTransform(dx,dy,0,ht,a[0],a[1]-ht);
  const tint=clamp(.22+dy/hypot(dx,dy)*.24);
  rect(0,0,1,1,color(o.wall,'#273449',tint));
  if(o.kind<1||o.kind>4||ht<3||dx>-1)return;
  const fl=o.floors||1;
  const cols=high?max(1,round(-dx/(z*3.56))):1;
  for(let j=0;j<fl;j++){
   for(let k=0;k<cols;k++){
    const light=night>.4&&hash(o.x*13+j*3+k*3.6)>.7;
    rect((k+.14)/cols,(j+.14)/fl,.74/cols,.66/fl,light?'#ffcd7c':o.kind===2?'#527389':'#405974')
   }
  }
 };
 items.sort((a,b)=>a.d-b.d);
 for(const item of items){
  if(item.tree!=null){
   const i=item.tree,s=land.trees;
   const [a,b]=p.project(s[i],s[i+1],max(0,surfaceHeight(s[i],s[i+1]))),sw=s[i+2]*z,sh=s[i+3]*z*(.52+.565*p.c);
   c.drawImage(land.atlas,48*s[i+5]+4,64*s[i+4]+3,40,58,a-sw*.5,b-sh,sw,sh)
  }else if(item.draw){
   c.save();c.translate(...p.project(item.x,item.y,surfaceHeight(item.x,item.y)));c.scale(z,z);
   item.draw();c.restore()
  }else{
   const o=item.o,pts=o.base.map(([x,y])=>p.project(x,y,o.lo));
   const dy=(o.h-o.lo)*z*p.c/AXIS_Z;
   for(let j=0;j<pts.length;j++)paintFace(pts[j],pts[(j+1)%pts.length],0,dy,o);
   c.resetTransform();
   polygon(pts.map(q=>[q[0],q[1]-dy]),season===3&&o.kind?color(o.roof,'#f2fcff',.71):o.roof,'#fff3d85c',min(1.2,z*.25))
  }
 }
 if(night>.02){c.globalAlpha=.61*night;rect(0,0,w,h,'#0c2047');c.globalAlpha=1}
 if(L.gold>.01){c.globalAlpha=.11*L.gold;rect(0,0,w,h,'#ffb362');c.globalAlpha=1}
 if(night>.01){
  c.globalAlpha=night*.74;
  for(const [x,y,t] of land.lamps){
   if(screen(x,y,15))halo(...p.project(x,y,t||7),7*z,'#ffbf76',c,1)
  }
 }
 c.restore()
}
