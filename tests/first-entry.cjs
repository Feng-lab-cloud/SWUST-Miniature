// 首次进入回归：不预置欢迎标记、不预置角色存档，直接显示可操作地图；视角链接、刷新与手动角色入口保持可用。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 const errors=[],home=pathToFileURL(process.argv[2]||'index.html').href
 try{
  const open=async(hash='')=>{
   const page=await browser.newPage({viewport:{width:1280,height:800},offline:true,reducedMotion:'reduce',locale:'zh-CN'})
   page.setDefaultTimeout(24000)
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,330))})
   page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
   const ev=(f,a)=>page.evaluate(f,a)
   const ready=()=>page.waitForFunction(()=>!transit&&activeLayer&&activeLayer.season===season&&!dirty&&
    (orbit.active?orbit.ready&&orbit.settled&&orbit.land?.season===season:cam.overall?activeLayer.mini:!activeLayer.mini&&canDraw(activeLayer)))
   const settle=async()=>{await ready();await page.waitForTimeout(450);await ready()}
   await page.goto(home+hash);await settle()
   return {page,ev,ready,settle}
  }
  const overlays=page=>page.evaluate(()=>({
   closet:!!closet.open,
   welcome:!!$('uxWelcome')&&!$('uxWelcome').hidden,
   role:!!$('uxRoleBoot')&&!$('uxRoleBoot').hidden,
   guide:!!$('uxGuide')&&!$('uxGuide').hidden,
   walking:document.body.classList.contains('walking'),
   active:!!roam.active,
   welcomeOpen:document.body.classList.contains('ux-welcome-open'),
   guideOpen:document.body.classList.contains('ux-guide-open')
  }))
  const quiet=async page=>{
   const o=await overlays(page)
   assert.deepEqual(o,{closet:false,welcome:false,role:false,guide:false,walking:false,active:false,welcomeOpen:false,guideOpen:false},'首次/刷新/视角链接不应自动打开角色、欢迎、指引或漫游界面')
  }

  // 1. 全新浏览器环境（无欢迎标记、无角色存档）直接进入地图。
  const fresh=await open(),p=fresh.page,ev=fresh.ev
  await quiet(p)
  const initial=await ev(()=>({welcome:localStorage.getItem('swust-ux-welcome-seen-v1'),profile:localStorage.getItem('swust.qingyi.walk.v1'),overall:!!cam.overall,drawn:cam.overall?!!activeLayer.mini:canDraw(activeLayer)}))
  assert.equal(initial.welcome,null,'首次进入不应自动写入欢迎标记')
  assert.equal(initial.profile,null,'首次进入不应自动创建角色存档')
  assert.equal(initial.drawn,true,'地图图层应已绘制')
  assert.equal(initial.overall,true,'无视角码首屏应为全校斜视，因此首帧用整校缩略图层')
  const z0=await ev(()=>cam.zoom)
  // 默认是全校斜视，缩放后仍可能停留在整校缩略图层，这里只断言镜头确实放大且画面已稳定。
  await p.mouse.move(640,400);await p.mouse.wheel(0,-480)
  await p.waitForFunction(z=>cam.zoom>z*1.4&&!transit&&!dirty,z0)
  await p.waitForTimeout(300)
  const z1=await ev(()=>cam.zoom)
  assert.notEqual(z1,z0,'首次进入应能直接滚轮缩放地图')

  // 2. 手动新手指引仍可由 ? 打开并关闭。
  await p.keyboard.press('?')
  await p.waitForFunction(()=>$('uxGuide')&&!$('uxGuide').hidden)
  assert.equal((await overlays(p)).guide,true)
  await p.keyboard.press('Escape');await p.waitForFunction(()=>!$('uxGuide')||$('uxGuide').hidden)
  await quiet(p)

  // 3. 顶部“我的角色”仍进入角色中心，而不是首次引导。
  await p.locator('#uxNav [data-uxact="walk"]').click()
  await p.waitForFunction(()=>closet.open)
  assert.equal(await ev(()=>$('closetTitle').textContent),'我的角色')
  assert.equal(await ev(()=>$('uxRoleBoot').hidden),true)
  assert.equal(await ev(()=>!closet.classList.contains('ux-role-onboard')),true)
  assert.equal(await ev(()=>$('beginWalk').textContent.trim()),'开始漫游')
  await p.locator('#cancelLook').click();await p.waitForFunction(()=>!closet.open)
  await quiet(p)

  // 4. P 键仍可手动创建角色，选点出发、开始漫游并在刷新后沿用造型。
  await p.keyboard.press('p');await p.waitForFunction(()=>closet.open)
  assert.equal(await ev(()=>$('closetTitle').textContent),'我的角色')
  assert.equal(await ev(()=>$('uxRoleBoot').hidden),true)
  await p.fill('#nick','小科');await p.selectOption('#spawn','15')
  await p.locator('#beginWalk').click()
  await p.waitForFunction(()=>roam.active&&document.body.classList.contains('walking'))
  await fresh.ready()
  assert.equal(await ev(()=>myLook.nick),'小科')
  assert.equal(await ev(()=>!!localStorage.getItem('swust.qingyi.walk.v1')),true)
  assert.equal(await ev(()=>closet.open),false)
  await p.keyboard.press('p');await p.waitForFunction(()=>closet.open)
  assert.equal(await p.locator('#spawn').inputValue(),'here')
  await p.locator('#cancelLook').click();await p.waitForFunction(()=>!closet.open)
  await p.keyboard.press('Escape')
  await p.waitForFunction(()=>!roam.active&&!document.body.classList.contains('walking'))
  await fresh.ready()
  await p.reload();await fresh.settle()
  await quiet(p)
  assert.equal(await ev(()=>myLook.nick),'小科','刷新后应保留已保存的角色造型')
  assert.equal(await ev(()=>!!localStorage.getItem('swust.qingyi.walk.v1')),true)

  // 5. 全新环境打开视角链接，直接显示地图并保留链接机位；刷新后仍保持。
  const linked=await open('#1185,854,1&t=18.2167&s=0&w=0&d=1&l=0&o=0')
  const readCam=()=>linked.ev(()=>({x:cam.x,y:cam.y,z:cam.zoom,overall:!!cam.overall,minutes,season,weather,active:!!roam.active}))
  const checkLinked=async()=>{
   const c=await readCam()
   assert.equal(Math.round(c.x*1000),1185000);assert.equal(Math.round(c.y*1000),854000);assert.equal(Math.round(c.z*1000),1000)
   assert.equal(c.overall,false);assert.equal(c.minutes,1093);assert.equal(c.season,0);assert.equal(c.weather,0);assert.equal(c.active,false)
   await quiet(linked.page)
  }
  await checkLinked()
  await linked.page.reload();await linked.settle()
  await checkLinked()
  console.log('首次进入直接显示地图、视角链接与手动角色入口正常；errors',errors.length)
  assert.equal(errors.length,0)
 }finally{await browser.close()}
})()
