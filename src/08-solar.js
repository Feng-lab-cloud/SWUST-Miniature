
// 日照方向采用校图右上指北的斜投影。日长和赤纬取四个季节的代表值，
// 旨在表现一天的观感变化，并无某一日的精确日照或云量数据。
function smooth01(t){t=clamp(t);return t*t*(3-2*t)}
function sunState(m,s,w){
 const h=m/60;
 const rise=[6.50,5.93,6.91,7.55][s],set=[18.90,19.75,18.23,17.57][s];
 const half=(set-rise)*.5,phase=(h-rise)/(2*half);
 const decl=[.064,.378,-.101,-.371][s],lat=.5504;
 const hourAngle=(clamp(phase)-.5)*2*Math.acos(-Math.tan(lat)*Math.tan(decl));
 const east=-cos(decl)*sin(hourAngle);
 const north=cos(lat)*sin(decl)-sin(lat)*cos(decl)*cos(hourAngle);
 const z=max(0,sin(lat)*sin(decl)+cos(lat)*cos(decl)*cos(hourAngle));
 const sunX=.678*north+.735*east,sunY=-.735*north+.678*east;
 const magnitude=max(.001,hypot(sunX,sunY)),ux=sunX/magnitude,uy=sunY/magnitude;
 const depth=min(h-rise,set-h),n=smooth01((.34-depth)/1.25);
 const warm=smooth01((2.64-depth)/2.47)*(1-smooth01((-depth-.02)/.95));
 const dusk=smooth01((.69-depth)/1.18)*(1-smooth01((-depth-.46)/1.08));
 const sun=smooth01((depth+.13)/.79)*[1,.095,.24,.48][w];
 const correction=[1,.31,.53,.73][w],gold=warm*correction;
 const length=clamp(1.07*magnitude/(z+.16),.18,2.95);
 const dx=-ux*length,dy=-uy*length*.578;
 return {h,n,gold,sun,dusk,z,ux,uy,dx,dy,depth,rise,set,phase,haze:[0,.92,.48,.56][w],am:phase<.5}
}
function lighting(){return sunState(minutes,season,weather)}

