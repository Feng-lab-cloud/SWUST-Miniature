// 东8楼。弧形外边沿、内边沿分别拟合三次曲线，不按同心圆简化。
function cubic(a,b,c,d,t){
 let u=1-t;return [0,1].map(i=>u*u*u*a[i]+3*u*u*t*b[i]+3*u*t*t*c[i]+t*t*t*d[i])
}
function eastEight(){
 const arc=(t,f=0,z=0)=>eightPlan(t,f,(z+10)*eightHeight/10);
 const strip=(s,e,a,b,z=0,h=0,n=50)=>[...range(s,e,n,t=>arc(t,a,z)),...range(e,s,n,t=>arc(t,b,h))];
 const arcBase=strip(0,.395,0,1,-10,-10),rightArc=strip(.553,1,0,1,-10,-10);
 item(1181,815,74,41,()=>{},846,rightArc);
 occupied.push('M1087 854 L1099 830 L1176 793 L1234 803 L1215 842 L1185 871 L1127 870 L1110 895 L1098 893Z');
 ground(1164,846,112,65,()=>{
  const plaza='M1097 870 Q1109 800 1226 819 L1210 841 Q1192 851 1189 867 L1149 877 L1114 872 L1097 870Z';
  fill(plaza,'#e9e0ca');clip(plaza,()=>{
   for(let i=1000;i<1300;i+=3){
    line([[i,800],[i+113,876]],.21,'#998e794f');line([[i,800],[i-113,876]],.21,'#998e794f')
   }
  });
  let cx=1186,cy=866.5;
  // 半环形露天看台、径向通道、圆形铺地和红色方框。
  function stair(a,r){return [cx+r*cos(a),cy+r*.575*sin(a)]}
  function fan(r0,r1,a,b,f){polygon([...range(a,b,58,t=>stair(t,r0)),...range(b,a,58,t=>stair(t,r1))],f)}
  const s=2.58,e=5.86;
  fan(0,44,s,e,'#ddd3c3');fan(48,56,3,5.23,'#aa9b8a');
  for(let k=0;k<5;k++)fan(48+k*1.55,49+k*1.55,3,5.25,k%2?'#f4e5cf':'#c9bba3');
  fan(44,49,3,5.35,'#899090');
  line('M1126 889 Q1137 886 1139.5 867',5,'#899090');
  line('M1208 839 Q1224 845 1239 836',5,'#899090');
  let p='M1196 874 L1214 884 L1229 878 L1241 889 Q1227 900 1201 901 L1196 894 L1212 888 L1194 876Z';
  fill(p,'#f1e8d1');clip(p,()=>{for(let i=1180;i<1270;i+=3){line([[i,875],[i+40,902]],.39,'#cabca6');line([[i,875],[i-40,902]],.39,'#cabca6')}});
  mapDance();eightApron(eightPlan);eightInside(eightPlan);
  for(let [x,y] of [[1207,890],[1213,895],[1230,886],[1236,888]]){rect(x,y-4,.9,4,'#8b8271');rect(x,y-4,.42,4,'#fff2cd')}
 });
 // 从西向东展开的分翼，桁架上方留空。
 const rays=[[1040,856,1070,857,17],[1046,822,1085,833,14],[1118,791,1138,806,11.5],[1179,785,1181,815,21]];
 rays.forEach((a,i)=>eightWing(...a,i));
 block(1055,862.1,22,4,3,.08,5,'rib',{h:10.1});
 eastEightHall();
 block(1102,819,14,11,1,.6,3,'glass');
 item(1158,848,100,70,()=>{
  eightColonnade()
 },882,arcBase,()=>{line(range(.07,1,55,t=>arc(t,.9,-10)),1.66,'#2c344338')});
 drum(1108,878,16.7,9.5,5.9,3,'glass',.22,888)
}
function roofDome(x,y,rx,ry,tall,blue=false,r=.25){
 c.save();c.translate(x,y);c.rotate(r);
 for(let j=0;j<13;j++){
  let f=j/13;
  oval(-f*rx*.15,-tall*f,rx*sqrt(1-f*f*.89),ry*sqrt(1-f*f*.89),color(blue?'#3f8695':'#968f88',blue?'#b5eeef':'#f8e8cc',pow(f,.68)))
 }
 for(let k=-4;k<5;k++){let u=k/5;line(range(-1,1,16,t=>[rx*u*(1-.12*cos(t*1.57))-tall*.2*cos(t*1.57),ry*t*sqrt(1-u*u)-tall*cos(t*1.57)*sqrt(1-u*u)]),.41,'#ffffee89')}
 c.restore()
}
function keyBuildings(){
 placeModel('东8楼',eightHeight,eastEight);lakeDetails();
 placeModel('逸夫图书馆',22,yifuLibrary);
 // 主体育馆及看台
 placeModel('东区体育馆',27.6,eastGym);
 placeModel('东区运动场',7.3,eastFieldStructures);
 // 一座扇形餐厅及廊道。
 const F=(a,r,z=0)=>[1162+r*cos(a),623+r*.55*sin(a)-z];
 const fan=(s,e,r,d,z,h)=>[...range(s,e,24,a=>F(a,r,z)),...range(e,s,24,a=>F(a,d,h))];
 const diningStart=buildings.length;
 item(1162,639,70,44,()=>{
  let s=.56,e=2.66;
  for(let j=0;j<3;j++){
   let r=64-j*13,z=9.34+j*2.48;
   let front=fan(s,e,r,r,j*2,z);occlude(front);polygon(front,'#58717a');
   for(let a=s;a<e;a+=.081){
    let col=j===0&&abs(a-1.5)<.42?'#3c5451':'#dacdb2';
    line([F(a,r,j*2),F(a,r,z)],.89,col);
    line([F(a+.039,r,j*2),F(a+.039,r,z)],.27,'#c6ded9');
    if(j===0&&round((a-s)/.081)%5===1){polygon(fan(a,a+.032,r,r,0,5.63),'#415b55');line([F(a,r,0),F(a,r,5.45)],.39,'#d7cbac')}
   }
   for(let h of [z-1.56,z-3.73,z-5.29])line(range(s,e,48,a=>F(a,r,h)),h===z-3.73?1.06:.37,h===z-3.73?'#f1e6c7':'#b9ceca');
   polygon(fan(s,e,r+1,r-17,z,z),j%2?'#ddd2b7':'#f6e9d1');
   polygon(fan(s,e,r-7,r-10,z,z),'#6d9fab');
   for(let k=0;k<38;k++){
    let a=lerp(s,e,k/38);
    line([F(a,r-1,z),F(a,r-11,z)],.32,'#8b846c60');
    if(k%2===0)line([F(a,r-7,z),F(a,r-10,z)],.48,'#f2ecd8');
    if(glow&&k%3===0)polygon(fan(a,a+.047,r,r,z-.35,j*2+.32),'#ffcf7b',null,0,glow)
   }
   line(range(s,e,40,a=>F(a,r,z-.8)),.42,'#d4ac82');
  }
  const ridge=(u,v,z=0)=>[1161+u+v*.188,619+v*.89-z];
  const cap=polygonAt(ridge,12.66,40.7,12.7,0,22.15);
  let wall0=[ridge(-6.3,42.5),ridge(6.3,42.5),ridge(6.3,42.5,12.7),ridge(-6.3,42.5,12.7)];
  polygon(wall0,'#47666b','#e8d7b9',.66);occlude(wall0);
  for(let i=-5.7;i<=5.8;i+=1.65)line([ridge(i,42.5,0),ridge(i,42.5,12.55)],.37,'#e5ded0');
  for(let i of [1.1,4.7,7.45,10.6])line([ridge(-6.3,42.5,i),ridge(6.3,42.5,i)],.51,'#e6e4cb');
  polygon(cap,'#e8e2d4','#fff0cf',.65);occlude(cap);
  for(let k=2.8;k<41;k+=3.6)line([ridge(-5.7,k,12.9),ridge(5.7,k,12.9)],.42,'#9f9581');
  for(let v of [21,33]){polygon(polygonAt(ridge,7.45,6.8,13.1,0,v),'#82adb4','#526e78',.45);for(let a of [-1.93,0,1.93])line([ridge(a,v-3.2,13.36),ridge(a,v+3.2,13.36)],.37,'#efe7cc')}
  polygon(polygonAt(ridge,15.42,3.82,5.1,0,44.1),'#e6dab6','#faf4d7',.4);
  for(let u of [-7,7])line([ridge(u,45.1),ridge(u,45.1,5.14)],.8,'#e7d8b3');
  if(quality>1){c.save();c.translate(...ridge(0,42.6,13.5));c.fillStyle='#a95221';c.font='bold 3.2px Microsoft YaHei,sans-serif';c.textAlign='center';c.fillText('五 洲 苑',0,0);c.restore()}
  if(glow)halo(...ridge(0,42.52,3.1),7.5,'#fac469')
 },660,fan(.56,2.66,65,0,0,0),()=>polygon(fan(.56,2.66,68,1,-2,-2),'#5045535e'));
 markBuildings(diningStart,'五洲苑',14.24);
}

