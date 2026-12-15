// 在主程序上实测非静止的旋转帧与跟随移动帧。比较不同设备时需使用相同浏览器和分辨率。
const {chromium}=require('playwright-core'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const file=process.argv[2]||'index.html',mobile=process.argv.includes('phone'),iterations=Number(process.argv[3])||66
;(async()=>{
 const b=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  const p=await b.newPage({offline:true,viewport:mobile?{width:390,height:844}:{width:1440,height:880},deviceScaleFactor:mobile?1.55:1,reducedMotion:'reduce'})
  p.on('pageerror',e=>console.error(e.stack.slice(0,244)))
  p.setDefaultTimeout(105000)
  await p.goto(pathToFileURL(file).href+'#1200,888,1.35&t=17&s=0&w=0&d=1&l=0&o=0&r=40&p=31&g=1')
  await p.waitForFunction(()=>orbit.active&&orbit.ready&&!busy&&!dirty)
  console.log(await p.evaluate(()=>[view.width,view.height,!!orbit.gpu,orbit.gpu?.gl?.getParameter(orbit.gpu.gl.RENDERER),navigator.hardwareConcurrency]))
  for (let mode of ['terrain','chase','eye','hill','aerial']){
   const result=await p.evaluate(async([mode,len])=>{
    Object.assign(cam,{x:1200,y:888,zoom:1.35,overall:mode==='aerial'})
    let stamp=performance.now(),elapsed=[],paints=[],units=[],count=0
    const present=paintOrbit
    paintOrbit=now=>{
     const begin=performance.now()
     present(now)
     if(count>=8){paints.push(performance.now()-begin);units.push(orbit.scale)}
    }
    minutes=mode==='shadows'?1178:1014
    configureOrbit(32,31)
    ambient=true;createWalkMap()
    if(mode==='aerial'){closeFree();leaveWalk(true);cam.overall=true;setRelief(true,true);configureOrbit(318,31)}
    if(mode==='chase'||mode==='eye'||mode==='hill'){
     enterWalk(siteSpot(mode==='hill'?13:15));centerWalker(true);enterFree(mode==='chase'?1:2,true);orbit.yaw=25
    }
    const stats=a=>{a.sort((x,y)=>x-y);return [a.reduce((s,x)=>s+x,0)/a.length,a[Math.floor(a.length*.5)],a[Math.floor(a.length*.95)]].map(x=>Math.round(x*1000)/1000)}
    for(let i=0;i<len+8;i++){
     count=i;simTime+=.024
     if(mode==='hill'){[roam.x,roam.y]=hillP(i/len*76,9);freeTurn(2.6,.05)}
     else turnMap(3.4,Math.cos(i*.08)*.3,true)
     await new Promise(resolve=>requestAnimationFrame(resolve))
     const t=performance.now()
     if(i>=8)elapsed.push(t-stamp)
     stamp=t
    }
    paintOrbit=present
    orbit.hot=0;redrawAt=0;dirty=true;
    await new Promise(resolve=>requestAnimationFrame(resolve))
    return {frames:paints.length,hz:Math.round(10000/stats(elapsed)[0])/10,frame:stats(elapsed),paint:stats(paints),density:stats(units),final:orbit.gpu?.canvas.width,device:view.width}
   },[mode,iterations])
   console.log(mode,JSON.stringify(result))
   await p.waitForTimeout(230)
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
