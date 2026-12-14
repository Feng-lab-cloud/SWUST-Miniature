
// 对照岸边灯位生成水下色带。用离散横纹打碎倒影，靠水的一头最亮。
function waterGlow(y0,x0,H,w,tone,amt=1){
 if(!glow)return;
 const g=glow;
 g.save();g.globalAlpha=amt;
 halo(x0,y0+H*.23,w,tone,g,H*.78/w);
 for(let j=0;j<H*2;j++){
  const f=j/(H*2),jitter=hash(337*j+floor(x0*1181)),s=hash(67*j+floor(y0*13));
  if(s<.12+f*.48)continue;
  g.globalAlpha=clamp(amt*(1-f)**1.17*(.32+.75*s));
  const W=(.33+jitter*.77)*w*.83;
  rect(x0-W*.5+(jitter-.5)*w*(.36+.96*f),y0+f*H,W,.25+jitter*.33,tone,g)
 }
 g.restore()
}
function coastGlow(ribbons){
 if(!glow||quality<.85)return;
 const trace=(...p)=>{if(ribbons)ribbons.push(p);waterGlow(...p)};
 const g=glow;
 g.save();g.clip(path(libraryLake),'evenodd');
 for(let [i,[x,y]] of [[1389,1040],[1397,1027],[1412,1021],[1427,1019],[1444,1014],[1460,1008],[1478,998],[1492,995],[1509,994],[1528,998],[1544,1002],[1564,1004],[1586,1015]].entries()){
  if(!visible(x,y,31))continue;
  trace(y,x,11+8*hash(i+379),3.75+i%4*.77,i%4===1?'#7bcac5':i%2?'#ffb754':'#ffd486',.36+hash(i+78)*.22)
 }
 trace(1012,1582,20,7.4,'#78e5d6',.48);
 g.restore();g.save();g.clip(path(bigLake+' '+islet),'evenodd');
 for(let j=0;j<22;j++){
  let x=1141+j*9.23,y=948-j*4.28;
  if(!visible(x,y,32))continue;
  for(let k=-12;k<32;k+=1){
   if(!g.isPointInPath(path(bigLake+' '+islet), ...glowPoint(g,x,y+k),'evenodd'))continue;
   trace(y+k+1,x,10+hash(j+317)*17,3.7+j%5*.71,j%5===3?'#95c7df':'#ffd488',.25+.24*hash(j+37));break
  }
 }
 g.restore()
}
function glowPoint(g,x,y){let m=g.getTransform();return [x*m.a+m.e,y*m.d+m.f]}
// 沿地面铺开入口、窗下和走廊灯光，随后用实际楼体遮挡越过立面的部分。
function courtLighting(){
 if(!glow)return;
 const anchors=[
  [1153,845,23,'#ffb269'],[1100,860,9,'#ffb485'],[1578,1010,15,'#8bede9'],[1596,1018,16,'#ffbc65'],
  [1408,1085,15,'#ffd48d'],[1415,1088,19,'#ffba60'],[1550,1085,21,'#ffbf6c'],[1550,1084,9,'#d7f5f9'],
  [1749,1184,18,'#ffd680'],[1939,1071,18,'#ffe092'],[1915,965,20,'#ffce81'],
  [625,494,12,'#ffb972'],[616,571,12,'#ffb272'],[1165,660,13,'#ffc172'],[1658,882,14,'#ffd288']
 ];
 for(let [x,y,r,col] of anchors)if(visible(x,y,r)){
  glow.globalAlpha=.64;halo(x,y,r,col,glow,.57);glow.globalAlpha=1
 }
 for(let [x,y] of lampList)if(visible(x,y,23)){
  glow.globalAlpha=.27;halo(x,y,17,'#fca75d',glow,.55);glow.globalAlpha=1
 }
 for(let [a,b] of poolEnds){
  if(!visible(1643,1128,100))continue;
  let p=axisPool;polygon(polygonAt(p,b-a,10.3,0,(a+b)*.5,0),'#2fa9ba4b',null,0,glow);
  for(let j=0;j<=6;j++){
   let u=lerp(a+2,b-2,j/6);
   for(let k of [-1,1]){
    let [x,y]=p(u,k*6.3);
    halo(x,y,4.7,j%2?'#ffc374':'#9dd7df');light(x-.34,y-.32,.82,.55,'#ffe1ac')
   }
  }
 }
}

