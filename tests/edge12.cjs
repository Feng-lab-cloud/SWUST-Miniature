// 从曾经的西侧占位区、交接处、保留的西苑道路分别取样。使用新建的离线临时会话。
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),ui=require('./ui-nav.cjs')
;(async()=>{
 const b=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  for(const [width,height] of [[1400,850],[390,844]]){
   const p=await b.newPage({offline:true,viewport:{width,height},reducedMotion:'reduce'}),errors=[]
   p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
   const ready=()=>p.waitForFunction(()=>activeLayer&&overview&&!firstPaint&&!busy&&!transit&&!dirty&&!seekingLight)
   await p.goto(pathToFileURL('index.html').href+'#-67,730,1.45&t=15.2&s=0&w=0&d=0&l=0&o=0')
   await ready()
   const r=await p.evaluate(()=>{
    ensureBlocks();createWalkMap();indexBuildings()
    const absent=[]
    for(let x=-380;x<=360;x+=4)for(let y=602;y<921;y+=4){
     // 完全位于被删除的一侧，避开新边线。
     if(x>380-.337*(y-705)-13)continue
     if(hitCtx.isPointInPath(path(campus),x,y,'evenodd')||canStep(x,y)||buildingAt(x,y,true)>=0)absent.push([x,y])
    }
    const excess=buildings.filter(b=>b.footprint?.some(([x,y])=>x<303&&y>580&&y<960)).length
    const old=[[-118,697],[100,720],[311,708]],fallback=[]
    for(const point of old){adoptProfile({look:{...myLook,nick:'河畔'},point});fallback.push([myLook.nick,storedPoint,canStep(...storedPoint)])}
    const keep=siteSpot(2);adoptProfile({look:{...myLook,nick:'河畔'},point:keep})
    const result={w:W,absent:absent.length,first:absent.slice(0,3),excess,fallback,here:storedPoint,keep,west:siteSpot(16),names:sites.map(a=>a[0]).filter(n=>n.includes('研究生公寓')),chart:[miniLeft,miniTop],inset:[iiX,iiY],oldHash:[cam.x,cam.y],dst:sites[16].slice(1,3),spots:startingSpots.every(a=>canStep(...a))}
    return result
   })
   console.log(width,JSON.stringify(r))
   assert(r.w<=1950);assert.equal(r.absent,0);assert.equal(r.excess,0);assert(r.spots);assert.equal(r.names.length,0)
   assert(r.chart.every(v=>v>0)&&r.inset.every(v=>v>0));assert.deepEqual(r.here,r.keep)
   for(const row of r.fallback)assert.deepEqual(row,['河畔',r.west,true])
   assert(Math.hypot(r.oldHash[0]-r.dst[0],r.oldHash[1]-r.dst[1])<4)
   await ui.setting(p,'#overview');await ui.closeSettings(p);await ready()
   const map=await p.evaluate(()=>[...[[312,952],[424,463],[1426,111],[2156,1031],[1430,1341]]].map(([x,y])=>[(x-worldLeft)/worldWidth,(y-worldTop)/worldHeight]))
   assert(map.flat().every(k=>k>.001&&k<.999),JSON.stringify(map))
   fs.mkdirSync('work/tests',{recursive:true})
   await p.screenshot({path:'work/tests/campus-mainland-'+width+'.png'})
   await p.click('#brand');await p.locator('#chart').waitFor()
   const point=await p.evaluate(()=>{const r=$('chart').getBoundingClientRect();return [r.x+(miniLeft+(1186-leftEdge)*miniScale)*r.width/532,r.y+(miniTop+863*miniScale)*r.height/316]})
   await p.mouse.click(...point);await ready()
   assert(await p.evaluate(()=>!cam.overall&&abs(cam.x-1186)<8&&abs(cam.y-863)<8))
   assert.deepEqual(errors,[]);await p.close()
  }
 }finally{await b.close()}
})()
