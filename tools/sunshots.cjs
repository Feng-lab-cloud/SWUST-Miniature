// 同机位、同季节、同一份可见地物，时间变化是唯一光影差异。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),fs=require('node:fs')
const tests={
 plaza:[1155,854,1.4],shore:[1494,1012,1.4],gate:[1670,1139,1.54],lib:[1613,987,2.22],trees:[736,628,1.71],eight:[1185,854,1],gym:[1978,1028,1.82],lake:[1220,920,1.62],sun:[1347,1083,1.89],west:[645,545,1.71],tower:[1553,1076,1.94]}
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
 const [tag='test',names='shore',times='406,775,955,1098,1152,1260',seasonNo='0',flags='']=process.argv.slice(2),errors=[]
 const context=await browser.newContext({offline:true,viewport:{width:1120,height:700},reducedMotion:'reduce'})
 const p=await context.newPage()
 const out='work/light-review/'
 fs.mkdirSync(out,{recursive:true})
 p.on('pageerror',e=>{errors.push(e.stack);if(errors.length<2)console.log('error',e.stack.slice(0,440))})
 p.on('console',e=>{if(e.type()==='warning')console.log(e.text().slice(0,160))})
 const ev=(f,v)=>p.evaluate(f,v)
 p.setDefaultTimeout(30000)
 await p.goto(pathToFileURL(tag==='v7'?'history/v7/campus.html':'index.html').href)
 const ready=()=>p.waitForFunction(()=>activeLayer&&!transit&&!dirty&&canDraw(activeLayer)&&!activeLayer.mini&&layerReady(activeLayer,cameraPlan(cam.x,cam.y,cam.zoom)))
 await ready()
 await ev(([s,flags])=>{ambient=false;simTime=14.75;useTilt=flags.includes('tilt');clearUi(!flags.includes('show'));season=s;if(s)rebuild();dirty=true},[Number(seasonNo),flags])
 for(let name of names.split(',')){
  const [x,y,z]=tests[name]
  await ev(([x,y,z])=>{travel(x,y,z);dirty=true},[x,y,z]);await ready()
  for(let code of times.split(',')){
   let [m,w]=code.split('w').map(Number)
   await ev(([m,w])=>{minutes=m;changeWeather(w||0);dirty=true},[m,w])
   await ready();await p.waitForTimeout(80)
   let dest=out+tag+'-'+name+'-'+code+'.jpg'
   if(flags.includes('show'))await p.screenshot({path:dest,type:'jpeg',quality:94})
   else fs.writeFileSync(dest,Buffer.from(await ev(()=>view.toDataURL('image/jpeg',.948).split(',')[1]),'base64'))
  }
  console.log(name,await ev(()=>[season,baseScale,renderTimes.slice(-4),activeLayer?.q,layerCache.length,typeof sunBuildMs!=='undefined'?sunBuildMs:0]))
 }
 assert.equal(errors.length,0)
 }finally{await browser.close()}
})()
