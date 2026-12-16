const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),assert=require('node:assert/strict'),ui=require('./ui-nav.cjs')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 let errors=[]
 try{
  const context=await browser.newContext({viewport:{width:1160,height:695},reducedMotion:'reduce'})
  const page=await context.newPage(),go=(fn,p)=>page.evaluate(fn,p)
  const ready=()=>page.waitForFunction(()=>activeLayer?.season===season&&!dirty&&!transit&&(cam.overall?activeLayer.mini:!activeLayer.mini&&canDraw(activeLayer)))
  // 收藏与分享面板（#info）由主导航「收藏」直接打开：uxOpenFavorites 先关设置面板，再点 #about 展开。
  // #about 本身已搬进设置面板，走主导航才是用户真实路径；之后 #sceneCode/#saveScene/#openScene
  // 仍是面板内的真实指针点击。
  const infoOpen=()=>go(()=>{const el=$('info');return !!el&&!el.hidden})
  const openInfo=async()=>{
   if(!await infoOpen())await ui.nav(page,'favorites')
   await page.waitForFunction(()=>{const el=$('info');return !!el&&!el.hidden},null,{timeout:5000})
  }
  page.on('pageerror',e=>{if(errors.length<2)console.log(e.stack);errors.push(e.message)})
  const file=pathToFileURL(process.argv[2]||'index.html').href
  const code='#1694,1155,1.93&t=17.65&s=2&w=1&d=0&l=1&o=0'
  await page.goto(file+code)
  await ready()
  const snap=()=>go(()=>[cam.x,cam.y,+cam.zoom.toFixed(4),minutes,season,weather,useTilt,showNames])
  const original=await snap()
  console.log('init',original);assert.deepEqual(original,[1694,1155,1.93,1059,2,1,false,true])
  await openInfo();await page.screenshot({path:'work/tests/perspective.png'})
  await page.click('#saveScene')
  let saved=await page.inputValue('#sceneCode');console.log('saved',saved)
  assert.equal(saved,code)
  // 季节按钮与「地名标注」也搬进了设置面板，这里按面板里的真实控件点击，再关面板。
  await go(()=>home());await ready()
  await ui.setting(page,'#seasons button:nth-child(2)')
  await ui.setting(page,'#tags')
  await ui.closeSettings(page)
  await go(()=>{changeWeather(3);minutes=41;dirty=true})
  await ready()
  await openInfo();await page.fill('#sceneCode',saved);await page.click('#openScene');await ready()
  assert.deepEqual(await snap(),original)
  await go(()=>jump(16,false));await ready()
  await openInfo();await page.click('#saveScene')
  const record=await page.inputValue('#sceneCode')
  console.log('hash',await go(()=>location.hash),record)
  await page.reload();await ready();assert.equal(await go(()=>encodeView()),record)
  await go(()=>fullView());await ready()
  let all=await go(()=>encodeView())
  await go(()=>home());await ready();await go(v=>receiveView(v),all);await ready()
  assert(await go(()=>cam.overall&&activeLayer.mini))
  const bad=await go(()=>['','#-9999,800,1','323,746,1&w=2&w=0','#1180,481,Infinity','#180,83,3&s=-1','#123,987,4&t=24.2','<svg>'].map(x=>!!decodeView(x)))
  assert(!bad.some(Boolean))
  await page.setViewportSize({width:370,height:742});await openInfo()
  await page.screenshot({path:'work/tests/perspective-mobile.png'})
  console.log('Errors',errors.length);assert.equal(errors.length,0)
 }finally{await browser.close()}
})()
