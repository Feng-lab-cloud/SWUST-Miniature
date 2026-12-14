
// 东6、东7的两座门楼朝向中间的平台。本地 u 轴顺东门中轴，负 v 方向朝向叠水。
const twinDoors=[23,24],twinNames=['东6楼A座','东7楼A座'];
function twinMap(k){
 const projectTower=(u,v,z=0)=>axisPool(u+1.6,(k?-1:1)*(45.8+v),z);
 projectTower.slope=.578;return projectTower
}
function towerPlan(){
 const result=[];
 const panel=(points,h,kind,n)=>result.push({points,h,kind,n});
 for(const s of [-1,1]){
  panel([[12.45*s,-15.91],[23.8*s,-15.91],[23.8*s,15.35],[12.45*s,15.35]],36.3,'pier',9);
  // 外翼临广场的一边分三段后退。转角上是同一条红砖窗带。
  const rows=[[23.8,-15.91,15.35],[32.69,-13.95,14.1],[41.57,-9.72,13.29],[49.7,-2.85,10.3]];
  for(let j=1;j<rows.length;j++){
   const [a,b,c]=rows[j-1],[d,e,f]=rows[j];
   panel([[a*s,b],[d*s,e],[d*s,f],[a*s,c]],32.42,j===3?'end':'wing',8)
  }
  panel([[33.2*s,12.9],[45.8*s,11.6],[45.8*s,24.25],[33.2*s,24.25]],21.57,'rear',5)
 }
 return result
}
const towerParts=towerPlan();
function brickBay(a,b,h,kind,n,edge,span,face,floorH){
 const pt=(t,z=0)=>rise(mixPoint(a,b,t),z);
 const facade=kind==='pier',wing=kind==='wing'||kind==='end',outside=kind==='rear';
 const paint=face?'#c68572':'#ad7370',back=face?'#ad786e':'#855e60';
 const stone=face?'#dec6ac':'#beada4',band=face?'#edd5b9':'#d7bbad';
 const lit=face?'#a9c6cc':'#89a9bc',night=face?'#344853':'#3e3e53';
 const long=!(edge%2);
 const count=facade?(long?3:6):long?(wing?3:4):max(3,round(span/4.37));
 occlude(wall(a,b,h,facade?paint:back,floorH));
 const dz=(h-.96)/n;
 wall(a,b,floorH+1.11,'#826560',floorH);
 const inc=wing&&long&&edge===0;
 for(let k=0;k<n;k++){
  const z=k*dz+.33;if(z<floorH)continue;
  const high=z+dz-.56,low=z+1.22;
  if(!facade||k%2===1){
   wall(a,b,z+.97,inc&&k>3?(face?'#b05439':'#9e4e3e'):paint,z+.12);
   if(quality>2.12)line([pt(0,z+.16),pt(1,z+.16)],.081,'#8046328c')
  }
  if(inc){
   wall(a,b,high,'#634244',low-.18);
   if(k>3)wall(a,b,z+.43,'#bb573e',z+.06);
   if(k===3)wall(a,b,high+.38,band,high+.03)
  }
  for(let j=0;j<count;j++){
   const gap=facade?.257:inc?.055:outside?.12:.178;
   const l=(j+gap)/count,r=(j+1-gap)/count;
   const entry=k===0&&j===floor(count/2)&&!facade;
   const seed=hash(867*j+576*k+15*edge+43*count);
   const base=entry?z:low;
   const glass=color(night,lit,.11+.42*seed);
   wall(pt(l),pt(r),high,stone,base-.12);
   wall(pt(l+.041/count),pt(r-.041/count),high-.13,glass,base+.045);
   line([pt(l,high),pt(r,high)],.175,'#583d3ca4');
   line([pt(l,base-.13),pt(r,base-.13)],.185,band);
   if(quality>1.32){
    line([pt((l+r)/2,base),pt((l+r)/2,high)],.122,'#e2d9c8');
    line([pt(l,high-.58),pt(r,high-.58)],.107,'#e5e3d49c');
    if(seed>.57)wall(pt(l+.06/count),pt((l+r)/2),high-.67,'#cce0df57',base+.23)
   }
   if(glow&&seed>.617)wallGlow(pt(l,base),pt(r,base),high-base-.18)
  }
  const strip=facade?.204:k===3?.48:.253;
  line([pt(0,z+dz),pt(1,z+dz)],strip,band);
  if(quality>1.7)line([pt(0,z+dz-.2),pt(1,z+dz-.2)],.136,'#542f358a')
 }
 if(inc){
  for(let k=0;k<=count;k++){
   const a=k/count;
   line([pt(a,16.23),pt(a,h-.8)],.268,'#ce6945')
  }
 }
 if(facade){
  for(let u of [.036,.963])line([pt(u,floorH+1.1),pt(u,h-.41)],.39,stone)
 }
 wall(a,b,h-.1,stone,h-.86);
 line([pt(0,h-.85),pt(1,h-.85)],.31,'#643e446b');
 line([pt(0,h-.53),pt(1,h-.53)],.18,'#fff4dd')
}
function towerBlock(p,part){
 const {points,h,kind,n}=part,base=points.map(([u,v])=>p(u,v));
 const cw=(base[1][0]-base[0][0])*(base[3][1]-base[0][1])-(base[1][1]-base[0][1])*(base[3][0]-base[0][0])>0;
 for(let i=0;i<4;i++){
  const k=(i+1)%4;
  const a=base[i],b=base[k];
  if((a[0]-b[0])*(cw?1:-1)<.02)continue;
  const span=hypot(points[i][0]-points[k][0],points[i][1]-points[k][1]);
  brickBay(a,b,h,kind,n,i,span,a[0]>b[0]?a[1]>=b[1]:b[1]>=a[1],p.floorH||0)
 }
 const lid=base.map(a=>rise(a,h));
 polygon(lid,season===3?'#eef2ef':kind==='rear'?'#969a9c':'#c19288');occlude(lid);
 const colorRim=season===3?'#fffdfa':'#efd5be';
 line([...lid,lid[0]],.56,colorRim);
 if(kind==='end'||kind==='rear'){
  for(let f of [.27,.51,.75]){
   let l=mixPoint(lid[0],lid[3],f),r=mixPoint(lid[1],lid[2],f);
   line([l,r],.18,'#ffe1bc80')
  }
 }
}
function skyGallery(p){
 const near=p(0,-1)[1]>p(0,1)[1]?-1:1;
 const lo=19.7,hi=32.35;
 // 梁下留空。人在高台和两侧通道上可以看穿门洞。
 for(let s of [-near,near]){
  for(let u of [-10.19,10.19]){
   const start=p(u,s*9.54);
   pier(start,lo-.13,1.18,'metal',9.6)
  }
 }
 const soffit=polygonAt(p,25.16,26.72,lo);
 polygon(soffit,'#564b4b');occlude(soffit);
 const pt=(u,z=0)=>p(u,near*13.36,z);
 const a=pt(-12.6),b=pt(12.6);
 occlude(wall(a,b,hi,'#736861',lo-.41));
 for(let j=0;j<3;j++){
  const z=lo+.39+j*4.02;
  wall(a,b,z+3.91,'#2d3e4d',z+.09);
  for(let i=0;i<15;i++){
   const u=lerp(-12.43,12.43,i/15),r=u+1.67;
   const w=hash(557*j+i*38+109);
   wall(pt(u),pt(r-.088),z+3.39,color('#324857','#a6bcc1',.22+.47*w),z+.24);
   if(glow&&w>.78)wallGlow(pt(u,z+.2),pt(r-.15,z+.2),2.83);
   line([pt(u,z+.11),pt(u,z+3.71)],.15,'#dbd8d0')
  }
  for(let l of [1.72,3.52])line([pt(-12.5,z+l),pt(12.5,z+l)],.133,'#cdd6d6');
  line([pt(-12.51,z),pt(12.51,z)],.398,'#efe6d1')
 }
 for(let i=-6;i<=6;i++){
  const u=i*2.03;
  line([pt(u,lo-.09),pt(u,hi+.13)],.348,'#ddd6c6');
  if(quality>1.47)line([pt(u+.21,lo-.09),pt(u+.21,hi-.13)],.114,'#43343599')
 }
 for(let z of [lo-.29,hi-.13]){
  line([pt(-12.7,z),pt(12.7,z)],.66,'#e4decc');
  line([pt(-12.7,z-.4),pt(12.7,z-.4)],.32,'#3d3840')
 }
 const lid=polygonAt(p,25.1,26.68,hi);
 polygon(lid,season===3?'#e8efeb':'#a3958c');occlude(lid);
 // 斜向百叶与上层挑檐之间透出天空。
 line([p(-11.96,near*8.27,39.21),p(13.8,near*8.27,39.21)],.53,'#676367');
 for(let j=-8;j<=8;j++){
  const u=j*1.49;
  line([p(u,near*12.97,hi+.15),p(u+1.8,near*8.27,39.21)],.69,'#5c5c63');
  line([p(u-.16,near*12.97,hi+.32),p(u+1.67,near*8.27,39.21)],.33,'#f3f0df')
 }
}

