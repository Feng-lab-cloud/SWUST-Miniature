const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),assert=require('node:assert/strict'),ui=require('./ui-nav.cjs')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 const errors=[]
// 无视角码启动默认是立体地形加全校斜视；本用例验证平面视图流程，统一从旧平面视角码进入。
const PLANAR='#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0'
 try{
 const page=await browser.newPage({viewport:{width:1120,height:700},acceptDownloads:true,reducedMotion:'reduce'})
 const label=process.argv[2]||'weatherwalk'
 page.setDefaultTimeout(17000)
 page.on('pageerror',e=>{if(errors.length<2)console.error(e.stack.slice(0,285));errors.push(e.message)})
 const ev=(f,d)=>page.evaluate(f,d),wait=t=>page.waitForTimeout(t),btn=s=>page.locator(s).click()
 const snap=async name=>{await wait(60);await page.screenshot({path:'work/tests/'+label+'-'+name+'.png'})}
 const ready=()=>page.waitForFunction(()=>activeLayer&&!transit&&!activeLayer.mini&&activeLayer.season===season&&canDraw(activeLayer)&&layerReady(activeLayer,cameraPlan(cam.x,cam.y,cam.zoom)))
 if(process.argv.includes('fallback'))await page.addInitScript(()=>{window.Worker=undefined})
 await page.goto(pathToFileURL('index.html').href+PLANAR)
 await ready();await page.keyboard.press('p');await page.fill('#nick','桃子');await btn('[data-kind=hair][data-value="4"]');await btn('[data-kind=shirt][data-value="4"]')
 await page.selectOption('#spawn','15');await btn('#beginWalk');await ready()
 const meta=await ev(()=>{clearTimeout(toastTimer);$('toast').hidden=true;return [navStats,!!activeLayer.soil,!!fallback]});console.log('meta',meta)
 assert.ok(meta[0].trunks>1000&&meta[1])
 // 漫游态主导航收起，ui.pick 自动改用 walkerBar 的「设置」按钮打开同一张面板；点完即关。
 await ui.pick(page,'#plus');await ready();await ui.pick(page,'#plus');await ready()
 await page.keyboard.press('e');await wait(512);await snap('hi')
 console.log('nearby',await ev(()=>roam.responses))
 // 天气与季节都在设置面板里；ui.weather/ui.season 会核对 weather、season、#weatherName、aria-pressed，
 // 并确认这次点选没有把视角带偏（漫游中相机跟随小人，小人此时静止，所以视角应当完全不变）。
 await ui.weather(page,1)
 await wait(1200);await snap('rain')
 await page.keyboard.down('d');await wait(490);await snap('water');await page.keyboard.up('d')
 assert(await ev(()=>weather===1&&roam.prints.length>0))
 await ui.weather(page,2);await ui.season(page,3); await ready()
 await page.keyboard.down('Shift');await page.keyboard.down('a');await wait(573);await page.keyboard.up('a');await page.keyboard.up('Shift');await snap('snow')
 assert(await ev(()=>weather===2&&roam.prints.length>0))
 await ui.weather(page,0);await ui.season(page,0); await ready()
 await btn('#chooseGoal');await btn('#places button:nth-child(2)')
 // 重建后的下沉舞池到湖岸是开阔的铺装面。先测试到达，再选树冠下的步行路线。
 await page.waitForFunction(()=>!roam.goal&&roam.pct===100&&hypot(roam.x-siteSpot(1)[0],roam.y-siteSpot(1)[1])<1)
 assert(await ev(()=>roam.nearest===1&&!bridgeOn))
 await btn('#chooseGoal');await btn('#places button:nth-child(16)')
 await page.waitForFunction(()=>!roam.goal&&roam.pct===100&&hypot(roam.x-siteSpot(15)[0],roam.y-siteSpot(15)[1])<1)
 await btn('#chooseGoal');await btn('#places button:nth-child(94)')
 assert(await ev(()=>roam.goalTitle==='台阶路口'))
 const sample=await page.waitForFunction(()=>roam.goal&&roam.shade>.5&&roam.pct>3&&[roam.goalTitle,roam.pct,roam.shade,roam.x,roam.y])
 const path=await sample.jsonValue();await sample.dispose()
 console.log('shade',path);assert(path[0]==='台阶路口'&&path[1]>3&&path[1]<100&&path[2]>.5)
 await snap('shade')
 await page.keyboard.press('x');await wait(95);assert(await ev(()=>!roam.goal&&$('walkRoute').hidden))
 await page.mouse.move(390,269);await page.mouse.down();await page.mouse.move(790,385,{steps:5});await page.mouse.up()
 assert(await ev(()=>!roam.follow))
 await page.keyboard.press('f');await ready();assert(await ev(()=>roam.follow))
 await page.keyboard.press('h');await snap('clean');assert(await ev(()=>document.body.classList.contains('clean')))
 await page.keyboard.press('Escape');await wait(50)
 assert(await ev(()=>roam.active&&!document.body.classList.contains('clean')))
 await page.keyboard.press('Escape');await wait(50);assert(await ev(()=>!roam.active))
 console.log('Errors',errors.length);assert(!errors.length)
 }finally{await browser.close()}
})()

