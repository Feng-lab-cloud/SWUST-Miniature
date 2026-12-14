const campusBridges=[
 [1206,878,.64,24,10],[1117,941,.48,18,5],[1081,970,.64,15,9],
 [1394,828,.47,14,12],[1511,784,.81,12,8],[1587,773,.54,14,7],[957,1100,.54,17,7]
];
// 默认校图没有通往湖心岛的桥，游玩选项单独叠绘。
const optionalDeck=[1225.5,910.5,1.004,40,6.3];
// 地表：用低频色块、草簇及颗粒控制大面积单色区。轮廓外保留纸面。
const paper='#eee8d5';
let noiseCanvas=null,waterCanvas=null,fieldCanvas=null;
function textures(){
 const restore=c;
 seed(24681);
 noiseCanvas=makeCanvas(336,336);c=use(noiseCanvas);
 for(let i=0;i<3600;i++){
  let x=floor(rand()*336),y=floor(rand()*336);
  rect(x,y,1+floor(rand()*4),1+floor(rand()*2),pick(['#fffbc837','#12513920','#3b6c4021','#ffffcc33']))
 }
 for(let i=0;i<420;i++){let x=floor(rand()*336),y=floor(rand()*336);rect(x,y,2,2,'#43553528');rect(x+2,y-1,2,1,'#f7ffbd69')}
 waterCanvas=makeCanvas(360,240);c=use(waterCanvas);
 for(let i=0;i<1800;i++){
  let x=floor(rand()*360),y=floor(rand()*240);
  let w=1+floor(rand()*10);rect(x,y,w,1,pick(['#1b648a3b','#dbfff539','#daf9db4a','#1b709523']));
  if(i%17===0){rect(x+w,y-1,3,1,'#efffe75c');rect(x-4,y+3,4,1,'#15498739')}
 }
 fieldCanvas=makeCanvas(410,300);c=use(fieldCanvas);
 let pal=[['#8bae50','#9dbe62','#e4ca58','#bed676','#a4c453'],['#749644','#87b449','#b7c75a','#769e34','#a5b855'],['#d1a341','#b58b3f','#acb345','#c3b15b','#ddb751'],['#a4b5ac','#c6d2c1','#bdc6af','#d9ded2','#def1e0']][season];
 for(let y=0;y<300;y+=25){let x=0;while(x<410){let w=35+floor(rand()*55);rect(x,y,w,25,pick(pal));rect(x,y,w,1,'#fef7ae9c');rect(x,y,2,25,'#37452d70');rect(x,y+23,w,2,'#31512a69');for(let j=4;j<w;j+=4)rect(x+j,y,1,25,'#f7f8ce29');x+=w}}
 c=restore
}
function pattern(canvas,scale,angle=0){let pat=c.createPattern(canvas,'repeat');pat.setTransform(new DOMMatrix().rotate(angle).scale(scale));return pat}
function drawPaper(){
 rect(box.x-2,box.y-2,box.w+4,box.h+4,paper);
 const span=20;
 for(let y=floor(box.y/span)*span;y<=box.y+box.h;y+=span)
  for(let x=floor(box.x/span)*span;x<=box.x+box.w;x+=span)rect(x+(y%40?10:0),y,1,1,'#d7cfb9');
 for(let i=0;i<6;i++){c.save();c.translate(4+i*1.2,9+i*2.5);fill(campus,'#26382b08');c.restore()}
 for(let i=10;i>0;i--){c.save();c.translate(0,i);fill(campus,i===10?'#59654e':i===8?'#ac9a72':i>4?'#857957':'#648041');c.restore()}
}
function drawGround(){
 drawPaper();seed(470);
 fill(campus,landColor());
 clip(campus,()=>{
  for(let i=0;i<(quality<1?1450:3200);i++){
   let x=300+rand()*1840,y=90+rand()*1240,rx=9+rand()*51,ry=rx*.43,r=rand()-.5,f=pick(['#3159371e','#f0f48026','#718d2c19','#edf6be16']);
   if(visible(x,y,rx+2))oval(x,y,rx,ry,f,r)
  }
  for(let p of countryside)fill(p,pattern(fieldCanvas,.72,-6));
  for(let p of lawns)fill(p,lawnColor());
  fill(campus,pattern(noiseCanvas,.54));
  for(let p of paving){fill(p,'#d6cbb8');fill(p,pattern(noiseCanvas,.48))}
  for(let p of walks){line(p,4.5,'#7e864f6b');line(p,3.1,season===3?'#bcc3bd':'#e5d4af');line(p,2.3,'#fff8df50')}
  for(let p of waters)drawWater(p);
  line(stream,11,'#77965e');line(stream,7.4,'#bfbb8f');line(stream,6,'#387970');line(stream,4.4,'#5ca79c');line(stream,4,pattern(waterCanvas,.5));
  for(let p of alleys)line(p,7.8,'#d8c6a8');
  for(let p of alleys)line(p,5.8,'#9b9e97');
  for(let p of roads)line(p,13.4,'#6b81585e');
  for(let p of roads)line(p,12.2,season===3?'#cad6d3':'#ead8b8');
  for(let p of roads)line(p,9.6,'#777f83');
  for(let p of roads)line(p,8.7,season===3?'#9da8aa':'#8e9291');
  for(let p of roads){if(quality>1.05){dash(p,.55,'#fff2c692',[4,4]);line(p,8,pattern(noiseCanvas,.52))}}
  for(let [x,y,r] of [[1024,934,.67],[1073,965,.6],[1108,982,.54],[1239,1047,-1.4],[1380,1144,.53],[1404,1144,-.44],[1383,822,.47],[1398,840,1],[1296,782,.34],[1120,748,1.4],[991,766,2],[967,725,-.76],[888,527,.1],[785,528,.5],[480,484,-.5],[669,491,.58],[1569,925,.49],[1742,990,.55],[1658,860,.37],[1760,1176,-.55],[1580,1251,.6],[516,957,1.47],[1146,687,-.83]]){
   c.save();c.translate(x,y);c.rotate(r);for(let i=-4;i<4;i+=1.4)rect(-2,i,4,.75,'#fff5dbd6');c.restore()
  }
  for(let [x,y,r] of [[1008,765,17],[1239,1058,12],[1614,876,14],[516,965,10],[1326,815,9]]){
   oval(x,y,r,r*.57,'#878c8d');oval(x,y,r*.74,r*.42,'#fff4cc');oval(x,y,r*.66,r*.37,'#587b3b');oval(x-1,y-1,r*.48,r*.24,'#85b438');
   for(let i=0;i<14;i++){let a=i*TAU/14;rect(x+r*.48*cos(a),y+r*.24*sin(a),1.4,.95,i%2?'#ffe784':'#ed725b')}
  }
  for(let f of features)if(visible(f.x,f.y,f.w,f.h)){seed(f.id*5025);f.draw()}
 })
}
function drawWater(p){
 line(p,6.5,season===3?'#ecf1e9':'#749550');line(p,3.6,'#bfac87');line(p,1.8,'#777754');
 fill(p,seasonColor('#58b3b2','#45adb1','#60aaa8','#8fbec6'));
 clip(p,()=>{
  for(let w of [36,21,12,6,3])line(p,w,'#104f602c');
  fill(p,pattern(waterCanvas,.42));
  if(quality>=1.5){
   for(let i=0;i<6;i++){c.save();c.translate(0,-i*1.3-1);dash(p,1.2,'#c5efb635',[2.2+i,5.1,3,9]);c.restore()}
  }
 })
}
function bridge(x,y,r,len,w=6){
 ground(x,y,len+3,len+3,()=>drawDeck(x,y,r,len,w))
}
function drawDeck(x,y,r,len,w){
  c.save();c.translate(x,y);c.rotate(r);
  rect(-len/2,1-w/2,len,w+2,'#304b536e');rect(-len/2,-w/2,len,w,'#e2d6be');
  for(let i=-len/2;i<len/2;i+=2)rect(i,-w/2,.3,w,'#b9ad98');
  for(let z of [-w/2,w/2]){rect(-len/2,z,len,1,'#9d8d73');rect(-len/2,z-.7,len,.75,'#fff2d3');for(let i=-len/2;i<=len/2;i+=3)rect(i,z-1.7,.7,2,'#fff4d1')}
  c.restore()
}
function sports(x,y,r,rx,ry,type='track'){
 const project=(u,v)=>[x+u*cos(r)-v*sin(r),y+.60*(u*sin(r)+v*cos(r))];
 const a=rx,b=ry;
 let bounds=[project(-a,-b),project(a,-b),project(a,b),project(-a,b)];occupied.push(bounds);
 const guide=({866:'龙山体育场',1914:'东区运动场',804:'西区游泳池',1774:'东区游泳池',786:'西区网球场',728:'西区网球场',768:'西区网球场'})[x];
 if(guide)attachOutline(guide,bounds,0,-1);
 ground(x,y,a+b,a+b,()=>{
  local(x,y,r,1,.60,()=>{
   rect(-a-2,-b-2,2*a+4,2*b+4,'#ded3b6');
   if(type==='track'){
    function ring(i){c.beginPath();c.roundRect(-a+i,-b+i,2*(a-i),2*(b-i),b-i)}
    ring(0);c.fillStyle='#cb5a43';c.fill();for(let i=1;i<10;i+=1.32){ring(i);c.strokeStyle='#ffcfad';c.lineWidth=.46;c.stroke()}
    for(let i=0;i<8;i++)rect(a-b-i*1.2,b-10,.42,9,'#fff9e3');
    ring(10);c.fillStyle='#69a651';c.fill();
   }
   if(type==='pool'){
    rect(-a,-b,2*a,2*b,'#70d5df');
    for(let k=-b+3;k<b;k+=4){rect(-a,k,a*2,.5,'#236e9a');dash([[-a,k+1],[a,k+1]],.75,'#f6edb9',[3,1])}
    rect(-a,-b,a*2,b*2,pattern(waterCanvas,.5));return
   }
   if(type==='court'||type==='tennis'){
    let nx=max(1,round(a/16)),ny=max(1,round(b/11)),w=2*a/nx,h=2*b/ny;
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
     c.save();c.translate(-a+w*i,-b+h*j);rect(0,0,w,h,'#dbcdab');rect(.8,.7,w-1.6,h-1.4,type==='court'?'#bd654d':'#449a88');
     rect(3,2.3,w-6,h-4.6,type==='court'?'#408477':'#317d8a');
     c.strokeStyle='#ffecd3';c.lineWidth=.56;c.strokeRect(3,2.3,w-6,h-4.6);rect(w/2,2.3,.5,h-4.6,'#fff4dd');
     if(type==='court'){
      for(let u of [3,w-7]){rect(u,h/2-2,4,4,'#bb5844');c.strokeRect(u,h/2-2,4,4)}
      c.beginPath();c.arc(w/2,h/2,2,0,TAU);c.stroke()
     }else c.strokeRect(w*.26,h*.22,w*.48,h*.56)
     c.restore()
    }
    return
   }
   let fw=type==='track'?a-b*.68:a,fh=type==='track'?b-13:b;
   rect(-fw,-fh,fw*2,fh*2,season===3?'#a7c99c':'#89c25c');for(let i=0;i<6;i++)rect(-fw+fw*i/3,-fh,fw/6,fh*2,season===3?'#95bb93':'#7bb657');
   rect(-fw,-fh,fw*2,fh*2,pattern(noiseCanvas,.43));fw-=1;fh-=1;
   c.strokeStyle='#fffbe1da';c.lineWidth=.63;c.strokeRect(-fw,-fh,fw*2,fh*2);
   for(let f of [-1,1]){c.strokeRect(f*fw,-fh*.45,-f*fw*.28,fh*.9);c.strokeRect(f*fw,-fh*.21,-f*fw*.12,fh*.42);c.strokeRect(f*fw,-fh*.12,2*f,fh*.24)}
   c.beginPath();c.arc(0,0,fh*.25,0,TAU);c.stroke();line([[0,-fh],[0,fh]],.55,'#fffbe1');
  })
 });
 if(type==='track'||type==='field')for(let dir of [-1,1]){
  let fw=type==='track'?a-b*.68:a,fh=type==='track'?b-13:b;
  let [x1,y1]=project(dir*(fw-1),-fh*.12),[x2,y2]=project(dir*(fw-1),fh*.12);
  item((x1+x2)/2,(y1+y2)/2,10,10,()=>{line([[x1,y1],[x1,y1-3.2],[x2,y2-3.2],[x2,y2]],.72,'#fffee9');line([[x1,y1-1],[x2,y2-1]],.35,'#ffffffc7')})
 }
}
function sportsPlan(){
 sports(866,576,-.78,86,42);
 sports(1914,1006,-.72,91,45);
 sports(1085,691,-.94,62,40,'field');
 sports(786,514,-.76,28,19,'tennis');
 sports(804,537,-.8,28,18,'pool');
 sports(1774,831,-.73,25,16,'pool');
 for(let a of [[910,381,.77,49,29],[1832,858,.75,50,33],[1872,898,.75,31,23],[573,976,.18,17,13],[838,270,-1,17,12]])sports(...a,'court');
 for(let a of [[768,557,-.7,27,14],[728,537,-.7,26,14],[465,693,.5,17,14],[1925,933,-.71,43,17],[1855,1045,.70,33,12],[1809,1019,.71,32,12]])sports(...a,'tennis');
 for(let a of campusBridges)bridge(...a)
}

