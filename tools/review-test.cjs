const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 const errors=[]
 try{
 for(const [width,height] of [[1410,947],[375,812],[320,640],[844,390]]){
  const mobile=width<900
  const p=await browser.newPage({offline:true,viewport:{width,height},isMobile:mobile,hasTouch:mobile,locale:'zh-CN'})
  p.on('pageerror',e=>{errors.push(e.message);if(errors.length<3)console.log(e.message)})
  p.setDefaultTimeout(26000)
  const ev=(f,v)=>p.evaluate(f,v),tap=sel=>mobile?p.tap(sel):p.click(sel)
  const snap=async tag=>p.screenshot({path:'work/tests/audit-'+width+'-'+tag+'.jpg',type:'jpeg',quality:90,fullPage:tag==='full'})
  await p.goto(pathToFileURL('outputs/SWUST-Audit.html').href)
  const ready=()=>p.waitForFunction(()=>['current','prior'].every(k=>el(k).naturalWidth>810&&el(k).complete))
  await ready()
  const ver=async()=>{await ready();let [over,fit,dim,f,tag,adr]=await ev(()=>[document.documentElement.scrollWidth-innerWidth,el('prior').naturalWidth===el('current').naturalWidth,stage.getBoundingClientRect().width,el('links').children.length,el('title').innerText,el('go').href]);assert(over<=1&&fit&&dim>=285&&f>0&&tag&&adr.includes('campus.html#'),JSON.stringify([over,fit,dim,f,tag,adr]))}
  await ver();assert(await ev(()=>nav.scrollWidth<=nav.clientWidth+1));await snap('base')
  await tap('#right');await ver();await tap('#left');await ver()
  await tap('[data-split="0"]');assert(await ev(()=>split===0&&el('mark').hidden))
  await tap('[data-split="100"]');assert(await ev(()=>split===100&&el('mark').hidden))
  await tap('[data-split="50"]')
  await p.locator('#stage').scrollIntoViewIfNeeded()
  let b=await p.locator('#stage').boundingBox(),x=b.x+b.width*.72,y=b.y+b.height*.4
  if(mobile)await p.touchscreen.tap(x,y)
  else {await p.mouse.move(b.x+b.width*.50,y);await p.mouse.down();await p.mouse.move(x,y,{steps:5});await p.mouse.up()}
  assert(Math.abs(await ev(()=>split)-72)<2,await ev(()=>String(split)))
  await p.focus('#stage');await p.keyboard.press('ArrowLeft');assert(Math.abs(await ev(()=>split)-67)<2)
  await tap('#zoom');assert(await ev(()=>stage.classList.contains('enlarged')));await p.keyboard.press('Escape')
  await tap('#buildings');await ver()
  if(width===1410||width===375){
   await tap('[data-split="50"]');await snap('building')
   for(let k of ['model','light','eight']){
    await tap(k==='model'?'#buildings':k==='light'?'#lighting':'#eight')
    const N=await p.locator('nav button').count()
    for(let j=1;j<=N;j++){await tap('nav button:nth-child('+j+')');await ver();assert.equal(await ev(()=>i),j-1);assert.equal(await ev(()=>el('current').naturalWidth),k==='model'?864:1120)}
   }
   await tap('#shore');assert.equal(await ev(()=>el('kind').innerText),'20:50')
   await ev(()=>el('localShots').scrollIntoView());await p.waitForFunction(()=>Array.from(document.querySelectorAll('#localShots img')).every(im=>im.complete&&im.naturalWidth===616))
   await ev(()=>el('walker').scrollIntoView());await p.waitForFunction(()=>Array.from(document.querySelectorAll('#frames img')).every(im=>im.complete&&im.naturalWidth===616))
   await snap('full')
   await tap('#copy');await p.waitForFunction(()=>!!el('copyMsg').textContent)
   if(width===1410){
    const u=await ev(()=>el('go').href);assert(u.includes('w=1'))
    const demo=await browser.newPage({offline:true,viewport:{width:1120,height:700},reducedMotion:'reduce'})
    await demo.goto(u);await demo.waitForFunction(()=>activeLayer&&!transit&&!dirty&&canDraw(activeLayer))
    const state=await demo.evaluate(()=>[cam.x,cam.y,cam.zoom,Math.round(minutes),season,weather,useTilt])
    console.log('opened',state);assert.deepEqual(state,[1494,1012,1.4,1250,0,1,true]);await demo.close()
   }
  }
  console.log('checked',width,height,errors.length);await p.close()
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
