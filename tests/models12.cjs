// 真实弹窗、鼠标和双指交互；检查建筑投影、视角、地图和角色存档彼此独立。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),fs=require('node:fs')
;(async()=>{
 fs.mkdirSync('work/tests',{recursive:true})
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  const errors=[]
  for(const [width,height] of [[1370,865],[390,844],[320,568],[740,360]]){
   const phone=width<800
   const p=await browser.newPage({offline:true,locale:'zh-CN',viewport:{width,height},hasTouch:phone,isMobile:phone,reducedMotion:'reduce'})
   p.setDefaultTimeout(32000)
   p.on('pageerror',e=>{console.log(e.stack.slice(0,330));errors.push(e.message)})
   p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
   const ev=(f,x)=>p.evaluate(f,x),tap=sel=>phone?p.tap(sel):p.click(sel),snap=key=>p.screenshot({path:'work/tests/models-'+width+'-'+key+'.png'})
   const ready=()=>p.waitForFunction(()=>activeLayer&&overview&&!activeLayer.mini&&!firstPaint&&!busy&&!dirty&&!transit&&!seekingLight)
   const waitRoom=()=>p.waitForFunction(()=>room.open&&!roomFrame)
   const state=()=>ev(()=>[cam.x,cam.y,cam.zoom,season,weather,minutes,roam.active,myLook.nick])
   await p.goto(pathToFileURL('index.html').href+'#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0');await ready()
   const before=await state()
   await tap('#brand');await tap('#exploreModels');await waitRoom();await snap('front')
   const rv=await ev(async()=>{
    let results=[],bad=[]
    const probe=document.createElement('canvas');probe.width=124;probe.height=78;const ctx=probe.getContext('2d',{willReadFrequently:true})
    const sync=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    for(let k=0;k<studies.length;k++){
     $('roomSelect').value=String(k);$('roomSelect').dispatchEvent(new Event('change'))
     let checks=new Set();
     for(let j=0;j<3;j++){
      $(angleNames[j]).click();await sync()
      if($(angleNames[j]).getAttribute('aria-pressed')!=='true'||roomView.k!==k||roomFrame)bad.push([k,j,'state'])
      if(!$('roomNote').textContent.trim()||$('roomSelect').selectedOptions[0].textContent!==sites[studies[k][0]][0])bad.push([k,j,'name'])
      const rect=room.getBoundingClientRect()
      if(rect.left<0||rect.top<0||rect.right>innerWidth||rect.bottom>innerHeight||room.scrollWidth>room.clientWidth+1||room.scrollHeight>room.clientHeight+1)bad.push([k,j,'room'])
      for(const el of room.querySelectorAll('button,select,canvas')){
       if(el.hidden||el.id==='stepActor')continue;
       const r=el.getBoundingClientRect(),u=r.x+r.width*.5,v=r.y+r.height*.5
       if(r.left<rect.left||r.top<rect.top||r.right>rect.right||r.bottom>rect.bottom||r.height<17||r.width<20||!el.contains(document.elementFromPoint(u,v)))bad.push([k,j,'element',el.id])
      }
      ctx.drawImage(roomCanvas,0,0,124,78)
      let data=ctx.getImageData(0,0,124,78).data,checksum=23,dark=0
      for(let a=0;a<data.length;a+=4){
       checksum=(Math.imul(checksum,37)+data[a]+data[a+1]*11+data[a+2])>>>0
       if(data[a]+data[a+1]+data[a+2]<442)dark++
      }
      if(dark<52)bad.push([k,j,'empty',dark])
      checks.add(checksum)
     }
     results.push(checks.size)
    }
    roomPreset(0);selectStudy(0);await sync()
    return {results,bad}
   })
   console.log(width,height,'angles',rv.results.join(','),'problems',JSON.stringify(rv.bad.slice(0,9)))
   assert.equal(rv.results.length,await ev(()=>studies.length));assert(rv.results.every(count=>count===3));assert.deepEqual(rv.bad,[])
   const box=await p.locator('#roomCanvas').boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2
   if(phone){
    const cdp=await p.context().newCDPSession(p)
    const send=(type,gap)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:gap?[-1,1].map((v,i)=>({x:x+v*gap,y,id:i+1})):[]})
    await send('touchStart',29);await send('touchMove',54);await send('touchMove',75);await send('touchEnd',0);await waitRoom()
    assert(await ev(()=>roomView.zoom>1.82&&roomPointers.size===0))
   }else{
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-100,y-66,{steps:4});await p.mouse.up();await waitRoom()
    assert(await ev(()=>roomView.angle>.08&&roomView.slope>.13))
    await p.mouse.wheel(0,-299)
    await p.waitForFunction(()=>roomView.zoom>1.1)
    await p.mouse.down();await p.mouse.move(x+37,y+42,{steps:6});await p.mouse.up()
    assert(await ev(()=>roomView.dx>1&&roomView.dy>1))
   }
   await tap('#roomFit');await p.waitForFunction(()=>roomView.zoom===1&&!roomFrame);assert.deepEqual(await ev(()=>[roomView.zoom,roomView.dx,roomView.dy]),[1,0,0])
   await tap('#roomPrev');await p.waitForFunction(()=>roomView.k===studies.length-1&&!roomFrame)
   assert.equal(await p.locator('#roomSelect').inputValue(),await ev(()=>String(studies.length-1)))
   await tap('#roomNext');await p.waitForFunction(()=>roomView.k===0&&!roomFrame);await tap('#roomClose');await p.waitForFunction(()=>!room.open)
   assert(await ev(()=>!room.open&&panel==='tour'))
   await tap('#tour [data-close]');await ready();assert.deepEqual(await state(),before)
   await tap('#brand');await tap('#exploreModels');await waitRoom()
   await p.selectOption('#roomSelect','9');await tap('#roomLocate');await p.waitForFunction(()=>!room.open);await ready()
   assert(await ev(()=>!room.open&&hypot(cam.x-sites[11][1],cam.y-sites[11][2])<5))
   const point=await ev(()=>{
    const x=sites[11][4],y=sites[11][5]
    for(let n=0;n<60;n++){
     const a=x+(n%5)*2,b=y+floor(n/5)*1.8
     if(buildingAt(a,b)===11)return [(a-worldLeft)*innerWidth/worldWidth,(b-worldTop)*innerHeight/worldHeight]
    }
    return null
   })
   assert(point,'West library not found')
   if(phone)await p.touchscreen.tap(...point);else await p.mouse.click(...point)
   await p.locator('#showFront').waitFor()
   await snap('card')
   const card=await ev(()=>[...$('buildingActions').querySelectorAll('button')].map(el=>{
    const r=el.getBoundingClientRect()
    return r.right<=innerWidth&&r.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth+1&&el.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5))
   }))
   assert(card.every(Boolean),'action row '+JSON.stringify(card)+' '+width)
   await tap('#showFront');await waitRoom()
   assert.equal(await p.locator('#roomSelect').inputValue(),'9')
   await p.focus('#roomCanvas');await p.keyboard.press('ArrowUp');await p.keyboard.press('ArrowRight')
   assert(await ev(()=>roomView.slope>.1&&roomView.angle>0))
   await p.keyboard.press('Home');await waitRoom()
   assert(await ev(()=>roomView.slope===roomAngles[0][1]&&roomView.angle===0))
   await p.keyboard.press('Escape');await ready()
   assert(await ev(()=>!room.open&&!panel&&!closet.open&&abs(cam.x-sites[11][1])<4))
   await tap('#brand');await tap('#exploreModels');await waitRoom()
   await p.selectOption('#roomSelect','7');await tap('#roomSide');await p.waitForFunction(()=>!roomFrame&&roomView.angle===roomAngles[1][0])
   await snap('gym');await tap('#roomWalk')
   await p.locator('#spawn').waitFor()
   assert.equal(await p.locator('#spawn').inputValue(),'3')
   if(width>350&&height>510){
    await tap('#beginWalk');await p.waitForFunction(()=>roam.active);await ready()
    assert(await ev(()=>roam.active&&roam.nearest===3&&canStep(roam.x,roam.y)&&!room.open))
   }
   await p.close();assert.deepEqual(errors,[])
  }
  console.log('Building views passed')
 }finally{await browser.close()}
})()

