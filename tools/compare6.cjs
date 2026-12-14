const fs=require('node:fs'),{chromium}=require('playwright-core'),{pathToFileURL}=require('url')
const base='work/review/'
fs.mkdirSync(base,{recursive:true})
const views={
  admin:[1364,1082,2.17],westmain:[649,474,1.92],westlib:[644,573,2.64],easthall:[1119,817,2.14],jiuzhou:[1490,1018,1.35],east1:[1452,970,1.55],track:[1934,1003,1.39],gateentry:[1745,1189,2.31],
  gate:[1693,1146,1.65],lamp:[1550,1079,3.35],lib:[1610,978,2.4],gym:[1982,1030,2.01],lake:[1209,892,2.22],eight:[1157,841,1.95],
  pool:[795,529,2.36,615,1],dorm:[308,726,1.88,615,1],front:[1748,1183,3.9],gymNight:[1984,1024,2.36,1250],libNight:[1610,981,2.68,1250],lampNight:[1550,1079,3.6,1250],gateNight:[1693,1146,1.65,1250],
  pavilion:[1346,891,2.9],axis:[1644,1134,1.03],
  swimmer:[802,526,2.35,621,1],cafe:[1160,633,2.32],western:[640,549,2.25],keda:[1647,847,2.21],housing:[1412,737,1.73],stadium:[867,556,1.65]
}
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
 const args=process.argv.slice(2),names=args.slice(1)
 for(let which of args[0]==='both'?['old','new']:[args[0]||'new']){
  const p=await browser.newPage({viewport:{width:1280,height:840},reducedMotion:'reduce'})
  p.setDefaultTimeout(16200)
  p.on('pageerror',e=>console.error(e.stack.slice(0,450)))
  await p.goto(pathToFileURL(which==='old'?'history/v5/campus.html':'index.html').href)
  const ready=()=>p.waitForFunction(()=>activeLayer&&!transit&&!dirty&&canDraw(activeLayer)&&!activeLayer.mini&&layerReady(activeLayer,cameraPlan(cam.x,cam.y,cam.zoom)))
  await ready()
  await p.evaluate(()=>{clearUi(true);useTilt=false;ambient=false;dirty=true})
  for(let name of names.length?names:Object.keys(views)){
   let [x,y,z,t=615,namesOn=0]=views[name]
   await p.evaluate(([x,y,z,t,on])=>{minutes=t;simTime=34.8;clearUi(!on);showNames=!!on;$('labels').hidden=!on;travel(x,y,z);dirty=true},[x,y,z,t,namesOn])
   await ready()
   await p.waitForTimeout(75)
   await p.screenshot({path:base+which+'-'+name+'.jpg',type:'jpeg',quality:95,clip:{x:208,y:150,width:864,height:540}})
  }
  await p.close();console.log(which,names.length||Object.keys(views).length)
 }
 }finally{await browser.close()}
})()
