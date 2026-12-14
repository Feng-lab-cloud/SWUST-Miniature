const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const cwd=fs.existsSync('src/01-base.js')?'':'work/'
const folder='work/architecture12/',current=cwd+'index.html',old=(cwd?cwd+'v11-base/':'history/v11/')+'campus.html'
const scenes={
 hill:[854,649,4.25,937],hilltop:[825,632,4.62,937],hillnight:[858,655,4.48,1200],hillwide:[845,638,1.9,910],watersteps:[1651,1125,4.15,942],glass:[1643,1113,5.1,943],dance:[1181,867,4.83,922],stairslib:[1589,1006,5.4,938],eightsteps:[1124,831,5.2,951],weststeps:[616,567,5.3,929],sculpture:[1551,1079,5.16,945],
 westtip:[374,939,1.24,918],westedge:[513,754,.84,926],westway:[400,817,1.61,988],mainland:[1230,724,.33,961],
 eight:[1137,831,2.27,927],portico:[1142,819,4.72,928],teaching:[1446,988,2.29,928],one:[1489,971,4.45,912],
 library:[1608,977,3.58,975],gym:[1975,1035,2.59,937],entry:[1949,1053,4.2,891],gymnight:[1975,1035,2.86,1205],lobby:[1595,997,4.7,728],admin:[1369,1086,3.32,954],door:[1406,1105,4.7,924],dusk5:[1391,1093,3.5,1177],towers:[1644,1135,2.89,965],gate:[1749,1186,3.39,980],
 west:[643,575,3.56,956],westdark:[643,575,3.5,1200],westsnow:[643,575,3.5,822,3],west1:[638,474,3.42,926],portal:[636,480,5,991],westnight:[629,480,3.1,1206],qinghua:[568,565,4.46,973],longshan:[671,631,4.76,975],wuzhou:[1162,627,3.36,964],
 dorm:[1200,539,3,934],dorm2:[1641,913,3,965],oldDorm:[594,693,3.13,948],east9:[1486,1241,3.34,954],
 island:[1194,866,1.235,1031],lights:[1144,831,2.35,1198],night:[1569,980,2.65,1209],snow:[1426,989,2.46,946,3],autumn:[1194,866,1.31,1040,2],summer:[1118,832,2,1008,1],
 scope:[1319,964,1.08,968],skyline:[1649,1089,1.29,973]
}
;(async()=>{
 const name=process.argv[2]||'stage',targets=process.argv[3]?process.argv[3].split(','):Object.keys(scenes),usePrevious=name==='before'
 assert(/^[\da-z_-]+$/i.test(name))
 fs.mkdirSync(folder+name,{recursive:true})
 const b=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
 const width=+(process.argv[4]||1350),height=Math.round(width*.58),p=await b.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce',locale:'zh-CN',offline:true})
 const errors=[]
 p.on('pageerror',e=>{console.log(e.stack.slice(0,360));errors.push(e.message)})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 const ready=()=>p.waitForFunction(()=>!!activeLayer&&!activeLayer.mini&&!transit&&!firstPaint&&!busy&&!dirty&&!!overview&&canDraw(activeLayer)&&activeLayer.season===season&&layerReady(activeLayer,cameraPlan(cam.x,cam.y,cam.zoom))&&!seekingLight,null,{timeout:50000})
 await p.goto(pathToFileURL(usePrevious?old:current).href)
 await ready()
 await p.evaluate(()=>{clearUi(true);useTilt=false;simTime=11.37;ambient=false;playTime(false);dirty=true})
 for(const k of targets){
  const shot=scenes[k];if(!shot)throw Error(k)
  await p.evaluate(([x,y,z,t,s=0])=>{minutes=t;if(season!==s){season=s;seasonUI();rebuild()}travel(x,y,z);redrawAt=0;dirty=true},shot)
  if(k==='mainland'){
   await p.evaluate(()=>{fullView();useTilt=false;dirty=true})
   await p.waitForFunction(()=>cam.overall&&overview&&!firstPaint&&!busy&&!dirty&&!transit&&activeLayer&&!seekingLight,null,{timeout:30000})
  }else await ready()
  const result=await p.evaluate(()=>[view.toDataURL('image/png').split(',')[1],cam.x,cam.y,activeLayer.q,activeLayer.elapsed])
  fs.writeFileSync(folder+name+'/'+k+'.png',Buffer.from(result[0],'base64'))
  console.log(k,...result.slice(1))
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()

