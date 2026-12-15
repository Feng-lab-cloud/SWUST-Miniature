// 校验 15 处建筑近看中的小人和照片，不触碰现有玩家资料。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),fs=require('node:fs')
;(async()=>{
 const b=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  for(let [width,height] of [[1376,869],[390,844],[320,568],[740,360]]){
   let small=width<900
   const p=await b.newPage({offline:true,viewport:{width,height},locale:'zh-CN',isMobile:small,hasTouch:small,deviceScaleFactor:small?2:1,reducedMotion:'reduce'}),errors=[]
   p.setDefaultTimeout(90000)
   p.on('pageerror',e=>{errors.push(e.message);console.log('E',e.stack?.slice(0,215))})
   p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
   const ev=(fn,data)=>p.evaluate(fn,data),click=el=>small?p.tap(el):p.click(el)
   await p.goto(pathToFileURL('index.html').href)
   await p.waitForFunction(()=>activeLayer&&overview&&!dirty&&!busy&&!firstPaint&&profileReady)
   await ev(()=>{ambient=false;Object.assign(myLook,{hair:2,shirt:1,addon:3,cut:2,lockPx:28});openStudy(2)})
   const wait=()=>p.waitForFunction(()=>room.open&&!roomFrame)
   await wait()
   const checks=await ev(()=>{
    let r=[]
    for(let k=0;k<studies.length;k++){
     const [id,type,bounds]=studies[k]
     if(directSteps(type))continue
     for(let n=0;n<3;n++){
      selectStudy(k,true);roomPreset(n);switchPortrait();placePortrait(roomView)
      const {x,y,h,width:w,height:t,natural}=portrait.foot
      const rect=roomCanvas.getBoundingClientRect(),footX=rect.x+x,footY=rect.y+y
      const hit=[...room.querySelectorAll('button,select,#roomHint')].filter(el=>{
       if(!el.offsetWidth)return false
       const d=el.getBoundingClientRect()
       return footX+h*.43>d.left&&footX-h*.43<d.right&&footY+1>d.top&&footY-h<d.bottom
      }).map(el=>el.id)
      if(x<.46*h||x>w-.46*h||y<h||y>t||hit.length||abs(h-natural)>.1)r.push([id,n,...[x,y,h,w,t,natural].map(round),hit])
      switchPortrait()
     }
    }
    return r
   })
   assert.deepEqual(checks,[])
   await ev(()=>{selectStudy(15,true);setStudyHour(3)})
   await wait()
   const start=await ev(()=>encodeStudy())
   await click('#photoActor');await wait()
   const fixed=await ev(()=>portrait.foot.h)
   await click(await p.isEnabled('#roomMore')?'#roomMore':'#roomLess');await wait()
   assert.equal(await ev(()=>portrait.foot.h),fixed)
   await click('#roomSide');await wait()
   assert.equal(await ev(()=>portrait.foot.h),fixed)
   assert.equal(await ev(()=>portrait.on),true)
   await click('#photoActor');await wait()
   assert.equal(await ev(()=>encodeStudy()),start)
   await click('#photoActor');await wait()
   if(width===1376||width===390){
    const [capture]=await Promise.all([p.waitForEvent('download'),click('#studioShot')])
    const out='work/tests/group-'+width+'.png'
    await capture.saveAs(out)
    const same=await ev(async b=>{
     const i=new Image();i.src='data:image/png;base64,'+b;await i.decode()
     const {width:w,height:h}=roomCanvas,g=use(makeCanvas(w,h))
     g.drawImage(i,0,0)
     return i.width===w&&i.height===h&&g.canvas.toDataURL()===roomCanvas.toDataURL()
    },fs.readFileSync(out).toString('base64'))
    assert(same)
   }
   await ev(()=>{selectStudy(10);setStudyHour(4)});await wait()
   assert(await ev(()=>!portrait.on&&$('photoActor').hidden&&!$('stepPlay').hidden))
   await ev(()=>{selectStudy(0);myLook.lockPx=0});await wait()
   await p.focus('#roomFront');await p.keyboard.press('g');await wait()
   const base=await ev(()=>portrait.foot.h)
   const more=await p.isEnabled('#roomMore')
   await click(more?'#roomMore':'#roomLess');await wait()
   assert(await ev(([h,more])=>more?portrait.foot.h>h:portrait.foot.h<h,[base,more]))
   await click('#roomClose')
   assert(await ev(()=>!portrait.on&&!portrait.foot))
   console.log(width,'45 camera positions, size modes, time and photo passed')
   await p.close()
   assert.deepEqual(errors,[])
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,446));process.exitCode=1})