// 东八后方的橙色圆厅。银灰色挑檐压住一圈通气格栅。
function eastEightHall(){
 const x=1085,y=807,rx=20,ry=11.52,h=17.5;
 const rim=(a,z=0,k=1)=>[x+rx*cos(a)*k,y+ry*sin(a)*k-z];
 const base=range(0,TAU,38,a=>rim(a));
 item(x,y-8,35,41,()=>{
  eightHallBody(x,y,rim,h,5.88/10.25);
 },821,base,()=>shadeGround(base,19.4))
}

// 操场上沿为阶梯看台，北端为低矮的长跨拱棚，两者与教学楼分开绘制。
function eastFieldStructures(){
 let a=[1817,1007],b=[1922,950],r=atan2((b[1]-a[1])/.578,b[0]-a[0]),len=hypot(b[0]-a[0],(b[1]-a[1])/.578);
 const p=project(1869.5,978.5,r),foot=polygonAt(p,len,11.2);
 item(1869,974,77,55,()=>{
  const end=len*.5;
  wall(p(-end,-6),p(-end,6),3.21,'#bcaf9d');
  occlude(wall(p(-end,6),p(end,6),3.23,'#b6a699'));
  for(let j=-end+3;j<end;j+=5.42){
   wall(p(j,6),p(j+2.7,6),2.63,'#585d63',.5);
   line([p(j+3.2,6),p(j+3.2,6,3.2)],.6,'#fff3d8')
  }
  for(let i=0;i<6;i++){
   let v=5-i*1.93,z=3.22+i*.83;
   const step=polygonAt(p,len,2.1,z,0,v);polygon(step,i%2?'#d4aaa3':'#e6c8bc');occlude(step);
   line([p(-end,v+1,z),p(end,v+1,z)],.52,'#ffeee0');
   if(i!==5)wall(p(-end,v-1),p(end,v-1),z+.85,'#977a76',z)
  }
  for(let t of [-end,-41,-17,17,41,end])line([p(t,6,3.4),p(t,-6,8.2)],1.35,'#eeeadd');
  for(let u of [-15,15])line([p(u,5,3.25),p(u,5,10)],1.1,'#eee2d9');
  roofBox(p,0,-.5,9.47,34,15.5,1.24,['#b6b3b2','#939499','#f2ede6']);occlude(polygonAt(p,34,15.5,10.72,0,-.5))
 },1009,foot,()=>shadeGround(foot,6.2)).actualHeight=7.3;
 const q=project(1983,965.8,.747),base=polygonAt(q,76,27);
 item(1983,960,56,42,()=>{
  for(let s of [-1,1])for(let k=-36;k<38;k+=8)line([q(k,s*13),q(k,s*13,8)],1.54,'#a49f9c');
  occlude(wall(q(-38,13),q(38,13),7,'#a6a6a5'));
  const at=(u,v)=>q(u,v,7.3+4.25*cos(PI*v/29.22));
  let cap=[...range(-14.3,14.3,27,v=>at(-39,v)),...range(14.3,-14.3,27,v=>at(39,v))];
  polygon(cap,season===3?'#f6f8f7':'#e1e3e2','#fbf6ec',.62);occlude(cap);
  for(let u=-38;u<40;u+=2.75)line(range(-14,14,24,v=>at(u,v)),.33,'#a3afb4');
  let end=[q(39,-14),q(39,14),...range(14,-14,28,v=>at(39,v))];
  polygon(end,'#b4bab9','#d8dcda',.56);occlude(end)
 },990,base,()=>shadeGround(base,9.27)).actualHeight=9.27
}
function eightHallBody(x,y,rim,h,ratio){
  const band=(z,top,k=1)=>[...range(0,PI,42,a=>rim(a,z,k)),...range(PI,0,42,a=>rim(a,top,k))];
  occlude(band(0,h));
  for(let i=0;i<54;i++){
   let a=PI*i/54,b=PI*(i+1.08)/54;
   wall(rim(a),rim(b),h,color('#a84c2e','#ffbc78',.14+.85*sin(a*.618)));
   if(i%3===0)line([rim(a,.2),rim(a,14)],.26,'#a958358b');
   if((i<10||i>33)&&i%2===0)line([rim(a,3),rim(a,5.12)],.52,'#783c2b')
  }
  polygon(band(14,16.9),'#6e7173');
  for(let k=0;k<5;k++)line(range(0,PI,42,a=>rim(a,14+k*.6)),.31,'#e3e3db');
  for(let k=0;k<33;k++)line([rim(k*PI/33,14),rim(k*PI/33,17)],.24,'#b7b4ac');
  for(let j=0;j<4;j++){
   let t=.56+j*.043;
   curtain(rim(t),rim(t+.045),.3,4.7,1,'#446371','#a0b1ac',1)
  }
  polygon([rim(.48,5.04),rim(.87,5.04),rim(.87,5.94),rim(.48,5.94)],'#af4127');
  polygon(band(16.96,19.34,1.11),'#959ca5');
  for(let j=0;j<42;j++)line([rim(j*PI/42,17,1.11),rim(j*PI/42,19.24,1.11)],.28,'#d6d7d2');
  const top=range(0,TAU,60,a=>rim(a,19.4,1.11));
  polygon(top,season===3?'#e9edec':'#b5bec8','#ebeddf',.88);occlude(top);
  for(let j=0;j<44;j++)line([rim(j*TAU/44,19.4,.5),rim(j*TAU/44,19.4,1.09)],.24,'#78849396');
  oval(x,y-19.44,10.25,10.25*ratio,season===3?'#e8ecee':'#a5afbf');
  if(glow)line(range(0,PI,36,a=>rim(a,16)),.48,'#ffe099',glow)
}
