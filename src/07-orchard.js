// 逐像素生成树冠。不同季节保持树种和树干位置一致。
const treePalettes=[
 ['1c5047 287250 45904b 6eaa47 91c554 b9db6a e1ea91','214c47 316648 578541 7f9e43 a8c54d c8dd70 e5ef98','1b4845 245d4b 38764d 538f48 78aa4d 98cb66 c9dc7a','753c4d ac5d69 d78383 e99d9b ffb9aa ffd4bd fff0d7','204d45 336c42 669947 8cb648 b8cd55 d2e877 eff99c','1e4543 285951 3e7856 4f9150 70a958 89c767 a9d888'],
 ['173e40 215747 32794c 469443 6bab45 94bd54 c3d86b','214649 2e6047 497740 668f3b 93b13d abca4a d4e869','163941 22574d 316e4a 448349 5b9846 7ca947 b5cf5f','245343 397040 548b3d 7bad3c 9fb94e bfd567 d7e875','1b4a45 2d6343 438a40 7ca63c 9cb443 bdd758 e2ee72','193f45 1d504a 326852 438354 60924f 78ab58 9acb62'],
 ['613c35 8b4b2e ba6230 d87830 e99838 f6b246 ffd573','634733 8f642e b78029 d69a31 ecba42 f8d258 ffe480','32463a 516038 697537 86903a a1aa3e bcb948 dacc66','612d34 873837 b3442b ce512b e67131 f28a40 fbbf60','4f5234 736e31 9a8c2f c3ad32 d6c245 edd250 faea7e','1f4343 285247 426a4f 53804e 6b9152 839b56 afb762'],
 ['465965 607480 7d949f 9fb4ba c6d7d5 e1edeb fffdf4','555866 797a87 959fa7 b3bdc4 d4dedd f2f3ee fffdf4','2e4d52 3e6267 5b7b7e 88a29e aecec7 dae6e5 f7fffd','565062 776575 9d8994 b5acb7 d4cbcf e7e6e2 fff8f0','4a5960 6a7779 869897 a5bbbc c5d6d9 e3edeb fffdfc','214249 34525a 416b66 759293 a8bfbd d8e3e3 fcfbef']
];
let spriteBank=new Map(),groundMask,layoutMask;
function foliage(kind,index){
 const key=kind*20+index;
 if(spriteBank.has(key))return spriteBank.get(key);
 let rng=randomSeed;seed(8864+key*33231);
 let cv=makeCanvas(40,58),q=use(cv),pal=treePalettes[season][kind].split(' ').map(a=>'#'+a);
 const px=(x,y,w,h,t)=>rect(round(x),round(y),w,h,t,q);
 // 树干及细枝
 px(19,31,3,25,'#483d36');px(19,38,1,17,'#aa744d');px(17,55,6,1,'#544332');
 for(let i=0;i<10;i++){px(19-i*.61,46-i,1,2,'#654535');px(21+i*.76,44-i,2,2,'#4c3e33')}
 let buf=new Int8Array(40*58);buf.fill(-1);
 function lobes(x,y,a,b,t){
  // 离散采样，避免缩放出现透明接缝
  for(let j=-ceil(b);j<=b;j++)for(let i=-ceil(a);i<=a;i++){
   let u=round(x+i),v=round(y+j);if(u<0||u>=40||v<0||v>=55)continue;
   let rad=(i/a)**2+(j/b)**2;
   if(rad>1+rand()*.23)continue;
   let slope=-.52*i/a-.93*j/b-(rad>.81?.5:0);
   buf[u+40*v]=clamp(floor(t+slope+rand()*.85),0,6)
  }
 }
 if(kind===5){
  // 针叶树采用层叠枝条
  for(let j=0;j<6;j++){
   let y=45-j*6,r=13-j*1.72;
   for(let i=-r;i<=r;i+=1.45){lobes(20+i,y-(r-abs(i))*.65,2+rand()*1.5,3+rand()*2,1.55-i/r+rand())}
  }
  lobes(20,6,2.2,5.6,3.4)
 }else{
  let wide=kind===3?1.1:kind===4?1.04:.93+rand()*.1;
  lobes(20,29,14*wide,13,1.7);
  let blobs=[];
  for(let i=0;i<38;i++){
   let t=i*2.4,r=pow(rand(),.5),u=cos(t)*r,v=sin(t)*r;
   let x=20+u*13*wide,y=26+v*13-(kind===4?3:0);
   blobs.push([x,y,3.5+rand()*3,3.6+rand()*3.5,3.06-u*1.25-v*1.46+rand()*.66])
  }
  blobs.sort((a,b)=>b[1]-a[1]||b[0]-a[0]);
  for(let a of blobs)lobes(...a);
  if(kind===4){
   for(let x=3;x<38;x++){
    let start=17+abs(x-20)*.58+rand()*4,stop=min(54,start+8+rand()*18);
    let col=clamp(floor(1.55+(33-x)/16+rand()*2),2,6);
    for(let y=round(start);y<stop;y++)if(rand()>.13)buf[x+40*y]=clamp(col-floor((y-start)/8),0,6)
   }
  }
 }
 for(let y=0;y<56;y++)for(let x=0;x<40;x++){
  let i=y*40+x,t=buf[i];if(t<0)continue;
  if(rand()<.14)t=clamp(t+pick([-1,1,1]),0,6);
  if(y<55&&buf[i+40]<0&&kind!==4)t=max(0,t-1);
  px(x,y,1,1,pal[t])
 }
 for(let i=0;i<42;i++){
  let x=4+floor(rand()*32),y=7+floor(rand()*32),t=buf[x+40*y];
  if(t>1)px(x,y,1+floor(rand()*3),1,pal[min(6,t+1)])
 }
 spriteBank.set(key,cv);randomSeed=rng;return cv
}
// 地图工作线程和兼容渲染共用落点清单。按网格给站立角色预留空间，
// 只改变遮挡该落点的树冠，不移动原有步行路线和楼基。
let arrivalTrees=null;
function reserveLandings(positions){
 arrivalTrees=new Map();
 for(const spot of positions){
  const [x,y]=spot;
  for(let j=floor((y-8)/32);j<=floor((y+31)/32);j++)for(let i=floor((x-12)/32);i<=floor((x+12)/32);i++){
   const key=j*256+i;
   if(!arrivalTrees.has(key))arrivalTrees.set(key,[]);
   arrivalTrees.get(key).push(spot)
  }
 }
}
function crownRadius(x,y,r,kind){
 const near=arrivalTrees?.get(floor(y/32)*256+floor(x/32));
 if(!near)return r;
 for(const [u,v] of near){
  const dx=abs(x-u),dy=y-v;
  if(dy< -6.4||dx>1.11*r+1.77)continue;
  // 横向错开的树可以保留，人物前方的树仅降低到不遮住鞋尖的高度。
  const radius=max((dy-.88)/(kind===5?3.83:3.21),(dx-1.77)/1.11);
  if(radius<1.16)return 0;
  r=min(r,radius)
 }
 return r
}


