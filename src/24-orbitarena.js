// 体育馆与固定机位、建筑近看共用拱起两端的屋面和倾斜外墙。
function orbitArena(mesh,p){
 const {prism,capture,tile,gable,send}=mesh,cream='#ede9d7',steel='#84939d';
 const space=(u,v,z=0)=>[...p(u,v),z];
 const section=(u,v,z=0)=>gymSection(space,u,v,z);
 const wall=(a,t)=>gymWall(space,a,t);
 // 每条竖向棱线的法线用椭圆切线和墙体的斜率构造。角度和相对高度交给片元着色器绘制百叶。
 const ink=orbitRGB('#40545f');
 const node=(a,t)=>{
  const v=wall(a,t),b=wall(a,0),h=wall(a,1),q=wall(a+.0001,t);
  const dx=(q[0]-v[0]),dy=(q[1]-v[1])/AXIS_Y;
  const slope=((h[1]-b[1])*dx/AXIS_Y-(h[0]-b[0])*dy)*AXIS_Z/(h[2]-b[2]);
  const len=hypot(dx,dy,slope);
  send(v,v[2],[dy/len,-dx/len,slope/len],ink,a-PI,t,20,3)
 };
 // 主楼底层、两侧平台及后侧半圆附厅。
 tile(p,-1,0,110,57,0,5.5,'#b39f8b','#c5c3b7',1,1,5);
 const lobby=range(PI,TAU,28,a=>p(24*cos(a),-25+12.4*sin(a)));
 prism(lobby,0,15.81,'#a8aca6','#bbc1bd',2,3);
 tile(p,0,-26,53,20,15.68,16.64,steel,'#d5d5ca',0,1,5);
 const footprint=t=>range(0,TAU,64,a=>wall(a,t).slice(0,2));
 const lower=footprint(.63);
 capture(lower,5.48,26.84);
 // 无 WebGL 时仍保留弧面主体与挑出的屋盖。
 mesh.flat.push({base:lower,h:26.84,lo:5.48,wall:'#75949c',roof:steel,kind:2,floors:4,id:3},
  {base:gymEave(space).map(a=>a.slice(0,2)),h:29.3,lo:27.5,wall:steel,roof:'#c2cccb',kind:0,floors:1,id:3});
 for(let j=0;j<80;j++){
  const a=j*TAU/80,b=(j+1)*TAU/80;
  node(a,0);node(b,0);node(b,1);node(a,0);node(b,1);node(a,1);
  const eave=(t,z)=>gymEdge(space,t,z);
  gable([wall(a,.985),wall(b,.985),eave(b,-1.88),eave(a,-1.88)],'#384551');
  gable([eave(a,-1.94),eave(b,-1.94),eave(b,0),eave(a,0)],j%2?'#c3cdd1':'#b5c2c9');
  gable([eave(a,-1.97),eave(b,-1.97),eave(b,-1.68),eave(a,-1.68)],cream);
  if(j%2===0)gable([wall(a,.947),wall(a+.012,.947),eave(a+.012,-1.84),eave(a,-1.84)],'#9daba8')
 }
 // 沿椭圆的等角截线铺金属屋面，同时登记屋盖每个区段的点选高度。
 for(let i=0;i<40;i++){
  const x=k=>66*cos(k*PI/40),v=k=>29.8*sin(k*PI/40);
  const panel=(k,t)=>section(x(k),v(k)*t);
  const tone=.18+.39*cos((x(i)+21)/36)+i*.002;
  const metal=color('#becad1','#f4f4e9',clamp(tone)+(i%2?.064:0));
  for(let j=0;j<6;j++){
   const t=j/3-1,u=t+1/3;
   const pts=[panel(i,t),panel(i,u),panel(i+1,u),panel(i+1,t)];
   if(i===0)pts.shift();if(i===39)pts.pop();
   gable(pts,metal,21)
  }
  const corners=[panel(i,-1),panel(i,1),panel(i+1,1),panel(i+1,-1)];
  capture(cleanFoot(corners.map(a=>a.slice(0,2))),min(...corners.map(a=>a[2]))-2,max(panel(i,0)[2],panel(i+1,0)[2]))
 }
 // 采光窗随屋盖起伏，基座、十六列玻璃、纵横压条分别留出标高。
 const strip=(x,y,u,v,z,col,kind=0)=>gable([section(x,y,z),section(u,y,z),section(u,v,z),section(x,v,z)],col,kind);
 for(let j=0;j<16;j++){
  const x=2.65*(j-8),y=x+2.65;
  const top=color('#549297','#b1d2cf',.3+.3*cos(x/8)+.23*hash(j*883));
  for(const s of [-1,1]){
   gable([section(x,9.84*s,.03),section(y,9.84*s,.03),section(y,9.02*s,1.18),section(x,9.02*s,1.18)],steel);
   if(j===0)gable([section(21.23*s,-9,1.17),section(21.23*s,9,1.17),section(22.46*s,9.84,.03),section(22.46*s,-9.84,.03)],steel);
  }
  for(let b=-9;b<9;b+=3){
   strip(x,b,y,b+3,1.17,top);
   strip(x,b,x+(j%4?.2:.36),b+3,1.22,cream);
   strip(x,b,y,b+.18,1.23,b===-9?cream:'#4e757e')
  }
  strip(x,8.76,y,9.05,1.22,cream)
 }
 for(let b=-9;b<9;b+=3)strip(20.88,b,21.25,b+3,1.24,cream);
 // 跑道一侧的玻璃门厅与两道挑檐。
 for(let i=0;i<10;i++){
  const a=-25+i*4.9,b=a+4.9;
  const edge=(u,d=0)=>p(u,21.75+4.16*cos(u/21)+d);
  prism([edge(a,-4.1),edge(b,-4.1),edge(b),edge(a)],5.47,12.01,'#648799','#a3acae',2,2);
  prism([edge(a,-4.5),edge(b,-4.5),edge(b,3.74),edge(a,3.74)],11.94,12.86,cream,'#c8ccc4');
  gable([[...edge(a),9.22],[...edge(a+.38),9.22],[...edge(a+.38,2.59),12],[...edge(a,2.59),12]],cream)
 }
}

