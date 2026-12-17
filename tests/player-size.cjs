const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const ui=require('./ui-nav.cjs')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  for(let mobile of [false,true]){
   let context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1330,height:820},deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
   const p=await context.newPage(),ev=(f,a)=>p.evaluate(f,a),click=s=>ui.tap(p,s)
   p.setDefaultTimeout(16500)
   let errors=[];p.on('pageerror',e=>errors.push(e.message))
   await p.addInitScript(()=>{
    const draw=CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
     if(this.canvas.id==='view'&&img.width===32&&img.height===36&&args[0]===-16){
      const a=this.getTransform(),r=this.canvas.width/this.canvas.clientWidth
      let rows=img.getContext('2d').getImageData(0,0,32,36).data,y0=36,y1=0
      for(let k=3;k<rows.length;k+=4)if(rows[k]){let y=Math.floor(k/128);y0=Math.min(y0,y);y1=Math.max(y1,y)}
      window.actualHeight=(y1+1-y0)*Math.hypot(a.c,a.d)/r
      window.actualWidth=32*Math.hypot(a.a,a.b)/r
     }
     return draw.apply(this,[img,...args])
    }
   })
   await p.goto(pathToFileURL(process.argv[2]||'index.html').href+'#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0')
   const ready=()=>p.waitForFunction(()=>activeLayer&&!transit&&!dirty&&canDraw(activeLayer)&&!activeLayer.mini)
   await ready()
   await ui.nav(p,'walk')
   assert.equal(await p.getAttribute('#sizeScreen','aria-pressed'),'true')
   await p.selectOption('#spawn','15');await click('#beginWalk');await ready()
   const capture=()=>ev(()=>[actualHeight,scale*pedestrianHeight*view.clientWidth/view.width,actualWidth,cam.zoom,myLook.lockPx])
   const initial=await capture()
   assert(initial[4]>0&&Math.abs(initial[0]-initial[1])<.02,JSON.stringify(initial))
   await ui.pick(p,'#minus');await ready();const original=await capture();assert(Math.abs(original[0]-initial[0])<.02&&Math.abs(original[1]-initial[1])>2)
   await ui.pick(p,'#plus');await ready();await click('#styleWalker');await click('#sizeWorld');await click('#beginWalk');await ready()
   console.log('default height, NPC and zoomed height',initial[0],initial[1],original[0])
   let values=[]
   for(let f of [1,.65,1.25,1.64,1.31,.58]){
    await ev(f=>pinch(f),f);await ready();let v=await capture();values.push(v)
    assert(Math.abs(v[0]-v[1])<.03,JSON.stringify(v))
   }
   await click('#styleWalker');await click('#sizeScreen');await click('#beginWalk');await ready()
   let baseline=await capture()
   assert(baseline[4]>0&&Math.abs(baseline[0]-values.at(-1)[0])<.04)
   let locked=[]
   for(let id of ['#plus','#plus','#minus','#minus','#minus']){
    await ui.pick(p,id);await ready();let v=await capture();locked.push(v)
    assert(Math.abs(v[0]-baseline[0])<.02&&Math.abs(v[2]-baseline[2])<.02)
   }
   if(mobile){
    let dev=await context.newCDPSession(p)
    const touch=(type,pts)=>dev.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:pts.map(([x,y],i)=>({x,y,id:i+1}))})
    await touch('Start',[[150,399],[240,399]])
    for(let i=1;i<8;i++)await touch('Move',[[150-7*i,399],[240+7*i,399]])
    await touch('End',[])
   }else {await p.mouse.move(688,373);await p.mouse.wheel(0,-250)}
   await ready()
   let zm=await capture()
   assert(Math.abs(zm[0]-baseline[0])<.02&&Math.abs(zm[3]-locked.at(-1)[3])>.12)
   await ui.pick(p,'#home');await ready();await ui.pick(p,'#overview');await p.waitForFunction(()=>cam.overall&&!transit&&activeLayer?.mini)
   assert(Math.abs((await capture())[0]-baseline[0])<.02)
   await ui.pick(p,'#home');await ready();await click('#quitWalk');await ready()
   await p.reload();await ready();await ui.nav(p,'walk')
   assert.equal(await p.getAttribute('#sizeScreen','aria-pressed'),'true')
   await click('#sizeWorld');await click('#beginWalk');await ready();assert.equal((await capture())[4],0)
   await p.reload();await ready();await ui.nav(p,'walk');assert.equal(await p.getAttribute('#sizeWorld','aria-pressed'),'true');await click('#cancelLook')
   console.log(mobile?'touch':'wheel','heights',values.map(v=>v[0].toFixed(1)).join(' '),'locked',locked.map(v=>v[0].toFixed(1)).join(' '),'gesture',zm[0].toFixed(1),'errors',errors.length)
   // 在东八舞池放一名同排路人，用模型顶点投影量身高，涵盖贴近墙面自动收短的镜头。
   await ev(lock=>{
    createWalkMap();myLook.lockPx=lock;enterWalk(siteSpot(15));centerWalker(true);enterFree(1,true)
   },initial[4])
   await p.waitForFunction(()=>orbit.ready&&freeCam.mode===1&&!busy&&!dirty,null,{timeout:65000})
   const stats=await ev(()=>{
    const px=view.width/view.clientWidth,ratios=[]
    const person={color:walkColors[0],hair:'#373138',phase:.5,start:0,speed:1}
    for(const tilt of [0,19,34])for(const range of [13,25,50,78]){
     freeCam.tilt=tilt;freeCam.range=range
     configureOrbit(32,34);viewport()
     const p=orbit.pose,m=orbitActors(p,lighting())
     const x=roam.x+3.3*p.a,y=roam.y-3.3*p.b*AXIS_Y
     m.walk(x,y,person,0,1,0)
     let high=-Infinity,low=Infinity
     for(let i=0;i<m.data.length;i+=orbitStride){
      if(m.data[i+11]!==27)continue
      const v=p.project(m.data[i],m.data[i+1],m.data[i+2])[1]
      high=max(high,v);low=min(low,v)
     }
     if(abs(playerPixelSize(px)*30/px-myLook.lockPx)>.01)throw Error('第三人称身高锁定失效')
     ratios.push((high-low)/(px*myLook.lockPx))
    }
    return {min:min(...ratios),max:max(...ratios),count:ratios.length}
   })
   console.log('Third person projected height ratio',stats)
   assert.ok(stats.count===12&&stats.min>.88&&stats.max<1.12)
   assert.equal(errors.length,0)
   await context.close()
  }
 }finally{await browser.close()}
})()
