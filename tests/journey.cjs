const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 let errors=[]
 try{
  const page=await browser.newPage({viewport:{width:1380,height:865}})
  const ev=(fn,a)=>page.evaluate(fn,a),clk=id=>page.click('#'+id),ready=()=>page.waitForFunction(()=>activeLayer&&activeLayer.season===season&&!transit&&!activeLayer.mini&&canDraw(activeLayer))
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
  await page.goto(pathToFileURL('index.html').href+'#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0')
  await ready()
  await clk('brand');await clk('seasonTour')
  await ready();await clk('routePause')
  const a=await ev(()=>tourElapsed);await page.waitForTimeout(300);assert.equal(await ev(()=>tourElapsed),a)
  await clk('routeNext');await ready();assert.equal(await ev(()=>destination),1)
  await clk('routeBack');await ready();assert.equal(await ev(()=>destination),0)
  await clk('routePause')
  for(let i=0;i<8;i++){
   await page.waitForFunction(n=>tourHandle===2&&destination===n,i)
   await ready()
   let d=await ev(()=>[destination,season,weather,minutes.toFixed(2),activeLayer.season,layerCache.length,performance.now().toFixed(1)])
   assert.equal(d[0],i);assert.equal(d[1],d[4])
   await page.waitForTimeout(450)
   console.log(d)
   if(i===2||i===5||i===7)await page.screenshot({path:'work/tests/route'+i+'.png'})
   if(!process.argv.includes('real'))await ev(()=>tourElapsed=6.34)
  }
  await page.waitForFunction(()=>!tourHandle)
  await page.setViewportSize({width:360,height:740})
  await page.keyboard.press('r');await ready();await page.screenshot({path:'work/tests/route-mobile.png'})
  await clk('routeNext');await ready()
  // 导览进行中主导航整条隐藏（98-ux-opt.js 的 body:has(#route:not([hidden])) 规则），设置面板没有可见入口；
  // 巡游中空格是「暂停／继续导览」（src/11-controls.js:529），不再当作播放一天。
  // 刚点过 routeNext，焦点停在按钮上，空格会被按钮原生吃掉（:525），所以先把焦点交回地图画布。
  await ev(()=>$('view').focus())
  assert.equal(await ev(()=>document.activeElement.id),'view')
  const autoBefore=await ev(()=>auto)
  await page.keyboard.press(' ');await page.waitForFunction(()=>tourPaused)
  assert.deepEqual(await ev(()=>[tourHandle,tourPaused]),[2,true])
  const paused=await ev(()=>tourElapsed);await page.waitForTimeout(300)
  assert.equal(await ev(()=>tourElapsed),paused)
  assert.equal(await ev(()=>auto),autoBefore)
  await page.keyboard.press(' ');await page.waitForFunction(()=>!tourPaused)
  assert.deepEqual(await ev(()=>[tourHandle,tourPaused]),[2,false])
  assert.equal(await ev(()=>auto),autoBefore)
  await page.mouse.click(197,410)
  assert.equal(await ev(()=>tourHandle),0)
  // 退出巡游后空格回到普通地图语义：播放／暂停一天（keyMap ' ' → #play）。
  await page.keyboard.press(' ');await page.waitForFunction(()=>auto===true)
  assert.equal(await ev(()=>auto),true)
  await page.keyboard.press(' ');await page.waitForFunction(()=>auto===false)
  assert.equal(await ev(()=>auto),false)
  console.log('Errors',errors);assert.equal(errors.length,0)
 }finally{await browser.close()}
})()
