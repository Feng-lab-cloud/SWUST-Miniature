// 雪脚印和雨波纹储存落脚的地面位置，旋转时重新投影。
function orbitTracks(p){
 if(!roam.active||cam.overall||scale<1.65||!roam.prints.length)return;
 for(const mark of roam.prints){
  if(mark.w!==weather)continue;
  const f=(roam.ticks-mark.t)/(weather===1?.65:2.8);
  if(f>=1)continue;
  const [x,y]=p.project(mark.x,mark.ground,mark.ground-mark.y);
  c.save();c.globalAlpha=.82*(1-f);
  c.setTransform(p.a*scale,p.b*p.s*scale,-p.b*scale,p.a*p.s*scale,x,y);
  if(weather===1){
   c.beginPath();c.arc(0,0,1.1+f*2.6,0,TAU);c.strokeStyle='#cdeefe';c.lineWidth=.31;c.stroke()
  }else{
   c.rotate(atan2(sin(mark.a)/AXIS_Y,cos(mark.a)));
   oval(.13,.18,.91,.51,'#fffef8');
   oval(0,0,.79,.43,'#526285')
  }
  c.restore()
 }
}
function directionalLight(L){
 const p=orbit.pose;
 if(!orbit.active||!p)return L;
 return {...L,dx:L.dx*p.a-L.dy*p.b/AXIS_Y,dy:(L.dx*p.b+L.dy*p.a/AXIS_Y)*p.s,
  ux:p.a*L.ux-p.b*L.uy,uy:p.b*L.ux+p.a*L.uy}
}
function orbitLamp(x,y,L){
 if(L.n<.018)return null;
 let best=0,dx=0,dy=0;
 const p=orbit.pose;
 for(const [a,b,h] of orbit.land.lamps){
  const u=a-x,v=(b-y)/AXIS_Y;
  if(abs(u)>19||abs(v)>19)continue;
  const t=(u*u+v*v)/(h*h),power=smooth01(1-t/3.82)/(1+.49*t);
  if(power<=best)continue;
  best=power;dx=(p.a*u-p.b*v)/h;dy=(p.b*u+p.a*v)*p.s/h
 }
 return best?{power:L.n*best,u:dx,v:dy}:null
}
function orbitPlanks(live){
 const [x,y,r,len,w]=optionalDeck;
 const deck=(u,v)=>[x+u*cos(r)-v*sin(r),y+u*sin(r)+v*cos(r)];
 live.tile(deck,0,0,len,w,.03,.4,'#8a7465','#e5d3b9');
 for(let s of [-1,1]){
  live.rail(deck(-len*.5,w*.5*s),deck(len*.5,w*.5*s),.53,1.61,1.87,'#a7997f','#fff2d3');
  for(let j=-len*.5;j<=len*.5;j+=3.3)live.tile(deck,j,w*.5*s,.43,.43,.41,1.74,'#f2e2bc')
 }
}
