// 东五行政楼。会议厅、弧形低翼和主楼之间有一段玻璃转角，入口在转角下方。
function adminShade(p,z=0){
 return [[47,-25.66],[56.95,-25.66],[60.3,-22.26],[60.3,-8.71],[57.4,-5.63],[49.86,-5.63]].map(a=>p(...a,z))
}
function adminCorner(p){
 const xy=(a,z=0)=>p(47.55+6.05*cos(a),-15.86+6.05*sin(a),z);
 const edge=-(p.turn??.73);
 const sweep=(z,lo=edge,hi=PI+edge)=>range(lo,hi,37,t=>xy(t,z));
 const face=(z,h,f)=>{
  const q=[...sweep(z),...sweep(h).reverse()];
  polygon(q,f);occlude(q)
 };
 const end=26.9;
 face(0,end,'#203540');
 for(let j=0;j<7;j++){
  let z=.28+3.77*j;
  face(z,z+2.9,j<2?'#3a5b63':'#34696d');
  for(let k=0;k<11;k++){
   const a=edge+PI*k/11,b=a+PI/11;
   const d=.37+.24*sin(a*3.73)+hash(j*13+k)*.18;
   wall(xy(a),xy(b),z+2.47,color('#214348','#84b4ac',d),z+.1);
   if(glow&&hash(j*193+k*39)>.56)wallGlow(xy(a+.034,z+.11),xy(b-.034,z+.11),1.84);
   line([xy(a,z),xy(a,z+2.97)],.19,'#25424a')
  }
  line(sweep(z+2.22),.165,'#7eaaa5');
  line(sweep(z+3.06),.336,'#738b8e')
 }
 const lid=sweep(end,edge,TAU+edge);
 polygon(lid,season===3?'#e2eae6':'#9caaa4','#e6deca',.48);occlude(lid);
 line(sweep(end-.72),.44,'#999090');
 const side=(u,z=0)=>p(u,-10.53,z);
 occlude(wall(side(12),side(47.46),25.62,'#bc9990'));
 for(let i=0;i<6;i++){
  const z=2.25+i*3.78;
  wall(side(14),side(45.15),z+1.87,'#425865',z);
  for(let k=0;k<10;k++)line([side(14+3.1*k,z),side(14+3.1*k,z+1.91)],.22,'#e1cabc');
  line([side(13.7,z),side(45.3,z)],.28,'#f9e1cb')
 }
}
// 门前石盆栽种苏铁，叶片从低矮的冠心拱起。
function sagoPlanter(x,y,r,warm=false){
 const snow=season===3;
 oval(x+.59*r,y+.23*r,1.37*r,.61*r,'#29332655');
 oval(x,y,r,.54*r,warm?'#774236':'#887c67');
 oval(x,y-r*.41,r,.55*r,warm?'#af5640':'#e3d7be');
 oval(x,y-r*.48,.88*r,.43*r,warm?'#793f31':'#6c6641');
 if(warm){
  for(let j=0;j<10;j++)oval(x+.75*r*cos(j*.64),y-r*.67+.27*r*sin(j*.64),.31*r,.21*r,snow?'#eff3f0':j%2?'#f6b83f':'#ffe299')
 }
 const o=[x,y-.65*r];
 ballMask(x,y-.91*r,.91*r,.67*r);
 oval(x,y-.89*r,.94*r,.63*r,'#344c2a');
 if(quality<1.3){
  oval(x-.19*r,y-1.2*r,.79*r,.43*r,snow?'#ebefe9':'#547340');
  return
 }
 for(let i=0;i<15;i++){
  const a=TAU*i/15,b=cos(a),v=sin(a),h=r*(i%3===2?1.3:.94),dx=r*b*(i%3===2?.76:1.17);
  const end=[x+dx,y-h+.58*r*v];
  const tip=[x+.69*dx,y-1.65*h+.38*r*v];
  const frond=[o,shift(tip,-.14*r,.23*r),end,shift(tip,.14*r,0)];
  polygon(frond,snow&&i%3===0?'#e4e9de':(i%4===1?'#315732':i%4===2?'#829441':'#467035'));
  if(quality>2.52)line([o,tip,end],.078,'#bed66b90')
 }
}
function adminEntrance(p){
 const v=-15.53;
 const door=(t,z=0)=>p(53.47,v+t,z),a=door(-8),b=door(8);
 const plate=adminShade(p,8.71);
 // 玻璃门厅比上层的弧形采光井多挑出一段。
 occlude(wall(a,b,8.32,'#385860'));
 curtain(door(-7.85),door(7.85),.16,8.09,8,'#2f5958','#96aea2',2);
 wall(a,b,4.62,'#96a39b',3.9);
 curtain(door(-3.95),door(3.95),.11,3.58,5,'#1d3236','#9ca6a5',1);
 for(let u of [53.66,58.94])for(let k of [-7.43,-2.86,2.86,7.43]){
  const base=p(u,v+k);
  pier(base,8.26,u>57?1.06:.89,'metal');
  if(u>57)for(let s of [-1,1])line([rise(base,6.52),p(u+.3,v+k+s*1.57,8.19)],.29,'#c6c7bd')
 }
 overhang(plate,.76,season===3?'#e4ebeb':'#91b6b8','#647780','#e4e7d9');
 clip(plate,()=>{
  for(let k=-25;k<-5;k+=2.26)line([p(46,k,8.79),p(61,k,8.79)],.31,'#e7e9de');
  for(let j=48;j<60;j+=3.01)line([p(j,-26,8.79),p(j,-5,8.79)],.33,'#e6eadf')
 });
 line([...plate,plate[0]],.52,'#e7e5d9');
 if(glow){
  halo(...door(0,3.9),8.8,'#ffc571');
  line(plate.slice(1,5),.42,'#ffda9a',glow)
 }
 for(let side of [-1,1])for(let i=0;i<3;i++)sagoPlanter(...p(60.06+i*3.22,v+side*6.88),1.56)
}

