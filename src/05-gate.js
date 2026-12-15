// 东门。校名前的石刻、绿化带、两组环形庭院和四列塔楼分别绘制。
function eastGate(){
 const plaza='M1491 1110 L1579 1059 L1737 1145 L1746 1160 L1692 1190 L1572 1111Z';
 paving.push(plaza);
 occupied.push('M1520 1090 L1568 1075 L1612 1094 L1717 1151 L1733 1168 L1684 1186 L1607 1135 L1540 1100Z');
 configureGateRoads();
 ground(1632,1125,184,146,()=>{
  // 砖地、甬道、浅水池。
  clip(plaza,()=>{
   fill(plaza,season===3?'#e4e5d9':'#ebd4b4');
   for(let i=1280;i<1940;i+=4){
    line([[i,1040],[i+321,1224]],.24,'#9b6d5a4f');
    line([[i,1040],[i-321,1224]],.24,'#a26d5447')
   }
   fill(plaza,pattern(noiseCanvas,.52));
  });
  stairPools();
  for(let [x,y] of [[1544,1179],[1749,1092]]){
   oval(x,y,46,23,'#b4bd80',-.1);
   for(let i=0;i<3;i++){
    oval(x,y,44-i*2,22-i,i===0?'#56665c':i===1?'#ead3b4':lawnColor(),-.1)
   }
   for(let s of [-1,1]){
    line([[x+38*s,y+7],[x+12*s,y+2],[x-11*s,y-5],[x-24*s,y-16]],2.4,'#efe4c4');
    line([[x+7*s,y-19],[x+1*s,y-5],[x-4*s,y+8],[x-17*s,y+18]],2.6,'#e6daba')
   }
   polygon([[x-11,y],[x-3,y-6],[x+11,y],[x+2,y+6]],'#ebe6cd');
  }
  let canal='M1550 1286 Q1658 1238 1739 1193 L1900 1111 L1968 1088';
  line(canal,8.5,'#768257');line(canal,6.7,'#3c777f');line(canal,4.8,'#57acb0');line(canal,4,pattern(waterCanvas,.45));
  let path0='M1575 1275 L1774 1174 L1963 1080';line(path0,4.4,'#d19c7c');
  let p=project(1757,1192,.75);
  for(let i of [-1,1])polygon(polygonAt(p,22,16,0,i*6,i*23),'#c6c2ae','#e9e0cd',.7)
 });
 // 两侧院落的阶梯楼座
 for(let [x1,y1,x2,y2,x3,y3,x4,y4] of [
  [1449,1170,1505,1142,1491,1185,1528,1173],
  [1662,1062,1721,1037,1709,1076,1743,1068],
  [1577,1244,1632,1218,1557,1213,1583,1200],
  [1781,1157.5,1836,1131.5,1754,1125.5,1785,1109.5]
 ]){
  const first=buildings.length;
  wing(x1,y1,x2,y2,14,3,3,'gallery');wing(x1,y1,x3,y3,16,4,0,'gallery');wing(x2,y2,x4,y4,16,4,1,'gallery');
  for(let [x,y] of [[x1,y1],[x2,y2]]){
   drum(x,y,8.93,5.04,19,4,'glass');
   item(x,y-19,14,12,()=>{
    oval(x,y-19,10.1,5.5,'#faf0dc');oval(x,y-19,8.6,4.55,'#6b7271');
    for(let j=0;j<8;j++){let a=j*PI/4;line([[x,y-19],[x+9.3*cos(a),y-19+4.9*sin(a)]],.48,'#ffe9cb')}
    oval(x,y-19.7,4.84,2.65,'#a6aaaf');oval(x-1.25,y-20.7,2.82,1.49,'#dbdfd8')
   },y+6)
  }
  commonFooting(first)
 }
 twinPair();
 for(let [x,y] of [[1489,1203],[1519,1211],[1772,1070],[1805,1082]])block(x,y,17.8,14,3,.04,6,'tile',{h:10.3});
 for(let [x,y] of [[1544,1178],[1747,1092]]){
  for(let i=0;i<7;i++){let a=TAU*i/7;tree(x+27*cos(a),y+13*sin(a),2.6+hash(i)*1.6,i%2?3:2)}
 }
 placeModel('东门',6.3,gateReliefs);
 for(let i of [-1,1]){
  for(let j=0;j<7;j++){tree(1679+i*24+j*4.2,1145-i*9+j*2.52,2.14,j%2?0:3);tree(1580+i*21+j*4,1098-i*8+j*2.36,2.28,0)}
 }
 placeModel('科技之光',27,campusSculpture)
}

function configureGateRoads(){
 // 东门前的园路按环形廊道贯通，主要道路从庭院两侧绕行。
 alleys[14]='M1402 1145 L1425 1173 L1471 1223 L1559 1258';
 alleys[15]='M1638 1020 L1686 1028 L1710 1021 L1754 1040 L1808 1054 L1859 1101';
 alleys[16]='M1499 1194 Q1525 1184 1544 1179 L1584 1167';
 walks[23]='M1419 1088 L1437 1101 L1498 1077 L1540 1072';
 walks[24]='M1547 1183 L1574 1176 L1589 1164 L1599 1159';
 walks[25]='M1499 1189 L1546 1180 L1536 1163';
 walks[26]='M1478 1053 L1498 1066 L1542 1061';
 walks[27]='M1712 1086 L1749 1071 L1786 1104 L1747 1115 L1712 1086';
 const front='M1381 1326 Q1433 1345 1492 1310 L1575 1266 L1743 1171 Q1753 1166 1778 1172 L1802 1166 L1936 1104 Q1970 1087 2005 1090 L2124 1034';
 roads[7]=front;
 roads[32]='M1324 1110 L1388 1150 L1426 1177 L1452 1208 L1560 1261';
}

// 从东门穿过东六、东七，面向科技之光的两段叠水。
// 水面两侧有踏步，步行可以穿过架空部分。此位置不再放置额外的方形台座。
const axisPool=project(1643,1128,.749);
const poolEnds=[[-59,-13],[13,64]];
function poolMasks(){return poolEnds.map(([a,b])=>polygonAt(axisPool,b-a,12.4,0,(a+b)/2))}
