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
// 自由视角下的路线是真实落在道路上的箭头，转身时不会从屏幕背后连出长线。
function routeArrows(m){
 if(!roam.goal||!roam.route.length)return;
 let x=roam.x,y=roam.y,offset=3,remaining=172;
 const normal=[0,0,1];
 for(let j=roam.next;j<roam.route.length&&remaining>0;j++){
  const [u,v]=roam.route[j],dx=u-x,dy=(v-y)/AXIS_Y,d=hypot(dx,dy);
  if(d<.001)continue;
  const a=dx/d,b=dy/d;
  for(;offset<d&&offset<remaining;offset+=5.7){
   const px=x+offset*a,py=y+offset*b*AXIS_Y;
   for(const [w,color,h] of [[1.08,[.086,.235,.215],.188],[.83,[1,.856,.319],.245]]){
    const arrow=[[-.83,-1.04],[.94,0],[-.83,1.04],[-.83,.44],[-.06,0],[-.83,-.44]];
    for(const i of [0,1,4,0,4,5,1,2,3,1,3,4]){
     const r=arrow[i][0]*w,s=arrow[i][1]*w;
     const X=px+a*r-b*s,Y=py+(b*r+a*s)*AXIS_Y;
     m.send([X,Y],surfaceHeight(X,Y)+h,normal,color,0,0,28,0)
    }
   }
  }
  x=u;y=v;remaining-=d;offset-=d
 }
 const [a,b]=roam.goal;
 if(hypot(roam.x-a,(roam.y-b)/AXIS_Y)<182){
  const z=surfaceHeight(a,b);
  m.circle(a,b,1.05,z+.11,z+.29,'#24483b','#ffda66',0,1,12);
  m.circle(a,b,.108,z+.27,z+3.39,'#213f39','#f8f1dc',0,1,5);
  m.rail([a,b],[a+1.88,b],.18,z+2.18,z+3.32,'#ffad39','#ffdf69')
 }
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
