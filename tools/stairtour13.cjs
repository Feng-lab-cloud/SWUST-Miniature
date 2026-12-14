// 逐帧操控离线成品。虚拟时间只决定各帧间隔，所有点击、摇杆、摄像机和寻路由页面处理。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),{spawn}=require('node:child_process'),{once}=require('node:events'),assert=require('node:assert/strict')
;(async()=>{
 const preview=process.argv.includes('preview'),fps=25,width=1280,height=720
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 let enc,complete,errors=[]
 try{
 fs.mkdirSync('work/stairtour',{recursive:true});fs.mkdirSync('outputs',{recursive:true});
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
  if(preview)await page.screenshot({path:'work/stairtour/spot-'+name+'.png',scale:'css',caret:'hide'})
  let state=await ev(()=>[myLook.nick,roam.active,Math.round(roam.x),Math.round(roam.y),roam.pct,!!roam.goal,!!activeLayer?.mini,roam.responses,$('clock').textContent])
  console.log(name,frame,(frame/fps).toFixed(2),JSON.stringify(state))
 }

 const silent='work/stairtour/screen.mp4',scored='work/stairtour/tour.mp4'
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
 // 用拖动旋转台阶，实际步行和试演走不同的控制路径。
 async function spin(angle,slope,seconds=1.95){
  const r=await page.locator('#roomCanvas').boundingBox()
  const [a,b]=await ev(()=>[roomView.angle,roomView.slope])
  const dx=(angle-a)/1.65*r.width,dy=(b-slope)/1.32*r.height
  const mx=r.x+r.width*.5,my=r.y+r.height*.5
  await fly([mx-dx/2,my-dy/2],.55);await page.mouse.down();held=true;ring()
  await fly([mx+dx/2,my+dy/2],seconds)
  await page.mouse.up();held=false;lastClick=-100
 }
 async function completeSteps(){
  for(let i=0;i<fps*11&&(await ev(()=>stagePlayer.playing));i++)await tick()
  assert.equal(await ev(()=>stagePlayer.place),1)
  await hold(.42)
 }
 opacity=0
 await hold(.81);await still('lake')
 await fadeCursor(6,1);await tap('#brand',.43,.26);await tap('#viewSteps',.40,.77)
 assert(await ev(()=>room.open&&roomView.k===10))
 await tap('#stepPlay',.58,.18);await fadeCursor(6,0);await hold(2.07);await still('front')
 await fadeCursor(6,1);await spin(.635,.324,2.46);await fadeCursor(6,0);await still('side')
 await fadeCursor(4,1);await tap('#studioHours [data-hour="5"]',.4,.36);await fadeCursor(4,0)
 assert(await ev(()=>roomView.h===5))
 await completeSteps();await still('top')
 await fadeCursor(6,1);await tap('#roomFront',.44,.42);await tap('#roomNext',.48,.66)
 assert(await ev(()=>roomView.k===11))
 await tap('#stepPlay',.6,.1);await tap('#studioHours [data-hour="1"]',.35,.15)
 await fadeCursor(6,0);await hold(1.21);await still('watersteps')
 await fadeCursor(6,1);await spin(.44,.40,2.38);await fadeCursor(5,0);await still('cascade');await completeSteps()
 await fadeCursor(6,1);await tap('#roomNext',.45,.64)
 assert(await ev(()=>roomView.k===12))
 await tap('#stepPlay',.5,.14);await tap('#studioHours [data-hour="4"]',.31,.15)
 await fadeCursor(6,0);await hold(.78);await still('circle')
 await fadeCursor(6,1);await spin(.07,.104,1.67);await fadeCursor(6,0);await completeSteps();await still('dance')
 await fadeCursor(6,1);await tap('#roomNext',.37,.37);await tap('#studioHours [data-hour="3"]',.3,.22)
 await spin(.61,.314,1.76);await hold(.43)
 await still('six');await tap('#roomNext',.4,1.07);await still('seven')
 await fly('#roomSelect',.29);await hold(.29);await page.selectOption('#roomSelect','10');await hold(.73)
 assert(await ev(()=>roomView.k===10))
 await tap('#roomWalk',.53,.44)
 assert(await ev(()=>closet.open&&$('spawn').value===String(stairStart)))
 await tap('[data-kind=shirt][data-value="1"]',.6,.33)
 await tap('#tryWave',.46,.7);await still('closet')
 await tap('#beginWalk',.57,1.25);await settle();await still('foot')
 assert(await ev(()=>roam.active&&roam.nearest===stairStart))
 const target=await ev(()=>{
  let [x,y]=hillP(-.52,8.18),a=(x-worldLeft)/worldWidth*innerWidth,b=(floorY(x,y)-worldTop)/worldHeight*innerHeight
  return [a,b,document.elementFromPoint(a,b)?.id,roam.x,roam.y,cam.zoom]
 })
 console.log('walk target',target)
 await tap(target.slice(0,2),.84,.22);await fadeCursor(7,0)
 assert(await ev(()=>!!roam.goal))
 let highest=0,lowest=100,avg=0
 for(let i=0;i<fps*14;i++){
  const [walking,z]=await ev(()=>[!!roam.goal,surfaceHeight(roam.x,roam.y)])
  highest=Math.max(highest,z);lowest=Math.min(lowest,z)
  if(!avg&&z>8){await still('ascent');avg=1}
  if(!walking)break
  await tick()
 }
 console.log('Stair elevation',lowest,highest)
 assert(highest>=18&&lowest<1.5)
 assert(await ev(()=>!roam.goal))
 await hold(.44);await settle();await still('arrived')
 await fadeCursor(6,1);await tap('#clockBtn',.57,.32);await tap('#momentList button:nth-child(5)',.49,.68)
 await tap('#sayHello',.59,.26);await fly([863,430],.28);await fadeCursor(6,0)
 await page.keyboard.press('h');await hold(.28);await still('end')
 // 用本地人物和操作提示收尾。
 await ev(()=>{
  let poster=makeCanvas(410,550),g=poster.getContext('2d')
  poster.id='invite';poster.style.cssText='display:block;position:fixed;right:62px;top:85px;width:410px;height:550px;opacity:0;z-index:2000;pointer-events:none;filter:drop-shadow(0 12px 28px rgba(5,22,18,.31))'
  g.fillStyle='#fff9e8';g.beginPath();g.roundRect(0,0,410,550,23);g.fill()
  g.textAlign='center';g.fillStyle='#153f36';g.font='700 42px "Microsoft YaHei"';g.fillText('来西科逛逛',205,69)
  g.font='500 19px "Microsoft YaHei"';g.fillStyle='#527466';g.fillText('西南科技大学 · 青义校区',205,106)
  g.fillStyle='#e3ebd2';g.beginPath();g.roundRect(33,137,344,212,18);g.fill()
  g.imageSmoothingEnabled=false;g.drawImage(avatarTile(myLook,0,0,false,false,1),125,149,160,180)
  g.fillStyle='#153f36';g.font='700 26px "Microsoft YaHei"';g.fillText('按 B 收藏校园视角',205,406)
  g.font='500 20px "Microsoft YaHei"';g.fillStyle='#517365';g.fillText('按 P 设置小人',205,465);g.fillText('摇杆或 WASD 移动',205,501)
  document.body.appendChild(poster)
 })
 for(let i=1;i<=11;i++){
  await ev(u=>{$('invite').style.opacity=u;$('invite').style.transform='translateX('+(1-u)*48+'px)'},1-(1-i/11)**3)
  await tick()
 }
 await hold(3.04);await still('invite')
 console.log('Tips visible',frame/fps)
 assert(frame<1500)
 assert.equal(errors.length,0)
 if(enc){
  enc.stdin.end();const [result]=await complete;assert.equal(result,0);enc=null
  const t=frame/fps
  if(fs.existsSync('work/stepscore.wav')){
   const p=spawn('ffmpeg',['-v','error','-y','-i',silent,'-stream_loop','-1','-i','work/stepscore.wav','-map','0:v:0','-map','1:a:0','-c:v','copy','-af','atrim=0:'+t+',afade=t=in:st=0:d=0.48,afade=t=out:st='+(t-1.65).toFixed(2)+':d=1.65,volume=0.74','-c:a','aac','-b:a','160k','-movflags','+faststart',scored],{stdio:'inherit',windowsHide:true})
   const [exit]=await once(p,'close');assert.equal(exit,0)
  }else fs.copyFileSync(silent,scored)
  fs.copyFileSync(scored,'outputs/西科校园-阶梯漫游.mp4')
 }
 console.log('OK',frame,'frames',frame/fps,'seconds')
 }finally{if(enc&&!enc.stdin.writableEnded)enc.stdin.end();await browser.close()}
})()



