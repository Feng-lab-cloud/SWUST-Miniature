// 用真实指针、键盘和触摸事件操控西科校园。只读取页面的相机参数做断言。
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),ui=require('./ui-nav.cjs')
const url=require('node:url').pathToFileURL(process.argv[2]||'index.html').href
const errors=[]
async function open(browser,mobile,software=false){
 const viewport=mobile?{width:390,height:844}:{width:1290,height:780}
 const page=await browser.newPage({offline:true,viewport,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?1.5:1,reducedMotion:'reduce'})
 if(software)await page.addInitScript(()=>{
  const get=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(type,...rest){return type==='webgl2'?null:get.call(this,type,...rest)}
 })
 page.setDefaultTimeout(62000)
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 const ev=(fn,v)=>page.evaluate(fn,v)
 const ready=()=>page.waitForFunction(()=>!firstPaint&&!busy&&!dirty&&!transit&&!orbit.ease&&(!orbit.active||orbit.ready&&orbit.settled))
 const click=selector=>mobile?page.tap(selector):page.click(selector)
 const key=k=>page.keyboard.press(k)
 const shot=name=>page.screenshot({path:'work/tests/free16-'+name+'.png'})
 await page.goto(url);await ready()
 return {page,ev,ready,click,key,shot}
}
async function walk(box){
 const {page,click,ready,ev}=box
 // #avatarLaunch 已被 body.ux-opt 隐藏，改走主导航「角色」（同一 uxOpenRoleCenter 入口）。
 await ui.nav(page,'walk');await page.selectOption('#spawn','15');await click('#beginWalk');await ready()
 assert.ok(await ev(()=>roam.active&&roam.follow))
}
async function desktop(browser){
 const box=await open(browser,false),{page:p,ev,ready,click,key,shot}=box
 const drag=async(x,y,dx,dy,button='left')=>{
  await p.mouse.move(x,y);await p.mouse.down({button});await p.mouse.move(x+dx,y+dy,{steps:8});await p.mouse.up({button})
 }
 // #freeLook 与 #plus 已搬进显示设置面板（#uxSetView），经可见入口打开面板后真实点击，点完关面板。
 await ui.pick(p,'#freeLook');await ready()
 assert.ok(await ev(()=>!orbit.software&&relief.on&&orbit.pose.look&&freeCam.mode===1))
 const old=await ev(()=>[cam.x,cam.y,orbit.yaw])
 await drag(1110,357,-800,-60)
 await drag(1110,357,-800,-60)
 await ready()
 assert.ok(await ev(([x,y,a])=>Math.abs(mapHeading(orbit.yaw-a)-136)<.002&&cam.x===x&&cam.y===y,old))
 await key('c');await ready()
 assert.equal(await ev(()=>freeCam.mode),2)
 await drag(591,620,0,-510);await ready()
 assert.equal(await ev(()=>freeCam.tilt),-90)
 await shot('up')
 await drag(600,144,0,504);await drag(600,160,0,410);await ready()
 assert.equal(await ev(()=>freeCam.tilt),90)
 const state=await ev(()=>[orbit.yaw,freeCam.zoom])
 await p.mouse.wheel(0,-223);await p.waitForFunction(()=>freeCam.zoom>1.17)
 await key('n');await ready()
 assert.ok(await ev(()=>Math.abs(orbit.yaw-317.3)<.5))
 await key('0');await ready()
 // 无视角码启动时默认就是立体地形的全校斜视，按 0 应回到这个进入前的视角。
 assert.ok(await ev(()=>!freeCam.mode&&orbit.active&&relief.on&&cam.overall))
 await walk(box)
 const px=await ev(()=>playerPixelSize(1))
 await drag(751,410,-131,35,'right');await ready()
 assert.ok(await ev(()=>roam.follow&&roam.active&&freeCam.mode===1&&relief.on&&freeCam.tilt>19))
 await ui.pick(p,'#plus');await ready()
 assert.equal(await ev(()=>playerPixelSize(1)),px)
 const step=await ev(()=>[roam.steps,orbit.yaw])
 await p.keyboard.down('w');await p.keyboard.down('ArrowRight')
 await p.waitForFunction(([s,a])=>roam.steps>s+2.5&&Math.abs(orbit.yaw-a)>14,step)
 await p.keyboard.up('ArrowRight');await p.keyboard.up('w')
 await ready()
 assert.ok(await ev(()=>!roam.moving&&roam.follow&&freeCam.held.size===0&&roam.keys.size===0))
 await ev(()=>{startTrail(...siteSpot(2),walkLabel(2))})
 await p.waitForFunction(()=>roam.goal&&roam.route.length&&roam.moving)
 const record=await ev(()=>[roam.goal.slice(),roam.steps])
 await drag(701,391,-395,-40)
 await key('c');await p.waitForFunction(()=>freeCam.mode===2&&orbit.ready&&!busy)
 await p.waitForFunction(s=>roam.steps>s+1,record[1])
 assert.deepEqual(await ev(()=>roam.goal),record[0])
 assert.ok(await ev(()=>roam.follow&&freeCam.mode===2&&orbit.pose.eye&&$('myPin').hidden))
 await key('x');await ready()
 await drag(550,630,0,-492)
 assert.equal(await ev(()=>freeCam.tilt),-90)
 await p.mouse.click(602,338)
 assert.ok(await ev(()=>!roam.goal&&!roam.pointer&&!pointers.size))
 await shot('look')
 // 直上直下、负角度和平视都必须保持水平运动基向量及可逆透视。
 const stats=await ev(()=>{
  let err=0,dir=0,count=0
  for(let turn=-365;turn<=746;turn+=11)for(let tilt of [-90,-80,-33,0,35,77,90]){
   orbit.yaw=mapHeading(turn);freeCam.tilt=tilt
   const p=freeView(),[a,b]=p.flat(0,-1)
   dir=max(dir,abs(a+p.b),abs(b+p.a*AXIS_Y))
   for(const [x,y] of [[144,124],[259,670],[720,260],[view.width*.75,view.height*.7]]){
    const [dx,dy,dz]=p.ray(x,y),u=p.cx+dx*58,v=p.cy+dy*58,h=p.z+dz*58-landZ(u,v)
    const [sx,sy]=p.project(u,v,h)
    err=max(err,hypot(x-sx,y-sy));count++
   }
  }
  freeCam.tilt=8;freeMotion()
  return {count,err,dir,gl:orbit.gpu.gl.getError()}
 })
 assert.ok(stats.err<1e-6&&stats.dir<1e-6&&stats.gl===0)
 await key('Escape');await ready()
 assert.ok(await ev(()=>roam.active&&roam.follow&&!freeCam.mode))
 await ui.pick(p,'#freeLook');await ready();await shot('chase')
 const code=await ev(()=>encodeView())
 assert.ok(code.includes('&g=1&f=1'))
 await ev(()=>receiveView(encodeView()));await ready()
 assert.equal(await ev(()=>encodeView()),code)
 assert.ok(await ev(()=>!roam.active&&freeCam.anchor))
 await key('c');await ready()
 await drag(690,412,280,-132)
 const eyeCode=await ev(()=>encodeView())
 await p.goto(url+eyeCode);await p.reload();await ready()
 assert.equal(await ev(()=>encodeView()),eyeCode)
 assert.ok(await ev(()=>!['&g=1','&v=0','&f=2&k=2&v=1','&k=0','&u=1'].some(o=>decodeView('#1194,866,1'+o))))
 console.log('Desktop',state,stats,eyeCode)
 await p.close()
}
async function touch(browser){
 const box=await open(browser,true),{page:p,ev,click,ready,shot}=box
 await walk(box)
 const client=await p.context().newCDPSession(p)
 const input=(type,pts)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:pts.map(([x,y],i)=>({x,y,id:i+1}))})
 const pad=await p.locator('#stick').boundingBox()
 const center=[pad.x+pad.width/2,pad.y+pad.height/2],held=[center[0],center[1]-pad.height*.3]
 await input('Start',[center]);await input('Move',[held])
 await p.waitForFunction(()=>roam.stickId!==null&&roam.padY<-.5)
 const initial=await ev(()=>[roam.steps,roam.stickId,orbit.yaw])
 await input('Start',[held,[305,465]])
 for(let i=1;i<=8;i++)await input('Move',[held,[305-i*18,465-i*7]])
 await p.waitForFunction(s=>freeCam.mode===1&&roam.steps>s+1&&orbit.ready,initial[0])
 assert.ok(await ev(([,id,a])=>roam.active&&roam.follow&&roam.stickId===id&&roam.padY<-.5&&mapHeading(orbit.yaw-a)>34&&mapHeading(orbit.yaw-a)<180&&freeCam.tilt<12,initial))
 await shot('two-fingers')
 await input('End',[]);await ready()
 assert.ok(await ev(()=>!pointers.size&&roam.stickId===null&&roam.follow&&!roam.goal&&!roam.pointer))
 await ui.pick(p,'#freeLook');await ready()
 assert.ok(await ev(()=>freeCam.mode===2))
 const step=await ev(()=>[roam.steps,orbit.yaw])
 await input('Start',[center,[269,433]])
 await input('Move',[held,[178,404]])
 await p.waitForFunction(([s,a])=>roam.steps>s+.6&&abs(orbit.yaw-a)>16,step)
 await input('End',[]);await ready()
 assert.ok(await ev(()=>!pointers.size&&roam.follow&&roam.stickId===null&&$('myPin').hidden))
 await input('Start',[[151,396],[219,396]])
 await input('Move',[[90,396],[301,396]])
 await input('End',[]);await ready()
 assert.ok(await ev(()=>freeCam.zoom>1.7&&roam.follow&&!roam.goal))
 await shot('touch')
 await ui.pick(p,'#orbitReset');await ready()
 assert.ok(await ev(()=>roam.active&&!freeCam.mode&&!document.body.classList.contains('freeView')))
 await p.close()
 console.log('Joystick, second finger, simultaneous first person turns, pinch and map return passed.')
}
async function compat(browser){
 const {ev,ready,click,page:p}=await open(browser,false,true)
 await ui.pick(p,'#freeLook');await ready()
 await p.waitForFunction(()=>orbit.software&&!freeCam.mode&&!relief.on)
 assert.equal(await ev(()=>document.body.classList.contains('freeView')),false)
 await ui.pick(p,'#orbitToggle');await ready()
 assert.ok(await ev(()=>orbit.active&&orbit.software&&orbit.ready&&!relief.on))
 await p.close()
 console.log('WebGL2 fallback passed.')
}
;(async()=>{
 fs.mkdirSync('work/tests',{recursive:true})
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  await desktop(browser)
  await touch(browser)
  await compat(browser)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
