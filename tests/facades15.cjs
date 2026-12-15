// 在屋面上方检查天井贯通，并从楼前走至门廊。坐标取同一组校图局部轴。
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const home=require('node:url').pathToFileURL('index.html').href
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 const errors=[]
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1160,height:780},reducedMotion:'reduce'})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  p.setDefaultTimeout(45000)
  const ev=(f,x)=>p.evaluate(f,x)
  await p.goto(home+'#642,512,2&t=13.4&s=0&r=221&p=37')
  await p.waitForFunction(()=>orbit.ready&&!firstPaint&&!dirty&&!busy)
  const result=await ev(()=>{
   createWalkMap()
   const west=project(645.8,583,-.721),lab=project(641,478,.739),admin=project(1361,1099,.741)
   const spans=(i,xy)=>orbit.scene.picks.filter(q=>q.id===i&&hitCtx.isPointInPath(path(q.base),...xy,'evenodd'))
   const roof=(i,xy)=>max(0,...spans(i,xy).map(o=>o.h))
   const holes=stackWells.map(([u,w,v,d])=>[roof(11,west(u,v)),roof(11,west(u-w/2-1,v)),roof(11,west(u,v+d/2+1))])
   const levels=[],ramps=[],heights=[]
   for(const [flights,stair,a,b] of [[labFlights,d=>lab(2,d),19,11.4],[westFlights,d=>west(-9,-d),52,21.6]]){
    let blocked=0,err=0,steps=0
    for(const [l,r,h,g,n] of flights)for(let j=0;j<n;j++){
     const xy=stair(lerp(l,r,(j+.3)/n))
     err=max(err,abs(surfaceHeight(...xy)-lerp(h,g,j/n)))
     if(!canStep(...xy))blocked++
     steps++
    }
    levels.push([steps,blocked,short(err)])
    enterWalk(stair(a));centerWalker(true)
    startTrail(...stair(b),'入口平台')
    let ticks=0,bad=0,z=0
    const locked=playerPixelSize(1)
    while(roam.goal&&ticks++<1200){
     moveSteps(1/60)
     const h=surfaceHeight(roam.x,roam.y)
     if(abs(h-z)>.42||!canStep(roam.x,roam.y)||abs(playerPixelSize(1)-locked)>.001)bad++
     z=h
    }
    ramps.push([!!roam.goal,bad,short(z)])
    leaveWalk(true)
   }
   heights.push(roof(13,lab(2,12.18)),roof(7,admin(55,-15.32)),roof(11,west(-8.6,-26.8)))
   return {holes,levels,ramps,heights}
  })
  console.log(JSON.stringify(result))
  assert.equal(result.holes.length,2)
  for(const [bottom,a,b] of result.holes)assert.ok(bottom<1&&a>=18.6&&b>=18.6)
  assert.deepEqual(result.levels,[[5,0,0],[21,0,0]])
  assert.deepEqual(result.ramps,[[false,0,1.06],[false,0,3.69]])
  assert.deepEqual(result.heights,[6.73,8.71,8.97])
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
