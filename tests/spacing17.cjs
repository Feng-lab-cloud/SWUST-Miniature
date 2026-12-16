// 量楼基的实际净距。先还原斜投影压缩的纵轴，路面描边则在原插画坐标内测量。
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')

function measureCampus(){
 createWalkMap()
 indexBuildings()
 const scene=orbit.scene,terrain=solidScene()
 if(!relief.on||scene===terrain)throw Error('立体地形未加载')

 function outline(points,key,name,axis=AXIS_Y){
  const pts=points.map(([x,y])=>[x,y/axis])
  const x=pts.map(p=>p[0]),y=pts.map(p=>p[1])
  return {pts,key,name,x0:min(...x),x1:max(...x),y0:min(...y),y1:max(...y),shape:path(pts)}
 }
 function apart(a,b,range){
  return a.x0>b.x1+range||b.x0>a.x1+range||a.y0>b.y1+range||b.y0>a.y1+range
 }
 function side(a,b,p){return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])}
 function edge(p,a,b){
  const x=b[0]-a[0],y=b[1]-a[1],u=p[0]-a[0],v=p[1]-a[1]
  const t=clamp((x*u+y*v)/(x*x+y*y||1))
  return hypot(u-x*t,v-y*t)
 }
 function distance(a,b,open=false){
  // 避免遗漏整栋包含、两条瘦长楼翼交叉，以及端点相切。
  if(hitCtx.isPointInPath(a.shape,b.pts[0][0],b.pts[0][1],'evenodd')||
     !open&&hitCtx.isPointInPath(b.shape,...a.pts[0],'evenodd'))return 0
  let gap=Infinity
  for(let i=0;i<a.pts.length;i++){
   const p=a.pts[i],q=a.pts[(i+1)%a.pts.length]
   for(let j=0;j<b.pts.length-(open?1:0);j++){
    const u=b.pts[j],v=b.pts[(j+1)%b.pts.length]
    if(side(p,q,u)*side(p,q,v)<0&&side(u,v,p)*side(u,v,q)<0)return 0
    gap=min(gap,edge(p,u,v),edge(q,u,v),edge(u,p,q),edge(v,p,q))
   }
  }
  return gap
 }
 function closest(parts){
  const pairs=[]
  for(let i=0;i<parts.length;i++){
   const a=parts[i]
   for(let j=0;j<i;j++){
    const b=parts[j]
    if(a.key===b.key||apart(a,b,24))continue
    pairs.push({names:[a.name,b.name],gap:distance(a,b)})
   }
  }
  pairs.sort((a,b)=>a.gap-b.gap)
  return pairs
 }

 // 主楼、楼梯间和连廊按共同地基归组。东苑 13、14 号楼各有两栋同名独立楼。
 function unit(b){
  if(b.footing!=null)return 'pad'+b.footing
  if(b.badge&&!/^东苑1[34]号楼$/.test(b.badge))return b.badge
  return 'part'+b.id
 }
 // 跳过湖中两片装饰小帆，它们不对应建筑实体。
 const blocks=buildings.filter(b=>b.badge||!(b.x>1223&&b.x<1233&&b.y>918&&b.y<932))
 const plan=blocks.map(b=>outline(b.footprint,unit(b),b.badge||unit(b)))
 const pairs=closest(plan)
 const minimum=(a,b=a)=>pairs.find(q=>q.names.includes(a)&&q.names.includes(b)&&(a!==b||q.names.every(n=>n===a)))?.gap
 const ground=blocks.map(b=>outline(b.footprint,unit(b),b.badge||unit(b),1))
 const intrusions=[]
 function roadMargin(list,width){
  let margin=Infinity
  for(const track of list){
   // 检查整段路面，包含曲线端点，取与渲染采样器相同的折线。
   const r=curve(track),n=ceil(r.len/1.14)
   let a=r.at(0)
   for(let i=1;i<=n;i++){
    const b=r.at(i*r.len/n),line={pts:[a,b],x0:min(a[0],b[0]),x1:max(a[0],b[0]),y0:min(a[1],b[1]),y1:max(a[1],b[1])}
    for(const part of ground)if(!apart(part,line,width/2+2)){
     const d=distance(part,line,true)-width/2
     if(d<0&&d<margin)intrusions.push({name:part.name,width,track:list.indexOf(track),x:b[0],y:b[1],d})
     margin=min(margin,d)
    }
    a=b
   }
  }
  return margin
 }
 const margins=[roadMargin(roads,9.6),roadMargin(alleys,5.8),roadMargin(walks,3.1)]

 // 单独检查实际 3D 墙脚。台阶、空中连廊和屋檐不计入楼间净距。
 const solids=[],pads=new Map()
 let mismatch=0
 for(const [k,{footing,first}] of scene.groups.entries()){
  for(let j=first;j<(scene.groups[k+1]?.first??scene.flat.length);j++){
   const q=scene.flat[j],name=sites[q.id]?.[0]
   if(footing!=null){
    const rise=terrain.flat[j].h-q.h
    if(pads.has(footing))mismatch=max(mismatch,abs(pads.get(footing)-rise))
    else pads.set(footing,rise)
   }
   if(!name||stairSite(q.id)||q.lo>.12||q.h<2.4)continue
   const key=footing!=null?'pad'+footing:name
   solids.push(outline(q.base,key,name))
  }
 }
 const walls=closest(solids)
 const passages=[...courtyardWalks,annexLane,...annexWalks],blocked=[]
 let samples=0
 for(const d of passages){
  const r=curve(d),steps=ceil(r.len*2)
  let prev
  for(let i=0;i<=steps;i++){
   const p=r.at(i*r.len/steps).slice(0,2)
   if(!canStep(...p)||prev&&!clearSegment(prev,p)){blocked.push([d,p]);break}
   prev=p;samples++
  }
 }
 const homes=blocks.filter(b=>b.badge==='科大花园'&&b.volume?.style==='tile')
 const closed=homes.filter(({volume:{x,y,d,r}})=>!canStep(...project(x,y,r)(0,d/2+3.2))).map(b=>b.id)
 const unreachable=startingSpots.flatMap((p,i)=>canStep(...p)?[]:[sites[i][0]])
 // 再由人物的实际寻路和移动逻辑来回走，检查是否绕远或卡在弯道。
 let trips=0
 for(const d of passages){
  const r=curve(d),mid=r.at(r.len/2)
  for(const reverse of [false,true]){
   const start=r.at(reverse?r.len:0).slice(0,2),end=r.at(reverse?0:r.len).slice(0,2)
   enterWalk(start);centerWalker(true);startTrail(...end)
   let ticks=0,near=Infinity
   while(roam.goal&&ticks++<1500){
    moveSteps(1/30)
    if(!canStep(roam.x,roam.y))throw Error('人物离开通道 '+d)
    near=min(near,orbitLen(mid,[roam.x,roam.y]))
   }
   if(roam.goal||near>5||orbitLen(end,[roam.x,roam.y])>.04)throw Error('步道不通 '+d)
   trips++
  }
 }
 return {parts:plan.length,units:new Set(plan.map(b=>b.key)).size,
  nearest:pairs[0],garden:minimum('科大花园'),north:minimum('北苑3号楼A','北苑3号楼B'),
  west:minimum('西5教学楼'),clinic:minimum('校医院','东苑22号楼'),
  nearestWall:walls[0],pads:pads.size,mismatch,margins,intrusions,homes:homes.length,closed,
  passages:passages.length,samples,blocked,trips,arrivals:startingSpots.length,unreachable}
}

