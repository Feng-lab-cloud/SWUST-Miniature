// 真实浏览器的鼠标、触屏和无 WebGL2 路径。所有输入都走离线版同一份脚本。
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),fs=require('node:fs')
const ui=require('./ui-nav.cjs')
const home=pathToFileURL('index.html').href
const near=(n,m,eps=.001)=>assert.ok(Math.abs(n-m)<eps,n+' vs '+m)
const delta=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const errors=[]
// 本测试只校验轨道操作本身，统一从旧平面视角码进入，避免依赖默认立体地形。
const PLANAR='#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0'
async function open(browser,width,height,touch=false,hash=PLANAR,fallback=false){
 const context=await browser.newContext({offline:true,viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?1.5:1,reducedMotion:'reduce'})
 const p=await context.newPage()
 if(fallback)await p.addInitScript(()=>{window.Worker=undefined})
 p.on('pageerror',e=>{if(errors.length<3)console.error(e.stack);errors.push(e.message)})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.setDefaultTimeout(45000)
 const ev=(f,v)=>p.evaluate(f,v)
 const settled=()=>p.waitForFunction(()=>!firstPaint&&activeLayer&&!busy&&!dirty&&!transit&&activeLayer.season===season&&
  (orbit.active?orbit.ready&&orbit.land?.season===season&&orbit.lastFrame>=orbit.hot:cam.overall||!cameraPlan(cam.x,cam.y,cam.zoom)||!activeLayer.mini))
 await p.goto(home+hash);await settled()
 const shot=name=>p.screenshot({path:'work/tests/orbit-'+name+'.png',scale:'css'})
 const state=()=>ev(()=>[orbit.active,short(orbit.yaw),short(orbit.pitch),short(cam.zoom),!!cam.overall])
 return {p,context,ev,shot,state,settled,click:s=>p.click('#'+s)}
}
async function desktop(browser){
 const {p,ev,click,settled,shot,state,context}=await open(browser,1360,816,false,'')
 const orig=await ev(()=>encodeView())
 // 无视角码启动即为立体地形加全校斜视，随后回到平面机位做轨道操作断言。
 assert.ok(await ev(()=>relief.on&&orbit.active&&cam.overall))
 assert.ok(/&o=1&r=317\.31&p=29&g=1$/.test(orig),orig)
 await ev(code=>receiveView(code,true),PLANAR);await settled()
 assert.ok(await ev(()=>!relief.on&&!orbit.active&&!cam.overall))
 const drag=async(x,y,dx,dy,button='right')=>{
  await p.mouse.move(x,y);await p.mouse.down({button});await p.mouse.move(x+dx,y+dy,{steps:7});await p.mouse.up({button});await settled()
 }
 await drag(676,412,168,-68)
 let s=await state()
 assert.equal(s[0],true);near(s[1],63.84,.05);near(s[2],50.95,.05)
 assert.ok(await ev(()=>$('buildingCard').hidden&&pointers.size===0&&!orbit.drag&&orbit.scene.picks.length>600))
 const result=await ev(()=>{
  let err=0,checks=0
  const save=[orbit.yaw,orbit.pitch],dims=[view.width,view.height]
  for(let y=0;y<360;y+=15)for(const t of [22,35.31,55,72,90]){
   orbit.yaw=y;orbit.pitch=t
   const p=orbitView()
   for(const [x,v,z] of [[1186,866.5,-6.6],[1614,994,31],[1200,870,0],[1750,1192,9],[638,483,16]]){
    const [a,b]=p.ground(...p.project(x,v,z),z);err=max(err,hypot(x-a,v-b));checks++
   }
  }
  ;[orbit.yaw,orbit.pitch]=save
  return {err,checks,dims,engine:orbit.software?'canvas':'WebGL2',error:orbit.gpu?.gl.getError()||0}
 })
 assert.ok(result.err<1e-7);assert.equal(result.error,0)
 console.log('camera',result)
 const before=await ev(()=>pointToWorld(621,348))
 await drag(621,348,-57,38,'left')
 assert.ok(delta(before,await ev(()=>pointToWorld(564,386)))<.01,'平移锚点')
 await p.mouse.move(564,386);await p.mouse.wheel(0,-210)
 await p.waitForFunction(()=>cam.zoom>1.33)
 await settled()
 assert.ok(delta(before,await ev(()=>pointToWorld(564,386)))<.01,'滚轮锚点')
 const frame1=await ev(()=>$('miniPlot').toDataURL().slice(-1320))
 await ui.setting(p,'#orbitRight');await settled();near((await state())[1],78.84)
 await ui.setting(p,'#orbitUp');await settled();near((await state())[2],57.95)
 await ui.closeSettings(p)
 assert.notEqual(frame1,await ev(()=>$('miniPlot').toDataURL().slice(-1320)),'小地图更新')
 await p.keyboard.press('[');await settled();near((await state())[1],63.84)
 await p.keyboard.press(',');await settled();near((await state())[2],52.95)
 const code=await ev(()=>encodeView())
 assert.ok(/&r=63\.84&p=52\.95$/.test(code))
 await ui.setting(p,'#about');await p.waitForFunction(()=>document.getElementById('uxSettings').hidden&&!document.getElementById('info').hidden)
 await ui.tap(p,'#pinMap')
 assert.equal(await ev(()=>savedPins[0]?.code),code)
 await p.keyboard.press('Escape');await p.keyboard.press('0');await settled()
 assert.equal((await state())[0],false)
 await ui.setting(p,'#about');await p.waitForFunction(()=>document.getElementById('uxSettings').hidden&&!document.getElementById('info').hidden)
 await ui.tap(p,'.sceneGo');await settled()
 assert.equal(await ev(()=>encodeView()),code)
 assert.equal(await ev(()=>['&r=1','&p=23','&r=NaN&p=33','&r=360&p=36','&r=3&p=90.01','&r=3&p=14','&r=1&r=2&p=42','&r=5&p=55&p=66'].filter(t=>decodeView('#1194,866,1.2'+t)).length),0)
 await ev(()=>jump(2,false));await settled()
 const pt=await ev(()=>mapPoint(1613,991.9,31.1).map((a,i)=>a*(i?view.clientHeight/view.height:view.clientWidth/view.width)))
 await p.mouse.click(...pt)
 assert.equal(await ev(()=>$('buildingCard').hidden?null:$('buildingName').textContent),'逸夫图书馆')
 await ui.tap(p,'#closeBuilding');await ui.setting(p,'#tags');await ui.closeSettings(p);await settled()
 assert.ok(await ev(()=>[...$('labels').children].some(el=>!el.hidden&&el.textContent.includes('图书馆'))))
 await shot('library')
 await ui.setting(p,'#tags');await ui.closeSettings(p)
 await ui.openSettings(p)
 const [download]=await Promise.all([p.waitForEvent('download'),ui.tap(p,'#snap')])
 const path='work/tests/orbit-snapshot.png';await download.saveAs(path)
 const buf=fs.readFileSync(path)
 assert.deepEqual([buf.readUInt32BE(16),buf.readUInt32BE(20)],result.dims)
 await ui.closeSettings(p);await ui.pick(p,'#overview');await settled()
 const fit=await ev(()=>{
  const out=[]
  for(const y of [0,27,90,155,205,270,313]){
   configureOrbit(y,48)
   for(const [x,v] of borderSamples){
    const [a,b]=mapPoint(x,v)
    if(a<-1||b<-1||a>view.width+1||b>view.height+1)out.push([y,a,b])
   }
  }
  return out.length
 })
 assert.equal(fit,0);await settled();await shot('whole')
 await ui.setting(p,'#seasons button:nth-child(4)');await ui.closeSettings(p);await settled()
 assert.ok(await ev(()=>season===3&&orbit.land.season===3&&overview.season===3))
 await ev(()=>{minutes=1205;changeWeather(2);home()});await settled();await shot('night')
 assert.equal(await ev(()=>orbit.gpu?.gl.getError()||0),0)
 await ev(()=>{changeWeather(0);minutes=924;configureOrbit(90,39)})
 await ui.nav(p,'walk');await p.selectOption('#spawn','15');await click('beginWalk')
 await settled()
 const prev=await ev(()=>[roam.x,roam.y,playerPixelSize(view.width/view.clientWidth)])
 await p.keyboard.down('w');await p.waitForFunction(()=>roam.x<1184.8);await p.keyboard.up('w')
 const next=await ev(()=>[roam.x,roam.y,roam.face,roam.follow])
 near(prev[1],next[1],.08);assert.deepEqual(next.slice(2),[2,true])
 await ui.setting(p,'#plus');await ui.closeSettings(p);await settled()
 assert.equal(await ev(()=>playerPixelSize(view.width/view.clientWidth)),prev[2])
 const dest=await ev(()=>mapPoint(1195,866.5,surfaceHeight(1195,866.5)).map((a,i)=>a*(i?view.clientHeight/view.height:view.clientWidth/view.width)))
 await p.mouse.click(...dest)
 await p.waitForFunction(()=>!roam.goal&&roam.x>=1194.2)
 await ev(()=>startTrail(...siteSpot(2),walkLabel(2)))
 await p.waitForFunction(()=>roam.route.length&&!roam.search)
 const goal=await ev(()=>roam.goal.slice())
 await drag(643,394,95,40)
 assert.deepEqual(await ev(()=>roam.goal),goal)
 assert.equal(await ev(()=>roam.follow),true)
 await shot('walk')
 await ev(()=>{stopTrail();leaveWalk(true);receiveView('#1194,866,1.235&t=17&s=0&w=0&d=1&l=0&o=0')});await settled()
 assert.equal((await state())[0],false)
 await ui.setting(p,'#orbitToggle');await ui.closeSettings(p);await settled();near((await state())[1],30)
 await ui.setting(p,'#orbitReset');await ui.closeSettings(p);await settled();assert.equal((await state())[0],false)
 await context.close()
 return code
}
async function fingers(browser){
 const {p,context,ev,state,settled,shot}=await open(browser,390,844,true)
 const cdp=await context.newCDPSession(p)
 const touch=(type,angle=0,r=56,dx=0,dy=0)=>{
  const a=angle*Math.PI/180
  const pair=[-1,1].map((sign,i)=>({id:i+1,x:195+dx+Math.cos(a)*sign*r,y:420+dy+Math.sin(a)*sign*r}))
  return cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'?[]:pair})
 }
 const start=await ev(()=>pointToWorld(195,420))
 await touch('Start')
 for(let i=1;i<=8;i++)await touch('Move',6*i,56+i*2,i,1.25*i)
 await touch('End')
 await settled()
 const a=await state()
 assert.equal(a[0],true);near(a[1],48,1.6);near(a[3],1.235*72/56,.04)
 const finish=await ev(()=>pointToWorld(203,430))
 assert.ok(delta(start,finish)<.82,'双指缩放和旋转共用中点 '+delta(start,finish))
 assert.deepEqual(await ev(()=>[pointers.size,orbit.twist,$('buildingCard').hidden,!!roam.pointer]),[0,null,true,false])
 await shot('finger')
 const getIssues=()=>ev(()=>{
  const issues=[]
  const list=[...document.querySelectorAll('button,input,header')].filter(el=>!el.hidden&&el.getBoundingClientRect().width)
  for(let b of list.filter(el=>el.closest('#orbitPad'))){
   const a=b.getBoundingClientRect()
   if(a.left<0||a.right>innerWidth||a.top<0||a.bottom>innerHeight)issues.push(b.id+' 越界')
   for(let q of list){
    if(q===b)continue
    const f=q.getBoundingClientRect()
    if(min(a.right,f.right)>max(a.left,f.left)+1&&min(a.bottom,f.bottom)>max(a.top,f.top)+1)issues.push([b.id,q.id||q.tagName])
   }
  }
  return issues
 })
 for(let walk of [false,true]){
  if(walk)await ev(()=>{createWalkMap();enterWalk([1186,866.5])})
  for(let [width,height] of [[320,568],[360,640],[375,667],[390,844],[430,932],[480,320],[568,320],[740,360],[768,1024],[820,530],[1024,758]]){
   await p.setViewportSize({width,height});await settled()
   const issues=await getIssues()
   assert.deepEqual(issues,[],JSON.stringify({walk,width,height,issues}))
   if(width===320||width===740)await shot((walk?'walk':'map')+width)
  }
 }
 await p.setViewportSize({width:390,height:844})
 await ui.setting(p,'#orbitReset');await ui.closeSettings(p);await settled()
 assert.equal((await state())[0],false)
 await ui.setting(p,'#orbitToggle');await ui.closeSettings(p);await settled()
 assert.equal((await state())[0],true)
 assert.equal(await ev(()=>roam.active),true)
 await context.close()
 console.log('touch screen',a,'drift',delta(start,finish))
}
async function direct(browser,code,simple){
 const {p,ev,state,click,settled,context,shot}=await open(browser,950,633,false,code,simple)
 const start=await ev(()=>[!!walkTrees,orbit.active,orbit.software,fallback,encodeView()])
 assert.equal(start[0],true);assert.equal(start[1],true)
 if(simple){assert.equal(start[2],true);assert.equal(start[3],true)}
 assert.equal(start[4],code)
 await ui.setting(p,'#orbitLeft');await ui.closeSettings(p);await settled()
 near((await state())[1],48.84,.1)
 await ui.setting(p,'#seasons button:nth-child(2)');await ui.closeSettings(p);await settled()
 assert.equal(await ev(()=>orbit.land.season),1)
 await shot(simple?'compat':'hash')
 await ui.setting(p,'#orbitReset');await ui.closeSettings(p);await settled()
 assert.ok(!await ev(()=>orbit.active))
 await context.close()
 console.log('direct load',start)
}
async function motion(browser){
 const {p,ev,settled,click,state,shot,context}=await open(browser,1228,738)
 await p.emulateMedia({reducedMotion:'no-preference'})
 await ui.setting(p,'#orbitToggle');await ui.closeSettings(p)
 const complete=()=>p.waitForFunction(()=>orbit.ready&&!orbit.ease&&orbit.settled&&!dirty&&!busy&&!transit)
 await complete()
 await ui.setting(p,'#orbitRight');await ui.setting(p,'#orbitRight');await ui.closeSettings(p)
 await complete();near((await state())[1],60)
 await p.keyboard.down('Shift');await p.mouse.move(530,330);await p.mouse.down()
 await p.mouse.move(680,444,{steps:9});await p.mouse.up();await p.keyboard.up('Shift')
 await complete()
 near((await state())[1],117);near((await state())[2],22)
 await ui.openSettings(p)
 const knob=await ui.geometry(p.locator('#orbitToggle'))
 assert.ok(knob.ok,'轨道旋钮中心被遮挡 '+JSON.stringify(knob))
 await p.mouse.move(knob.x,knob.y);await p.mouse.down();await p.mouse.move(knob.x-120,knob.y-56,{steps:5});await p.mouse.up()
 await complete()
 near((await state())[1],42.6,.1);near((await state())[2],34.88,.2)
 await ui.closeSettings(p)
 await p.mouse.move(556,399)
 await ev(()=>{configureOrbit(355,38);turnMap(15)})
 await complete();near((await state())[1],10)
 const stats=await ev(()=>{
  const count=sites.length,summary={count,tested:0,off:[],notFound:[],found:0}
  const before=[orbit.yaw,orbit.pitch,cam.x,cam.y,cam.zoom]
  const oldFocus=insetFocus
  for(let i=0;i<count;i++){
   let picked=0
   const [name,x,y,z,u,v]=sites[i]
   for(let yaw=0;yaw<360;yaw+=45){
    configureOrbit(yaw,35.31)
    jump(i,false);moveCamera(performance.now()+5000);viewport()
    const [a,b]=orbitSpot(i,u,v)
    const px=a*view.clientWidth/view.width,py=b*view.clientHeight/view.height
    summary.tested++
    if(px<15||px>view.clientWidth-15||py<20||py>view.clientHeight-15)summary.off.push([name,yaw])
    for(let j=0;j<=28;j+=3.5){
     if(pickSite(px,py+j)===i){picked++;break}
    }
   }
   summary.found+=picked;
   if(!picked)summary.notFound.push(name)
  }
  const [yaw,pitch,x,y,zoom]=before
  Object.assign(cam,{x,y,zoom})
  configureOrbit(yaw,pitch);insetFocus=oldFocus
  return summary
 })
 console.log('landmark angles',stats)
 assert.equal(stats.tested,8*stats.count);assert.equal(stats.found,stats.tested);assert.deepEqual(stats.off,[]);assert.deepEqual(stats.notFound,[])
 await settled()
 await ev(()=>{playTime(false);changeWeather(1);createWalkMap();enterWalk([1186,866.5]);centerWalker(true);configureOrbit(202,29)})
 await complete()
 await p.keyboard.down('d');await p.waitForFunction(()=>roam.prints.length>1);await p.keyboard.up('d')
 await p.keyboard.press('e');await p.waitForFunction(()=>roam.wave>0);await shot('rain')
 const fresh=await ev(()=>roam.prints.every(p=>Number.isFinite(p.ground)&&abs(p.y-floorY(p.x,p.ground))<.01))
 assert.ok(fresh)
 const glloss=await ev(()=>{const e=orbit.gpu?.gl.getExtension('WEBGL_lose_context');if(e){window.rescue=e;e.loseContext();return true}return false})
 if(glloss){
  await p.waitForFunction(()=>orbit.software&&!dirty)
  await ev(()=>{turnMap(25,0,true);window.rescue.restoreContext()})
  await p.waitForFunction(()=>!orbit.software&&!!orbit.gpu&&orbit.ready&&!dirty)
  near((await state())[1],227)
 }
 await context.close()
}
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  const code=await desktop(browser)
  console.log('desktop OK',code)
  await motion(browser)
  await fingers(browser)
  await direct(browser,code,false)
  const compat=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true,args:['--disable-webgl']})
  try{await direct(compat,code,true)}finally{await compat.close()}
 }finally{await browser.close()}
 assert.deepEqual(errors,[])
 console.log('Orbit map checks passed.')
})().catch(e=>{console.error(e);process.exitCode=1})