// 太阳投影与接触阴影分离。收集楼基和高度给当前可视区域的实时投影。
// 碰撞仍使用原始楼基。影子和冠幅变化不会改变通行条件。
let casterList=null;
function buildingShadow(base,height){
 if(casterList)casterList.blocks.push([base,height])
}
function baseContact(base,h){
 buildingShadow(base,h);
 const rim=path(base);rim.closePath();
 if(quality>1.12){
  line(rim,min(8.6,h*.27+1.6),'#1d34430b');
  line(rim,min(4.7,h*.19+.82),'#18313c19');
 }
 line(rim,1.76,'#1c293f3e')
}
function foliageContact(x,y,r,h,kind){
 if(casterList)casterList.crowns.push(x,y,r,h,kind);
 if(quality>1.1)oval(x,y+.21,r*1.14,r*.53,'#132e391c',.07);
 oval(x,y+.2,r*.83,r*.34,'#14313729',.02);
 oval(x,y,r*.38,r*.16,'#0d263547')
}
// 遮挡图同时存表面朝向。红绿两通道代表平面分量，蓝通道保存上向分量。
function facing(p){
 if(p.face)return p.face;
 return '#8080ff'
}
function wallDirection(q,a,b){
 if(!mask)return;
 let x=b[0]-a[0],y=(b[1]-a[1])/.578;
 if(x<0){x=-x;y=-y}
 let r=124/(hypot(x,y)||1);
 q.face='rgb('+round(128-y*r)+','+round(128+x*r)+',14)'
}
const crownField=new WeakMap();
function canopyField(img){
 let data=crownField.get(img);if(data)return data;
 const w=img.width,h=img.height,g=use(makeCanvas(w,h)),pixels=use(img).getImageData(0,0,w,h),a=pixels.data;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let i=4*(y*w+x);if(!a[i+3])continue;
  const u=(x-19.8)/18.2,v=(y-23.5)/20,lightY=clamp(v*.72+.52,-.45,.99),f=hash(x*29+y*449)*.18-.09;
  a[i]=128+clamp(u+f,-1,1)*121;
  a[i+1]=128+lightY*118;a[i+2]=clamp(.8-v*.58-abs(u)*.26+f,.07,.97)*255
 }
 g.putImageData(pixels,0,0);crownField.set(img,g.canvas);return g.canvas
}
function collectSunGeometry(area,q,mini){
 casterList={blocks:[],crowns:[],poles:[],roofs:[]};
 for(let o of objects)if(o.shadow&&visible(o.x,o.y,o.w+(o.isTree?52:146),o.h+(o.isTree?33:94)))o.shadow();
 const list=casterList;
 for(let [x,y,h=8] of lampList)if(visible(x,y,25,16))list.poles.push(x,y,h);
 list.lampEnd=list.poles.length;
 for(let [s,k] of [[0,.395],[.553,1]]){
  if(visible(1152,831,180))for(let j=0;j<16;j++){
   const t=lerp(s,k,j/16),u=lerp(s,k,(j+1)/16);
   const pt=(t,d)=>eightPlan(t,d);
   buildingShadow([pt(t,0),pt(u,0),pt(u,1),pt(t,1)],eightHeight)
  }
 }
 if(visible(1550,1085,110))list.poles.push(1550,1085,27);
 if(visible(1490,1010,172)){
  for(const [x,y,r,len] of lakeClassrooms){
   const p=project(x,y,r),a=len*.5,d=lakeDepth;
   list.roofs.push([[p(a,-d-1.12),p(a+6.04,-d-1.12),p(a+6.04,d+1.12),p(a,d+1.12)],lakeRoofHeight*lakeMapScale]);
   list.roofs.push([classroomDeck(p,a,0),6.94*lakeMapScale])
  }
  const route=curve(teachingPromenade);
  for(let j=0;j<route.len;j+=5.21){
   let a=route.at(j);list.poles.push(a[0],a[1],6.93)
  }
 }

 // 仅将悬挑部位的顶面投到地上。东八门厅的圆孔随日照移动，柱间仍可透光。
 if(visible(1150,842,148)){
  const outline=[...range(.395,.553,16,t=>eightPlan(t,0)),...range(.553,.395,16,t=>eightPlan(t,1))];
  list.roofs.push([outline,eightHeight,roofEye()]);
  for(let t of eightPillars)for(let v of [.068,.963])list.poles.push(...eightPlan(t,v),eightHeight)
 }
 if(visible(1393,1107,139))list.roofs.push([adminShade(project(1361,1099,.741)),8.71]);
 if(visible(641,478,130))list.roofs.push([labPorch(project(641,478,.739)),6.73]);
 if(visible(1610,994,142)){
  list.roofs.push([yifuLid(),yifuLidHeight])
 }
 if(visible(1994,1044,145)){
  const p=project(1994,1044,-.72);
  const outline=range(0,TAU,72,t=>{
   const a=p(66*cos(t),29.8*sin(t));return [a[0],a[1],a[1]-gymEdge(p,t)[1]]
  });
  list.roofs.push([outline,0])
 }
 for(const i of [0,1]){
  const q=twinMap(i),[x,y]=q(0,0);if(!visible(x,y,166))continue;
  list.roofs.push([polygonAt(q,58.94,37.68),42.55,[x,y,9.61,4.83,.39]]);
  list.roofs.push([polygonAt(q,25.19,26.68),32.35]);
  list.roofs.push([polygonAt(q,34.96,8.79,0,0,36.85),15.98]);
  for(let u of [-10.19,10.19])for(let v of [-9.54,9.54])list.poles.push(...q(u,v),19.7)
 }
 casterList=null;return list
}

