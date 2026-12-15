// 林荫路朝向的入口、休息平台和两座天井。按井口分割体量，内壁和天井底部真实参与遮挡。
function orbitWestLibrary(mesh){
 const {mark,tile,rail,prism}=mesh;
 mark(11);
 const p=project(645.8,583,-.721),h=18.6,light='#f2e5d0',frame='#91837a';
 const wing=(a,b,c,d)=>tile(p,(a+b)/2,(c+d)/2,b-a,d-c,0,h,'#ccb39d','#a6b3bc',1,5,5);
 let edge=-42;
 for(const [u,w,v,d] of stackWells){
  const l=u-w/2,r=u+w/2;
  wing(edge,l,-19,19);
  wing(l,r,-19,v-d/2);
  wing(l,r,v+d/2,19);
  edge=r;
  tile(p,u,v,w,d,.01,.21,'#697459');
  const ring=polygonAt(p,w,d,0,u,v);
  for(let j=0;j<4;j++)rail(ring[j],ring[(j+1)%4],.68,h-.17,h+.49,frame,light)
 }
 wing(edge,38,-19,19);
 wing(38,42,-19,-5);wing(20,38,19,31);
 const deck=stackRoof(p);
 for(let k=0;k<deck.length;k++)rail(deck[k],deck[(k+1)%deck.length],.42,h-.36,h+.17,light);
 tile(p,28.6,10,18.8,40.9,h,h+.72,'#9e9281','#ddd4c6',0,1,5);
 tile(p,29.6,-5,19.9,6,h+.72,h+2.67,'#bba58c',light);
 tile(p,-9,-21.13,18.2,4.3,0,3.68,frame,'#cebda5');
 tile(p,-9,-19.42,17.95,1,3.67,8.34,'#405b63',frame,2,1);
 for(const u of [-17.61,-13.46,-4.63,-.52])tile(p,u,-19.98,.81,.73,3.64,8.17,light);
 tile(p,-9,-24.08,21.44,10.2,8.02,8.97,'#688393','#b2c6cc',0,1,5);
 for(const u of [-14,-9,-4])tile(p,u,-28.74,.18,.18,8.92,11.41,'#635553');
 stoneText(mesh,(u,v)=>p(-9-u,v),-28.9,15.29,9,11.95,2);
 for(const sign of [-1,1]){
  const u=-9+sign*12;
  for(const [v,z] of [[-26.81,2.75],[-41.6,1.29]]){
   tile(p,u,v,4.63,13.56,0,z,'#aa8d74','#c2b394');
   for(let k=-5;k<6;k+=2)tile(p,u,v+k,3.48,2.17,z,z+.85+hash(k+11)*.46,'#486337','#718744')
  }
 }
 const [x,y]=p(-8.93,-15);
 mesh.pins.set(11,{x,y,h,value:1e5})
}

// 西一楼前厅和折回的翼楼。门廊中央是六列蓝色玻璃，两边是浅色墙面与砖红色窗下墙。
function orbitWestFirst(mesh){
 const {mark,tile,prism,gable}=mesh;
 mark(13);
 const p=project(641,478,.739),light='#f6ead6',roof='#c3aca1',h=labHeight;
 const wing=(x,y,w,d)=>{
  tile(p,x,y,w,d,0,h,'#e9dbcb',roof,1,5,5);
  tile(p,x,y,w+.62,d+.61,h-.5,h+.19,light,roof,0,1,5,true)
 };
 wing(0,0,96,18);
 for(const [u,l,r] of [[-52,-19,23],[50,-12,22],[2,-35,-6]]){
  wing(u,(l+r)/2,17,r-l);
  tile(p,u-2.5,(l+r)/2,5.5,5.9,h+.2,h+1.51,'#be866c','#e9d9be');
  tile(p,u-2.5,(l+r)/2,2.82,3.05,h+1.51,h+2.22,'#93827a','#e9d9be')
 }
 for(const u of [-30,-18,28])tile(p,u,-4,4.46,3.25,h,h+1.52,'#9c867f','#dcd0c1');
 const panel=(a,b,lo,hi,ink,v=9.09,kind=0)=>gable([[...p(b,v),lo],[...p(a,v),lo],[...p(a,v),hi],[...p(b,v),hi]],ink,kind);
 for(const [a,b,n] of [[-43.46,-9,8],[13,41.48,7]]){
  for(let k=0;k<n;k++)for(let j=0;j<5;j++){
   panel(lerp(a,b,(k+.12)/n),lerp(a,b,(k+.88)/n),j*h/5+.52,j*h/5+1.58,
    j?hash(k*91+j*7)>.52?'#c17053':'#d9926e':'#d2b597')
  }
 }
 tile(p,2,9.06,22,.29,.45,h,light);
 tile(p,2,9.27,9.72,.26,5.37,22.21,'#263d61');
 for(const [l,r,n] of [[5.41,18.16,6],[19.34,21.92,1]]){
  for(let i=0;i<6;i++)for(let j=0;j<n;j++){
   const t=hash(i*743+j*98);
   const colorPane=(j===2&&i===3||i===1&&j===4)?'#243854':color('#1f4c93','#739fd1',t*.64+.15);
   panel(-2.67+i*1.55,-1.25+i*1.55,lerp(l,r,j/n)+.08,lerp(l,r,(j+1)/n)-.09,colorPane,9.43,t>.67&&j!==3?9:0)
  }
 }
 tile(p,2,9.23,10.4,.74,18.24,19.28,'#d3c6b5');
 tile(p,2,8.61,11.18,2.28,h-.33,h+.43,light);
 tile(p,2,9.36,21.76,.26,.11,5.48,'#263645','#819394',2,2);
 tile(p,2,11,23.88,4,.03,1.06,'#918578','#bbb09e');
 for(let i=0;i<6;i++)tile(p,-8.26+4.1*i,10.36,.84,.92,1.06,5.48,'#3d3532');
 for(let j=0;j<5;j++)tile(p,2,13.298+j*.596,23.92,.597,.01,1.06-j*.212,'#9b8d7d','#d8cbb7');
 prism(labPorch(p),5.25,6.73,'#d4c7b8','#eadfcd');
 for(let i=0;i<16;i++)panel(-7.27+1.25*i,-6.48+1.25*i,5.68,6.37,'#355f94',13.09);
 for(const s of [-1,1])orbitPlanter(mesh,...p(2+s*13.46,13.35),1.8)
}
function orbitPlanter({circle,gable},x,y,r){
 circle(x,y,r,0,r*.73,'#afa488','#594e34',0,1,10);
 for(let j=0;j<10;j++){
  const a=j*PI/5,tip=(t,d,z)=>[x+r*d*cos(t),y+r*d*sin(t)*AXIS_Y,r*z];
  const mid=tip(a,.63,1.47+hash(91*j)*.41);
  gable([tip(a,0,.71),tip(a+.32,.52,1.35),mid],j%2?'#387449':'#577839');
  gable([mid,tip(a+.32,.52,1.35),tip(a,1.23,1.08)],'#76914a')
 }
}

