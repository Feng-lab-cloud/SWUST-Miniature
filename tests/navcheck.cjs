const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),assert=require('node:assert/strict')
;(async()=>{
 let browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
 let p=await browser.newPage({viewport:{width:1160,height:710}})
 p.on('pageerror',e=>console.error(e.message));await p.goto(pathToFileURL('index.html').href)
 await p.waitForFunction(()=>activeLayer&&!activeLayer.mini)
 let z=await p.evaluate(()=>{createWalkMap();return {navStats,buildings:buildings.length,spots:startingSpots.map((a,i)=>[sites[i][0],a,siteSpot(i),stepCost(...a)]),elevated:campusBridges.length}})
 console.log(JSON.stringify(z))
 assert.ok(z.navStats.cells>500000)
 }finally{await browser.close()}
})()
