// 校图与地形共用同一平面。高度表以米为单位，几何高度沿斜投影竖轴。
// 网格取自用户所给等高距 10 米的青义校区参考图，不能作为校方测绘、路线坡度或无障碍依据。
const relief={on:false,lines:false,grid:null,unit:zPerMetre,cols:241,rows:321,base:470,cache:null};
function reliefGrid(){
 if(!relief.grid){
  const grid=districtGrid();
  levelNorthDorms(grid);
  relief.grid=grid
 }
 return relief.grid
}
function districtGrid(){
 const keys='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 const first=atob(reliefFirst),deltas=reliefSteps.replace(/\s/g,'');
 const {cols,rows}=relief,grid=new Float32Array(cols*rows);
 for(let j=0,i=0,k=0;j<rows;j++){
  let value=first.charCodeAt(j);
  grid[i++]=460+.4*value;
  for(let u=1;u<cols;u++){
   const d=keys.indexOf(deltas[k++]);
   value+=d>=32?d-64:d;
   grid[i++]=460+.4*value
  }
 }
 levelDistrict(grid,cols,rows);
 return grid
}
// 北苑沿山坡分栋落地。先在未整平的地形上为每栋取九个样点，保留楼间的自然高差。
function levelNorthDorms(grid){
 const {cols,rows}=relief,dx=W/(cols-1),dy=H/(rows-1);
 const beds=northRows.map(([,,x,y,w,d])=>[x,y,w,d,.682]);
 for(const [,x,y,w,d,r] of northUpperRows)beds.push([x,y,w,d,r]);
 const apron=4,fade=17,changes=new Map();
 for(const [x,y,w,d,r] of beds){
  const p=project(x,y,r);
  let level=0;
  for(const u of [-w/3,0,w/3])for(const v of [-d/3,0,d/3])level+=sampleAltitude(grid,...p(u,v));
  level/=9;
  // 仅遍历楼外过渡带可触及的格点。两处坡脚相接时按权重混合，结果与楼栋顺序无关。
  const radius=hypot(w,d)/2+apron+fade;
  const i0=ceil((x-leftEdge-radius)/dx),i1=floor((x-leftEdge+radius)/dx);
  const j0=ceil((y-radius*AXIS_Y)/dy),j1=floor((y+radius*AXIS_Y)/dy);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
   const [u,v]=localXY(leftEdge+i*dx,j*dy,x,y,r);
   const distance=hypot(max(0,abs(u)-w/2),max(0,abs(v)-d/2));
   if(distance>=apron+fade)continue;
   const k=j*cols+i,t=slopeBlend(1-(distance-apron)/fade);
   const q=changes.get(k)||{sum:0,weight:0,blend:0};
   q.sum+=level*t*t;q.weight+=t*t;q.blend=max(q.blend,t);
   changes.set(k,q)
  }
 }
 for(const [k,q] of changes)grid[k]=lerp(grid[k],q.sum/q.weight,q.blend)
}
// 在高程格网内一次性整平跑道、草坪及相邻平台。缓坡过渡保留在场外，
// 不让原 DEM 的树冠起伏把一块球场掰成几段坡地。
function levelDistrict(grid,nx,ny){
 const dx=W/(nx-1),dy=H/(ny-1);
 for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++){
  const x=leftEdge+i*dx,y=j*dy;
  if(!(x>666&&x<1324&&y>423&&y<809)&&!(x>1745&&x<2105&&y>897&&y<1116))continue;
  let h=grid[k];
  const shape=(target,d,apron,fade)=>{
   if(d<apron+fade)h=lerp(h,target,slopeBlend(1-(d-apron)/fade))
  };
  if(x>925&&x<1308&&y>465&&y<761){
   // 中区东苑的住宿楼在低处，医院和田径场之间是一块较高的平地。
   const [a,b]=localXY(x,y,1127,589,-.073);
   shape(clinicLow,hypot(max(0,abs(a)-73),max(0,abs(b)-46)),4,52);
   const [u,v]=localXY(x,y,1008,553,-.754);
   shape(clinicHigh,hypot(max(0,abs(u)-24),max(0,abs(v)-21)),15,58);
   const [d,t]=clinicUV(x,y);
   const offset=hypot(max(0,-d,d-clinicLength),max(0,abs(t)-6));
   shape(terraceElevation(clinicRuns,d,false),offset,4,26);
   const [s,f]=diningUV(x,y);
   const r=hypot(s,f);
   if(f>-36&&r<145){
    // 上游宿舍街在二层，食堂两翼和面向球场的广场落在下一层。
    const level=lerp(diningHigh,diningLow,slopeBlend((f-10)/23));
    shape(level,hypot(max(0,abs(s)-55),max(0,-f,f-86)),7,33)
   }
  }
  for(const field of sportsFields){
   if(abs(x-field.x)>172||abs(y-field.y)>106)continue;
   const [u,v]=field.local(x,y);
   const distance=field.lanes?hypot(max(0,abs(u)-field.w+field.d),v)-field.d:
    hypot(max(0,abs(u)-field.w),max(0,abs(v)-field.d));
   shape(field.elevation,distance,10,field===practicePitch?24:32)
  }
  // 保留山塘水面及其相邻插值网格的原始标高。
  const bank=hypot(max(0,abs(x-1094)-34),max(0,abs(y-512)-17)/AXIS_Y);
  grid[k]=lerp(grid[k],h,slopeBlend(bank/18))
 }
}
// 楼梯踏步在粗网格上方单独求交。侧边过渡只影响土坡，不改变梯段本身的坡度。
function clinicGround(x,y,h){
 const [u,v]=clinicUV(x,y);
 const distance=max(0,-u,u-clinicLength,abs(v)-4.15);
 if(distance>=6.8)return h;
 return lerp(h,stepZ(clinicRuns,u),slopeBlend(1-distance/6.8))
}
function diningGround(x,y,h){
 const [u,v]=diningUV(x,y);
 const r=hypot(u,v);
 const apron=hypot(max(0,abs(u)-54),max(0,5-v,v-96));
 if(apron>13)return h;
 const level=diningLow+(diningHigh-diningLow)*slopeBlend((19-r)/9);
 return lerp(h,level,slopeBlend(1-apron/13))
}
function altitude(x,y){return sampleAltitude(reliefGrid(),x,y)}
function sampleAltitude(g,x,y){
 const w=relief.cols,h=relief.rows;
 const u=clamp((x-leftEdge)*(w-1)/W,0,w-1),v=clamp(y*(h-1)/H,0,h-1);
 const a=min(w-2,floor(u)),b=min(h-2,floor(v)),i=b*w+a,tx=u-a,ty=v-b;
 // 依照 WebGL 中同一条对角线做三角插值。人物脚底与路面使用完全相同的高程。
 return tx+ty<=1?g[i]+(g[i+1]-g[i])*tx+(g[i+w]-g[i])*ty:
  g[i+w+1]+(g[i+w]-g[i+w+1])*(1-tx)+(g[i+1]-g[i+w+1])*(1-ty)
}
function landZ(x,y){
 if(!relief.on)return 0;
 let h=altitude(x,y);
 if(x>980&&x<1066&&y>559&&y<623)h=clinicGround(x,y,h);
 if(x>1090&&x<1246&&y>598&&y<687)h=diningGround(x,y,h);
 // 林间阶梯沿山体已有约 19 个模型高度单位的起伏。台阶下方扣掉坡高，保留两边的山坡。
 if(x>784&&x<916&&y>598&&y<708){
  const [u,v]=localXY(x,y,827.5,641.5,hillAxis);
  const m=clamp((29-abs(v))/15.6)*clamp((u+27)/20.2)*clamp((92-u)/9.67);
  h=lerp(h,505,m)
 }
 return (h-relief.base)*relief.unit
}
function floorZ(x,y){return landZ(x,y)+surfaceHeight(x,y)}
function groundVertex(x,y){
 const z=landZ(x,y);
 if(x>985&&x<1067&&y>561&&y<624){
  const [u,v]=clinicUV(x,y);
  // 预留踏步厚度，消除稀疏地形三角面穿过密集踏鼻的现象。
  return z-.85*slopeBlend(min((u+9)/12,(74-u)/10,(12.5-abs(v))/7))
 }
 if(x>784&&x<916&&y>598&&y<708)return z+max(0,surfaceHeight(x,y)-1.08);
 return z
}
function buildHills(){
 if(relief.cache)return relief.cache;
 const {cols:w,rows:h}=relief,dx=W/(w-1),dy=H/(h-1),stride=orbitStride;
 const points=new Float32Array(w*h*stride),idx=new Uint32Array((w-1)*(h-1)*6);
 const terrain=new Float32Array(w*h);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)terrain[j*w+i]=groundVertex(leftEdge+dx*i,dy*j);
 for(let j=0,t=0;j<h;j++)for(let i=0;i<w;i++){
  const k=j*w+i,z=terrain[k],n=k*stride;
  const rx=(terrain[k-(i>0?1:0)]-terrain[k+(i<w-1?1:0)])/(2*dx*AXIS_Z);
  const ry=(terrain[k-(j>0?w:0)]-terrain[k+(j<h-1?w:0)])*AXIS_Y/(2*dy*AXIS_Z);
  const inv=1/sqrt(1+rx*rx+ry*ry);
  points[n]=leftEdge+i*dx;points[n+1]=j*dy;points[n+2]=z;
  points[n+3]=rx*inv;points[n+4]=ry*inv;points[n+5]=inv;
  points[n+6]=points[n+7]=points[n+8]=1;
  points[n+9]=i/(w-1);points[n+10]=j/(h-1);points[n+11]=7;points[n+12]=1;
  if(i<w-1&&j<h-1){
   idx[t++]=k;idx[t++]=k+1;idx[t++]=k+w;
   idx[t++]=k+w;idx[t++]=k+1;idx[t++]=k+w+1
  }
 }
 const rim=orbitMesh(),ring=curve(campus),segments=ceil(ring.len/2.15);
 for(let i=0;i<segments;i++){
  const a=ring.at(ring.len*i/segments),b=ring.at(ring.len*(i+1)/segments);
  const u=landZ(...a),v=landZ(...b);
  // 顶沿顺坡，下沿共面。侧壁不依赖任何贴图，让校区边界的高差在低机位下可读。
  const dx=b[0]-a[0],dy=(b[1]-a[1])/AXIS_Y,m=hypot(dx,dy)||1,normal=[dy/m,-dx/m,0];
  for(const p of [0,1,2,0,2,3]){
   const left=p===0||p===3,high=p>=2;
   const top=left?u:v;
   rim.send(left?a:b,high?top:-14,normal,[.767,.627,.425],top,0,24,0)
  }
 }
 return relief.cache={points,idx,rim:new Float32Array(rim.data)}
}
// 用同一组基准点抬升楼体、屋面和立面细节。坡下的基脚延伸至地面，不让屋顶随坡面倾斜。
function raisedCampus(m){
 if(m.raised)return m.raised;
 const data=m.data.slice(),span=m.groups,side=[];
 const offsets=new Map();
 // 同一栋的连廊、楼梯间和两翼按各自占地加权取同一个标高。分栋取样，坡道仍有高差。
 const pads=new Map();
 for(let k=0;k<span.length;k++){
  const {footing,first}=span[k];
  if(footing==null)continue;
  const entry=pads.get(footing)||{z:0,area:0};
  for(let j=first;j<(span[k+1]?.first??m.flat.length);j++){
   const q=m.flat[j];
   if(q.lo>.1||q.h<2)continue;
   const area=abs(orbitArea(q.base));
   entry.z+=area*landZ(q.x,q.y);entry.area+=area
  }
  pads.set(footing,entry)
 }
 for(let k=0;k<span.length;k++){
  const {start,first,id}=span[k],next=span[k+1];
  const end=next?.start??data.length,last=next?.first??m.flat.length;
  const parts=m.flat.slice(first,last);
  const main=parts.filter(q=>q.h-q.lo>=3.7&&q.lo<=5);
  const pad=pads.get(span[k].footing);
  const anchored=span[k].elevation;
  let base=anchored!=null?(anchored-relief.base)*relief.unit:pad?.area?pad.z/pad.area:null;
  if(base==null&&main.length&&id!==stairStart&&id!==stairStart+1&&id!==15){
   let l=Infinity,r=-Infinity,u=Infinity,v=-Infinity,z=0,n=0;
   for(const q of main){
    l=min(l,q.x);r=max(r,q.x);u=min(u,q.y);v=max(v,q.y);
    const w=max(1,abs(orbitArea(q.base)));
    z+=landZ(q.x,q.y)*w;n+=w
   }
   if(r-l<235&&v-u<148)base=z/n
  }
  for(let t=start;t<end;t+=orbitStride){
   const floor=landZ(data[t],data[t+1]),z=data[t+2];
   // 只有落地边下探，窗顶、檐口、女儿墙和屋脊共用刚性高度。
   data[t+2]+=base==null?floor:anchored==null&&z<=.01&&z>=-.12?min(floor,base)-.29:base
  }
  for(const p of parts){
   const f=base??landZ(p.x,p.y);
   const q={...p,lo:p.lo+f,h:p.h+f};
   if(anchored==null&&p.lo<.1&&p.h>2)q.lo=min(q.lo,...p.base.map(a=>landZ(...a)))-.32;
   offsets.set(p,q);side.push(q)
  }
 }
 for(const p of m.flat)if(!offsets.has(p)){
  const f=landZ(p.x,p.y);side.push({...p,h:p.h+f,lo:p.lo+f})
 }
 return m.raised={data,flat:side,walls:null}
}
function solidScene(){
 return relief.on&&orbit.scene?raisedCampus(orbit.scene):orbit.scene
}
function layOnGround(arr){
 if(!relief.on)return arr;
 for(let i=0;i<arr.length;i+=orbitStride)arr[i+2]+=landZ(arr[i],arr[i+1]);
 return arr
}