// 顶盖从两座楼梯间悬挑出来，中部天窗下可见平行格栅。
function twinCanopy(p){
 const winter=season===3;
 const rim=(u,v,z=0)=>p(u,v,42.91-2.75*(u/29.54)**2+z);
 for(const u of [-21,-14,14,21])for(let v of [-12.5,0,12.5]){
  const base=p(u,v,36.23),top=rim(u,v,-.51);
  line([base,top],1.23,'#66626a');line([shift(base,-.15,0),shift(top,-.15,0)],.63,'#dadcd4')
 }
 const edge=(s,h=0)=>range(-29.46,29.46,48,u=>rim(u,18.84*s,h));
 const poly=h=>[...edge(-1,h),...edge(1,h).reverse()];
 const opening=range(0,TAU,64,t=>rim(10.38*cos(t),7.16*sin(t),.13));
 const front=p(0,-1)[1]>p(0,1)[1]?-1:1;
 const lineSide=edge(front,-1.39);
 {
  const surface=path(poly(0));surface.closePath();
  const hole=path(opening);hole.closePath();surface.addPath(hole);
  const sign=p(-1,0)[1]>p(1,0)[1]?-1:1;
  const end=sign*29.46;
  occlude(wall(rim(end,-18.84),rim(end,18.84),0,'#71848c',-1.39));
  fill(surface,winter?'#f1f4ed':'#8aa6b3');occlude(surface);
  c.save();c.clip(surface,'evenodd');
  for(let u=-28.41;u<29.13;u+=1.48){
   line([rim(u,-18.89),rim(u,18.89)],.24,'#d2dfdbb9');
   line([rim(u+.19,-18.89),rim(u+.19,18.89)],.13,'#5969786e')
  }
  for(let v of [-16,-8,0,8,16])line(range(-29.4,29.4,42,u=>rim(u,v)),.195,'#364e5c4f');
  line([...poly(0),poly(0)[0]],.61,'#f4f1de');
  c.restore();
  polygon(opening,'#38515c','#d0d4cb',.76);
  clip(opening,()=>{
   for(let i=-10;i<=10;i+=2.48){
    line([rim(i,-8),rim(i,8)],1.23,'#637a87');
    line([rim(i-.21,-8,.21),rim(i-.21,8,.21)],.86,'#d8dfdd')
   }
  })
 }
 const border=[...edge(front),...lineSide.slice().reverse()];
 polygon(border,'#657181');occlude(border);
 for(let s=-29;s<=29;s+=1.88)line([rim(s,front*18.84),rim(s,front*18.84,-1.37)],.094,'#30364488');
 line(edge(front),.45,'#edeedf');line(lineSide,.33,'#c0c5c6');
 if(glow)line(lineSide,.566,'#ffdc928e',glow)
}
function twinBase(p){
 const z=gateRise;
 const front=polygonAt(p,24.86,32.46,z,0,-.65);

 if(!p.floorH)wall(p(-12.43,15.62),p(12.43,15.62),z,'#855f4e');
 polygon(front,season===3?'#eae8e1':'#c49e85');
 for(let u=-11;u<12;u+=2.4)line([p(u,-16.85,z),p(u,15.52,z)],.095,'#eedec8a3');
 for(let v=-16;v<15;v+=2.65)line([p(-12.31,v,z),p(12.31,v,z)],.093,'#f4e5cf9d');
 polygon(polygonAt(p,24.86,23.54,z,0,1.18),'#3a38494e');
}
function gardenCanopy(p){
 for(let u of [-14.6,-7.9,7.9,14.6]){
  const a=p(u,38.7);pier(a,gateRise-.68,1.12,'ivory');
  oval(...a,1.17,.47,'#30282947')
 }
 for(let u of [-9.8,9.8])pier(p(u,22.2),gateRise-.31,.8,'ivory');
 const band=(u,v,w,d,h)=>{
  const top=polygonAt(p,w,d,h,u,v);
  overhang(top,1.26,season===3?'#ebf1e9':'#b8b6ae','#807773','#dfd8c8');
 };
 band(0,17.8,24.9,6.7,gateRise);
 for(let s of [-1,1]){
  band(s*9.58,27.4,5.71,13.2,gateRise);
  for(let k of [6.98,12.24])latticeRail(p(k*s,21,gateRise),p(k*s,33.43,gateRise),1.13,6)
 }
 band(0,36.9,32.9,6.75,gateRise);
 // 楼后短廊接向环形庭院。起拱面分向铺板，顶上保留金属分缝。
 const near=p(1,0)[1]>p(-1,0)[1]?1:-1;
 for(let u=-14;u<=14;u+=7){
  for(let v of [34,39.5])pier(p(u,v),gateRise+4.4,.53,'metal',gateRise)
 }
 const lid=(u,v)=>p(u,v,gateRise+4.64+2.13*sqrt(max(0,1-((v-36.85)/4.42)**2))-.011*u*u);
 for(let i=0;i<12;i++){
  const u=near*(-17.52+2.92*i),next=u+near*2.92;
  const a=range(32.46,41.21,14,v=>lid(u,v)),b=range(41.21,32.46,14,v=>lid(next,v));
  const q=[...a,...b];
  polygon(q,season===3?'#dfe9ea':i<6?'#8dcad2':'#7ab0be','#c1e5e3',.095);occlude(q)
 }
 const gable=range(32.46,41.21,14,v=>lid(near*17.52,v));
 polygon(gable,'#839eab');line(gable,.27,'#d1e7e5')
}
function twinBuilding(p){
 // 先画靠后的外翼，再画玻璃连廊与较近的塔楼。
 const layers=towerParts.map(part=>{
  const pts=part.points.map(([u,v])=>p(u,v));
  return [pts.reduce((s,a)=>s+a[1],0)/4,()=>towerBlock(p,part)]
 });
 layers.push([p(0,0)[1],()=>skyGallery(p)]);
 for(const [,render] of layers.sort((a,b)=>a[0]-b[0]))render();
 twinCanopy(p)
}
function twinPair(){
 for(let k of [0,1]){
  const first=buildings.length,p=twinMap(k),[x,y]=p(0,0);
  ground(x,y,72,61,()=>twinBase(p));
  for(const part of towerParts){
   const foot=part.points.map(([u,v])=>p(u,v));
   const center=foot.reduce((sum,a)=>sum+a[1]/4,0);
   const block=item(x,y,78,76,()=>{},center,foot,()=>shadeGround(foot,part.h));
   block.actualHeight=part.h
  }
  item(x,y-17,84,83,()=>twinBuilding(p),y+18.79);
  const [u,v]=p(0,35.5);
  item(u,v-8,46,45,()=>gardenCanopy(p),y+(k?-16:24));
  markBuildings(first,twinNames[k],36.3);
  attachOutline(twinNames[k],polygonAt(p,25.19,26.68,19.28),13.24,y+13.8);
  attachOutline(twinNames[k],polygonAt(p,58.9,37.68,39.14),3.63,y+18.8)
 }
}
function twinHeight(d,v){
 const u=abs(d-1.6),b=abs(v)-45.8;
 if(u>13.6||b< -17.2||b>39.1)return 0;
 return gateRise*clamp((13.6-u)/1.44)*clamp((39.1-b)/22.74)
}
function studyTwin(p){
 // 在高台上取景。把台顶作为脚下的零标高，截去被地坪遮住的下部立面。
 const terrace=(u,v,z=0)=>p(u,v,z+gateRise);
 const ground=polygonAt(p,152,113,gateRise,0,-23.24);
 polygon(ground,season===3?'#e4eced':'#bc9889');
 for(let u=-75;u<=75;u+=3.2)line([terrace(u,-79),terrace(u,32.8)],.12,'#efddc7b3');
 for(let v=-77;v<32;v+=3.42)line([terrace(-75,v),terrace(75,v)],.132,'#f8ebd8c9');
 for(let u of [-43,0,43]){
  line([terrace(u,-79),terrace(u,-12)],.91,'#745f5b77')
 }
 for(let v of [-52,-32])line([terrace(-75,v),terrace(75,v)],.92,'#563e3b5a');
 const rim=[[49.7,10.3],[49.7,-2.85],[41.57,-9.72],[32.69,-13.95],[23.8,-15.91],[12.45,-15.91]];
 // 宽门廊两边的塔楼沿临广场一面折线后退。
 const lineFront=[...rim.map(([u,v])=>[-u,v]),...rim.slice().reverse()];
 let edge=lineFront.map(([u,v])=>terrace(u,v));
 const shadow=[...edge,...lineFront.slice().reverse().map(([u,v])=>terrace(u+9.6,v-6.3))];
 polygon(shadow,'#3b35424c');
 p.floorH=gateRise;
 twinBase(p);twinBuilding(p);
 const plaza=polygonAt(p,24.88,9,gateRise,0,-12.1);
 polygon(plaza,'#55454127');
 for(let s of [-1,1]){
  const q=terrace(18*s,-22.86);
  oval(...shift(q,1.28,.21),5.23,.51+p.slope*2.6,'#38343561');
  roofBox(p,s*18,-22.86,gateRise,7,7,1.16,['#8e7467','#73645d','#ebd7b8']);
  polygon(polygonAt(p,5.96,5.96,gateRise+1.2,s*18,-22.86),'#59633a');
  const bank=spriteBank;let img;
  try{spriteBank=new Map();img=foliage(5,s>0?1:5)}finally{spriteBank=bank}
  c.drawImage(img,q[0]-4.81,q[1]-17,9.62,16.3)
 }
}

