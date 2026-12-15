function orbitLandmarks(mesh){
 const {prism,tile,rail,circle,gable,mark}=mesh;
 const ivory='#f7e9cd',metal='#75848f',light='#d3d5cb',glass='#6799a6',peach='#bc8363';
 mark(2);
 const p=project(1614,994,.69);
 for(const s of [-1,1]){
  const edge=u=>p(u*s,29+.0168*(u-20.5)**2);
  for(let j=0;j<9;j++){
   const l=8.21+2.72*j,r=l+2.72,a=edge(l),b=edge(r);
   const q=[p(l*s,23),p(r*s,23),b,a];
   prism(q,0,19,'#bcbeb4',ivory,2,4);
   rail(a,b,.62,18.2,19.47,ivory);
   rail(p(l*s,28.72),a,.56,0,19.48,ivory)
  }
 }
 tile(p,0,29.36,16.34,5.91,4.58,19.27,'#448698',ivory,2,2);
 orbitLibraryPorch(mesh,p);
 for(let i of [-7.81,7.81])tile(p,i,32.47,1.02,1.83,.05,19.36,ivory);
 circle(1613,991.9,19.73,18.9,30.61,'#749eaf',metal,2,3,42,false);
 for(let j=0;j<3;j++)circle(1613,991.9,20.85,20.8+j*3.62,21.31+j*3.62,ivory,light,0,1,52);
 for(let i=0;i<42;i++){
  const a=i*TAU/42,b=a+TAU/42;
  const pt=(r,t,z)=>[1613+r*cos(t),991.9+r*sin(t)*AXIS_Y,z];
  const l=pt(19.85,a,29.91),m=pt(22.45,(a+b)/2,34.92),u=pt(19.85,b,29.91);
  gable([l,m,[m[0]+.42,m[1]+.11,m[2]],[l[0]+.42,l[1]+.11,l[2]]],ivory);
  gable([u,m,[m[0]-.46,m[1]+.16,m[2]],[u[0]-.46,u[1]+.16,u[2]]],ivory);
  if(i%2===0)circle(...l.slice(0,2),.39,21,34.8,ivory,ivory,0,1,6)
 }
 circle(1613,991.9,18.46,30.31,35.13,'#536274',metal,2,1,48);
 circle(1613,991.9,22.91,34.54,36.25,ivory,'#a5b4b7',0,1,60,false);
 circle(1613,991.9,13.2,36.18,36.64,metal,'#668697',0,1,48);
 for(let j=0;j<18;j++)rail([1613,991.9],yifuRadial(j*PI/9,0,.58),.33,36.6,36.89,light);
 circle(1613,991.9,3.46,36.73,38.21,ivory,glass);
 mark(3);
 const gym=project(1994,1044,-.72);
 orbitArena(mesh,gym);
 orbitGymBank(mesh,gym);
 for(let i=0;i<2;i++){
  mark(23+i);
  const q=twinMap(i);
  tile(q,0,-.2,25.43,26.7,19.28,32.58,glass,'#b9cccb',2,3,5);
  tile(q,0,-.2,27.75,28.66,32.32,33.22,ivory,light);
  for(const side of [-1,1]){
   const [x,y]=q(side*18.8,1);
   circle(x,y,7.81,33.1,36.92,'#ccc1b4',light,2,1,30);
   circle(x,y,7.18,36.9,37.19,ivory,'#7fb9c0',0,1,30);
   tile(q,side*8.9,-1,1.29,20.19,9.48,19.25,'#969aa1');
   tile(q,side*15.28,0,1.87,26.86,34.33,38.57,ivory)
  }
  tile(q,0,-1,36.4,5.08,37.28,38.26,ivory,light,0,1,5)
 }
 mark(10);
 const gate=project(1750,1192,-.715);
 orbitGateStone(mesh,gate);
 for(const sign of [-1,1]){
  for(let i=0;i<4;i++){
   const u=sign*(24.5+i*9.36),v=11+i*5.06;
   const q=project(...gate(u,v),-.715+sign*.47);
   tile(q,0,0,8.48,3.64,0,.76,'#857960','#dfd9bc');
   tile(q,0,0,7.45,2.88,.76,9.8+i*.27,'#b7a583','#ebe1c8');
   if(i)rail(gate(u-sign*9.36,v-5.06),gate(u,v),.7,.35,8.77,glass,glass,2)
  }
 }
 mark(18);
 const sculpture=project(1550,1085,.76);
 for(let i=0;i<4;i++)tile(sculpture,0,0,28-i*1.88,28-i*1.88,i*.48,i*.48+.51,'#a29895','#eee5d0');
 circle(1550,1085,2.57,1.92,23.77,metal,light);
 for(let i=0;i<6;i++){
  const r=4.51+sin(i*.61)*2.22;
  circle(1550,1085,r,12.3+i*2.27,13.39+i*2.27,metal,'#ccd2d1',0,1,27)
 }
 circle(1550,1085,3.28,23.72,26.27,light,ivory);
 mark(1);
 for(const [x,y,h] of [[1225,931,13.2],[1230.6,930,14.3]]){
  circle(x,y,.23,0,h,peach,ivory,0,1,7);
  gable([[x-2.74,y,2.27],[x+.37,y,h],[x+2.84,y,2.68]],ivory)
 }
 mark(-1);
 const w=project(1356,884,.67);
 for(const i of [-5.7,5.7])for(const j of [-4.3,4.3])circle(...w(i,j),.38,0,5.72,'#704a39');
 const corners=polygonAt(w,18,13);
 for(let i=0;i<4;i++)gable([[...corners[i],5.33],[...corners[(i+1)%4],5.33],[...w(0,0),9.2]],i%2?'#445968':'#687782')
}
function orbitStairs({prism,tile,circle,rail,gable,mark}){
 const ivory='#f2e4cc',stone='#ae9281',sand='#d1b99e';
 function flight(p,list,lo,hi){
  let prev=list[0][0];
  for(const [a,b,top,bottom,n] of list){
   const box=(u,v,h,edge)=>{
    if(v<=u)return;
    const points=[p(u,lo),p(u,hi),p(v,hi),p(v,lo)];
    prism(points,.02,h+.06,stone,edge?sand:'#dac5ae',0,1,0,true);
    if(edge)rail(p(v,lo),p(v,hi),.16,h+.05,h+.12,ivory)
   };
   box(prev,a,top,false);
   for(let j=0;j<n;j++)box(lerp(a,b,j/n),lerp(a,b,(j+1)/n),lerp(top,bottom,j/n),true);
   prev=b
  }
 }
 mark(stairStart);
 for(const side of [-1,1]){
  flight(hillP,hillFlights,3.09*side,13.26*side);
  for(let j=0;j<43;j++){
   const d=3+j*1.86,h=stepZ(hillFlights,d);
   tile(hillP,d+.87,side*2.7,1.91,.51,0,h+.72,'#927a64',ivory,0,1,0,true);
   tile(hillP,d+.87,side*16.3,1.94,6.38,0,h+.23,'#899259','#9ba85a',0,1,0,true)
  }
 }
 // 沿阶梯边缘布置细立柱、连续坡扶手与绿篱，阴面保留立面接缝。
 for(const side of [-1,1]){
  for(const v of [3.35,12.92]){
   const width=v<4?.082:.11;
   for(let j=0;j<=22;j++){
    const u=2+j*3.65,z=stepZ(hillFlights,u);
    tile(hillP,u,side*v,width*2,width*2,z+.03,z+1.96,'#687373','#d5dbd0',0,1,0,true);
    if(j===22)continue;
    const q=stepZ(hillFlights,u+3.65);
    for(const h of [.98,1.91]){
     const a=hillP(u,side*v-width),b=hillP(u,side*v+width),c=hillP(u+3.65,side*v+width),d=hillP(u+3.65,side*v-width);
     gable([[...a,z+h],[...b,z+h],[...c,q+h],[...d,q+h]],h>1?'#ebebdb':'#b4bfb9');
     for(const [p,r] of [[a,d],[b,c]])gable([[...p,z+h],[...p,z+h-.155],[...r,q+h-.155],[...r,q+h]],'#78857d')
    }
   }
  }
  for(let j=0;j<37;j++){
   const u=1+j*2.24,h=stepZ(hillFlights,u);
   const [x,y]=hillP(u,side*(16.68+hash(j*43)));
   circle(x,y,1.04+hash(j*131)*.45,h+.035,h+.61+hash(j*91)*.62,'#5a7946',j%3?'#8ca75d':'#a7b969',0,1,7,true)
  }
 }
 tile(hillP,-3,0,12,26.51,0,hillTop,stone,sand);
 mark(stairStart+1);
 for(const s of [-1,1]){
  const d=(u,v)=>axisPool(u*s,v);
  for(const side of [-1,1]){
   flight(d,s>0?eastFlights:innerFlights,side*6.53,side*17.88);
   for(let j=0;j<14;j++){
    const u=14.53+j*3.47,h=axisLevel(s*u,10);
    if(h>.05)tile(d,u,side*19.48,3.5,2.95,.01,h+.19,'#8f836f','#a7af71',0,1,0,true)
   }
  }
  for(let i=0;i<15;i++){
   const u=14.49+i*3.36,h=stepZ(s>0?eastFlights:innerFlights,u);
   tile(d,u,0,3.39,10.61,0,h+.13,'#9ecbcc','#6ca4ad',0,1,0,true);
   for(const l of [-1,1])tile(d,u,5.69*l,3.39,.86,0,h+.56,stone,ivory,0,1,0,true)
  }
 }
 tile(axisPool,0,0,26,56.5,0,gateRise,stone,'#dccfbf',0,1,5);
 mark(2);
 const library=project(1614,994,.69),west=project(645.8,583,-.721),gym=project(1994,1044,-.72);
 flight((u,v)=>library(v,u),libFlights,-7.16,7.16);
 tile(library,0,32.12,14.33,4.61,0,4.67,stone,ivory);
 mark(11);flight((u,v)=>west(v,-u),westFlights,-17.78,-.22);
 mark(3);for(const sign of [-1,1])flight((u,v)=>gym(-u,v*sign),gymFlights,6.52,15.94);
 mark(15);
 const center=(t,r,z)=>[1186+cos(t)*r,866.5+sin(t)*r*.575,z];
 const ray=(t,r)=>center(t,r,danceLevel(r,t));
 circle(1186,866.5,16.21,-7.02,-6.58,stone,ivory,0,1,60,false);
 for(let j=0;j<80;j++){
  const a=j*TAU/80,b=(j+1)*TAU/80;
  gable([center(a,11.86,-6.51),center(a,13.1,-6.51),center(b,13.1,-6.51),center(b,11.86,-6.51)],'#66686b');
  let r=15.94;
  for(let [l,h] of danceProfiles){
   if(l>r)gable([ray(a,r),ray(a,l),ray(b,l),ray(b,r)],sand);
   for(let k=0;k<5;k++){
    const u=lerp(l,h,k/5),v=lerp(l,h,(k+1)/5);
    const m=ray(a,v),n=ray(b,v),f=ray(a,u),g=ray(b,u);
    if(a>=danceStart&&b<=danceEnd&&!danceGaps.some(t=>abs(t-a)<.079)){
     const r1=[f[0],f[1],m[2]],r2=[g[0],g[1],n[2]];
     gable([f,r1,r2,g],'#986d51');
     gable([r1,m,n,r2],k===4?'#f0ddc0':'#c49975')
    }else gable([f,m,n,g],k%2?'#d3b595':'#e2ceb0')
   }
   r=h
  }
 }
 circle(1186,866.5,1.27,-6.61,-6.41,'#9e4949','#d34136');
 for(let j of [-1,1]){
  const p=project(1186,866.5,.745);
  rail(p(-8,j*8),p(8,j*8),.45,-6.59,-6.44,'#b44737');
  rail(p(j*8,-8),p(j*8,8),.45,-6.59,-6.44,'#b44737')
 }
}
