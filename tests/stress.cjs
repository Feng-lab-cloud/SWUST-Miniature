const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 let failures=[],warnings=[],result={}
 try{
 const page=await browser.newPage({viewport:{width:1200,height:760},acceptDownloads:true})
 page.on('pageerror',e=>{failures.push(e.message);console.log('error',e.stack)})
 page.on('console',m=>{if(m.type()==='warning')warnings.push(m.text())})
 page.on('request',req=>{if(req.url().startsWith('http'))failures.push('network '+req.url())})
 const wait=n=>page.waitForTimeout(n),ev=(f,a)=>page.evaluate(f,a),ready=()=>page.waitForFunction(()=>activeLayer&&activeLayer.season===season&&activeLayer.base.width>1&&!transit&&(scale<.94?activeLayer.mini:!activeLayer.mini&&canDraw(activeLayer)))
 const assert=(x,msg)=>{if(!x){failures.push(msg);console.log('FAIL',msg)}}
 const snap=async(name)=>{await ready();await wait(100);await page.screenshot({path:'work/tests/'+(process.argv[2]||'qa')+'-'+name+'.png'})}
 const t=Date.now()
 await page.goto(pathToFileURL('index.html').href)
 await ready()
 result.init=Date.now()-t
 result.baseline=await ev(()=>({mode:fallback,scale:scale,layer:activeLayer.q,actors:actors.length,vehicles:rides.length}))
 await ev(()=>{window.metrics=[];window.stopped=false;function run(t){metrics.push(t);if(!stopped)requestAnimationFrame(run)}requestAnimationFrame(run)})
 const center=await ev(()=>[cam.x,cam.y])
 for(let i=0;i<6;i++){
  await ev(i=>{document.querySelectorAll('#seasons button')[[1,3,2,0,1,2][i]].click();pinch(i%2===0?1.27:1/1.27,225+i*95,235-i*16)},i);await wait(75)
 }
 await ready()
 result.rapid=await ev(()=>[season,activeLayer.season,activeLayer.q,worldWidth,layerCache.length])
 assert(result.rapid[0]===2&&result.rapid[1]===2,'stale season')
 await page.mouse.move(624,435);await page.mouse.down();await page.mouse.move(380,538,{steps:12});await page.mouse.up()
 await ready()
 result.pan=await ev(()=>[cam.x,cam.y]);assert(Math.abs(result.pan[0]-center[0])>30,'pan')
 await ev(()=>{$('motion').click()});await wait(230);let a=await ev(()=>simTime);await wait(200);let b=await ev(()=>simTime);assert(a===b,'pause')
 await ev(()=>{$('plus').click()});await ready();assert(await ev(()=>!activeLayer.mini&&cam.zoom>1.2),'paused zoom')
 await ev(()=>{$('motion').click();$('tags').click();$('timeIcon').click();$('overview').click()})
 await snap('labels')
 await ev(()=>{$('tags').click();jump(0,false);minutes=1105;changeWeather(1)})
 await snap('dusk')
 await ev(()=>{minutes=1250;changeWeather(0);jump(0,false)})
 await snap('lights')
 await ev(()=>{minutes=940;changeWeather(3);jump(3,false)})
 await snap('stadium')
 await ev(()=>{jump(5,false);changeWeather(0);$('seasons').children[1].click()})
 await snap('west')
 await ev(()=>{jump(1,false);$('seasons').children[0].click()})
 await snap('pond')
 await ev(()=>{jump(2,false);minutes=1210})
 await snap('library')
 await ev(()=>{$('clean').click()});assert(await page.locator('#tools').isHidden(),'clean mode');await page.keyboard.press('Escape');assert(await page.locator('#tools').isVisible(),'recover controls')
 const p=page.waitForEvent('download',{timeout:10000});await page.click('#snap');const download=await p;
 result.download=[download.suggestedFilename(),fs.statSync(await download.path()).size];assert(result.download[1]>60000,'empty snap')
 await ev(()=>{home();minutes=930;changeWeather(0)})
 await ready();await wait(500)
 result.performance=await ev(()=>{stopped=true;let d=metrics.slice(1).map((t,i)=>t-metrics[i]).sort((a,b)=>a-b);return {frames:metrics.length,p50:d[Math.floor(.5*d.length)],p95:d[Math.floor(.95*d.length)],longest:d.at(-1),render:renderTimes,cache:layerCache.length,megapixels:layerCache.reduce((s,l)=>s+(l.base.width*l.base.height+l.night.width*l.night.height+(l.data?l.data.width*l.data.height:0))/1e6,0)}})
 console.log(JSON.stringify(result))
 }finally{console.log('Failures',failures,'Warnings',warnings.slice(0,3));await browser.close()}
})()
