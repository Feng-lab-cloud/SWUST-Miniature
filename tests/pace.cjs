// 比较同一设备、同一机位的实际 RAF 周期、绘制间隔与主线程时间。无需网络。
const {chromium}=require('playwright-core'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const [rev='new',label='bench',mode='desktop',ms='3350',names='still,pan,zoom,daytime,scrub,night,rain,walk',repeat='1']=process.argv.slice(2)
assert(/^[a-zA-Z0-9_-]{1,45}$/.test(label))
assert(rev.split(',').every(k=>['old','new'].includes(k)))
const phone=mode.includes('phone'),width=phone?390:mode.includes('big')?1920:1366,height=phone?844:mode.includes('big')?1080:800
const dir='work/bench/';fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 let browser
 const results=[],errors=[],log=p=>console.log(JSON.stringify(p))
 try{
 for(let i=0;i<Number(repeat);i++)for(let src of (i%2?rev.split(',').reverse():rev.split(','))){
 // 各轮使用独立浏览器，避免前一版本预热渐变与图像缓存。
 browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 const p=await browser.newPage({viewport:{width,height},offline:true,deviceScaleFactor:phone?2:1,hasTouch:phone,isMobile:phone,reducedMotion:'reduce'})
 p.setDefaultTimeout(46000);p.on('pageerror',e=>{if(errors.length<2)console.error(e.stack.slice(0,320));errors.push(e.message)})
 const ev=(fn,v)=>p.evaluate(fn,v),ready=()=>p.waitForFunction(()=>activeLayer&&overview&&!dirty&&!busy&&!transit&&activeLayer.season===season&&(cam.overall?activeLayer.mini:layerReady(activeLayer,cameraPlan(cam.x,cam.y,cam.zoom))))
 const file=src==='new'?'index.html':process.env.SWUST_BASELINE||'history/v81/campus.html'
 await p.goto(pathToFileURL(file).href);await ready()
 await ev(m=>{
   window.metrics={};window.sample=null;window.panSweep=null;
   const oldPaint=paint;
   paint=function(t){
    const a=window.sample
    if(!a)return oldPaint(t)
    const before=performance.now(),old=activeLayer
    oldPaint(t)
    a.frames.push([t,+((performance.now()-before).toFixed(2)),Number(activeLayer.mini),Number(old!==activeLayer),Number(!!busy),before,minutes,solarCache?.minute??solarCache?.a?.minute??null,typeof lightStats==='undefined'?0:lightStats.sync,typeof lightStats==='undefined'?0:lightStats.miss,ticket,activeLayer.q,scale])
   }
   const drive=t=>{
    if(sample&&!sample.start)sample.start=t
    if(sample){
     const s=sample,h=(t-s.start)/1000,x=h*1000/s.ms
     s.ticks.push(t)
     if(s.name==='pan'||s.name==='smallpan'){
      const span=s.name==='pan'?336:40
      const nx=1185+span*.5*(1-cos(x*TAU)),ny=854+.46*(nx-1185)
      const q=view.width/view.clientWidth/scale
      const prev=pointers.get(13)
      if(prev)view.onpointermove({pointerId:13,clientX:prev.clientX+(cam.x-nx)/q,clientY:prev.clientY+(cam.y-ny)/q})
     }
     if(s.name==='zoom')pinch((1.12+.6*sin(x*TAU-.201358))/cam.zoom,innerWidth*.53,innerHeight*.58)
     if(s.name==='scrub')$('hour').oninput({target:{value:Math.floor(428+800*x)}})
     if(x>=1){
      window.sample=null;s.finish=t;s.stats=metrics
      window.result=s
     }
    }
    requestAnimationFrame(drive)
   }
   requestAnimationFrame(drive)
 },mode)
 const host=await ev(()=>({width:view.width,height:view.height,fallback,w:innerWidth,dpr:devicePixelRatio}))
 console.log(src,label,mode,JSON.stringify(host))
 for(const name of names.split(',')){
  if(name==='walk'){
   await ev(()=>{if(roam.active)leaveWalk(true);changeWeather(0);minutes=1093;playTime(false)})
   // 当前版从主导航进入角色，保留历史基准页的原入口。
   const walkButton=await p.locator('#uxNav').count()?'#uxNav [data-uxact="walk"]':'#avatarLaunch'
   await p.click(walkButton);await p.selectOption('#spawn','15');await p.click('#beginWalk');await ready()
   assert.ok(await ev(()=>roam.active),'开始漫游后才能采样')
   await ev(()=>{roam.run=true;startTrail(...siteSpot(2),walkLabel(2));dirty=true})
  }else{
   await ev(name=>{
    if(roam.active)leaveWalk(true)
    playTime(false);ambient=true;simTime=13;minutes=name==='daytime'||name==='noon'?765:name==='night'||name==='rain'?1271:1093;changeWeather(name==='rain'?1:0)
    travel(...(name==='rain'||name==='night'?[1494,1012,1.4]:[1185,854,1]));dirty=true
   },name);await ready()
  }
  await p.waitForTimeout(250)
  await ev(([name,ms])=>{
   if(name==='pan'||name==='smallpan')pointers.set(13,{pointerId:13,clientX:innerWidth/2,clientY:innerHeight/2})
   window.metrics={}
   window.result=null
   if(name==='daytime'||name==='auto')playTime(true)
   window.sample={name,ms,start:0,frames:[],ticks:[]}
  },[name,Number(ms)])
  await p.waitForFunction(()=>window.result!==null)
  const result=await ev(()=>{pointers.delete(13);redrawAt=0;return window.result})
  if(name==='scrub')await p.waitForFunction(()=>typeof seekingLight==='undefined'||!seekingLight)
  let f=result.frames,cut=f.filter(a=>a[0]>=result.start),delta=cut.slice(1).map((a,j)=>a[0]-cut[j][0]),cpu=cut.map(a=>a[1])
  const stat=(a,t=.5)=>+(a.slice().sort((a,b)=>a-b)[Math.floor((a.length-1)*t)]||0).toFixed(1)
  const hz=+(delta.length*1000/(cut.at(-1)[0]-cut[0][0])).toFixed(1)
  const score={src,name,hz,raf:+((result.ticks.length-1)*1000/(result.finish-result.start)).toFixed(1),gap50:stat(delta),gap95:stat(delta,.95),gapMax:stat(delta,1),slow:delta.filter(v=>v>=42).length,cpu50:stat(cpu),cpu95:stat(cpu,.95),cpuMax:stat(cpu,1),blur:Math.round(100*cut.filter(x=>x[2]).length/cut.length),swaps:cut.filter(x=>x[3]).length,requests:cut.at(-1)[10]-cut[0][10],sync:cut.at(-1)[8]-cut[0][8],miss:cut.at(-1)[9]-cut[0][9],age:stat(cut.filter(x=>x[7]>0).map(x=>Math.abs(x[7]-x[6])),.95),quality:stat(cut.map(x=>x[11]/x[12]),.1)}
  results.push({src,i,score,host,result})
  log(score)
  fs.writeFileSync(dir+label+'.json',JSON.stringify(results))
 }
 await p.close();await browser.close();browser=null
 }
 assert.deepEqual(errors,[])
 }finally{await browser?.close()}
})()
