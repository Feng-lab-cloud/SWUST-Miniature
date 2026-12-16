const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),assert=require('assert')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 let errors=[]
 try{
  for(let fallback of [true,false]){
   const page=await browser.newPage({viewport:{width:1250,height:785},reducedMotion:'reduce'}),ev=(fn,a)=>page.evaluate(fn,a)
   page.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.stack)})
   if(fallback)await page.addInitScript(()=>{window.OffscreenCanvas=undefined})
   await page.goto(pathToFileURL('index.html').href)
   const waitForFinal=async()=>{await page.waitForTimeout(690);console.log('at fit',await ev(()=>[cam,scale,!!overview,activeLayer.mini,!!transit,dirty,season,activeLayer.season]));await settle()};const settle=()=>page.waitForFunction(()=>activeLayer&&!!overview&&overview.season===season&&activeLayer.season===season&&!transit&&!dirty&&(scale<.94?activeLayer.mini:!activeLayer.mini&&canDraw(activeLayer)))
   await settle()
   console.log('fallback',fallback,'actual',await ev(()=>window.eval('fallback')))
   await page.click('#sound');await page.waitForTimeout(400)
   console.log(await ev(()=>[soundOn,audioEngine?.ac.state,audioEngine?.ac.currentTime]))
   await page.click('#sound')
   await page.click('#play');await page.waitForTimeout(550);await page.click('#play');assert((await ev(()=>minutes))>955)
   await page.click('#brand');await page.click('#walkTour');await page.waitForTimeout(200);assert(await ev(()=>!!tourHandle))
   await page.mouse.click(370,373);assert(await ev(()=>!tourHandle))
   await ev(()=>{minutes=955;changeWeather(0)})
   for(let i of fallback?[0,10]:Array.from({length:100},(_,i)=>i)){
    await ev(i=>jump(i,false),i);await settle()
    assert(await ev(()=>activeLayer.base.width>0&&activeLayer.season===season))
    assert(await ev(i=>$('miniZone').textContent===sites[i][0],i),'地点标题 '+i)
    if(!fallback||i===10)await page.screenshot({path:'work/tests/'+(fallback?'fb':'point')+i+'.png'})
   }
   await page.click('#seasons button:nth-child(4)');await settle()
   await page.click('#weather');await page.click('#weatherChoices button:nth-child(3)')
   await page.click('#overview');await waitForFinal()
   console.log('end',await ev(()=>[sites.length,season,weather,auto,ambient,soundOn,renderTimes]))
   await page.close()
  }
 }finally{console.log('errors',errors);await browser.close()}
})()



