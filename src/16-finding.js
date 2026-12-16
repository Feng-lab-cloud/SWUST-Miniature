// 捷径若横切草坪或偏离铺装路面太多，保留原来的转弯。
function walkEffort(a,b){
 let dx=b[0]-a[0],dy=b[1]-a[1],d=hypot(dx,dy),n=max(1,ceil(d*1.2)),cost=0;
 for(let i=0;i<n;i++){let f=(i+.5)/n;cost+=stepCost(a[0]+f*dx,a[1]+f*dy)||99}
 return cost*d/n
}
// 用 8 邻域 A* 搜索校园路径，按时间片让出主线程。代价对道路有偏好。
function* planSteps(origin,dest){
 const from=gridIndex(...origin),to=gridIndex(...dest),N=W*H;
 if(!navCells[from]||!navCells[to])return [];
 if(clearSegment(origin,dest)){
  if(hypot(origin[0]-dest[0],origin[1]-dest[1])<54)return [dest];
  for(const [x,y,a,lo,hi,left,right] of [[1643,1128,.749,-61.28,66.73,6.42,17.13],[827.5,641.5,hillAxis,-6.8,90.7,3.19,13.14]]){
   const [u,v]=localXY(...origin,x,y,a),[r,t]=localXY(...dest,x,y,a);
   if(v*t>0&&min(abs(v),abs(t))>=left&&max(abs(v),abs(t))<=right&&min(r,u)>=lo&&max(r,u)<=hi)return [dest]
  }
 }
 if(!walkNodes)walkNodes={score:new Uint32Array(N),parent:new Uint8Array(N)};
 const {score,parent}=walkNodes;
 score.fill(0);parent.fill(0);
 const heap=[],xGoal=to%W,yGoal=floor(to/W);
 const dirs=[1,-1,W,-W,W+1,W-1,1-W,-W-1];
 function push(i,cost){
  let dx=abs(i%W-xGoal),dy=abs(floor(i/W)-yGoal);
  let key=(cost+112*max(dx,dy)+46*min(dx,dy))*N+i,j=heap.length;
  while(j){let k=(j-1)>>1;if(heap[k]<=key)break;heap[j]=heap[k];j=k}
  heap[j]=key
 }
 function pop(){
  let value=heap[0],tail=heap.pop(),n=heap.length;
  if(n){
   let j=0;
   while(j*2+1<n){
    let k=j*2+1;if(k+1<n&&heap[k+1]<heap[k])k++;
    if(tail<=heap[k])break;
    heap[j]=heap[k];j=k
   }
   heap[j]=tail
  }
  return value%N
 }
 let visits=0;
 score[from]=1;push(from,1);
 while(heap.length){
  let i=pop();
  if(parent[i]&128)continue;
  if(i===to)break;
  if((++visits&2047)===0)yield visits;
  parent[i]|=128;
  for(let j=0;j<8;j++){
   let next=i+dirs[j],terrain=navCells[next];
   if(!terrain||(parent[next]&128))continue;
   if(j>=4&&(!navCells[i+dirs[j&1]]||!navCells[i+dirs[2+(j>=6?1:0)]]))continue;
   let s=score[i]+terrain*(j<4?10:14);
   if(score[next]&&score[next]<=s)continue;
   score[next]=s;parent[next]=j;
   push(next,s)
  }
 }
 if(!score[to])return [];
 let i=to,raw=[];
 for(;;){
  raw.push([i%W+leftEdge+.5,floor(i/W)+.5]);if(i===from)break;
  i-=dirs[parent[i]&7]
 }
 raw.reverse();raw.unshift(origin);raw.push(dest);
 let route=[],cost=[0];
 for(let k=1;k<raw.length;k++)cost.push(cost[k-1]+walkEffort(raw[k-1],raw[k]));
 for(let a=0;a<raw.length-1;){
  let f=min(raw.length-1,a+29);
  while(f>a+1&&(!clearSegment(raw[a],raw[f])||walkEffort(raw[a],raw[f])>(cost[f]-cost[a])*1.025+1.6))f--;
  let next=raw[f];
  if(!clearSegment(raw[a],next))return [];
  route.push(next);a=f
 }
 return route
}
function showTrailProgress(value){
 const pc=floor(clamp(value)*100);
 if(pc===roam.pct)return;
 roam.pct=pc;
 $('walkMeter').style.setProperty('--done',pc+'%');$('walkMeter').setAttribute('aria-valuenow',String(pc))
}
function startTrail(x,y,title=''){
 if(!roam.active)return;
 if(!bridgeOn&&onIsland(x,y)){toast('岛与湖岸之间没有步道。点小旗可开启虚构栈桥',3700);return}
 const end=closestFloor(x,y,35);
 if(!end){toast('这里走不到，试试附近的空地');return}
 if(hypot(roam.x-end[0],roam.y-end[1])<.9){stopTrail();toast('已经到了');return}
 stopInputs();stopTrail();
 roam.remaining=roam.distance=0;showTrailProgress(0);
 roam.goal=end;roam.goalTitle=title;
 // 已经选好路线时，迟到的位置不能把本次寻路取消。
 if(pendingImplicitSpot){pendingImplicitSpot=false;takeRoamPoint()}
 roam.search=planSteps([roam.x,roam.y],end);
 if(!roam.follow||cam.overall)centerWalker();
 dirty=true;syncWalkerUI()
}
function computeTrail(){
 if(!roam.search)return;
 let start=performance.now();
 do{
  let res=roam.search.next();
  if(res.done){
   roam.search=null;
   if(res.value.length){roam.route=res.value;roam.next=0;
    let x=roam.x,y=roam.y,s=0;
    for(let [a,b] of roam.route){s+=groundDistance(x-a,y-b);x=a;y=b}
    roam.remaining=roam.distance=s;syncWalkerUI()}
   else{stopTrail();toast('这里没有可走的通道')}
   break
  }
 }while(performance.now()-start<4.5)
}
function stopTrail(){
 let old=!!roam.goal;roam.goal=null;roam.goalTitle='';roam.route=[];roam.search=null;roam.next=0;
 if(old){dirty=true;syncWalkerUI()}
}
