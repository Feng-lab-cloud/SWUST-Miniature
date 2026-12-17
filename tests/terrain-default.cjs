// 启动默认地形回归：无视角码时直接进入立体地形与全校斜视，任何显式视角码仍按码恢复，
// 按 Y 的三态、手动平面切换与无 WebGL2 回退保持原样。
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),ui=require('./ui-nav.cjs')
const url=require('node:url').pathToFileURL(process.argv[2]||'index.html').href
const errors=[]
const YAW=Math.atan2(-.678,.735)*180/Math.PI+360 // ≈317.31004，北朝上的全校方位
async function open(browser,{width=1280,height=800,hash='',software=false,mobile=false,room=false}={}){
 const page=await browser.newPage({offline:true,viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?1.5:1,reducedMotion:'reduce',locale:'zh-CN'})
 if(software)await page.addInitScript(()=>{
  const get=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(type,...rest){return type==='webgl2'?null:get.call(this,type,...rest)}
 })
 page.setDefaultTimeout(65000)
 page.on('pageerror',e=>{console.error(e.stack||e.message);errors.push(e.message)})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 const ev=(f,v)=>page.evaluate(f,v)
 const ready=()=>page.waitForFunction(()=>!firstPaint&&!busy&&!dirty&&!transit&&!orbit.ease&&(!orbit.active||orbit.ready&&orbit.settled))
 await page.goto(url+hash)
 // 建筑近看码会持续重绘房间，等待条件改为房间已打开。
 if(room)await page.waitForFunction(()=>room.open)
 else await ready()
 return {page,ev,ready}
}
const state=p=>p.evaluate(()=>({
 relief:relief.on,lines:relief.lines,orbit:orbit.active,yaw:orbit.yaw,pitch:orbit.pitch,
 overall:!!cam.overall,x:cam.x,y:cam.y,zoom:cam.zoom,code:encodeView(),
 label:$('terrainLabel').textContent,stat:$('terrainStat').textContent,statHidden:$('terrainStat').hidden,
 pressed:$('terrainToggle').getAttribute('aria-pressed'),title:$('terrainToggle').getAttribute('title'),
 tip:(()=>{const s=$('terrainToggle').querySelector('.ux-set-tip');return s?s.textContent:null})(),
 orbitPressed:$('orbitToggle').getAttribute('aria-pressed'),padLabel:$('orbitPad').getAttribute('aria-label'),
 body:document.body.className,reel:!!(typeof orbit!=='undefined'&&orbit&&orbit.reel),software:orbit.software,gpu:!!orbit.gpu
}))
async function desktop(browser){
 const {page:p,ev,ready}=await open(browser)
 const boot=await state(p)
 // 1. 无视角码：立体地形 + 全校斜视，与首次按 Y 的取景一致。
 assert.ok(boot.relief&&!boot.lines,JSON.stringify(boot))
 assert.ok(boot.orbit&&boot.overall,JSON.stringify(boot))
 assert.ok(Math.abs(boot.pitch-29)<.001,`俯角 ${boot.pitch}`)
 assert.ok(Math.abs(((boot.yaw-YAW)%360+360)%360)<.01,`方位 ${boot.yaw}`)
 assert.equal(boot.x,1230,'全校斜视取景横坐标 middleX')
 assert.equal(boot.y,723,'全校斜视取景纵坐标')
 assert.equal(boot.label,'立体地形')
 assert.equal(boot.stat,'西高东低')
 assert.equal(boot.statHidden,false)
 assert.equal(boot.pressed,'true')
 assert.match(boot.title,/点按显示 10 米等高线 · Y$/)
 // 「显示设置」里的说明行与标题同源：默认已在地形上，下一步是切等高线。
 assert.equal(boot.tip,'点按切到 10 米等高线 · Y')
 assert.equal(boot.orbitPressed,'true')
 assert.match(boot.padLabel,/^地图旋转 317 度，俯角 29 度$/)
 assert.ok(boot.body.includes('relief')&&boot.body.includes('aerial')&&!boot.body.includes('contours'),boot.body)
 // 默认视角码带上地形与全校标记，分享出去仍是同一画面。
 assert.match(boot.code,/&o=1(?:&|$)/,boot.code)
 assert.match(boot.code,/&g=1(?:&|$)/,boot.code)
 assert.match(boot.code,/&r=317\.31&p=29(?:&|$)/,boot.code)
 // 旋转工具条已并入「显示设置」，只校验其状态与总图、标尺的联动。
 assert.equal(await ev(()=>$('orbitLeft').hidden),false,'旋转方向键随默认视角启用')
 assert.equal(await ev(()=>$('mapScale').hidden),false,'默认全校斜视仍显示水平标尺')

 // 2. Y 三态从默认态起算：等高线 → 关闭 → 立体地形。
 await p.keyboard.press('y');await ready()
 let s=await state(p)
 assert.ok(s.relief&&s.lines&&s.orbit,JSON.stringify(s))
 assert.equal(s.label,'等高线')
 assert.equal(s.tip,'点按关闭地形起伏 · Y')
 assert.match(s.code,/&g=2(?:&|$)/,s.code)
 await p.keyboard.press('y');await ready()
 s=await state(p)
 assert.ok(!s.relief&&!s.lines,JSON.stringify(s))
 assert.equal(s.label,'地形')
 assert.equal(s.tip,'点按打开立体地形 · Y')
 assert.doesNotMatch(s.code,/&g=/)
 assert.ok(s.orbit,'关闭地形后仍是可旋转的斜视镜头')
 await p.keyboard.press('y');await ready()
 s=await state(p)
 assert.ok(s.relief&&!s.lines,JSON.stringify(s))
 assert.equal(s.label,'立体地形')
 assert.equal(s.tip,'点按切到 10 米等高线 · Y')
 assert.match(s.code,/&g=1(?:&|$)/,s.code)

 // 2b. 主导航「校园导览／地图」回四海湖畔：与 Home 同义，不再顺手关掉地形和环绕。
 const before=await state(p)
 await ui.tap(p,'#uxNav [data-uxact="browse"]');await ready()
 const back=await state(p)
 assert.ok(Math.abs(back.x-1194)<1,`回四海湖畔横坐标 ${back.x}`)
 assert.ok(Math.abs(back.y-866)<1,`回四海湖畔纵坐标 ${back.y}`)
 assert.ok(Math.abs(back.zoom-1.235)<.01,`回四海湖畔缩放 ${back.zoom}`)
 assert.equal(back.overall,false,'回到四海湖畔是近景，不再全校鸟瞰')
 assert.ok(back.relief&&!back.lines,`回到校园后地形应保持 ${JSON.stringify(back)}`)
 assert.ok(back.orbit&&back.orbitPressed==='true','环绕应保持')
 assert.ok(Math.abs(back.yaw-before.yaw)<.001,`方位被改动 ${back.yaw}`)
 assert.ok(Math.abs(back.pitch-before.pitch)<.001,`俯角被改动 ${back.pitch}`)

 // 2c. 环看演示进行中点「地图」只停住转台。2b 已把镜头带回湖畔，这里另开一个无视角码页面从全校斜视起算。
 const fresh=await open(browser),fp=fresh.page
 await fp.keyboard.press('o');await fp.waitForTimeout(700)
 const spin=await state(fp)
 assert.equal(spin.reel,true,'按 O 应开始环看演示')
 assert.equal(spin.overall,true,'环看演示从全校斜视起算 '+JSON.stringify(spin))
 await ui.tap(fp,'#uxNav [data-uxact="browse"]');await fp.waitForTimeout(400)
 const halted=await state(fp)
 assert.equal(halted.reel,false,'环看演示中点「地图」只停转，不继续转')
 assert.equal(halted.overall,true,'环看演示中点「地图」不飞回湖畔')
 assert.ok(Math.abs(halted.x-spin.x)<1&&Math.abs(halted.y-spin.y)<1,'停转后机位不变 '+JSON.stringify(halted))
 assert.ok(halted.relief&&!halted.lines&&halted.orbit,'停转后仍是立体地形与环绕')
 // 停转之后再点一次才回湖畔，并且保留地形与朝向。
 await ui.tap(fp,'#uxNav [data-uxact="browse"]');await fresh.ready()
 const lake=await state(fp)
 assert.equal(lake.overall,false,'第二次点「地图」才回湖畔')
 assert.ok(Math.abs(lake.x-1194)<1&&Math.abs(lake.y-866)<1,'湖畔取景 '+JSON.stringify(lake))
 assert.equal(lake.reel,false)
 assert.ok(lake.relief&&lake.orbit,'回湖畔后地形与环绕仍在')
 await fp.close()

 // 3. 手动退出旋转回到平面后，Y 仍能重新打开地形。
 await ui.pick(p,'#orbitReset');await ready()
 s=await state(p)
 assert.ok(!s.orbit&&!s.relief,JSON.stringify(s))
 await p.keyboard.press('y');await ready()
 s=await state(p)
 assert.ok(s.relief&&s.orbit,JSON.stringify(s))
 await p.close()

 // 4. 旧平面视角码按码恢复，不套默认地形。
 const plane=await open(browser,{hash:'#1185,854,1&t=18.2167&s=0&w=0&d=1&l=0&o=0'})
 const old=await state(plane.page)
 assert.ok(!old.relief&&!old.lines&&!old.orbit&&!old.overall,JSON.stringify(old))
 assert.equal(Math.round(old.x*1000),1185000)
 assert.equal(Math.round(old.y*1000),854000)
 assert.equal(Math.round(old.zoom*1000),1000)
 assert.equal(old.label,'地形')
 assert.equal(old.pressed,'false')
 assert.doesNotMatch(old.code,/&g=/)
 assert.doesNotMatch(old.code,/&r=/)
 await plane.page.close()

 // 5. 建筑近看码按码进入近看，不套默认地形。
 const study=await open(browser,{hash:'#steps',room:true})
 const near=await state(study.page)
 assert.ok(!near.relief&&!near.orbit&&!near.overall,JSON.stringify(near))
 assert.equal(await study.ev(()=>!!parseStudy(location.hash)),true)
 await study.page.close()

 // 6. 非法视角码保持原初始平面，不回退默认地形。
 const bad=await open(browser,{hash:'#9999,9999,1'})
 const invalid=await state(bad.page)
 assert.ok(!invalid.relief&&!invalid.lines&&!invalid.orbit&&!invalid.overall,JSON.stringify(invalid))
 assert.equal(await bad.ev(()=>decodeView(location.hash)),undefined)
 await bad.page.close()
}
async function software(browser){
 const {page:p,ev,ready}=await open(browser,{software:true})
 await p.waitForFunction(()=>orbit.software&&orbit.ready)
 const boot=await state(p)
 // 无 WebGL2：默认路径照旧走软件回退，不再声明立体地形。
 assert.equal(boot.software,true)
 assert.ok(boot.orbit&&boot.overall,JSON.stringify(boot))
 assert.ok(!boot.relief&&!boot.lines,JSON.stringify(boot))
 assert.equal(boot.label,'地形')
 await p.keyboard.press('y')
 await p.waitForFunction(()=>$('toast').textContent.includes('WebGL 2'))
 assert.match(await ev(()=>$('toast').textContent),/需要启用 WebGL 2 才能查看立体地形/)
 await p.close()
}
async function mobile(browser){
 const {page:p}=await open(browser,{width:390,height:844,mobile:true})
 const boot=await state(p)
 // 手机竖屏同样默认立体地形，布局沿用原竖屏取景。
 assert.ok(boot.relief&&!boot.lines&&boot.orbit&&boot.overall,JSON.stringify(boot))
 assert.ok(Math.abs(boot.pitch-29)<.001)
 assert.equal(boot.label,'立体地形')
 // 地形按钮在手机端收进「显示设置」，经可见入口打开后仍可点到。
 await ui.openSettings(p)
 assert.equal(await p.isVisible('#terrainToggle'),true,'手机端显示设置里的地形按钮可见')
 assert.equal(await p.getAttribute('#terrainToggle','aria-pressed'),'true')
 await ui.closeSettings(p)
 assert.equal(await p.evaluate(()=>innerWidth<590&&document.body.classList.contains('aerial')),true)
 await p.close()
}
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  await desktop(browser)
  await software(browser)
  await mobile(browser)
  console.log('无视角码默认立体地形、显式视角码、Y 三态与无 WebGL2 回退正常；errors',errors.length)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
