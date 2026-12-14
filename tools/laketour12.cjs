// 逐帧操控离线成品。虚拟时间只决定各帧间隔，所有点击、摇杆、摄像机和寻路由页面处理。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),{spawn}=require('node:child_process'),{once}=require('node:events'),assert=require('node:assert/strict')
;(async()=>{
 const preview=process.argv.includes('preview'),fps=25,width=1280,height=720
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 let enc,complete,errors=[]
 try{
 fs.mkdirSync('work/laketour',{recursive:true});fs.mkdirSync('outputs',{recursive:true});
 const page=await browser.newPage({offline:true,viewport:{width,height},reducedMotion:'no-preference',locale:'zh-CN'})
 page.on('pageerror',e=>{if(!errors.length)console.log(e.stack.slice(0,250));errors.push(e.message)})
 page.setDefaultTimeout(22000)
 const ev=(f,arg)=>page.evaluate(f,arg)
 const t0=new Date('2026-04-11T08:00:00.000Z')
 await page.clock.install({time:t0});await page.clock.pauseAt(new Date(+t0+1100))
 await page.goto(pathToFileURL('index.html').href)
 let ready=false
 for(let i=0;i<100&&!ready;i++){
  await page.clock.runFor(40);await page.waitForTimeout(32)
  ready=await ev(()=>activeLayer&&!activeLayer.mini&&!!overview&&profileReady&&!busy)
 }
 assert(ready,'场景未就绪')
 await ev(()=>{
  const arrow=document.createElement('div'),ring=document.createElement('div')
  arrow.style.cssText='position:fixed;left:0;top:0;z-index:2147483600;pointer-events:none;width:25px;height:30px;filter:drop-shadow(1px 2px 0 #14262650)'
  arrow.innerHTML='<svg viewBox="0 0 25 30" width="25" height="30"><path d="M2 2L2 23L8 18L13 28L18 25L13 16L22 16Z" fill="#fff9e7" stroke="#153d34" stroke-width="2.3" stroke-linejoin="round"/></svg>'
  ring.style.cssText='position:fixed;left:0;top:0;z-index:2147483599;pointer-events:none;width:42px;height:42px;box-shadow:0 0 0 2px #1e3f36a0;border:3px solid #ffdb70;border-radius:50%;background:#ffe98d25'
  window.mark=([x,y,age,rx,ry,alpha,held])=>{
   let host=closet.open?closet:room.open?room:document.body
   if(arrow.parentElement!==host)host.append(ring,arrow)
   arrow.style.opacity=alpha;arrow.style.transform='translate('+(Math.round(x)-2)+'px,'+(Math.round(y)-2)+'px) scale('+(held?.88:1)+')'
   ring.style.opacity=held?.9:Math.max(0,1-age/11);ring.style.transform='translate('+((held?x:rx)-21)+'px,'+((held?y:ry)-21)+'px) scale('+(held?.8:.5+Math.min(1,age/10)*.85)+')'
  }
 })
 let frame=0,pos=[293,227],lastClick=-100,cx=0,cy=0,opacity=1,held=false
 const n=s=>Math.max(1,Math.round(s*fps)),shot=()=>page.screenshot({type:'jpeg',quality:96,scale:'css',caret:'hide'})
 async function tick(){
  await page.clock.runFor(1000/fps)
  // 在快进的分镜预演中，绘图线程可能比虚拟时钟慢。在同一模拟时刻等候当前地块。
  let low=await ev(v=>{mark(v);return roam.active&&roam.moving&&!transit&&!!activeLayer?.mini},[...pos,frame-lastClick,cx,cy,opacity,held])
  for(let i=0;low&&i<100;i++){
   await page.waitForTimeout(23)
   low=await ev(()=>{if(dirty)paint(performance.now());return !!activeLayer?.mini})
  }
  assert(!low,'近景尚未就绪')
  if(!preview){
   let b=await shot()
   if(!enc.stdin.write(b))await once(enc.stdin,'drain')
  }
  frame++
 }
 async function hold(s){for(let i=0;i<n(s);i++)await tick()}
 async function locate(x){
  if(Array.isArray(x))return x
  let a=await page.locator(x).boundingBox()
  if(!a)throw Error('找不到 '+x)
  return [a.x+a.width*.5,a.y+a.height*.5]
 }
 async function fly(target,s=.4){
  const [a,b]=pos,[x,y]=await locate(target)
  for(let i=1;i<=n(s);i++){
   let f=i/n(s),u=f*f*(3-2*f)
   pos=[a+(x-a)*u,b+(y-b)*u];await page.mouse.move(...pos);await tick()
  }
 }
 function ring(){lastClick=frame;[cx,cy]=pos}
 async function tap(q,s=.4,t=.22){
  await fly(q,s);await page.mouse.click(...pos);ring();await hold(t)
 }
 async function still(name){
  if(preview)await page.screenshot({path:'work/laketour/spot-'+name+'.png',scale:'css',caret:'hide'})
  let state=await ev(()=>[myLook.nick,roam.active,Math.round(roam.x),Math.round(roam.y),roam.pct,!!roam.goal,!!activeLayer?.mini,roam.responses,$('clock').textContent])
  console.log(name,frame,(frame/fps).toFixed(2),JSON.stringify(state))
 }

 const silent='work/laketour/screen.mp4',scored='work/laketour/tour.mp4'
 if(!preview){
  const args=['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-filter_threads','2','-vf','scale=iw:ih:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-threads','3','-preset','fast','-crf','19','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-pix_fmt','yuv420p','-movflags','+faststart',silent]
  enc=spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit'],windowsHide:true})
  complete=once(enc,'close')
 }
 async function typeText(s){
  for(let ch of s){await page.keyboard.insertText(ch);await hold(.17)}
 }
 async function fadeCursor(n,to){
  let old=opacity
  for(let i=1;i<=n;i++){opacity=old+(to-old)*i/n;await tick()}
 }
 // 不把机器绘图速度或磁盘写入时间计进演示片。在镜头停稳处等待细节图。
 async function settle(){
  for(let i=0;i<160;i++){
   if(await ev(()=>activeLayer&&!activeLayer.mini&&!transit&&canDraw(activeLayer)&&!dirty))return
   await page.waitForTimeout(24);await page.clock.runFor(16)
  }
  throw Error('画面未就绪')
 }
 opacity=0
 await ev(()=>$('overview').click());await page.clock.runFor(1600)
 await hold(1.15);await still('mainland')
 await fadeCursor(5,1);await tap('#brand',.39,.16);await tap('#exploreModels',.43,.92)
 assert(await ev(()=>room.open&&roomView.k===0))
 await still('front');await tap('#studioHours [data-hour="5"]',.33,.49)
 assert(await ev(()=>roomView.h===5))
 await still('moon');await tap('#roomSide',.49,.72);await still('side')
 await tap('#roomAbove',.24,.45);await tap('#roomLocate',.64,.78);await settle();await still('locate')
 await tap('#quickFind',.62,.38)
 await fly('#placeQuery',.55);await page.mouse.click(...pos);ring();await hold(.18)
 await typeText('二食堂');await hold(.6)
 assert(await ev(()=>$('places').querySelector('button:not([hidden])').textContent.includes('龙山苑')&&!$('startFound').hidden))
 await fly('#startFound',.6);await hold(.62);await still('find')
 await page.mouse.click(...pos);ring();await hold(.56)
 assert(await ev(()=>closet.open&&$('spawn').value==='26'))
 await tap('#nick',.52,.14);await page.keyboard.press('Control+a')
 await typeText('小青');await tap('[data-kind=hair][data-value="2"]',.53,.27)
 await tap('[data-kind=hairDye][data-value="1"]',.29,.24)
 await tap('[data-kind=shirt][data-value="1"]',.5,.32)
 await tap('[data-kind=addon][data-value="1"]',.32,.26)
 await tap('#tryWave',.4,.66);await still('closet')
 await fly('#beginWalk',.6);await hold(.35)
 await page.mouse.click(...pos);ring();await hold(1.22);await settle()
 await still('start');assert(await ev(()=>myLook.nick==='小青'&&roam.active&&roam.nearest===26))
 const initial=await ev(()=>playerPixelSize(view.width/view.clientWidth))
 await tap('#minus',.62,.46);await tap('#minus',.18,.6);await settle();await still('zoom')
 assert.equal(await ev(()=>playerPixelSize(view.width/view.clientWidth)),initial)
 await tap('#plus',.3,.46);await settle()
 await tap('#goRun',.68,.4)
 await tap('#chooseGoal',.8,.46)
 await tap('#modeWalk',.53,.33)
 await tap('#placeQuery',.49,.3);await typeText('西区图书馆')
 await hold(.42);await fly('#places button:visible',.58);await hold(.64);await still('menu')
 await page.mouse.click(...pos);ring();await hold(.48)
 assert(await ev(()=>roam.run&&roam.goalTitle==='西区图书馆'))
 await fly([412,351],.49);await fadeCursor(7,0);await still('route')
 for(let i=0;i<fps*14;i++){
  if(!(await ev(()=>!!roam.goal)))break
  await tick()
 }
 assert(await ev(()=>!roam.goal&&roam.nearest===11&&hypot(roam.x-siteSpot(11)[0],roam.y-siteSpot(11)[1])<1))
 await hold(1.19);await settle();await still('library')
 await fadeCursor(6,1);await tap('#clockBtn',.62,.42)
 await tap('#momentList button:nth-child(5)',.56,.76);await still('blue')
 await tap('#sayHello',.65,.38);await fly([985,515],.34);await fadeCursor(6,0)
 await page.keyboard.press('h');await hold(1.4);await still('end')
 assert.equal(errors.length,0)
 if(enc){
  enc.stdin.end();const [result]=await complete;assert.equal(result,0);enc=null
  const t=frame/fps
  if(fs.existsSync('work/score.wav')){
   const p=spawn('ffmpeg',['-v','error','-y','-i',silent,'-stream_loop','-1','-i','work/score.wav','-map','0:v:0','-map','1:a:0','-c:v','copy','-af','atrim=0:'+t+',afade=t=in:st=0:d=0.48,afade=t=out:st='+(t-1.65).toFixed(2)+':d=1.65,volume=0.74','-c:a','aac','-b:a','160k','-movflags','+faststart',scored],{stdio:'inherit',windowsHide:true})
   const [exit]=await once(p,'close');assert.equal(exit,0)
  }else fs.copyFileSync(silent,scored)
  fs.copyFileSync(scored,'outputs/西科校园-漫游演示.mp4')
 }
 console.log('OK',frame,'frames',frame/fps,'seconds')
 }finally{if(enc&&!enc.stdin.writableEnded)enc.stdin.end();await browser.close()}
})()


