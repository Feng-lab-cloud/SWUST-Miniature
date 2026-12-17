const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),ui=require('./ui-nav.cjs')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
 const page=await browser.newPage({viewport:{width:1280,height:814},reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);if(errors.length<3)console.error(e.stack.slice(0,350))})
 const ev=(f,a)=>page.evaluate(f,a),tap=q=>page.locator(q).click()
 const ready=()=>page.waitForFunction(()=>activeLayer&&!transit&&!dirty&&canDraw(activeLayer)&&!activeLayer.mini)
 const snap=async (name,full=false)=>{
  await page.waitForTimeout(150)
  await page.screenshot({path:'work/tests/v6-'+name+'.png',clip:full?undefined:{x:332,y:213,width:616,height:385}})
 }
 await page.goto(pathToFileURL(process.argv[2]||'index.html').href+'#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0')
 await ready()
 await ev(()=>{
  localStorage.setItem(walkStorage,JSON.stringify({look:{nick:'小杉',cut:1,hair:0,lockPx:0},point:[1186,866.5]}))
 })
 await page.reload();await ready()
 // #avatarLaunch 已被 body.ux-opt 规则隐藏，改走主导航「角色」（同一 uxOpenRoleCenter 入口）。
 await ui.nav(page,'walk')
 assert.equal(await ev(()=>draftLook.nick),'小杉')
 assert.equal(await page.getAttribute('#sizeScreen','aria-pressed'),'true')
 await tap('#beginWalk');await ready()
 await ev(()=>{ambient=false;useTilt=false;simTime=43.27;clearTimeout(toastTimer);$('toast').hidden=true;dirty=true})
 const meta=await ev(()=>({
  bridge:bridgeOn,nav:navStats,spots:startingSpots.filter(a=>!canStep(...a)),
  site9:sites[9].slice(4),pool:canStep(805,538),tennis:canStep(785,514),steps:canStep(1589,1011),
  sculpture:canStep(1550,1085),wharf:canStep(1356,884),water:canStep(1225,911),island:canStep(1235,926)
 }))
 console.log('map check',JSON.stringify(meta))
 assert.deepEqual(meta.site9,[805,538])
 assert.equal(meta.spots.length,0)
 assert(!meta.pool&&!meta.bridge&&!meta.water&&!meta.sculpture&&meta.steps&&meta.tennis&&!meta.island&&meta.wharf)
 assert.equal(await ev(()=>$('places').children[1].lastChild.textContent),'四海湖观景台')
 for(let [k,f] of [['normal',1],['in',1.72],['out',.32]]){
  await ev(f=>pinch(f),f);await ready()
  await snap(k)
  if(k==='normal')await snap('desktop',true)
 }
 await tap('#chooseGoal');await tap('#modeJump')
 await tap('#places button:nth-child(2)');await ready()
 assert(await ev(()=>roam.x===shoreStart[0]&&roam.y===shoreStart[1]&&!bridgeOn))
 await tap('#chooseGoal');await tap('#bridgeMode')
 await tap('#places button:nth-child(2)');await ready()
 assert(await ev(()=>bridgeOn&&canStep(1225,911)&&onIsland(roam.x,roam.y)))
 await tap('#quitWalk');await ready()
 assert(await ev(()=>!bridgeOn&&!roam.active))
 await page.reload();await ready();await ui.nav(page,'walk')
 assert(await page.locator('#spawn option:checked').innerText().then(s=>s.includes('虚构栈桥')))
 await tap('#beginWalk');await ready()
 assert(await ev(()=>bridgeOn&&onIsland(roam.x,roam.y)))
 await tap('#chooseGoal');await tap('#bridgeMode');await tap('#brand');await ready()
 assert(await ev(()=>!bridgeOn&&roam.x===shoreStart[0]&&roam.y===shoreStart[1]&&!canStep(1235,926)))
 await tap('#styleWalker');await page.selectOption('#spawn','islet');await tap('#beginWalk');await ready()
 assert(await ev(()=>bridgeOn&&onIsland(roam.x,roam.y)))
 await tap('#quitWalk');await ready()
 assert.equal(errors.length,0)
 console.log('Image alignment, restored player, bridge and shoreline passed')
 }finally{await browser.close()}
})()