function tree(x,y,r,kind=0){
 const variety=floor(rand()*9);
 if(x>785&&x<915&&y>588&&y<720){
  const [d,v]=localXY(x,y,827.5,641.5,hillAxis);
  if(d>-35&&d<98&&abs(v)<26.1)return;
  if(d>-26&&d<100&&v>0&&v<43)r=min(r,1.85+(v-26)*.29)
 }
 // 舞池下沉后，树冠留在看台外圈，避免舞台及通道被遮住。
 if(x>1142&&x<1230&&y>840&&y<909){
  const t=hypot(x-1186,(y-866.5)/.575);
  if(t<39.9)return;
  if(y>855)r=min(r,max(1.53,(t-37)*.133))
 }
 // 保留门前的步道，在长廊正前方逐渐降低树冠，给玩家和门廊留出视线。
 if(x>660&&x<702&&y>=642&&y<697){
  if(x>669&&x<695&&y<654)return;
  r=min(r,max(1.7,(y-(x>=669&&x<=696?653:645))*.27))
 }
 if(x>1004&&x<1034&&y>=559&&y<601){
  if(x>=1012&&x<=1028&&y<569)return;
  r=min(r,max(1.75,(y-568)*.28))
 }
 // 东五门厅到路边给苏铁和雨棚预留视线，靠公交亭的树只留低冠。
 if(x>1405&&x<1427&&y>=1111&&y<1133){
  if(y<1123)return;
  r=min(r,1.28+(y-1123)*.16)
 }
 if(x>637&&x<656&&y>=538&&y<555)return;
 if(x>=597&&x<611&&y>=648&&y<659)return;
 r=crownRadius(x,y,r,kind);if(!r)return;
 let w=r*2.2,h=w*1.45;
 if(kind===5){w*=.72;h*=1.19}
 let o=item(x,y-h/2,w/2+.5,h/2+.5,()=>{
  const img=foliage(kind,variety);
  c.drawImage(img,x-w/2,y-h,w,h);
  if(mask)mask.drawImage(canopyField(img),x-w/2,y-h,w,h);
  if(glow){glow.globalCompositeOperation='destination-out';glow.drawImage(img,x-w/2,y-h,w,h);glow.globalCompositeOperation='source-over'}
 },y,null,()=>{
  foliageContact(x,y,r,h,kind);
 });
 o.isTree=true;o.kind=kind;woods.push(o)
}
function landscaping(){
 const area=makeCanvas(W,H),g=use(area,true);g.translate(-leftEdge,0);
 fill(campus,'#ffffff',g);
 for(let p of countryside)fill(p,'#000',g);
 for(let p of lawns)fill(p,'#777777',g);
 for(let p of paving)fill(p,'#303030',g);
 for(let p of [...waters,...occupied]){fill(p,'#000',g);line(p,4,'#000',g)}
 for(let [list,w] of [[roads,15],[alleys,9],[walks,5.4],[[stream],8.4]])for(let d of list)line(d,w,'#000',g);
 for(let [x,y,w,h] of [[1008,765,18,13],[1239,1058,13,9],[1614,876,14,9],[516,965,10,6],[1326,815,9,7],[1208,883,18,11],[1271,524,16,12],[1116,941,13,7],[1050,933,14,8],[1559,1078,24,13],[1632,1150,47,20],[1210,334,47,40],[503,1103,20,12]])oval(x,y,w,h,'#000',0,g);
 const bits=g.getImageData(0,0,W,H).data;
 const at=(x,y)=>bits[4*(gridIndex(x,y))+3]===255?bits[4*(gridIndex(x,y))]:0;
 const density=new Uint8Array(W*H);
 function plant(x,y,r,kind,check=true){
  if(clinicContains(x,y,4.7))return;
  if(x>961&&x<1050&&y>520&&y<580){
   const [u,v]=localXY(x,y,1008,553,-.754);
   if(u>=-35&&u<=24&&abs(v)<19)return
  }
  if(x>1004&&x<1155&&y>643&&y<739&&fieldContains(practicePitch,x,y,1.61))return;
  if(x>1693&&x<1813&&y>1178-(x-1750)*.504&&y<1237-(x-1750)*.466)return;
  if(x>1221&&x<1238&&y>923&&y<943||x>1351&&x<1366&&y>881&&y<894)return;
  if(x>1716&&x<1790&&y>1188-(x-1750)*.45&&y<1223-(x-1750)*.45)return;let i=gridIndex(x,y);if(density[i]||check&&!at(x,y))return;
  tree(x,y,r,kind);
  let m=ceil(r*.88);
  for(let j=-m;j<=m;j++)density.fill(1,i+j*W-m,i+j*W+m+1);
 }
 seed(491);
 // 成行的垂柳和湖心岛。
 for(let k of [-1,1])along(stream,9.6,(x,y,r,i)=>{
  if(x>1015&&x<1530&&hypot(x-1211,y-881)>14&&hypot(x-1083,y-967)>13&&hypot(x-1393,y-828)>12&&abs(x-1117)>7)
  plant(x,y,4.8+rand()*1.9,rand()<.088?3:4,false)
 },k*6);
 along('M1114 951 Q1160 935 1209 909 Q1255 895 1297 875 T1360 853',13,(x,y)=>{if(abs(x-1218)>16)plant(x,y,4.6+rand()*1.1,rand()<.45?4:0,false)});
 along('M1140 967 Q1203 974 1264 966 Q1313 943 1357 919 L1380 897',12.3,(x,y)=>{if(abs(x-1314)>12)plant(x,y,4.4+rand()*2,pick([4,2,0,4,3]),false)});
 along('M1199 935 L1235 934 L1253 915',7,(x,y)=>plant(x,y,4.2+rand()*2,pick([4,4,1,2]),false));
 along('M1010 830 Q1011 790 1068 773',10,(x,y)=>plant(x,y,4.8+rand()*1.7,4,false));
 for(let d of [hillRoad,ring,avenue,mainGate,mainWest,eastRoad,frontDrive,...roads.slice(13,20)])for(let k of [-1,1]){
  along(d,10.4,(x,y)=>{if(rand()<.92)plant(x,y,2.65+rand()*1.62,pick([0,1,2,0,0,1,2,0,5,3]))},9*k)
 }
 for(let d of ['M1080 891 Q1120 909 1160 882','M1232 837 Q1261 822 1288 799','M1254 931 L1217 931 L1204 935','M1030 870 L1077 874','M936 740 L926 778','M1444 1091 L1498 1064','M1314 750 L1346 731','M622 584 L672 616','M900 624 L959 651','M1611 1251 L1781 1170'])along(d,7,(x,y)=>plant(x,y,4.5+rand()*1.7,3));
 for(let i=0;i<118000;i++){
  let x=308+rand()*1845,y=114+rand()*1223,m=at(x,y);if(!m||density[gridIndex(x,y)])continue;
  let forest=(x>674&&x<972&&y>615&&y<920)||(x>930&&x<1575&&y>352&&y<587)||(x>1004&&x<1590&&y>375&&y<497)||(x>1475&&x<1600&&y>460&&y<660);
  let center=x>1015&&x<1415&&y>765&&y<965;
  let p=rand(),size=3+rand()*3.1;
  if(m<200){if(p>(m<100?.025:.051))continue;size*=.77}
  else if(forest)size=5.75+rand()*4.7;
  else if(center){if(p>.38)continue;size=2.4+rand()*3}
  else if(p>.54)continue;
  const kind=pick(forest?[0,0,0,0,1,1,2,2,2,2,2,2,5,5,5,0,1,0,0,2,1,1,2,3]:[0,0,1,2,2,1,0,5,3,0,1,2,0,2,5,0,3]);
  plant(x,y,size,kind)
 }
 layoutMask=bits;area.width=0
}



