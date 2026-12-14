
// 九洲湖临水教学组团，四座窄长主楼垂直于曲线岸线。
// 玻璃转角、长檐、两侧小翼与弧形连廊按教学设施图和东二平台全景分开处理。
const libraryLanding='M1569 991 Q1568 993 1569 995 Q1572 999 1576 1000';
const teachingPromenade='M1377.5 1060 Q1376 1024 1416 1015 C1444 1010 1450 1005 1460 995 Q1494 981 1524 987 Q1547 993 1559 990 Q1567 988 1569 991';
function easternTeaching(){
 for(let [i,[x,y,r,len]] of lakeClassrooms.entries()){
  const start=buildings.length;
  const p=project(x,y,r),a=len/2,h=lakeRoofHeight,d=lakeDepth,base=polygonAt(p,len,2*d);
  // 远端围绕交通核分列的多边形小教室。
  for(let s of [-1,1]){
   let [u,v]=p(-a-8,s*10.9),width=12.4;
   const q=project(u,v,r+.04),poly=range(0,TAU,8,t=>q(width*cos(t+.36),12*sin(t+.36)));
   item(u,v-6,24,25,()=>{
    for(let j=0;j<8;j++){
     let l=poly[j],m=poly[j+1];if(l[0]<m[0])continue;
     let face=wall(l,m,12,l[1]>m[1]?'#e1c3a2':'#a69183');occlude(face);
     for(let z of [1,5,9]){
      let A=mixPoint(l,m,.19),B=mixPoint(l,m,.81);
      wall(A,B,z+1.76,'#405664',z);
      if(glow&&j%3===0)wallGlow(rise(A,z+.14),rise(B,z+.14),1.45);
      line([rise(l,z+2.05),rise(m,z+2.05)],.33,'#f8e9c9')
     }
    }
    let top=poly.map(t=>rise(t,12));
    polygon(top,season===3?'#e4e8eb':'#94a8b2','#faecd6',.82);occlude(top);
    line(top.slice(0,5),.49,'#f6e3c0')
   },v+7,poly,()=>shadeGround(poly,12)).actualHeight=12;
  }
  let [cx,cy]=p(-a-6,0);drum(cx,cy,7.4,4.3,20,3,'glass');
  item(x,y-10,56,60,()=>lakeClassroom(p,a,d,h,i),max(...base.map(t=>t[1])),base,()=>shadeGround(base,h)).actualHeight=h;
  markBuildings(start,'东'+(i+1)+'教学楼',h);
  const balcony=p(a,0);
  const terrace=range(0,TAU,32,t=>[balcony[0]+9.5*cos(t),balcony[1]+4.65*sin(t)]);
  ground(...balcony,15,12,()=>{
   polygon(terrace,'#e0d1b9','#fff0db',.71);
   oval(...balcony,7.2,3.45,'#b8b39f')
  })
 }
 lakeWalk()
}

function lakeWalk(){
 const path0=teachingPromenade,L=curve(path0),n=ceil(L.len/5.28);
 const at=(j,offset=0,z=0)=>{let [x,y]=L.at(j*L.len/n,offset);return [x,y-z]};
 const awning=(i,k,z)=>[...range(i,k,2,j=>at(j,-2.31,z)),...range(k,i,2,j=>at(j,1.85,z))];
 const lawn='M1408 1062 Q1438 1053 1469 1042 Q1493 1034 1523 1044 L1557 1050 L1441 1105 Q1436 1074 1408 1062Z';
 const south='M1384 1058 C1425 1057 1439 1050 1467 1042 C1500 1031 1517 1044 1552 1048 Q1579 1052 1597 1031';
 occupied.push(lawn);
 const apron=[...range(0,n,62,j=>at(j,-4)),...range(n,0,62,j=>at(j,3.88))];occupied.push(apron);
 ground(1483,1044,139,87,()=>{
  fill(lawn,lawnColor());fill(lawn,pattern(noiseCanvas,.45));
  line(south,5.4,'#69805189');line(south,3.92,'#e8dabd');line(south,2.44,'#fffbdf76');
  line(libraryLanding,8.66,'#b99b79');line(libraryLanding,7.62,'#eadcc5');
  line(path0,8.3,'#a69a84');line(path0,7.65,'#e9ddc7');line(path0,6.63,'#f8ebd490');
  for(let i=0;i<n;i++){
   line([at(i,-3.7),at(i,3.7)],.29,'#aa9782');
   line([at(i,3.74),at(i+1,3.74)],.37,'#fdf5db');
   if(i%4===0)oval(...at(i,3.44),.77,.49,'#b5b499')
  }
  const avenue='M1440 1112 L1560 1052';
  line(avenue,9.85,'#f1dcc1');line(avenue,8.35,season===3?'#e6e4dd':'#d1aa91');
  dash(avenue,6.65,'#eed0b8',[.54,11]);
  for(let i=0;i<9;i++){
   let j=i*11;oval(1445+j,1113-.5*j,3.74,1.46,'#6a8e44',-.4)
  }
 });
 for(let i=0;i<n;i++){
  const A=at(i),B=at(i+1);
  item(...A,15,17,()=>{
   for(let k of [-1.74,1.43]){
    const b=at(i,k),t=at(i,k,6.93);
    line([b,t],1,'#907967');line([shift(b,-.27,0),shift(t,-.27,0)],.74,'#fff5dd')
   }
   const face=[at(i,1.89,5.89),at(i+1,1.89,6.01),at(i+1,1.89,6.91),at(i,1.89,6.91)];
   const band=(i>=8&&i<=10)||(i>=16&&i<=20)||(i>=29&&i<=32);
   polygon(face,band?'#bb5442':'#ccbda7');occlude(face);
   line([at(i,1.89,5.87),at(i+1,1.89,5.87)],.24,'#9f8f77');
   if(band&&quality>1.8)dash([at(i+.18,1.89,6.41),at(i+.91,1.89,6.41)],.27,'#f1dcb6',[.45,.29]);
   if(i%3===1){
    const [x,y]=at(i+.25,3.35);
    oval(x+.56,y+.14,1.24,.48,'#42443649');rect(x-.72,y-.76,1.44,.91,'#a67351');
    oval(x,y-1,1,.54,season===3?'#f3efe2':'#687b37');if(season!==3)for(let j of [-.5,.3])oval(x+j,y-1.35,.48,.34,j>0?'#da6549':'#ee9b9c')
   }
   const top=awning(i-.07,i+1.06,6.94);
   polygon(top,season===3?'#f4f2e9':'#c2b7a5');occlude(top);
   for(let k of [-2.17,1.79])line([at(i,k,7.12),at(i+1,k,7.12)],.82,'#fffae5');
   line([at(i,-2,7),at(i,1.73,7)],.26,'#ebe3d1');
   if(glow){line([at(i,1.88,6.54),at(i+1,1.88,6.54)],.56,'#ffd68c',glow);if(i%3===0)halo(...at(i,.3,4.7),4.85,'#ffc46b')}
  },max(A[1],B[1])+3.7)
 }
 for(let i=1;i<12;i++){
  let s=i*10.54;tree(1444+s,1115-s*.5,2.68+i%3*.4,0)
 }
 for(let [x,y,k] of [[1431,1056,4],[1443,1054,2],[1480,1042,0],[1529,1050,4],[1515,1045,2],[1451,1087,1],[1545,1053,2],[1398,1053,4]])tree(x,y,3.6+hash(x)*1.4,k)
}

