// 游览的落脚位置使用插画坐标。水面和建筑具有独立的地面判定，不把树冠当成墙。
let bridgeOn=false;
const shoreStart=[1218,893],islandStart=[1235,926];
function onIsland(x,y){return hitCtx.isPointInPath(path(islet),x,y,'evenodd')}
function walkLabel(i){return i===1&&!bridgeOn?'四海湖观景台':siteTitle(i)}
// 每处落脚点同时检查脚下可通行性与站立角色在画面里的投影，避免小人落在屋顶。
const startingSpots=[
 [1151,844],shoreStart,[1581,1009],[1938,1072],[1169,670],[858,578],
 [775,1032],[1424,1088],[1427,768],[829,559],[1736,1180],[604,565],
 [1472,993],[628,491],[1650,887],[1186,866.5],[388,733],[1175,345],
 [1565,1094],[1504,1043],[1454,1003],[1417,1005],[1393,1056],[1571,1153],[1667,1127],[1914,1006],
 [680,650],[651,545],[607,653],[1024,568],
 ...addedSites.map(a=>a.slice(6,8))
];

reserveLandings([...startingSpots,islandStart]);
let navCells=null,walkNodes=null,navStats=null;
function switchBridge(enable){
 if(bridgeOn===enable)return;
 bridgeOn=enable;startingSpots[1]=enable?islandStart:shoreStart;
 navCells=null;dirty=true
}
function ensureBlocks(){
 if(!buildings.length){sportsPlan();campusBlocks()}
}
// 新增的直阶、庭院、平台和小球场都参与通行栅格，护栏在路口实留开口。
function centralWalkways(g,route,wall,open){
 const p=diningPlan,q=clinicStair,P=practicePitch.p;
 const pave=(poly,ink=route)=>polygon(poly,ink,null,0,g);
 const fence=(a,b,w=.96)=>line([a,b],w,wall,g);
 pave(polygonAt(q,74,8.12,0,34));
 for(const v of [-3.86,3.86])fence(q(.85,v),q(65.4,v),1.3);
 pave(polygonAt(P,90,73),open);
 for(const k of [-1,1]){
  pave(polygonAt(P,9,18,0,0,k*38));
  pave(polygonAt(P,19,9,0,k*45,6))
 }
 practiceRails((a,b)=>fence(a,b,1.43));
 for(const t of footballCourts(practicePitch))for(const s of [-1,1]){
  const goal=k=>pitchPoint(practicePitch,...courtPoint(t,s*(t.w*.5+.52),k));
  fence(goal(-1.5),goal(1.5),.84)
 }
 pave(diningBand(-.9,.9,36,10),open);
 pave(bridgePlan(26,82));
 pave(polygonAt(p,12.3,19,0,3.3,90.4));
 line([p(2.8,9),p(2.8,81),p(3.3,98)],4.25,route,g);
 for(let s of [-1,1]){
  fence(p(s*bridgeHalfWidth(34),34),p(s*bridgeHalfWidth(82),82),1.15);
  fence(p(s*bridgeHalfWidth(82),82),p(3.3+s*5.55,82));
  fence(p(3.3+s*5.55,82),p(3.3+s*5.55,94.6),1.15);
  line(range(.16,.9,19,t=>diningArc(t*s,36)),1.25,wall,g);
  fence(diningArc(.9*s,18),diningArc(.9*s,36))
 }
 for(const a of plazaTrees)oval(...diningArc(a,26.5),1.75,1.16,wall,0,g);
 for(const v of deckBeds)pave(polygonAt(p,2.75,2.75,0,-2.25,v),wall);
 pave(polygonAt(p,4.82,13,0,11.9,76),wall)
}
function createWalkMap(){
 if(navCells)return;
 let start=performance.now();
 ensureBlocks();
 const g=use(makeCanvas(W,H),true);
 g.translate(-leftEdge,0);g.lineJoin='round';g.lineCap='round';
 g.save();g.clip(path(campus),'evenodd');
 const route='#f00000',open='#a00000',grass='#720000',wall='#000000';
 fill(campus,grass,g);
 for(let d of countryside)fill(d,'#500000',g);
 for(let d of paving)fill(d,open,g);
 for(let [list,width] of [[walks,3.7],[alleys,6.7],[roads,11.8]])for(let d of list)line(d,width,route,g);
 for(let d of waters){fill(d,wall,g);line(d,1.5,wall,g)}
 line(stream,6.8,wall,g);
 // 跨水道路、桥面和岸边铺装依图开放，湖心岛通道单独控制。
 for(let d of roads)line(d,10.8,route,g);
 for(let [x,y,r,L,width] of bridgeOn?[...campusBridges,optionalDeck]:campusBridges){
  let w=cos(r)*L*.5,h=sin(r)*L*.5;
  line([[x-w,y-h],[x+w,y+h]],width-1.05,route,g)
 }
 for(let [x,y,r,w,d] of [[804,537,-.8,28,18],[1774,831,-.73,25,16]]){
  const P=(u,v)=>[x+u*cos(r)-v*sin(r),y+AXIS_Y*(u*sin(r)+v*cos(r))];
  polygon([P(-w,-d),P(w,-d),P(w,d),P(-w,d)],wall,wall,2,g)
 }
 // 临水广场有铺装台阶，靠水一线保留安全边界。
 const stairs=project(1614,994,.69);
 polygon([stairs(-31,26),stairs(31,26),...range(31,-31,24,u=>stairs(u,39.2+4*cos(u/21)))],open,null,0,g);
 line(libraryLanding,6.56,route,g);
 polygon(polygonAt(stairs,13.6,10.3,0,0,38.15),open,null,0,g);
 // 台阶与小径同等优先，东门挡墙、叠水和种植池均不能从侧面横穿。
 for(let s of [-1,1]){
  polygon(polygonAt(axisPool,126,11.7,0,2.47,s*11.74),route,null,0,g);
  polygon(polygonAt(hillP,93,9.35,0,40,s*8.23),route,null,0,g);
  for(let side of [-1,1]){
   const end=side>0?61.71:56.73;
   line([axisPool(side*12.78,s*29.14),axisPool(side*12.78,s*22.4),axisPool(side*end,s*22.4)],1.95,wall,g);
   line([axisPool(side*12.73,s*22.4),axisPool(side*12.73,s*18.31),axisPool(side*end,s*18.31)],1.25,wall,g)
  }
  polygon(polygonAt(axisPool,7.02,6.58,0,-5.32,19.8*s),wall,wall,.56,g)
 }
 for(let shape of poolMasks())polygon(shape,wall,wall,1,g);
 polygon(polygonAt(hillP,80,5.9,0,42,0),wall,wall,.57,g);
 polygon(polygonAt(axisPool,10.85,11.83),wall,wall,.67,g);
 centralWalkways(g,route,wall,open);
 const wharf=project(1356,884,.67);
 polygon(polygonAt(wharf,29.8,3.25,0,14.5,-.7),route,null,0,g);
 polygon(polygonAt(wharf,13,9),open,null,0,g);
 for(let b of buildings){
  let shape=path(b.footprint);shape.closePath();
  g.fillStyle=wall;g.fill(shape);line(shape,1.9,wall,g)
 }

 // 体育馆平台和草坡之间留出两条楼梯，平台退到二层入口，中央通道可到达底层玻璃门。
 const gym=project(1994,1044,-.72);
 polygon(polygonAt(gym,110,57,0,-1),wall,wall,.83,g);
 for(const s of [-1,1]){
  polygon([gym(-72,s*16),gym(-72,s*36.25),gym(-29,s*35.35),gym(-29,s*25),gym(-54,s*15.91)],wall,wall,.35,g);
  polygon(polygonAt(gym,24.7,8.88,0,-61.52,11.23*s),route,null,0,g)
 }
 line([[1734.5,1199.7],[1765,1186.7]],5,wall,g);
 g.restore();line(campus,3,wall,g);
 const pixels=g.getImageData(0,0,W,H).data;
 let grid=new Uint8Array(W*H);
 for(let i=0;i<grid.length;i++){
  let v=pixels[i*4];
  grid[i]=pixels[4*i+3]<248||v<68?0:v>205?10:v>140?12:v>100?16:21
 }
 g.canvas.width=1;
 // 只挡树干，树荫下仍可通行。保留设计好的路口和桥面。
 let trunks=0;
 if(walkTrees)for(let j=0;j<walkTrees.length;j+=3){
  let x=walkTrees[j],y=walkTrees[j+1],w=walkTrees[j+2];
  if(x<=leftEdge+2||x>=rightEdge-2||y<3||y>=H-3)continue;
  let k=gridIndex(x,y);if(!grid[k]||grid[k]<=12)continue;
  trunks++;grid[k]=0;
  for(let offset of [1,-1,W,-W,W+1,W-1,1-W,-1-W]){
   let i=k+offset;if(grid[i]<16)continue;
   grid[i]=(w>=7&&abs(offset)<=W)?0:27
  }
 }
 navCells=grid;
 // 只允许落在从东八广场可达的地块，防止进入封闭天井或水中小块。
 const entry=gridIndex(1186,866);
 if(!grid[entry])throw Error('东八舞池落点无效');
 let fifo=new Int32Array(W*H),head=0,tail=0;
 const append=i=>{if((grid[i]&31)&&grid[i]<64){grid[i]|=64;fifo[tail++]=i}};
 append(entry);
 while(head<tail){let i=fifo[head++];append(i-1);append(i+1);append(i-W);append(i+W)}
 let free=0;
 for(let i=0;i<grid.length;i++){if(grid[i]&64){free++;grid[i]&=31}else grid[i]=0}
 navStats={cells:free,trunks,elapsed:round(performance.now()-start)}
}
function stepCost(x,y){
 return x>=leftEdge&&x<rightEdge&&y>=0&&y<H?navCells[gridIndex(x,y)]:0
}
function canStep(x,y){return !!stepCost(x,y)}
function closestFloor(x,y,limit=44){
 if(!Number.isFinite(x+y))return null;
 if(canStep(x,y))return [x,y];
 let best=null,d2=Infinity;
 const check=(u,v)=>{
  if(!canStep(u,v))return;
  let a=floor(u)+.5,b=floor(v)+.5,d=(x-a)**2+(y-b)**2;
  if(d<d2){d2=d;best=[a,b]}
 };
 for(let r=1;r<=limit&&r*r<=d2+2*r+1;r++){
  for(let k=-r;k<=r;k++){check(x+k,y-r);check(x+k,y+r)}
  for(let k=1-r;k<r;k++){check(x-r,y+k);check(x+r,y+k)}
 }
 return best
}
function siteSpot(i){
 let pt=startingSpots[i];return closestFloor(...pt,76)||[1186,866.5]
}
// 射线经过网格角点时同时检查两侧，避免对角穿越。
function clearSegment(a,b){
 let [x,y]=a,dx=b[0]-x,dy=b[1]-y;
 if(!canStep(x,y)||!canStep(...b))return false;
 let u=floor(x),v=floor(y),X=floor(b[0]),Y=floor(b[1]),sx=Math.sign(dx),sy=Math.sign(dy);
 let ix=dx?1/abs(dx):Infinity,iy=dy?1/abs(dy):Infinity;
 let tx=dx?(sx>0?u+1-x:x-u)*ix:Infinity,ty=dy?(sy>0?v+1-y:y-v)*iy:Infinity;
 while(u!==X||v!==Y){
  if(u!==X&&v!==Y&&abs(tx-ty)<1e-8){
   if(!canStep(u+sx,v)||!canStep(u,v+sy))return false;
   u+=sx;v+=sy;tx+=ix;ty+=iy
  }else if(v===Y||u!==X&&tx<ty){u+=sx;tx+=ix}
  else{v+=sy;ty+=iy}
  if(!canStep(u,v))return false
 }
 return true
}
