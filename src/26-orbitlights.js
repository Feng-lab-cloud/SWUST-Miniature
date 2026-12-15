// 光斑也在场景内接受深度测试，转到楼后面的灯和行人会被墙遮住。
function glowQuad(m,x,y,h,r,light,billboard=false){
 for(const j of [0,1,2,0,2,3]){
  const u=j===1||j===2?1:-1,v=j>=2?1:-1;
  if(billboard)m.send([x,y],h,[u*r,v*r,.1],[1,.54,.21],u,v,14,light);
  else m.send([x+r*u,y+r*v*AXIS_Y],h,[0,0,1],[1,.65,.24],u,v,15,light)
 }
}
function campusLights(land){
 const poles=orbitMesh(),glows=orbitMesh();
 for(let [x,y,h=7] of land.lamps){
  const z=max(0,surfaceHeight(x,y)),p=project(x,y,0),t=z+h;
  poles.tile(p,0,0,.53,.53,z,t,'#536262','#6f7d78',0,1,0,true);
  poles.tile(p,0,0,1.69,1.61,t-.43,t+.72,'#f9df9e','#fff8d3',9,1,9,true);
  poles.tile(p,0,0,2.02,1.84,t+.72,t+1.04,'#475e56','#536b63',0,1,0,true);
  glowQuad(glows,x,y,z+.16,h*1.81,.66);
  glowQuad(glows,x,y,t+.02,h*1.16,.88,true)
 }
 for(let i=0;i<15;i++){
  const a=PI*.97+i*.205;
  glowQuad(glows,1186+cos(a)*29.4,866.5+sin(a)*16.8,-1.07,8.6,.33,true)
 }
 for(let i=0;i<11;i++){
  const [x,y]=eightPlan(i*.085+.075,1.074);
  glowQuad(glows,x,y,2,9.4,.54,true)
 }
 for(const [x,y,h,r] of [[1186,866.5,-6.39,24],[1750,1192,9,23],[1614,994,30,14],[1216,954,1,10],[1356,884,3,11]])glowQuad(glows,x,y,h,r,.62);
 return {poles:new Float32Array(poles.data),glows:new Float32Array(glows.data)}
}
function liveShadow(m,x,y,z,r,t,L){
 // 投向太阳的反方向。短椭圆保留接地感。
 const dx=L.dx*t,dy=L.dy*t/AXIS_Y,d=max(.001,hypot(dx,dy)),ux=dx/d,uy=dy/d;
 const end=.45*d*L.sun;
 for(let j of [0,1,2,0,2,3]){
  const u=j===1||j===2?1:-1,v=j>=2?1:-1;
  const cx=x+ux*(end+(end+r)*u)-uy*v*r;
  const cy=y+(uy*(end+(end+r)*u)+ux*v*r)*AXIS_Y;
  m.send([cx,cy],z+.13,[0,0,1],[.15,.18,.245],u,v,16,.56)
 }
}
