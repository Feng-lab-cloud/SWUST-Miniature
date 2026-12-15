// 交通与行人都是情景动画，不代表实际班次或人数。
let waterMask=null;
function wet(x,y){return waterMask[(gridIndex(x,y))*4+3]>24}
const actorGroups=[],actors=[],rides=[],ducks=[],boats=[],reeds=[],walkColors=['#e76639','#fac257','#2e5263','#f8eee1','#448c94','#3776a5','#d2636d','#fffaf1','#812f3c','#61b468'];
const busRoute='M1014 923 C972 883 962 819 997 773 Q1009 778 1024 766 Q1029 759 1040 759 C1080 754 1236 751 1304 786 L1394 828 L1560 913 Q1573 922 1543 926 Q1495 911 1387 935 Q1245 970 1237 1059 Q1086 979 1014 923Z';
function initLife(){
 const water=use(makeCanvas(W,H),true);water.translate(-leftEdge,0);
 for(let d of waters)fill(d,'#000',water);
 line(stream,5,'#000',water);
 for(let shape of poolMasks())polygon(shape,'#000',null,0,water);
 for(let d of roads){water.globalCompositeOperation='destination-out';line(d,12,'#000',water)}
 water.globalCompositeOperation='source-over';
 const pier=project(1356,884,.67),steps=project(1614,994,.69);
 for(let shape of [polygonAt(pier,31,3.75,0,14.5,-.7),polygonAt(pier,15,11),polygonAt(steps,66,18,0,0,34)])polygon(shape,'#000',null,0,water);
 for(let [x,y] of [[1117,941],[1208,883],[957,1100]])water.clearRect(x-7,y-7,14,14);
 water.globalCompositeOperation='source-over';water.fillStyle='#000';let outside=new Path2D(campus);outside.rect(leftEdge,0,W,H);water.fill(outside,'evenodd');
 waterMask=water.getImageData(0,0,W,H).data;water.canvas.width=0;
 for(let [list,ratio,dist] of [[roads,31,5.45],[alleys,29,3.28],[walks,29,.85],[['M1116 858 C1123 837 1158 821 1209 825','M1134 871 Q1136 814 1207 840','M1185 866 L1211 886 L1228 897','M1118 842 Q1154 806 1220 819','M1135 874 C1123 832 1172 821 1211 840','M1451 1116 L1499 1092 L1564 1057','M1030 924 Q1095 905 1120 886'],13,.76]]){
  list.forEach((d,k)=>{
   const a=curve(d);let count=max(1,floor(a.len/ratio));
   actorGroups.push({curve:a,from:actors.length,to:actors.length+count});
   for(let i=0;i<count;i++){
    let bike=list===roads&&rand()<.23,offset=dist*(rand()<.5?-1:1),dir=offset>0?1:-1;
    actors.push({a,offset,dir,bike,color:pick(walkColors),hair:pick(['#352738','#422e2e','#513132','#252136']),speed:bike?6.3+rand()*2.5:2.62+rand()*1.67,start:(i+rand())*a.len/count,phase:rand(),pack:rand()<.51})
   }
  })
 }
 for(let [i,d] of [hillRoad,ring,eastRoad,avenue,mainGate,frontDrive,roadWest,mainWest,roads[12],roads[17],roads[21]].entries()){
  let a=curve(d);
  for(let j=0;j<a.len/225;j++){
   let dir=j%2===0?1:-1;rides.push({a,dir,start:a.len*rand(),speed:11+rand()*8,color:pick(['#f8efe2','#ba503b','#f1e7dc','#406372','#e8b347','#455663']),bus:false})
  }
 }
 // 两辆环行校车沿校图中的道路行驶。
 let a=curve(busRoute);
 for(let i=0;i<2;i++)rides.push({a,dir:i?-1:1,start:i?a.len*.43:a.len*.85,speed:13.3,bus:true,color:i?'#408b7c':'#ef9936'});
 for(let r of rides)if(r.bus)r.route=shuttleCycle(r);
 const pools=[bigLake+' '+islet,libraryLake,backPond],areas=[[1114,850,272,121],[1384,980,217,75],[1005,772,115,72]];
 const g=use(makeCanvas(1,1));
 for(let j=0;j<pools.length;j++){
  let p=path(pools[j]),[x,y,w,h]=areas[j];
  for(let i=0;i<w*h*.044;i++){
   let X=x+rand()*w,Y=y+rand()*h;
   if(g.isPointInPath(p,X,Y,'evenodd')&&g.isPointInPath(p,X+4,Y,'evenodd'))ripples.push([X,Y,rand()*6.28,rand()*2.1+1])
  }
 }
 ducks.push(curve('M1238 950 C1262 953 1282 943 1302 929 S1345 890 1326 882 Q1306 875 1280 901 L1260 935 Q1257 942 1238 950Z'),curve('M1438 1032 Q1504 1000 1548 1015 Q1589 1033 1541 1028 Q1487 1015 1438 1032Z'))
}
const pedestrianHeight=5.49;
function person(x,y,a,t,dir,study=false){
 let s=sin(t*a.speed*2.7+a.start),step=abs(s)*.61;
 if(!study)pedestrianShadow(x,y,pedestrianHeight,frameLight||lighting(),a.bike);
 if(!study&&scale<1.32){rect(x-.52,y-3,1.4,2.9,a.color);rect(x-.52,y-4.5,1.42,1.42,a.hair);return}
 const pants=a.phase>.66?'#374b62':'#403b49';
 if(a.bike){
  for(let k of [-1,1]){oval(x+1.85*k,y-.99,1.14,1.13,'#3c3641');oval(x+1.85*k,y-.99,.68,.67,'#cfd5c5')}
  line([[x-1.85*dir,y-1],[x-.67*dir,y-2.33],[x+.88*dir,y-2.1],[x+1.75*dir,y-1.1]],.53,'#bf5b35');line([[x+dir,y-2.3],[x+1.48*dir,y-3.12]],.52,'#30363e');
  rect(x-.63,y-2.73,1.28,1.34,pants);rect(x+step-.3,y-1.95,.71,1.38,pants);y-=.5
 }else{
  rect(x-.72-step*.5,y-1.75,.7,1.8-step*.45,pants);rect(x+.12+step*.45,y-1.7,.71,1.74+step*.25,pants);
  rect(x-.72-step*.5,y-.41,.88,.42,'#f6dcca');rect(x+.13+step*.45,y-.3,.93,.48,'#f9e4cd')
 }
 y-=.18*step;
 rect(x-.84,y-3.72,1.8,2.36,a.color);rect(x-.9,y-1.84,1.88,.36,'#302c3938');
 rect(x+.68*dir+s*.36,y-3,.65,1.35,'#f2ba8c');
 if(a.pack)rect(x-.55-dir*.8,y-3.52,1.15,1.7,a.phase>.38?'#3e4a58':'#8f5232');
 rect(x-.8,y-5.17,1.72,1.6,'#ffc18c');rect(x-.96,y-pedestrianHeight,1.97,1.01,a.hair);rect(x-.24-.73*dir,y-4.73,.73,.76,a.hair);
 if(a.phase<.14){rect(x-.95,y-5.72,2.06,.9,'#dc5235');rect(x-.58+dir*.64,y-5.07,1.65,.47,'#fff2c1')}
 if(!study&&weather===1&&a.phase<.91&&!a.bike){
  rect(x+.75,y-5.91,.3,3.35,'#594e53');oval(x,y-5.8,2.75,1.51,'#42364f');oval(x-.16,y-6.15,2.73,1.43,a.color);oval(x-.6,y-6.46,1.16,.72,'#fff3e552');for(let i=-1;i<=1;i++)line([[x,y-7.3],[x+i*1.93,y-5.15]],.17,'#ffefd889');rect(x-.21,y-7.92,.43,.65,'#4d4850')
 }
}
function vehicle(x,y,r,ride,n){
 let p=project(x,y,atan2(sin(r)/.578,cos(r)));
 let w=ride.bus?17.8:8.9,d=ride.bus?5.7:4.8,h=ride.bus?5.4:2.6,base=polygonAt(p,w,d),roof=polygonAt(p,w,d,h);
 const L=frameLight||lighting();
 polygon(base.map(v=>shift(v,.3,.36)),'#33394066');
 if(L.sun>.13){let k=c.globalAlpha;c.globalAlpha=k*.35*L.sun*incidentAt(x,y);polygon(base.map(v=>shift(v,L.dx*h*.78,L.dy*h*.78)),'#202e4d');c.globalAlpha=k}
 for(let i=0;i<4;i++){
  let a=base[i],b=base[(i+1)%4];if(a[0]<=b[0])continue;
  const t=(u,z=0)=>rise(mixPoint(a,b,u),z);
  wall(a,b,h,ride.color);wall(a,b,.85,'#364550');
  if(i%2===0){
   for(let u of [.21,.79]){oval(...t(u,.56),.94,1.04,'#273340');oval(...t(u,.56),.39,.46,'#9c998b')}
   let count=ride.bus?6:2;
   for(let j=0;j<count;j++){
    let f=(j+.12)/count;
    wall(t(f),t((j+.88)/count),h-.5,ride.bus&&n>.48?'#ffd17a':'#344f5c',h*.46)
   }
  }else{
   wall(t(.065),t(.935),h-.26,'#466477',h*.39);
   for(let k of [.12,.76])rect(...t(k,1.38),.85,.53,i===1?'#fffadd':'#ff5a2f')
  }
 }
 if(ride.bus){polygon(roof,'#fff0cb');polygon(polygonAt(p,w*.39,d*.58,h+.2),'#b9b5a3');line([p(-w*.36,0,h),p(-w*.36,1,h)],.94,'#e87536')}
 else{polygon(roof,ride.color);polygon(polygonAt(p,w*.67,d*.82,h+.12),'#547380');polygon(polygonAt(p,w*.34,d*.86,h+.49),ride.color)}
}
function drawLife(t,L,world=null){
 const {n,h}=L;frameLight=L;
 headlights.length=0;
 if(!world)trainingCars(t,{h,n});
 if(!world)for(let [x,y,phase,r] of ripples){
  if(!visible(x,y,4)||!wet(x,y)||blocked(x,y))continue;
  let f=sin(phase+t*1.7+x*.13);if(f>.44)rect(x+sin(phase+t*.82),y,r,.31+.38*f,f>.92?'#ecffd5c9':'#d6fbee8a')
 }
 for(let [i,d] of ducks.entries()){
  for(let j=0;j<5;j++){
   let u=mod(t*2.8+(i?21:80)-j*4.8,d.len),[x,y,a]=d.at(u,sin(j*2.3)*1.45);
   if(!visible(x,y,8)||!wet(x,y)||!world&&blocked(x,y))continue;
   if(world){world.duck(x,y,a,j);continue}
   let dir=cos(a)>0?1:-1;
   for(let k of [-1,1])line([[x,y],[x-4*cos(a)+k*sin(a)*1.4,y-3*sin(a)-k*cos(a)*1.25]],.38,'#e3ffffb7');
   oval(x,y,1.84,.71,'#15586385');oval(x,y-.45,1.29,.71,j===0?'#fff6de':'#ffe393');rect(x+dir-.54,y-1.66,.97,1,j===0?'#33594a':'#fdefb3');rect(x+dir*1.62-.38,y-1.24,.86,.45,'#fa8842')
  }
 }
 for(let r of rides){
  let {a,dir,bus}=r;if(bus&&(h<6||h>22.5))continue;
  let v=r.start+t*r.speed*dir;
  if(bus)v=r.route.sample(t);
  let reverse=!bus&&mod(v,a.len*2)>a.len;
  let travelDir=reverse?-dir:dir;
  let [x,y,angle]=a.at(bus?mod(v,a.len):reverse?2*a.len-mod(v,a.len*2):mod(v,a.len*2),travelDir*1.85);
  if(!bus){let dist=hypot(x-1008,(y-765)*1.66);if(dist<15){let f=15/max(.1,dist);x=1008+(x-1008)*f;y=765+(y-765)*f}}
  if(!visible(x,y,14)||wet(x,y)||!world&&(blocked(x,y-1)||blocked(x,y-3)))continue;
  let bearing=angle+(travelDir<0?PI:0);
  if(world){world.drive(x,y,bearing,r);continue}
  vehicle(x,y,bearing,r,n);
  if(n>.08)headlights.push([x,y,bearing,bus])
 }
 let daytime=clamp((h-5.3)/2.5)*clamp((23.4-h)/3.2),rush=max(...[8,12,17.6].map(hr=>clamp(1-abs(h-hr)/1.48)));
 let ratio=lerp(.07,.69+.31*rush,daytime)*(weather===1?.77:1);
 roam.responses=0;
 // 先排除整段都在镜头外的道路，路径采样、遮挡和绘制顺序不变。
 const x1=box.x-13,y1=box.y-13,x2=box.x+box.w+13,y2=box.y+box.h+26;
 for(let {curve:road,from,to} of actorGroups){
  if(road.bx<x1||road.ax>x2||road.by<y1||road.ay>y2)continue;
  for(let idx=from;idx<to;idx++){
  const a=actors[idx];
  if(a.phase>ratio||(weather===1&&a.bike))continue;
  let u=mod(a.start+a.dir*t*a.speed,a.a.len*2),back=u>a.a.len;
  let [x,y,r]=a.a.at(back?2*a.a.len-u:u,a.offset);
  if(!visible(x,y,26)||hypot(x-1008,(y-765)*1.67)<12||wet(x,y))continue;
  if(world){world.walk(x,y,a,r,a.dir*(back?-1:1),t);continue}
  const groundY=y;y=floorY(x,groundY);
  if(!visible(x,y,6)||blocked(x,y-.5)||blocked(x,y-2.7)||blocked(x,y-4.2))continue;
  person(x,y,a,t,(cos(r)<0?-1:1)*a.dir*(back?-1:1));
  if(roam.active&&roam.wave>0&&roam.responses<3&&!a.bike&&scale>1.9){
   const d=hypot(x-roam.x,(groundY-roam.y)*1.34);
   if(d>4&&d<35)answerHello(x,y,roam.responses++,a)
  }
  }
 }
}
function drawAfterDark(t,{n}){
 glowTraffic(n);
 if(n>.28){
  if(scale>1.05&&weather!==1){
   c.globalAlpha=n*.75;
   for(let i=0;i<43;i++){
    let u=i*4.749,phase=sin(u+t*.68);
    let x=1242+145*cos(u)+sin(t*.72+i)*4,y=916+51*sin(u)-4*cos(t*.84+i);
    if(!visible(x,y,6)||blocked(x,y)||phase<.08)continue;
    c.globalAlpha=phase*.79;halo(x,y,2.75,'#fef97e',c,1);rect(x,y,.64,.68,'#fffbd3')
   }
  }
  c.globalAlpha=n*.7;
  for(let [x,y,a] of ripples){
   if(a>1.65||!visible(x,y,3)||blocked(x,y))continue;
   if(sin(x*.18+y*.02)>.56&&cos(t*2+a+y)>.15)rect(x,y,1.3+a,.58,'#ffce73')
  }
  c.globalAlpha=1
 }
}
function paintWeather(t,{n}){
 const w=view.width,h=view.height;
 if(weather===1||weather===2){
  let count=min(1700,round(w*h/1400));
  for(let i=1;i<=count;i++){
   let m=.54+hash(i+2)*.7;
   let x=mod(w*hash(i+3192)-(weather===1?61:11)*m*t+sin(i+t)*8,w),y=mod(h*hash(31323+i)+t*(weather===1?472:34)*m,h);
   if(weather===1)line([[x,y],[x-1.7*m,y+11*m]],.94*m,i%2?'#e4fafe78':'#dceeff51');
   else rect(x,y,2.16*m,2.16*m,i%3?'#ffffffcf':'#fffdf086')
  }
 }else if((season===0||season===2)&&weather!==3){
  c.globalAlpha=(1-n)*.78;
  for(let i=0;i<48;i++){
   let f=i*.42+t*.87;
   rect(mod(w*hash(i)+t*11+22*sin(f),w),mod(h*hash(i+496)+t*(13+i%16)+7*cos(f),h),2.1+cos(f),1.9,season===0?'#ffdfd9':'#ffe286')
  }
  c.globalAlpha=1
 }
}


function drawClouds(t){
 for(let i=0;i<36;i++){
  let x=mod(2470*hash(i+12)+t*4.8,2470)-130,y=H*hash(44+i)+10*sin(t*.25+i);
  if(visible(x,y,230,170)){c.globalAlpha=.35;halo(x,y,122+100*hash(i+550),'#263a5a',c,.62);c.globalAlpha=1}
 }
}
