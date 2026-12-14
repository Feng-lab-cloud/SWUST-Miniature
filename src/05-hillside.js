
// 全景中「台阶路口」从东八通往第二食堂方向。上下两端按校图的山路和西区步道配准。
// 绿篱两旁是独立的宽梯，白色树干、林缘石墙与台阶转折处有实景依据。
const hillTop=18.9,hillAxis=.783,hillP=project(827.5,641.5,hillAxis);
const hillFlights=[[3,19.7,hillTop,14.175,15],[23.82,40.51,14.175,9.45,15],[44.76,61.4,9.45,4.725,15],[65.46,82.33,4.725,0,15]];
function hillsideLevel(d,v){
 if(d< -27||d>82.33||abs(v)>29)return 0;
 return stepZ(hillFlights,d)*clamp((29-abs(v))/15.6)*clamp((d+27)/20.2)
}
function hillLanding(p,show=false){
 const snow=season===3;
 const grass=snow?'#c7dbd1':season===2?'#a8a052':'#829855';
 const far=p(0,1)[1]>p(0,-1)[1]?-1:1;
 for(let side of [far,-far]){
  const deck=(d,v,z=0)=>p(d,side*v,z);
  for(let [a,b] of [[-25,3],[3,19.7],[19.7,23.82],[23.82,40.51],[40.51,44.76],[44.76,61.4],[61.4,65.46],[65.46,82.33]]){
   const left=hillsideLevel(a,13),right=hillsideLevel(b,13);
   const slope=[deck(a,13.18,left),deck(a,29),deck(b,29),deck(b,13.18,right)];
   polygon(slope,grass,grass,.21);
   clip(slope,()=>{
    for(let j=0;j<32;j++){
     let u=hash(j*458+411),v=hash(j+96*side),at=mixPoint(mixPoint(slope[0],slope[3],u),mixPoint(slope[1],slope[2],u),v);
     oval(...at,.5+.4*v,.41,snow?'#faf2ea7c':j%3?'#f8e16854':'#1a473554')
    }
   })
  }
 }
 const lo=(d,v,z=0)=>p(d,v,z);
 stepFace(lo,82.33,91.7,-13.35,13.35,0,'moss',0,true);
 stepFace(lo,-6.8,3,-13.25,13.25,hillTop,'moss',0,true);
 if(show)polygon([p(-6.8,-13.24,hillTop),p(-6.8,13.24,hillTop),p(-27,8.51),p(-27,-8.51)],snow?'#e4e5d9':'#98816b');
 else{
  // 台顶从左侧林间转弯接入山路，避免挡住上方的田径场。
  const t=v=>-2.9-.0165*(v-13)*(v-13);
  for(let v=13;v<35;v+=.8){
   const edge=(s,r)=>p(t(s)+r,s,hillsideLevel(t(s)+r,s));
   const q=[edge(v,-3.66),edge(v,3.66),edge(v+.81,3.66),edge(v+.81,-3.66)];
   polygon(q,snow?'#ebe8df':'#bba18b','#886a552c',.12);
   line([q[1],q[2]],.49,'#9e856e');line([q[0],q[3]],.47,'#e2d4b6')
  }
  for(let i=0;i<11;i++){
   const v=-9.01+2.96*i,[x,y]=p(-7.9,v,hillTop-.54),h=8+hash(i*81)*4.6;
   c.drawImage(foliage(i%3===0?0:2,i%9),x-h*.37,y-h,h*.74,h)
  }
 }
 for(let side of [far,-far]){
  const deck=(d,v,z=0)=>p(d,side*v,z);
  stoneFlight(deck,hillFlights,3.22,13.18,'moss',false);
  for(let v of [3.05,13.24])stoneCurb(deck,hillFlights,v,v>4?.73:.53,'coal',v>4?.42:.26);
  canopyPatch(p,side);
  for(let i=0;i<10;i++){
   const d=3+i*8.56,h=stepZ(hillFlights,d);
   const shade=[deck(d,12.9,h+.05),deck(d+1.26,12.9,h-.21),deck(d+2.74,8.2,h-.67),deck(d+1.84,8.2,h-.67)];
   polygon(shade,'#2b384333')
  }
 }
 for(let i=0;i<84;i++){
  const z=stepZ(hillFlights,i)+.41,ground=stepZ(hillFlights,i+1)+.41;
  polygon([p(i,-2.88,z),p(i,2.88,z),p(i+1,2.88,ground),p(i+1,-2.88,ground)],grass,grass,.2)
 }
 for(let i=0;i<48;i++){
  const a=i*1.68+1.31,z=stepZ(hillFlights,a);
  for(let j=-1;j<=1;j++){
   let w=hash(431*i+238*j+194),k=j*1.49+w*.27-.14,h=z+1.23+.57*w;
   const base=p(a,k,h);
   oval(...base,1.47,1.05,snow?'#aec2bf':'#37553d');
   oval(...rise(base,.4),1.41,.87,snow?'#dde5dd':season===2?'#bf9338':'#719444');
   oval(...shift(base,-.23,-.71),1.04,.51,snow?'#f3f5ee':w>.43?'#b1bf54':'#91ae4b');
   if(quality>1.1)for(let m=0;m<9;m++){
    const k=9*i+7*j+41*m;
    oval(...shift(base,(hash(k*1283)-.5)*2.43,(hash(k*903)-.5)*1.68-.45),.42,.27,snow?'#ffffff99':m%2?'#3759366b':'#d7ce6f77')
   }
  }
 }
 if(show&&p.drawGuests)p.drawGuests();
 pathLamps(p);
 // 林间道路边浅色的下段树干与沿阶绿带。
 const sides=[far,-far];
 const tops=[];
 for(let side of sides){
  for(let j=0;j<11;j++){
   const a=3+j*7.93,v=side*(15.06+hash(j*45+11)*.7);
   tops.push({a,v,t:p(a,v,hillsideLevel(a,v)),j,side})
  }
 }
 tops.sort((a,b)=>a.t[1]-b.t[1]);
 for(let {a,v,t,j,side} of tops){
  const f=p.factor?p.factor(a,v):1;
  const h=show?(11.76+hash(j+54)*6.91)*f:side===far?12.28+hash(j+54)*5.11:8.85+hash(j+54)*3.26;
  const sz=show?h*1.05:h*.87;
  if(!show&&side!==far){
   const u=a-2,v2=v*1.46;const g=p(u,v2,hillsideLevel(u,v2)),k=h*.84;
   oval(...g,k*.38,k*.15,'#2e482f51');
   c.drawImage(foliage(j%3===1?1:2,j%9),g[0]-k*.36,g[1]-k,k*.72,k)
  }
  oval(...t,1.5,.56,'#283c4457');
  line([t,rise(t,h*.77)],.63,'#625549');
  line([t,rise(t,2.45*f)],.66*f,'#f0efdc');
  {
   const img=foliage(j%3===1?1:0,j%9);
   c.drawImage(img,t[0]-.36*sz,t[1]-h,sz*.72,sz);
   // 光源在前排树冠之后时，按树叶自身的透明度削去被挡住的灯光。
   if(show&&glow&&side>0){
    glow.save();glow.globalCompositeOperation='destination-out';
    glow.drawImage(img,t[0]-.36*sz,t[1]-h,sz*.72,sz);glow.restore()
   }
   line([t,rise(t,h*.216)],show?.59:.46,'#ece9cf')
  }
 }
}
function hillSteps(){
 const p=hillP,edge=polygonAt(p,111,30,0,30,0);
 occupied.push(edge);paving.push(polygonAt(p,102,27,0,40,0));
 ground(852,649,88,81,()=>hillLanding(p));
 // 高处接入西区山路，底部在回头弯路口落地。
 const from=p(-10.9,35.4),to=p(92,0);
 walks.push('M'+from.join(' ')+' Q782 640 793 623 L797 610','M'+to.join(' ')+' L898 683')
}



