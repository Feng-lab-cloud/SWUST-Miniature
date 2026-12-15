// 两道楼梯与拱窗共用的实际坐标。沿每级台阶逐点核对落脚、反投影和寻路。
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const home=require('node:url').pathToFileURL('index.html').href
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 const errors=[]
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1240,height:782},reducedMotion:'reduce'})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  p.setDefaultTimeout(45000)
  const ev=(f,x)=>p.evaluate(f,x)
  await p.goto(home+'#1991,1045,2&t=12.8&s=1&r=312&p=32')
  await p.waitForFunction(()=>orbit.ready&&!firstPaint&&!dirty&&!busy)
  const data=await ev(()=>{
   createWalkMap()
   const P=project(1994,1044,-.72),q=(u,v,z=0)=>[...P(u,v),z]
   const stats={picks:0,miss:[],blocked:[],height:0,stairs:0,pass:[],walk:[],finite:orbit.scene.data.every(Number.isFinite)}
   for(const s of [-1,1]){
    const stair=d=>P(-d,s*11.23)
    for(const [a,b,hi,lo,n] of gymFlights){
     for(let k=0;k<n;k++){
      const xy=stair(lerp(a,b,(k+.34)/n)),target=lerp(hi,lo,k/n)
      stats.height=max(stats.height,abs(surfaceHeight(...xy)-target))
      if(!canStep(...xy))stats.blocked.push(xy)
      stats.stairs++
     }
    }
    for(let i=0;i<=240;i++){
     const x=stair(73-i*.09)
     if(!canStep(...x)&&stats.blocked.length<8)stats.blocked.push(x)
    }
    stats.pass.push(clearSegment(stair(74),stair(51)),!canStep(...P(-63,24*s)))
    enterWalk(stair(73));centerWalker(true)
    startTrail(...stair(51),'体育馆二层')
    let lo=99,hi=-1,bad=false,locked=playerPixelSize(1),prev=0
    for(let tick=0;tick<630&&roam.goal;tick++){
     moveSteps(1/60)
     const z=surfaceHeight(roam.x,roam.y)
     if(!canStep(roam.x,roam.y)||abs(prev-z)>.42||abs(playerPixelSize(1)-locked)>.001)bad=true
     prev=z
     hi=max(hi,z);lo=min(lo,z)
    }
    stats.walk.push([short(lo),short(hi),!!roam.goal,bad])
    leaveWalk(true)
   }
   stats.pass.push(canStep(...P(-59,0)),!canStep(...P(-53,0)))
   for(let yaw=0;yaw<360;yaw+=15){
    cam.overall=false;transit=null
    ;[cam.x,cam.y,cam.zoom]=reelFrame(reelTarget(3),41,yaw)
    configureOrbit(yaw,41)
    for(const [u,v] of [[0,0],[22,8],[-53,10],[57,-11],[0,28],[0,-28]]){
     const [x,y]=mapPoint(...gymSection(q,u,v))
     const id=pickSite(x,y)
     if(id!==3&&stats.miss.length<12)stats.miss.push([yaw,u,v,id])
     stats.picks++
    }
   }
   return stats
  })
  console.log(JSON.stringify(data))
  assert.ok(data.finite&&data.stairs===30&&data.height<.001&&data.pass.every(Boolean))
  assert.deepEqual(data.blocked,[])
  assert.deepEqual(data.miss,[])
  assert.deepEqual(data.walk,[[0,5.5,false,false],[0,5.5,false,false]])
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