;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1280,height:770},reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  const url=pathToFileURL(process.argv[2]||'index.html').href
  await p.addInitScript(()=>localStorage.setItem('swust-ux-welcome-seen-v1','1'))
  await p.goto(url+'#1194,866,1.235&t=17.18&s=0&w=0&d=1&l=0&o=0&r=35&p=31&g=1')
  await p.waitForFunction(()=>orbit.ready&&!busy&&!dirty&&!transit,null,{timeout:90000})
  const result=await p.evaluate(measureCampus)
  console.log(JSON.stringify(result))
  assert.ok(result.parts>=430&&result.units>=209&&result.pads>=48)
  assert.ok(result.nearest.gap>=11&&result.nearestWall.gap>=11)
  assert.ok(result.garden>=12&&result.north>=15&&result.west>=11.5&&result.clinic>=12)
  assert.ok(result.mismatch<1e-6)
  assert.deepEqual(result.intrusions,[])
  assert.ok(result.margins.every(d=>Number.isFinite(d)&&d>=0))
  assert.equal(result.homes,48)
  assert.deepEqual(result.closed,[])
  assert.ok(result.passages>=6&&result.samples>500)
  assert.equal(result.trips,2*result.passages)
  assert.deepEqual(result.blocked,[])
  assert.equal(result.arrivals,105)
  assert.deepEqual(result.unreachable,[])
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
