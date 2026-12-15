// 校图与地形共用同一平面。高度表以米为单位，几何高度沿斜投影竖轴。
// 网格取自用户所给等高距 10 米的青义校区参考图，不能作为校方测绘、路线坡度或无障碍依据。
const relief={on:false,lines:false,grid:null,unit:.85,cols:241,rows:321,base:470,cache:null};
function reliefGrid(){
 if(relief.grid)return relief.grid;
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
 return relief.grid=grid
}
function altitude(x,y){
 const g=reliefGrid(),w=relief.cols,h=relief.rows;
 const u=clamp((x-leftEdge)*(w-1)/W,0,w-1),v=clamp(y*(h-1)/H,0,h-1);
 const a=min(w-2,floor(u)),b=min(h-2,floor(v)),i=b*w+a,tx=u-a,ty=v-b;
 // 依照 WebGL 中同一条对角线做三角插值。人物脚底与路面使用完全相同的高程。
 return tx+ty<=1?g[i]+(g[i+1]-g[i])*tx+(g[i+w]-g[i])*ty:
  g[i+w+1]+(g[i+w]-g[i+w+1])*(1-tx)+(g[i+1]-g[i+w+1])*(1-ty)
}
function landZ(x,y){
 if(!relief.on)return 0;
 let h=altitude(x,y);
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
  let base=pad?.area?pad.z/pad.area:null;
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
   data[t+2]+=base==null?floor:z<=.01&&z>=-.12?min(floor,base)-.29:base
  }
  for(const p of parts){
   const f=base??landZ(p.x,p.y);
   const q={...p,lo:p.lo+f,h:p.h+f};
   if(p.lo<.1&&p.h>2)q.lo=min(q.lo,...p.base.map(a=>landZ(...a)))-.32;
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
