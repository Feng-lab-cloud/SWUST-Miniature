const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),assert=require('assert')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 let errors=[]
 try{
  for(let fallback of [true,false]){
   const page=await browser.newPage({viewport:{width:1250,height:785},reducedMotion:'reduce'}),ev=(fn,a)=>page.evaluate(fn,a)
   page.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.stack)})
   if(fallback)await page.addInitScript(()=>{window.OffscreenCanvas=undefined})
   await page.addInitScript(()=>localStorage.setItem('swust-ux-welcome-seen-v1','1'))
    await page.goto(pathToFileURL('index.html').href+'#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0')
   const waitForFinal=async()=>{await page.waitForTimeout(690);console.log('at fit',await ev(()=>[cam,scale,!!overview,activeLayer.mini,!!transit,dirty,season,activeLayer.season]));await settle()};const settle=()=>page.waitForFunction(()=>activeLayer&&!!overview&&overview.season===season&&activeLayer.season===season&&!transit&&!dirty&&(scale<.94?activeLayer.mini:!activeLayer.mini&&canDraw(activeLayer)))
   await settle()
   console.log('fallback',fallback,'actual',await ev(()=>window.eval('fallback')))
   const settings=()=>page.click('#uxNav [data-uxact="settings"]')
   await settings();await page.click('#sound');await page.waitForTimeout(400)
   console.log(await ev(()=>[soundOn,audioEngine?.ac.state,audioEngine?.ac.currentTime]))
   await page.click('#sound')
   await page.click('#play');await page.waitForTimeout(550);await page.click('#play');assert((await ev(()=>minutes))>955)
   await page.click('#uxSettingsClose');await page.click('#uxNav [data-uxact="tour"]');await page.click('#walkTour');await page.waitForTimeout(200);assert(await ev(()=>!!tourHandle))
   await page.mouse.click(370,373);assert(await ev(()=>!tourHandle))
   await ev(()=>{minutes=955;changeWeather(0)})
   for(let i of fallback?[0,10]:await ev(()=>sites.map((_,i)=>i))){
    await ev(i=>jump(i,false),i);await settle()
    assert(await ev(()=>activeLayer.base.width>0&&activeLayer.season===season))
    assert(await ev(i=>$('miniZone').textContent===siteTitle(i),i),'地点标题 '+i)
    if(!fallback||i===10)await page.screenshot({path:'work/tests/'+(fallback?'fb':'point')+i+'.png'})
   }
   await settings();await page.click('#seasons button:nth-child(4)');await settle()
   assert.deepStrictEqual(await ev(()=>[season,activeLayer.season]),[3,3],'冬季选择与画面不一致')
   await page.click('#weather');await page.click('#weatherChoices button:nth-child(3)')
   assert.deepStrictEqual(await ev(()=>[weather,$('weatherName').textContent===weathers[2],$('weatherChoices').children[2].getAttribute('aria-pressed')]),[2,true,'true'],'飘雪选择与场景不一致')
   await page.click('#uxSettingsClose');await page.click('#miniTitle');await waitForFinal()
   console.log('end',await ev(()=>[sites.length,season,weather,auto,ambient,soundOn,renderTimes]))
   await page.close()
  }
 }finally{console.log('errors',errors);await browser.close()}
})()



