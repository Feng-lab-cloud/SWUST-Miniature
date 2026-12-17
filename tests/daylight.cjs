const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const ui=require('./ui-nav.cjs')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
 let fail=[]
 for(let [width,height,mobile,compat] of [[1330,824,false,false],[375,765,true,false],[944,682,false,true]]){
  const p=await browser.newPage({viewport:{width,height},isMobile:mobile,deviceScaleFactor:mobile?1.6:1,hasTouch:mobile,offline:true,reducedMotion:'reduce'})
  if(compat)await p.addInitScript(()=>{window.OffscreenCanvas=undefined})
  p.on('pageerror',e=>{if(!fail.length)console.log(e.stack.slice(0,350));fail.push(e.message)})
  p.setDefaultTimeout(36000)
  const ev=(fn,args)=>p.evaluate(fn,args),click=async s=>mobile?p.tap(s):p.click(s),ready=()=>p.waitForFunction(()=>activeLayer&&activeLayer.season===season&&!dirty&&!transit&&(cam.overall?activeLayer.mini:canDraw(activeLayer)&&!activeLayer.mini))
  await p.goto(pathToFileURL('index.html').href+'#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0');await ready()
  await ev(()=>{ambient=false;simTime=4.2;dirty=true});await ready()
  const metrics=await ev(()=>{
   let z=[]
   for(let s=0;s<4;s++){
    let t=phaseMinutes(s),a=t.map(m=>sunState(m,s,0)),v=a.map(k=>Math.hypot(k.dx,k.dy))
    z.push([a[0].dx<0&&a[3].dx>0,a[3].dy>0&&a[0].dy<0,v[0]>v[1]&&v[3]>v[1],a[4].n>.7&&a[5].n===1,a[5].sun===0,sunState(t[3],s,1).sun<a[3].sun*.15])
   }
   return z
  })
  assert(metrics.flat().every(Boolean),JSON.stringify(metrics))
  await ui.openSettings(p);await ui.tap(p,'#clockBtn');assert.equal(await p.locator('#momentList button').count(),6)
  await p.screenshot({path:'work/tests/lighting-picker-'+width+'.png',scale:'css'})
  assert(!await ev(()=>$('lightPicker').scrollWidth>$('lightPicker').clientWidth+1))
  let points=await ev(()=>phaseMinutes())
  let light=[],centers=[],directions=[]
  for(let i of [0,1,2,3,4,5]){
   if(i)await ui.tap(p,'#clockBtn')
   await ui.tap(p,'#momentList button:nth-child('+(i+1)+')')
   await ready();assert.equal(await ev(()=>floor(minutes)),points[i])
   let [value,camera,angle]=await ev(()=>{
    const img=screenCtx.getImageData(0,0,view.width,view.height).data;let sum=0,n=0;
    for(let j=0;j<img.length;j+=532){sum+=.25*img[j]+.66*img[j+1]+.09*img[j+2];n++}
    const L=lighting();return [Math.round(sum/n),[cam.x,cam.y,cam.zoom],+L.dx.toFixed(2)]
   })
   light.push(value);centers.push(camera);directions.push(angle)
  }
  assert(centers.every(a=>a.join()==centers[0].join()))
  assert(light[1]>light[5]+46,light.join(' '))
  console.log('lighting',width,compat,light.join('/'),directions.join('/'))
  await ui.tap(p,'#seasons button:nth-child(2)');await ready();assert(await ev(()=>minutes===phaseMinutes()[5]))
  await ui.tap(p,'#clockBtn');await p.keyboard.press('Escape');assert(await ev(()=>!panel))
  await ui.nav(p,'walk');await p.selectOption('#spawn','19');await click('#beginWalk');await ready()
  const snapshot=()=>ev(()=>[roam.x,roam.y,myLook.lockPx,playerPixelSize(view.width/view.clientWidth)])
  let values=await snapshot()
  await ui.openSettings(p)
  for(let i of [3,4,0]){
   await ui.tap(p,'#clockBtn');await ui.tap(p,'#momentList button:nth-child('+(i+1)+')');await ready()
   assert.deepEqual(await snapshot(),values)
  }
  await ev(()=>{changeWeather(1);dirty=true});await ready()
  assert(await ev(()=>frameLight.sun<=.095))
  await ui.tap(p,'#play');await p.waitForTimeout(610);await ui.tap(p,'#play')
  assert(await ev(()=>minutes>phaseMinutes()[0]))
  if(!compat){
   const timing=await ev(async()=>{
    const n=[],t=[];ambient=true;dirty=true;
    for(let i=0;i<12;i++){
     let start=performance.now();paint(start);n.push(performance.now()-start);minutes+=8;
     start=performance.now();paint(start);t.push(performance.now()-start);await new Promise(r=>requestAnimationFrame(r))
    }
    let mid=a=>round(a.sort((a,b)=>a-b)[6]);return [mid(n),mid(t),sunBuildMs]
   });console.log('render median ms',width,JSON.stringify(timing))
  }
  await p.close()
 }
 assert.equal(fail.length,0);console.log('Lighting and time controls passed.')
 }finally{await browser.close()}
})()
