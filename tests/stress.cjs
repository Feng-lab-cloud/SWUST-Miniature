const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),fs=require('fs'),ui=require('./ui-nav.cjs')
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
 await page.goto(pathToFileURL('index.html').href+'#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0')
 await ready()
 result.init=Date.now()-t
 result.baseline=await ev(()=>({mode:fallback,scale:scale,layer:activeLayer.q,actors:actors.length,vehicles:rides.length}))
 await ev(()=>{window.metrics=[];window.stopped=false;function run(t){metrics.push(t);if(!stopped)requestAnimationFrame(run)}requestAnimationFrame(run)})
 const center=await ev(()=>[cam.x,cam.y])
 // 季节按钮已搬进设置面板：开一次面板，逐次真实点击面板里的季节钮，再在面板外做缩放，节奏仍然连贯。
 await ui.openSettings(page)
 for(let i=0;i<6;i++){
  await ui.setting(page,'#seasons button:nth-child('+([1,3,2,0,1,2][i]+1)+')')
  await ev(i=>{pinch(i%2===0?1.27:1/1.27,225+i*95,235-i*16)},i);await wait(75)
 }
 await ui.closeSettings(page)
 await ready()
 result.rapid=await ev(()=>[season,activeLayer.season,activeLayer.q,worldWidth,layerCache.length])
 assert(result.rapid[0]===2&&result.rapid[1]===2,'stale season')
 await page.mouse.move(624,435);await page.mouse.down();await page.mouse.move(380,538,{steps:12});await page.mouse.up()
 await ready()
 result.pan=await ev(()=>[cam.x,cam.y]);assert(Math.abs(result.pan[0]-center[0])>30,'pan')
 await ui.setting(page,'#motion');await wait(230);let a=await ev(()=>simTime);await wait(200);let b=await ev(()=>simTime);assert(a===b,'pause')
 await ui.setting(page,'#plus');await ready();assert(await ev(()=>!activeLayer.mini&&cam.zoom>1.2),'paused zoom')
 await ui.setting(page,'#motion');await ui.setting(page,'#tags');await ui.setting(page,'#timeIcon');await ui.setting(page,'#overview')
 await ui.closeSettings(page)
 await snap('labels')
 await ui.setting(page,'#tags');await ui.closeSettings(page)
 await ev(()=>{jump(0,false);minutes=1105;changeWeather(1)})
 await snap('dusk')
 await ev(()=>{minutes=1250;changeWeather(0);jump(0,false)})
 await snap('lights')
 await ev(()=>{minutes=940;changeWeather(3);jump(3,false)})
 await snap('stadium')
 await ui.setting(page,'#seasons button:nth-child(2)');await ui.closeSettings(page)
 await ev(()=>{jump(5,false);changeWeather(0)})
 await snap('west')
 await ui.setting(page,'#seasons button:nth-child(1)');await ui.closeSettings(page)
 await ev(()=>{jump(1,false)})
 await snap('pond')
 await ev(()=>{jump(2,false);minutes=1210})
 await snap('library')
 // 「隐藏界面」现在在设置面板里，隐藏后连面板本身也一起隐藏，只剩 #show。原断言要求 #tools 先隐藏、
 // Escape 后又可见；#tools 已常驻 #uxSettings，面板关闭时本就不可见，那个判定永远为假，改成同样意图的
 // 真实判定：隐藏界面后确实只剩 #show，点 #show 或按 Escape 都能恢复出主导航与工具面板。
 await ui.setting(page,'#clean')
 assert(await ev(()=>document.body.classList.contains('clean')),'clean mode')
 assert(await page.locator('#show').isVisible(),'clean keeps #show')
 assert(await page.locator('#uxNav').isHidden(),'clean hides nav')
 await page.click('#show');await ready()
 assert(await ev(()=>!document.body.classList.contains('clean')),'recover via #show')
 assert(await page.locator('#uxNav').isVisible(),'recover nav')
 await ui.setting(page,'#clean')
 // 隐藏界面后 uxSyncState 会顺带收起设置面板（98-ux-opt.js:730）。等它收起再按 Escape，
 // 否则第一次 Escape 只被面板吃掉（98-ux-opt.js:785 stopImmediatePropagation），界面仍然隐藏。
 await page.waitForFunction(()=>document.getElementById('uxSettings').hidden&&document.getElementById('uxScrim').hidden)
 await page.keyboard.press('Escape')
 await page.waitForFunction(()=>!document.body.classList.contains('clean'))
 assert(await ev(()=>!document.body.classList.contains('clean')),'recover via Escape')
 assert(await page.locator('#uxNav').isVisible(),'recover nav after Escape')
 // #snap 自带「画面正在加载就拒绝」的保护（11-controls.js:551 看 dirty/transit/seekingLight），
 // 上面刚切换过隐藏界面，必须先等重绘结束再点，否则只会弹「请稍后保存」而永远等不到下载。
 await ready();await ui.openSettings(page);await ready()
 const p=page.waitForEvent('download',{timeout:20000});await ui.tap(page,'#snap');const download=await p;
 result.download=[download.suggestedFilename(),fs.statSync(await download.path()).size];assert(result.download[1]>60000,'empty snap')
 await ev(()=>{home();minutes=930;changeWeather(0)})
 await ui.closeSettings(page)
 await ready();await wait(500)
 result.performance=await ev(()=>{stopped=true;let d=metrics.slice(1).map((t,i)=>t-metrics[i]).sort((a,b)=>a-b);return {frames:metrics.length,p50:d[Math.floor(.5*d.length)],p95:d[Math.floor(.95*d.length)],longest:d.at(-1),render:renderTimes,cache:layerCache.length,megapixels:layerCache.reduce((s,l)=>s+(l.base.width*l.base.height+l.night.width*l.night.height+(l.data?l.data.width*l.data.height:0))/1e6,0)}})
 console.log(JSON.stringify(result))
 }finally{console.log('Failures',failures,'Warnings',warnings.slice(0,3));await browser.close()}
})()
