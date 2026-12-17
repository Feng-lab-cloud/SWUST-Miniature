// 对照平面图时上下方向应与指北一致，旋转地图后点「看近景」必须保留目标。
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),ui=require('./ui-nav.cjs')
const home=require('node:url').pathToFileURL('index.html').href+'#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0'
const errors=[]
async function run(browser,mobile){
 const viewport=mobile?{width:390,height:844}:{width:1290,height:780}
 const p=await browser.newPage({offline:true,viewport,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?1.5:1,reducedMotion:mobile?'reduce':'no-preference'})
 p.setDefaultTimeout(45000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 const ev=(f,a)=>p.evaluate(f,a)
 const ready=()=>p.waitForFunction(()=>!firstPaint&&!transit&&!busy&&!dirty&&!orbit.ease&&(!orbit.active||orbit.ready&&orbit.settled))
 const tap=sel=>mobile?p.tap(sel):p.click(sel)
 const key=k=>p.keyboard.press(k)
 const shot=id=>p.screenshot({path:'work/tests/plan-'+id+'-'+viewport.width+'.png',scale:'css'})
 const checkButtons=sel=>ev(s=>[...document.querySelectorAll(s)].filter(b=>!b.hidden&&
   (b.scrollWidth>b.clientWidth+1||b.getBoundingClientRect().height>47||b.getBoundingClientRect().width<35)).map(b=>b.id),sel)
 await p.goto(home);await ready()
 const normal=await ev(()=>encodeView())
 await tap('#brand');await shot('menu')
 assert.deepEqual(await checkButtons('#tourBar button'),[])
 await tap('#topView');await ready()
 assert.ok(await ev(()=>!panel&&orbit.active&&orbit.pitch===90&&orbit.yaw===0))
 await key('v');await ready()
 assert.equal(await ev(()=>encodeView()),normal)
 await key(']');await ready()
 await key('.');await ready()
 const tilt=await ev(()=>orbit.pitch)
 await key('v');await ready();await ui.nav(p,'favorites')
 assert.deepEqual(await checkButtons('#cameraPrefs button'),[])
 await tap('#northUp');await ready()
 assert.ok(await ev(()=>{
  const p=orbit.pose,[u,v]=p.project(p.cx+.678*47,p.cy-.735*47*AXIS_Y,30)
  const [a,b]=p.project(p.cx+.678*47,p.cy-.735*47*AXIS_Y,0)
  return orbit.pitch===90&&abs(u-p.mx)<.0001&&v<p.my&&hypot(u-a,v-b)<.0001
 }))
 const code=await ev(()=>encodeView())
 assert(code.endsWith('&p=90'))
 await ui.pick(p,'#overview');await ready()
 await ev(()=>{$('toast').hidden=true});await shot('campus')
 await key('v');await ready()
 assert.equal(await ev(()=>orbit.pitch),tilt)
 await ev(code=>receiveView(code),code);await ready()
 assert.equal(await ev(()=>encodeView()),code)
 await key('n');await ready()
 const sizes=mobile?[[390,844],[320,568],[740,360]]:[[1290,780]]
 let tested=0
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height})
  await p.waitForFunction(([w,h])=>view.width===round(w*devicePixelRatio)&&view.height===round(h*devicePixelRatio)&&!dirty,[width,height])
  await tap('#brand')
  assert.deepEqual(await checkButtons('#tourBar button'),[])
  await tap('#brand')
  const stats=await ev(()=>{
   let count=0,drift=0,err=0
   for(let i=0;i<sites.length;i++){
    const target=reelTarget(i)
    for(let yaw=0;yaw<360;yaw+=30)for(const pitch of [22,42,72,90]){
     orbit.pivot=null;cam.zoom=sites[i][3];configureOrbit(yaw,pitch)
     approachSite(i);moveCamera(performance.now()+5000);viewport()
     const before=cam.zoom
     for(let k=0;k<2;k++){
      const [x,y]=orbit.pose.project(...target)
      drift=max(drift,hypot(x-view.width*.5,y-view.height*.5))
      if(orbit.pivot?.i!==i||abs(cam.zoom-before)>.0001||cam.zoom>5||cam.zoom<=0)err++
      if(k===0)configureOrbit(yaw+47,90)
     }
     count++
    }
   }
   return {count,err,drift}
  })
  assert.ok(stats.err===0&&stats.drift<.01,JSON.stringify(stats))
  tested+=stats.count
 }
 await p.setViewportSize(viewport)
 await ev(()=>{stopOrbitReel(true);configureOrbit(200,57);jump(10,false)})
 await ready()
 const aim=await ev(()=>mapPoint(1750,1192,5).map((v,i)=>v*(i?view.clientHeight/view.height:view.clientWidth/view.width)))
 if(mobile)await p.touchscreen.tap(...aim)
 else await p.mouse.click(...aim)
 await p.waitForFunction(()=>!$('buildingCard').hidden)
 assert.equal(await ev(()=>$('buildingName').textContent),'东门')
 await tap('#seeBuilding');await ready()
 await key('v');await ready()
 const close=()=>ev(()=>{
  const [x,y]=orbit.pose.project(...reelTarget(10))
  return orbit.pivot?.i===10&&hypot(x-view.width*.5,y-view.height*.5)<.01
 })
 assert.ok(await close())
 await key(']');await ready();assert.ok(await close())
 await key('v');await ready();assert.ok(await close())
 await shot('gate')
 await key('0');await ready()
 assert.ok(await ev(()=>!orbit.active&&!orbit.pivot&&!transit))
 console.log('Near focus',viewport.width,tested,'checks. Map, north, gate and code passed.')
 await p.close()
 return tested
}
;(async()=>{
 fs.mkdirSync('work/tests',{recursive:true})
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  // sites.length 现为 105（新增北苑上层楼）：每个点 12 个 yaw × 4 档 pitch = 48，桌面 1 档 + 手机 3 档 → 105*48*4=20160。
  const total=await run(browser,false)+await run(browser,true)
  assert.equal(total,20160);assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
