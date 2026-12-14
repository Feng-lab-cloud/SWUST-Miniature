// 全景输出直接复用地图的几何数据与渲染器。
window.paintPoster=async function(q){
 window.posterSheet=makeCanvas(2800*q,1680*q);
 prepareWorld();seed(662);initLife();
 const C=use(posterSheet,true),zoom=1.062,at=(x,y)=>[x*zoom+207,y*zoom+14];
 c=C;c.setTransform(q,0,0,q,0,0);
 const ink='#173f35',moss='#437364',dark='#285242',sun='#efaa43',cream='#fff8e0';
 function letters(str,x,y,size,col=ink,weight=700,align='left',face='Microsoft YaHei'){
  c.fillStyle=col;c.font=weight+' '+size+'px "'+face+'",sans-serif';c.textAlign=align;c.fillText(str,x,y)
 }
 function tile(x,y,w,h,r,f,s,b=1){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=f;c.fill();
  if(s){c.lineWidth=b;c.strokeStyle=s;c.stroke()}
 }
 function stage(area,res,s=0){
  season=s;weather=0;minutes=935;scale=quality=res;textures();spriteBank.clear();
  const layer=bake(area,res,false);activeLayer=layer;box=area;quality=scale=res;
  c=use(layer.base);c.setTransform(res,0,0,res,-area.x*res,-area.y*res);
  let L=lighting();frameLight=L;bakeSun(layer,L);drawLife(8.8,L);drawGames(8.8,L);drawSolar(layer,L);
  c=C;return layer
 }
 rect(0,0,2800,1680,paper);
 const area={x:198,y:38,w:2040,h:1335};
 let layer=stage(area,q*zoom,0);
 c.drawImage(layer.base,...at(area.x,area.y),area.w*zoom,area.h*zoom);release(layer);
 c.setTransform(q,0,0,q,0,0);c.lineJoin='round';c.lineCap='round';
 // 窄框与纸纹
 c.strokeStyle='#56715b';c.lineWidth=3;c.strokeRect(47,47,2706,1586);
 c.strokeStyle='#96a17e';c.lineWidth=1.2;c.strokeRect(56,56,2688,1568);
 for(let x of [51,2749])for(let y of [51,1629]){
  rect(x-9,y-9,18,18,ink);rect(x-5,y-5,10,10,'#eeba54')
 }
 c.save();c.translate(135,144);
 rect(0,-17,13,20,sun);rect(13,-24,6,27,'#53825c');
 letters('SWUST   /   QINGYI CAMPUS',37,0,26,moss,700,'left','Consolas');
 let title='西科校园';
 for(let i=0;i<title.length;i++){
  letters(title[i],i*123+1,130,108,'#bac197',900);
  letters(title[i],i*123-2,125,108,ink,900)
 }
 rect(2,158,499,3,'#839376');
 letters('青义湖畔  ·  春日鸟瞰图',0,220,39,ink,700);
 c.restore();
 // 手绘比例尺之外只给方位，避免示意图误作实测。
 compassPaint(2520,253,3.54,0);
 letters('方位示意',2520,374,22,moss,700,'center');
 function bird(x,y,k){line([[x-8*k,y-2*k],[x-4*k,y-2*k],[x,y+k],[x+4*k,y-3*k],[x+8*k,y-4*k]],k*1.36,'#3b6259')}
 bird(774,210,1.6);bird(819,241,2.2);bird(847,206,1.3);bird(2427,655,1.82);bird(2401,627,1.25);
 // 主题小景
 c.save();c.translate(165,492);c.scale(4.58,4.58);
 for(let i=0;i<4;i++){
  let xx=i*10,hh=17+i%3*4;
  oval(xx+3,0,8.2,2.4,'#254d3f36');c.drawImage(foliage([2,0,3,1][i],3),xx-hh*.35,-hh,hh*.7,hh)
 }
 scale=3;vehicle(54,1,.22,{bus:true,color:'#ed9839'},0);
 for(let j=0;j<4;j++)person(73+4.2*j,2+sin(j*2)*2,actors[7+j],3,-1);
 c.restore();
 // 位置标记，优先让开地标和水面。
 const locs=[[1002,791],[1193,951],[1592,1013],[2083,953],[1081,649],[939,624],[695,1101],[1347,1120],[1450,630],[773,453],[1855,1196],[722,591],[1512,883],[545,403],[1730,774],[1085,899],[335,641],[1298,259],[1512,1135],[1456,1060],[1356,880],[1239,1002],[1206,1053],[1596,1201],[1748,1021],[1862,941],[749,686],[541,513],[575,696],[1053,488]];
 function label(text,x,y,u,v,dim=false){
  let [a,b]=at(x,y),[m,n]=at(u,v),w=text.length*21+30,h=37;
  const fg=dim?'#755434':ink;
  line([[a,b],[m,n]],5,'#fffaeecf');line([[a,b],[m,n]],2,fg);
  oval(a,b,6.4,6.4,'#fffbe3');oval(a,b,4.7,4.7,fg);oval(a,b,2.6,2.6,'#ffc357');
  tile(m-w/2,n-h/2+3.3,w,h,8,'#183f345b');
  tile(m-w/2,n-h/2,w,h,8,dim?'#ffe2a0':'#fff9e9',fg,2);
  letters(text,m,n+7.4,20.5,fg,700,'center')
 }
 for(let i=0;i<locs.length;i++)label(sites[i][0],sites[i][4],sites[i][5],...locs[i]);
 // 纸面海报让标牌避开模型，楼号在交互版中按需显示。
 const morePlaces=[['清华楼',474,568],['西5教学楼',641,333],['西7教学楼',865,388],
  ['梧桐苑',879,291],['清芬苑',396,708],['龙溪苑',1544,697],
  ['综合楼',1125,1148],['东9A',1588,1282],['东9B',1327,1275],['东区游泳池',1891,792],
  ['西园超市',1012,411],['西科大附小',499,862]];
 for(const [name,u,v] of morePlaces){const [,x,y,z,a,b]=sites.find(t=>t[0]===name);label(name,a,b,u,v)}

 rect(139,573,7,25,sun);
 letters('四季掠影',161,596,27,ink);
 line([[305,586],[433,586]],1.4,'#97a281');
 let frames=[['夏 · 龙山体育场',838,554,263,1],['秋 · 东门',1713,1169,232,2],['冬 · 东8楼',1160,847,265,3]];
 for(let [i,[name,x,y,w,s]] of frames.entries()){
  let h=w*.719,area={x:x-w/2,y:y-h/2,w,h};
  let picture=stage(area,max(1.6,q*1.15),s);
  let left=137,y0=630+294*i;
  tile(left,y0,296,214,12,'#fff5dd',ink,2);
  c.save();c.beginPath();c.roundRect(left+3,y0+3,290,208,8);c.clip();
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.drawImage(picture.base,left+3,y0+3,290,208);c.restore();
  release(picture);
  letters(name,left+148,y0+252,22.7,ink,700,'center')
 }
 line([[135,1501],[2665,1501]],1.9,'#8d997d');
 letters('西南科技大学   /   青义校区',135,1559,28,ink);
 letters('依据学校公开地图和现场导览牌绘制。建筑及道路为微缩示意，仅供观赏。',2665,1558,23,'#496456',500,'right');
 return {width:posterSheet.width,pixel:C.getImageData(40,40,1,1).data.join(),objects:objects.length,parts:buildings.length,trees:woods.length,actors:actors.length,lamps:lampList.length}
}