function orbitGymBank({tile,rail,gable},p){
 const point=(d,v,h)=>[...p(-d,v),h];
 const cream='#ece2ca',metal='#81878b';
 tile(p,-56.09,0,.48,12.4,.01,4.13,'#294454','#a99483',2,1);
 tile(p,-56.42,0,.44,11.53,4.12,4.78,'#aa412c');
 for(const v of [-5.83,-3.51,3.51,5.83])tile(p,-56.43,v,.71,.58,.01,4.54,'#bca896');
 tile(p,-56.57,0,1.82,13.4,5.24,5.55,'#b4ad9f',cream);
 // 两道台阶外的草坡和侧面挡土墙。坡上两幅运动图案与原图共用相同的朝向。
 for(const s of [-1,1]){
  const hill=(d,v,z=0)=>point(d,s*v,.03+(72-d)*5.5/18+z);
  gable([hill(72,16),hill(54,16),hill(54,28.65),hill(72,36.25)],'#91a855',22);
  gable([hill(72,36.25),hill(54,28.65),point(29,28.5*s,5.55),point(29,35.35*s,.03)],'#638544',22);
  gable([point(29,28.5*s,.01),point(29,28.5*s,5.55),point(29,35.35*s,.02)],'#8d885f');
  for(let j=0;j<12;j++){
   const v=16.95+j;
   tile(p,-55.36,v*s,.87,1.02,5.16,5.84+hash(j)*.26,'#4b6b3c','#7f9947')
  }
  const art=(u,v)=>hill(71.51-u,17.19+v,.09),rust='#884f39';
  const paint=pts=>{
   for(let j=1;j<pts.length;j++){
    const [x,y]=pts[j-1],[u,v]=pts[j],r=.43/hypot(x-u,y-v);
    const a=(y-v)*r,b=(u-x)*r;
    gable([art(x-a,y-b),art(x+a,y+b),art(u+a,v+b),art(u-a,v-b)],rust)
   }
  };
  if(s<0){
   paint([[10,6],[7,8],[6.9,11],[4.7,14]]);
   paint([[7,8],[5,6.5],[3,4.6]]);paint([[9,6],[11.7,10],[12.4,10.8]]);paint([[9,6],[8.6,4.1],[10.2,1.9]])
  }else{
   paint([[11.2,7.3],[7,7.7],[6.8,11.3],[3.5,13.9]]);
   paint([[8,7.2],[5.3,5.3],[4.6,3.3]]);paint([[9,2.3],[10.3,7.7],[8.5,10.8],[9.9,12.7]])
  }
  const y=s<0?5.2:7.72;
  gable(range(0,TAU,9,t=>art(12.3+cos(t),y+sin(t))),rust);
  for(const v of [6.48,15.96]){
   const pt=(d,h,t=0)=>point(d,s*(v+t),h);
   for(const [a,b,hi,lo] of gymFlights){
    for(const z of [.42,1.69]){
     const l=z===.42?.49:.14;
     gable([pt(a,hi+z,l),pt(a,hi+z,-l),pt(b,lo+z,-l),pt(b,lo+z,l)],z===.42?cream:metal);
     for(const q of [-l,l])gable([pt(a,hi+z,q),pt(b,lo+z,q),pt(b,z===.42?0:lo+1.52,q),pt(a,z===.42?0:hi+1.52,q)],z===.42?'#bda387':metal)
    }
    for(let j=0;j<=3;j++){
     const u=lerp(a,b,j/3),h=lerp(hi,lo,j/3);
     tile(p,-u,v*s,.18,.18,h+.29,h+1.69,metal)
    }
   }
   const a=gymFlights[0][1],b=gymFlights[1][0],z=gymFlights[0][3];
   rail(pt(a,0),pt(b,0),.98,.03,z+.42,'#bda387',cream);
   rail(pt(a,0),pt(b,0),.29,z+1.52,z+1.69,metal)
  }
 }
}
