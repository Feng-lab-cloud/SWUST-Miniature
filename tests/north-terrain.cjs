// 在离线成品上对照原地形和实际渲染网格，检查北苑各栋楼基、门前和往返路线。
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(process.argv[2]||'index.html').href

function measureNorth(){
 createWalkMap()
 const original=districtGrid(),actual=reliefGrid(),mesh=buildHills(),raised=solidScene()
 const {cols,rows,base}=relief,dx=W/(cols-1),dy=H/(rows-1)
 const before=(x,y)=>sampleAltitude(original,x,y)
 const names=[...northRows.map(([n,s])=>northRoomName(n,s)),...northUpperRows.map(([n])=>northRoomName(n))]
 const index=name=>{
  const i=sites.findIndex(s=>s[0]===name)
  if(i<0||!canStep(...startingSpots[i]))throw Error('缺少可直接出发的地点 '+name)
  return i
 }
 const hub=index('梧桐苑'),pads=[],beds=[]
 let trips=0,samples=0,footError=0,maxGrade=0,changed=0
 // 直接从 WebGL 的顶点及索引读取脚下三角形，独立验证实际路面与人物高度。
 function checkFoot(x,y){
  const u=(x-leftEdge)/dx,v=y/dy,i=floor(u),j=floor(v),a=u-i,b=v-j
  const k=(j*(cols-1)+i)*6,z=n=>mesh.points[mesh.idx[k+n]*orbitStride+2]
  const ground=a+b<=1?z(0)*(1-a-b)+z(1)*a+z(2)*b:z(3)*(1-a)+z(4)*(1-b)+z(5)*(a+b-1)
  footError=max(footError,abs(floorZ(x,y)-ground-surfaceHeight(x,y))/zPerMetre)
  if(!canStep(x,y))throw Error('路线越出可行网格 '+[x,y])
  samples++
 }
 function walk(from,to){
  const start=startingSpots[from],end=startingSpots[to]
  enterWalk(start);centerWalker(true);startTrail(...end)
  let frames=0
  while(roam.goal&&frames++<4000){
   moveSteps(1/30);checkFoot(roam.x,roam.y)
  }
  if(!frames||roam.goal||groundDistance(roam.x-end[0],roam.y-end[1])>.01)throw Error('未到达 '+sites[from][0]+' → '+sites[to][0])
  trips++
 }
 for(const name of names){
  const id=index(name),building=buildings.find(o=>o.badge===name&&o.volume)
  if(!building)throw Error('缺少楼体 '+name)
  const {x,y}=building.volume,ring=building.footprint
  beds.push(building.volume)
  const edge=ring.flatMap((p,i)=>range(0,1,24,t=>mixPoint(p,ring[(i+1)%ring.length],t)))
  const span=fn=>{const heights=edge.map(p=>fn(...p));return max(...heights)-min(...heights)}
  const z=altitude(x,y),parts=orbit.scene.flat.flatMap((q,i)=>q.id===id&&q.lo<.1&&q.h>2?[i]:[])
  if(!parts.length)throw Error('缺少三维主体 '+name)
  const roofError=max(...parts.map(i=>abs((raised.flat[i].h-orbit.scene.flat[i].h)/zPerMetre+base-z)))
  pads.push({name,z,old:span(before),now:span(altitude),shift:abs(z-before(x,y)),roofError})
  walk(hub,id);walk(id,hub)
 }
 // 只检查被改动的格点及其相邻三角形，远处原有山坡不参与北苑坡度统计。
 for(let k=0;k<actual.length;k++){
  if(actual[k]===original[k])continue
  changed++
  const x=leftEdge+k%cols*dx,y=floor(k/cols)*dy
  if(!beds.some(b=>{
   const [u,v]=localXY(x,y,b.x,b.y,b.r)
   return hypot(max(0,abs(u)-b.w/2),max(0,abs(v)-b.d/2))<=24
  }))throw Error('整平范围超出楼外过渡带 '+[x,y])
  for(const d of [1,-1])for(const corner of [k,k-d,k-d*cols]){
   const sx=(actual[corner+d]-actual[corner])/groundDistance(dx,0)
   const sy=(actual[corner+d*cols]-actual[corner])/groundDistance(0,dy)
   maxGrade=max(maxGrade,hypot(sx,sy))
  }
 }
 // 水岸、主要道路及场地分别取样，避免一块大平台跨过楼外的既有设施。
 function maxShift(paths){
  let shift=0
  for(const path of paths){
   const r=curve(path)
   for(let t=0;t<=r.len;t+=2){const [x,y]=r.at(t);shift=max(shift,abs(altitude(x,y)-before(x,y)))}
  }
  return shift
 }
 const waterShift=maxShift(waters),roadShift=maxShift([...roads,...alleys])
 const facilities=[[804,537],[786,514],[910,381],...sportsFields.map(f=>[f.x,f.y])]
 const fieldShift=max(...facilities.map(p=>abs(altitude(...p)-before(...p))))
 return {numbers:northUpperRows.map(r=>r[0]).sort((a,b)=>a-b),pads,trips,samples,footError,maxGrade,changed,waterShift,roadShift,fieldShift}
}

;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:770},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await page.addInitScript(()=>localStorage.setItem('swust-ux-welcome-seen-v1','1'))
  await page.goto(url+'#850,355,2.25&t=17.18&s=0&w=0&d=1&l=0&o=0&r=35&p=31&g=1')
  await page.waitForFunction(()=>orbit.ready&&relief.on&&!firstPaint&&!busy&&!transit&&!dirty,null,{timeout:90000})
  const result=await page.evaluate(measureNorth)
  console.log(JSON.stringify(result,(k,v)=>typeof v==='number'?+v.toFixed(6):v))
  assert.deepEqual(errors,[])
  assert.deepEqual(result.numbers,[4,5,6,7,8])
  assert.equal(result.pads.length,10)
  for(const p of result.pads){
   assert.ok(p.now<.65&&p.now<p.old,p.name+' 楼基高差')
   assert.ok(p.shift<1&&p.roofError<.05,p.name+' 基准标高')
  }
  const z=result.pads.map(p=>p.z)
  assert.ok(Math.max(...z)-Math.min(...z)>5)
  assert.equal(result.trips,2*result.pads.length)
  assert.ok(result.samples>0&&result.footError<.0001)
  assert.ok(result.changed>0&&result.maxGrade<.5)
  assert.equal(result.waterShift,0)
  assert.ok(result.fieldShift<.05)
  assert.ok(result.roadShift<2)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
