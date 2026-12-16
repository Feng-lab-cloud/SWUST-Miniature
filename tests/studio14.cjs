// 近看时段只影响局部场景。验证动线、截图、旧视角码、收藏与地图互不干扰。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),fs=require('node:fs'),ui=require('./ui-nav.cjs')
;(async()=>{
 const dir='work/tests/';fs.mkdirSync(dir,{recursive:true})
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try {
  const errors=[]
  for(const [width,height] of [[1392,866],[390,844],[320,568],[740,360]]){
   const phone=width<800
   const p=await browser.newPage({offline:true,reducedMotion:'reduce',locale:'zh-CN',viewport:{width,height},isMobile:phone,hasTouch:phone,deviceScaleFactor:phone?2:1,acceptDownloads:true})
   p.setDefaultTimeout(40000)
   p.on('pageerror',e=>{console.error(e.stack.slice(0,300));errors.push(e.message)})
   p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
   const url=pathToFileURL('index.html').href
   const ev=(fn,val)=>p.evaluate(fn,val),tap=sel=>phone?p.tap(sel):p.click(sel)
   const ready=()=>p.waitForFunction(()=>room.open&&!roomFrame)
   const map=()=>p.waitForFunction(()=>!room.open&&activeLayer&&overview&&!busy&&!dirty&&!transit&&!seekingLight)
   const snapshot=()=>ev(()=>[cam.x,cam.y,cam.zoom,season,weather,minutes,myLook.nick,roam.active,showNames])
   const area=()=>ev(()=>[roomView.k,roomView.angle,roomView.slope,roomView.zoom,roomView.dx,roomView.dy,stagePlayer.place])
   await p.goto(url);await map()
   const bad=await ev(()=>['#steps&h=6','#steps&h=-1','#dance&h=5.5','#look-2&h=1&h=2','#dance&t=0','#steps&h=NaN'].filter(parseStudy))
   assert.deepEqual(bad,[])
   assert(await ev(()=>parseStudy('#steps').h===2&&parseStudy('#steps&s=3&h=0').h===0))
   await ev(()=>{minutes=phaseMinutes()[4];dirty=true})
   await map()
   const saved=await snapshot()
   await tap('#brand');await tap('#exploreModels');await ready()
   assert.equal(await ev(()=>roomView.h),4)
   assert.equal(await p.locator('#studioHours button').count(),6)
   const frame=await area(),checks=[]
   for(let i=0;i<6;i++){
    await tap('#studioHours [data-hour="'+i+'"]');await ready()
    assert.deepEqual(await area(),frame)
    const v=await ev(i=>{
     const probe=makeCanvas(178,112),g=use(probe)
     g.drawImage(roomCanvas,0,0,178,112)
     const data=g.getImageData(0,0,178,112).data
     let lum=0,warm=0,dark=0,missing=0,hash=429
     for(let k=0;k<data.length;k+=4){
      const r=data[k],s=data[k+1],b=data[k+2]
      lum+=r*.21+s*.72+b*.07
      if(r>160&&s>99&&b<r*.8)warm++
      if(b>r+30&&s<120)dark++
      if(!data[k+3])missing++
      hash=(Math.imul(hash,43)+r*19+b+s*3)>>>0
     }
     let UI=true
     for(const el of room.querySelectorAll('#studioBar button')){
      const {x,y,width:w,height:h}=el.getBoundingClientRect()
      if(w<25||h<25||x<0||y<0||x+w>innerWidth||y+h>innerHeight||!el.contains(document.elementFromPoint(x+w/2,y+h/2)))UI=false
     }
     return {i,hash,lum:Math.round(lum*4/data.length),warm,dark,missing,UI,
      exact:parseStudy(encodeStudy()).h===i&&roomView.h===i&&document.querySelectorAll('#studioHours [aria-pressed="true"]').length===1&&$('studioHours').children[i].getAttribute('aria-pressed')==='true'}
    },i)
    assert(v.UI&&v.exact&&v.missing===0,JSON.stringify(v));checks.push(v)
   }
   assert(new Set(checks.map(v=>v.hash)).size===6)
   assert(checks[1].lum>checks[5].lum+35&&checks[5].warm>5&&checks[5].dark>80,JSON.stringify(checks))
   await p.screenshot({path:dir+'studio-'+width+'-library.png'})
   await p.selectOption('#roomSelect','10');await ready()
   assert.equal(await ev(()=>roomView.h),5)
   await tap('#stepPlay');await p.waitForFunction(()=>stagePlayer.playing&&stagePlayer.place>.056)
   await tap('#stepPlay');await tap('#roomSide');await tap('#roomMore');await ready()
   const paused=await area()
   if(phone)await tap('#studioHours [data-hour="3"]')
   else{await p.focus('#roomCanvas');await p.keyboard.press('4')}
   await ready();assert.equal(await ev(()=>roomView.h),3)
   assert.deepEqual(await area(),paused)
   const [download]=await Promise.all([p.waitForEvent('download'),tap('#studioShot')])
   assert.equal(await download.failure(),null)
   const out=dir+'studio-'+width+'-saved.png'
   await download.saveAs(out)
   const img=fs.readFileSync(out)
   const [w,h]=await ev(()=>[roomCanvas.width,roomCanvas.height])
   assert.equal(img.readUInt32BE(16),w);assert.equal(img.readUInt32BE(20),h)
   assert(download.suggestedFilename().includes('落日'))
   const same=await ev(async str=>{
    const img=new Image();img.src='data:image/png;base64,'+str;await img.decode()
    const {width:w,height:h}=roomCanvas,cmp=makeCanvas(w,h),ref=makeCanvas(w,h),a=use(cmp),b=use(ref)
    a.drawImage(img,0,0);b.drawImage(roomCanvas,0,0);b.drawImage($('stepActor'),0,0)
    const test=a.getImageData(0,0,w,h).data,want=b.getImageData(0,0,w,h).data
    for(let j=0;j<test.length;j++)if(Math.abs(test[j]-want[j])>2)return false
    return true
   },img.toString('base64'))
   assert(same,'截图与当前近看场景或角色不一致')
   await tap('#pinStudy');const code=await ev(()=>savedPins[0].code)
   assert.equal(code,await ev(()=>encodeStudy()))
   await tap('#roomClose');await map()
   assert.deepEqual(await snapshot(),saved)
   assert(await ev(()=>studioBuffers.size===0&&!stagePlayer.frame))
   // #about 已搬进设置面板；收藏与分享面板改走主导航「收藏」，这是用户真实可见的入口。
   await ev(()=>{if(panel)toggle()});await ui.nav(p,'favorites');await tap('#pinGrid .sceneGo');await ready()
   assert.equal(await ev(()=>encodeStudy()),code)
   assert(await ev(()=>roomView.h===3&&stagePlayer.type==='hill'))
   await p.reload();await ready();assert.equal(await ev(()=>encodeStudy()),code)
   await tap('#roomClose');await map()
   if(!phone){
    const pass=await ev(async()=>{
     openStudy(2)
     const hist=[],probe=makeCanvas(130,72),g=use(probe),bad=[]
     for(let k=0;k<studies.length;k++){
      selectStudy(k);roomPreset(1)
      const hues=new Set()
      for(let h=0;h<6;h++){
       setStudyHour(h);await new Promise(r=>requestAnimationFrame(r))
       g.drawImage(roomCanvas,0,0,130,72)
       const arr=g.getImageData(0,0,130,72).data
       let signature=5
       for(let m=0;m<arr.length;m+=4)signature=(Math.imul(signature,47)+arr[m]+arr[m+2]*3)>>>0
       hues.add(signature)
      }
      hist.push(hues.size)
      if(hues.size!==6)bad.push(k)
     }
     closeStudy(false)
     return {bad,hist}
    })
    assert.deepEqual(pass.bad,[])
    console.log(pass.hist.length+' scenes × 6 hours',pass.hist.join(','))
   }
   console.log(width+'x'+height,'brightness',checks.map(a=>a.lum).join(','),'PNG',w,h,'map, code, lights, saved photo and steps passed')
   await p.close()
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
