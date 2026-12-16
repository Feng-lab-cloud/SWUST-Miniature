// 验证实际点选和手动接管，并沿全周采样检查焦点和投影范围。
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const home=require('node:url').pathToFileURL('index.html').href
const errors=[],ui=require('./ui-nav.cjs')
async function check(browser,mobile){
 const opts=mobile?{width:390,height:844}:{width:1290,height:780}
 const p=await browser.newPage({offline:true,viewport:opts,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?1.5:1,reducedMotion:mobile?'reduce':'no-preference'})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.setDefaultTimeout(45000)
 const ev=(f,x)=>p.evaluate(f,x)
 const click=sel=>mobile?p.tap(sel):p.click(sel)
 const live=()=>p.waitForFunction(()=>orbit.reel&&orbit.ready&&orbit.reel.elapsed>orbit.reel.duration+.3)
 const rest=()=>p.waitForFunction(()=>!firstPaint&&!busy&&!dirty&&!transit&&!orbit.ease&&!orbit.reel&&(!orbit.active||orbit.ready))
 const key=k=>p.keyboard.press(k)
 const ended=async()=>{
  await rest()
  assert.ok(await ev(()=>orbit.active&&$('orbitDegrees').textContent!=='停止'&&!orbit.reel))
 }
 await p.goto(home)
 await rest()
 // 从原来的固定机位首次进入，绘制就绪后才开始计时。
 await key('o');await live()
 assert.equal(await ev(()=>orbit.reel.i),-1)
 await key('o');await ended()
 await ev(()=>{configureOrbit(23,34);jump(2,false)})
 await rest()
 const tap=async()=>{
  const xy=await ev(()=>mapPoint(1613,991.9,31.1).map((q,i)=>q*(i?view.clientHeight/view.height:view.clientWidth/view.width)))
  if(mobile)await p.touchscreen.tap(...xy)
  else await p.mouse.click(...xy)
  assert.equal(await ev(()=>$('buildingCard').hidden?'':$('buildingName').textContent),'逸夫图书馆')
 }
 await tap()
 await ui.tap(p,'#circleBuilding')
 await live()
 assert.deepEqual(await ev(()=>[orbit.reel.i,$('buildingCard').hidden,$('orbitDegrees').textContent]),[2,true,'停止'])
 const z=await ev(()=>cam.zoom)
 await ui.setting(p,'#orbitToggle');await ui.closeSettings(p);await ended()
 assert.equal(await ev(()=>cam.zoom),z)
 await tap()
 await key('o');await live()
 const spin=await ev(()=>{
  const q=orbit.reel,zoom=cam.zoom,start=q.start
  let drift=0,variation=0,changes=0,prev=orbit.yaw
  for(let n=0;n<260&&orbit.reel;n++){
   stepOrbitReel(.1)
   const [x,y]=orbit.pose.project(...q.target)
   drift=max(drift,hypot(x-view.width*.5,y-view.height*.5));variation=max(variation,abs(cam.zoom-zoom))
   changes+=mod(orbit.yaw-prev,360);prev=orbit.yaw
  }
  return [drift,variation,changes,orbit.yaw,start,!!orbit.reel]
 })
 assert.ok(spin[0]<.001&&spin[1]<.001&&spin[2]>315&&spin[2]<361&&spin[3]===spin[4]&&!spin[5],JSON.stringify(spin))
 await ended()
 assert.equal(await ev(()=>orbit.pivot?.i),2)
 await key(']');await ended()
 await key('.');await ended()
 assert.ok(await ev(()=>{
  const [x,y]=orbit.pose.project(...orbit.pivot.target)
  return abs(x-view.width*.5)<.001&&abs(y-view.height*.5)<.001
 }))
 // 实际输入打断环看时不再与自动镜头争抢位置。
 await key('o');await live()
 if(mobile){
  const ctx=await p.context().newCDPSession(p)
  const touch=(type,d)=>ctx.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:d?[{x:181-d,y:365,id:0},{x:181+d,y:365,id:1}]:[]})
  await touch('Start',40);await touch('Move',64);await touch('End',0)
 }else{
  await p.mouse.move(560,377)
  await p.mouse.wheel(0,-150)
 }
 await ended()
 assert.ok(await ev(()=>cam.zoom)>z)
 assert.ok(await ev(()=>!orbit.pivot))
 await key('o');await live()
 await p.mouse.move(174,345);await p.mouse.down()
 await p.mouse.move(210,294,{steps:3});await p.mouse.up()
 await ended()
 for(const k of ['Escape','b','p','0']){
  await key('o');await live();await key(k)
  assert.ok(await ev(()=>!orbit.reel))
  if(k==='b'||k==='p')await key('Escape')
 }
 assert.ok(await ev(()=>!orbit.active&&!panel&&!closet.open))
 await key('o');await live();await key('Escape');await ended()
 // 观察竖屏与横屏下的每个地点。检查楼体各棱线在全周是否会离开视野。
 const sizes=mobile?[[320,568],[390,844],[740,360]]:[[1290,780],[768,1024]]
 let total=0
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height})
  await p.waitForFunction(([w,h])=>view.width===round(w*devicePixelRatio)&&view.height===round(h*devicePixelRatio)&&!dirty,[width,height])
  const data=await ev(()=>{
   const failures=[]
   let count=0
   const card=$('buildingCard');card.hidden=false
   for(const [i,[name]] of sites.entries()){
    $('buildingName').textContent=name;$('buildingKind').textContent=siteInfo(i)[0]
    if($('buildingName').offsetHeight>26||$('buildingTitle').scrollWidth>$('buildingTitle').clientWidth+9)failures.push([innerWidth,name])
   }
   card.hidden=true
   for(let i=0;i<sites.length;i++){
    const target=reelTarget(i)
    const parts=orbit.scene.picks.filter(q=>q.id===i)
    const verts=[]
    if(!openSpaces.has(i))for(const q of parts)for(const [x,y] of q.base)verts.push([x,y,q.lo],[x,y,q.h])
    for(const tilt of [22,41,72,90])for(let yaw=0;yaw<360;yaw+=15){
     ;[cam.x,cam.y,cam.zoom]=reelFrame(target,tilt,yaw)
     orbit.yaw=yaw;orbit.pitch=tilt;orbitBounds()
     const [x,y]=orbit.pose.project(...target)
     count++
     let error=abs(x/view.width-.5)>.00001||abs(y/view.height-.5)>.00001||!(cam.zoom>0&&cam.zoom<=5)
     for(const v of verts){
      const [u,b]=orbit.pose.project(...v)
      if(u<0||b<0||u>view.width||b>view.height){error=true;break}
     }
     if(error&&failures.length<6)failures.push([sites[i][0],tilt,yaw,x,y])
    }
   }
   return {failures,count}
  })
  assert.deepEqual(data.failures,[])
  total+=data.count
 }
 console.log(mobile?'Phone':'Desktop',total,'frames. Axis drift',spin[0],'zoom drift',spin[1])
 await p.close()
}
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  await check(browser,false);await check(browser,true)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