// 斑驳树荫沿梯面而不是屏幕保持固定。以相同种子确定透光位置，近看和大图一致。
function canopyPatch(p,side){
 const local=(u,v,z=0)=>p(u,v*side,hillsideLevel(u,v)+z);
 const strip=[...range(2.81,82.33,98,d=>local(d,3.48)),...range(82.33,2.81,98,d=>local(d,12.95))];
 clip(strip,()=>{
  const shade=c.createLinearGradient(...local(44.3,1.82),...local(44.3,14.02));
  shade.addColorStop(0,'#42291e4d');shade.addColorStop(.27,'#361e2205');
  shade.addColorStop(.63,'#2d1c2a07');shade.addColorStop(1,'#1c2b3c5a');
  fill(strip,shade);
  for(let i=0;i<9;i++){
   const k=(i+43)*1173+side*8113,u=5+8.93*i+hash(k)*4.22;
   const v=12.26-hash(k*73)*2.33;
   const x=local(u,v,0),y=local(u-1.87,7.11,.13);
   const f=p.factor?p.factor(u,v):1;
   const ray=c.createRadialGradient(...x,.12,...x,5.17*f);
   ray.addColorStop(0,'#2321334a');ray.addColorStop(1,'#27233400');
   oval(...x,5.25*f,4.62*f,ray);
   if(quality>=1.71)for(let j=0;j<24;j++){
    const a=hash(j*257+k)*TAU,d=(.3+hash(k+j*6398)*4.36);
    const pt=local(u+cos(a)*d,v+sin(a)*d-.25);
    const r=.22+hash(k-j*97)*.73;
    oval(...pt,r*f,.47*r*f,j%5?'#142b4133':'#ffecb532')
   }
   if(i%3===2)line([x,y],.47*f,'#1b2d3926')
  }
  if(quality>2.08)for(let j=0;j<87;j++){
   const a=hash(j+side*68);
   const s=hash(j*491+36),v=s>.55?12.72-a*1.43:3.48+a*1.22;
   const u=4+77*hash(j*597);
   const x=local(u,v,.05);
   const f=p.factor?p.factor(u,v):1;
   oval(...x,f*(.13+.11*s),f*.103,season===3?'#f6f7eec4':j%2?'#3729266b':'#ffcb658e')
  }
 })
}
function pathLamps(p){
 // 沿坡的低矮灯柱不改变通行净宽，夜间在平台附近投出暖色光晕。
 for(const s of [-1,1])for(const d of [2.6,21.69,43.09,63.52,85.36]){
  const z=hillsideLevel(d,13.37),pt=p(d,s*13.37,z);
  const f=p.factor?p.factor(d,13.37):1;
  const cap=rise(pt,1.87*f);
  oval(...pt,.63*f,.23*f,'#302e357c');
  line([pt,cap],.48*f,'#383c3a');
  line([shift(pt,-.13*f,0),shift(cap,-.13*f,0)],.112*f,'#908c7c');
  line([rise(cap,-.44*f),cap],.437*f,'#ffdfaf');
  line([shift(cap,-.24*f,0),shift(cap,.24*f,0)],.164*f,'#463a38');
  if(glow){
   const close=!!p.factor,soft=close?f:1;
   glow.save();glow.globalAlpha=close?.54:1;
   halo(...cap,(close?2.13:4.1)*soft,'#ffb150',glow,close?.81:.65);
   glow.globalAlpha=1;
   line([rise(cap,-.44*soft),cap],.46*soft,'#ffebb9',glow);
   const a=p(d,s*11.62,z+.07);
   glow.globalAlpha=close?.61:1;
   halo(...a,(close?3.33:4.47)*soft,'#ffb65e',glow,close?.38:.46);glow.restore()
  }
 }
}