// 东五行政楼的短边门厅、玻璃转角及屋面设备。
function orbitAdmin(mesh,p){
 const {mark,circle,tile,prism,rail,gable}=mesh,light='#efd4bd',metal='#8fa0a6',glass='#488987';
 mark(7);
 tile(p,0,0,100,21,0,31,'#dfa98f','#a9adb0',1,8,5);
 tile(p,13.37,10.54,11.13,.51,.76,33.48,'#4d8587','#d1b398',2,8);
 for(const u of [-49.6,-46.51,7.3,19.17,46.84,49.53]){
  const tall=u>0&&u<20;
  tile(p,u,10.46,tall?1.25:.58,tall?2.21:.69,0,tall?34.76:31.28,light)
 }
 tile(p,13.24,10.1,13.15,2.44,34.01,35,light);
 tile(p,-35,0,22,17,31,32,'#c2947c','#ddc2a3');
 tile(p,12,-1,12,17,31,34.1,'#ce9984','#e4cab5');
 for(const side of [-1,1])tile(p,side*46.33,0,3.5,20,31,32.2,'#b18871','#efcfb7');
 for(const [u,v,n] of [[-11,-1,5],[30,-2,3]])for(const side of [-1,1]){
  const y=v+side*2.42;
  for(let i=0;i<n;i++){
   const x=u+3.64*(i-(n-1)/2);
   tile(p,x,y,2.62,3.06,31,32.87,'#918c8a','#dfdbd1');
   circle(...p(x,y),.86,32.83,32.99,'#757b79','#858582',0,1,8)
  }
 }
 const corner=p(47.55,-15.86);
 circle(...corner,6.05,0,26.9,glass,metal,2,7,24,false);
 for(let j=2;j<=7;j++)circle(...corner,6.15,j*3.77-.33,j*3.77+.12,'#637f82','#8b9f9f',0,1,24);
 tile(p,44.84,-13.19,8.74,5.63,0,26.3,glass,metal,2,7);
 const v=-15.53;
 tile(p,52.41,v,2.17,16,0,8.27,'#426265',metal,2,2);
 tile(p,53.61,v,.42,7.91,.1,3.61,'#213938',metal,2,1);
 for(const u of [53.97,58.94])for(const k of [-7.43,-2.86,2.86,7.43]){
  const x=u>57?1.06:.89;
  tile(p,u,v+k,x,x,.01,8.24,metal);
  if(u>57)for(const s of [-1,1]){
   const low=p(u,v+k),high=p(u+.3,v+k+s*1.57);
   gable([[...low,6.51],[...low,6.98],[...high,8.43],[...high,8.02]],'#bfc6bf')
  }
 }
 const plate=adminShade(p);
 prism(plate,7.95,8.71,'#6c8088','#93b9b8');
 for(let i=0;i<plate.length;i++)rail(plate[i],plate[(i+1)%plate.length],.25,8.52,8.89,'#e2e5da');
 for(let k=-23;k<=-7;k+=2.27)rail(p(49.83,k),p(58.94,k),.15,8.71,8.84,light);
 for(const s of [-1,1])for(let j=0;j<3;j++)orbitPlanter(mesh,...p(60.06+j*3.22,v+s*6.88),1.56);
 for(let i=0;i<3;i++){
  const x=1413+i*1.8,y=1075+i*1.06,h=i===1?14.5:13.5;
  circle(x,y,.16,0,h,'#848d8d',metal,0,1,6);
  gable([[x,y,h],[x-3.6,y-.53,h],[x-4.71,y+.12,h-.45],[x-4.71,y+.13,h-2.97],[x,y,h-2.69]],i===1?'#cf342a':'#b83230')
 }
}
