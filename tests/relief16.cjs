// 地形回归。用实际渲染与寻路坐标检查高差、台阶、水面、拾取与镜头。
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),ui=require('./ui-nav.cjs')
const url=require('node:url').pathToFileURL(process.argv[2]||'index.html').href
const errors=[]
async function verify(browser){
 const p=await browser.newPage({offline:true,viewport:{width:1280,height:770},reducedMotion:'reduce'})
 p.setDefaultTimeout(65000)
 p.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 const ev=(f,x)=>p.evaluate(f,x)
 const ready=()=>p.waitForFunction(()=>!firstPaint&&!busy&&!dirty&&!transit&&!orbit.ease&&(!orbit.active||orbit.ready&&orbit.settled))
 const click=async id=>{await p.click('#'+id);await ready()}
 const shot=name=>p.screenshot({path:'work/tests/terrain16-'+name+'.png'})
 await p.goto(url);await ready()
 // 无视角码打开页面即立体地形加全校斜视，不再需要先按一次 Y。
 assert.ok(await ev(()=>relief.on&&!relief.lines&&orbit.active&&cam.overall&&orbit.gpu&&!orbit.software))
 assert.ok(await ev(()=>abs(orbit.pitch-29)<.001))
 const model=await ev(()=>{
  const g=reliefGrid(),h=buildHills()
  const values={west:altitude(645,563),east:altitude(1736,1180),sports:altitude(858,578),lake:altitude(1241,920)}
  let low=999,high=-999,error=0,count=0
  for(const n of g){low=min(low,n);high=max(high,n)}
  const drops=waters.map((lake,i)=>{
   let top=-Infinity,base=Infinity
   const r=curve(i?lake:bigLake)
   for(let t=0;t<r.len;t+=2){
    const a=altitude(...r.at(t))
    top=max(a,top);base=min(a,base)
   }
   return short(top-base)
  })
  const steps=[]
  for(let sign of [-1,1]){
   const samples=[]
   for(let i=0;i<83;i++)samples.push(floorZ(...hillP(i,sign*9)))
   steps.push([short(samples[0]-samples.at(-1)),short(max(...samples.slice(1).map((v,i)=>v-samples[i])))])
  }
  let outside=0
  for(let yaw=0;yaw<360;yaw+=30)for(let tilt of [22,35,56,90]){
   configureOrbit(yaw,tilt)
   for(const [x,y] of borderSamples){
    const [a,b]=mapPoint(x,y)
    if(a<0||a>view.width||b<0||b>view.height)outside++
   }
  }
  cam.overall=false
  for(let i of [0,2,5,10,11,13,19,26]){
   const [x,y]=sites[i].slice(1,3);cam.x=x;cam.y=y;cam.zoom=1.2
   for(let a=0;a<360;a+=45){
    configureOrbit(a,43)
    const pos=orbit.pose
    for(let u=-29;u<=30;u+=6){
     const px=x+u,py=y-u*.31
     const [cx,cy]=pos.project(px,py)
     const [gx,gy]=pos.ground(cx,cy)
     error=max(error,hypot(gx-px,gy-py));count++
    }
   }
  }
  return {grid:g.length,triangles:h.idx.length/3,raised:solidScene().data.length===orbit.scene.data.length,
   finite:solidScene().data.every(Number.isFinite)&&h.points.every(Number.isFinite),low,high,values,steps,drops,count,error,outside,gl:orbit.gpu.gl.getError()}
 })
 console.log('Elevation checks',JSON.stringify(model))
 assert.equal(model.grid,241*321);assert.equal(model.triangles,240*320*2)
 assert.ok(model.raised&&model.finite&&model.low>=450&&model.high<=560&&model.high-model.low>75)
 assert.ok(model.values.west-model.values.east>55&&model.values.sports-model.values.lake>45)
 assert.ok(model.steps.every(([z,b])=>z>17.2&&z<20&&b<.3))
 assert.ok(model.drops.every(x=>x<.19))
 assert.ok(model.error<.006&&model.outside===0&&model.gl===0)
 // 逐个用地形投影下的标记点选。斜视插画的墙面不能盖过真实三维地面上的台阶。
 const picking=await ev(()=>{
  const failed=[],stairs=[]
  let count=0
  for(const [i,[name,,,,u,v]] of sites.entries()){
   for(let yaw=0;yaw<360;yaw+=45){
    configureOrbit(yaw,35.31)
    jump(i,false);moveCamera(performance.now()+5000);viewport()
    const [a,b]=orbitSpot(i,u,v)
    const x=a*view.clientWidth/view.width,y=b*view.clientHeight/view.height
    let found=false
    for(let dy=0;dy<=28;dy+=3.5)if(pickSite(x,y+dy)===i){found=true;break}
    if(!found)failed.push([name,yaw])
    if(stairSite(i)&&(pickSite(x,y)!==i||pickSite(x,y,true)!==-1))stairs.push([name,yaw])
    count++
   }
  }
  return {count,failed,stairs}
 })
 console.log('Terrain site picks',picking)
 // sites.length 现为 105：105 个地点 × 8 个 yaw = 840。
 assert.equal(picking.count,840);assert.deepEqual(picking.failed,[]);assert.deepEqual(picking.stairs,[])
 await ev(()=>{cam.overall=true;configureOrbit(317.3,29)})
 await ready();await shot('hills')
 await p.keyboard.press('y');await ready()
 assert.ok(await ev(()=>relief.lines&&decodeView(encodeView()).g===2))
 await shot('lines')
 const code=await ev(()=>encodeView())
 await ui.pick(p,'#terrainToggle')
 assert.ok(await ev(()=>!relief.on&&!relief.lines&&orbit.active))
 await ev(code=>receiveView(code),code);await ready()
 assert.equal(await ev(()=>encodeView()),code)
 await ui.pick(p,'#orbitReset')
 assert.ok(await ev(()=>!orbit.active&&!relief.on))
 await ev(()=>{createWalkMap();enterWalk(siteSpot(15));centerWalker(true)})
 await ui.pick(p,'#terrainToggle')
 assert.ok(await ev(()=>roam.active&&relief.on&&roam.follow&&!cam.overall))
 await ui.pick(p,'#freeLook')
 const sweep=await ev(()=>{
  let count=0,lost=0,inside=0,closest=9999
  const before=[roam.x,roam.y]
  for(let i=0;i<sites.length;i++){
   ;[roam.x,roam.y]=siteSpot(i)
   const floor=floorZ(roam.x,roam.y),head=floor+eyeHeight
   if(solidScene().flat.some(f=>f.lo<head&&f.h>head&&hitCtx.isPointInPath(path(f.base),roam.x,roam.y,'evenodd')))inside++
   for(let j=0;j<24;j++){
    orbit.yaw=j*15
    const q=freeView(),[x,y]=q.project(roam.x,roam.y,surfaceHeight(roam.x,roam.y))
    if(!Number.isFinite(x+y+q.z+q.range)||abs(x-view.width/2)>.1||y<80||y>view.height-55)lost++
    closest=min(closest,q.z-floorZ(q.cx,q.cy));count++
   }
  }
  ;[roam.x,roam.y]=before
  return {count,lost,inside,closest}
 })
 console.log('Camera sweep',sweep)
 assert.equal(sweep.count,2520) // sites.length 105 × 24 个 yaw
 assert.equal(sweep.lost,0);assert.equal(sweep.inside,0);assert.ok(sweep.closest>.57)
 await ev(()=>{enterWalk(hillP(5,9));enterFree(2,true);freeTurn(225-orbit.yaw,6)})
 await ready()
 const start=await ev(()=>[orbit.pose.z,roam.steps,$('terrainStat').textContent])
 await p.keyboard.down('Shift');await p.keyboard.down('w')
 await p.waitForFunction(s=>roam.steps>s+25,start[1],{timeout:15000})
 await p.keyboard.up('w');await p.keyboard.up('Shift');await ready()
 const end=await ev(()=>[orbit.pose.z,roam.steps,$('terrainStat').textContent,(orbit.pose.z-floorZ(roam.x,roam.y))/zPerMetre])
 console.log('Walk down steps',start,end)
 assert.ok(start[0]>end[0]+2.5&&start[2]!==end[2]&&Math.abs(end[3]-1.62)<1e-5)
 await shot('steps')
 await p.close()
}
;(async()=>{
 fs.mkdirSync('work/tests',{recursive:true})
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  await verify(browser)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
