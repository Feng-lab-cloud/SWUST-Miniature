// 从当前离线页面逐帧取景。所有脚下位置都由漫游网格验证。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const assert=require('node:assert/strict'),fs=require('node:fs')
const out='work/spacing17/',fps=30,seconds=20
fs.mkdirSync(out,{recursive:true});fs.mkdirSync('outputs',{recursive:true})
function render([t,still]){
 const step=clamp((t%5)/5),ease=x=>x*x*(3-2*x),id=floor(t/5),m=ease(step)
 const titles=[
  ['北苑 3 号楼','A、B 栋之间的净距从 1.93 增至 15.94 个模型单位'],
  ['从楼间走向球场','第一人称　/　沿北苑新步道向前'],
  ['西侧住宅','第三人称　/　沿街巷穿过两排楼'],
  ['科大花园','沿弯路布置 48 栋红瓦住宅，保留楼前空地']
 ]
 let x,y,yaw,pitch,zoom=3,mode=0,arm=32
 const route=(n,q)=>{
  const r=curve(courtyardWalks[n]),p=r.at(r.len*q)
  if(!canStep(...p))throw Error('通道被挡 '+p)
  return p
 }
 simTime=4+t;minutes=931;relief.lines=false
 if(id===0){
  x=850.5;y=400;pitch=74-42*m;yaw=354-33*m;zoom=2.38+1.96*m
 }else if(id===1){
  ;[x,y]=route(0,.046+.921*step)
  mode=2;pitch=-5.5+9.5*m-4*sin(TAU*step);yaw=318+5*sin(TAU*step-.31)
 }else if(id===2){
  ;[x,y]=route(1,.747-.677*step)
  mode=1;pitch=21-4*m+2*sin(TAU*step);arm=20-1.8*m;yaw=46.3-21*ease(clamp((step-.51)/.45))
 }else{
  x=737+49*m;y=1047-9*m;yaw=320+42*step;pitch=35+18*m;zoom=1.87-.66*m
  minutes=965
 }
 if(!mode&&roam.active){freeCam.mode=0;leaveWalk(true);setRelief(true)}
 if(mode){
  if(!roam.active){enterWalk([x,y]);centerWalker(true)}
  roam.x=x;roam.y=y;roam.follow=true;roam.moving=true;roam.face=2
  roam.phase=t*(mode===1?13:21);roam.wave=0;roam.goal=null;roam.route.length=0;roam.keys.clear()
 }
 freeCam.mode=mode;freeCam.zoom=1;freeCam.tilt=pitch;freeCam.range=arm
 freeCam.face={dir:2,yaw};freeCam.anchor=false
 orbit.hot=0;orbit.ease=null;orbit.pivot=null;orbit.scale=1;orbit.gpu.setDensity(1)
 Object.assign(cam,{x,y,zoom,overall:false})
 configureOrbit(yaw,mode?34:pitch);orbit.imageKey='';paintOrbit(performance.now());dirty=false
 if(orbit.software||orbit.gpu.gl.getError())throw Error('WebGL')
 const g=screenCtx,w=view.width,h=view.height
 g.save();g.resetTransform()
 const gradient=g.createLinearGradient(0,h-156,0,h)
 gradient.addColorStop(0,'#102a2800');gradient.addColorStop(.63,'#0b2626ba');gradient.addColorStop(1,'#092421eb')
 g.fillStyle=gradient;g.fillRect(0,h-156,w,156)
 g.fillStyle='#ffcf7a';g.fillRect(47,h-97,5,65)
 g.font='700 31px "Microsoft YaHei UI"';g.fillStyle='#fffdf6';g.fillText(titles[id][0],70,h-70)
 g.font='500 19px "Microsoft YaHei UI"';g.fillStyle='#f2f3ed';g.fillText(titles[id][1],71,h-33)
 g.textAlign='right';g.font='600 21px "Microsoft YaHei UI"';g.fillText('西科校园   /   青义校区',w-48,h-67)
 for(let i=0;i<4;i++){
  g.fillStyle=i===id?'#ffcf7a':i<id?'#f3eee2':'#f3eee252'
  g.fillRect(w-48-4*48+7+i*48,h-42,41,5)
 }
 g.restore()
 return view.toDataURL(still?'image/png':'image/jpeg',.956).split(',')[1]
}

;(async()=>{
 const browser=await chromium.launch({executablePath:require('./browser.cjs'),headless:true})
 let ff
 try{
 const page=await browser.newPage({offline:true,viewport:{width:1280,height:720},deviceScaleFactor:1,locale:'zh-CN',reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL('index.html').href+'#1194,866,1.235&t=17.18&s=0&w=0&d=1&l=0&o=0&r=35&p=31&g=1')
 await page.waitForFunction(()=>orbit.ready&&!busy&&!dirty&&!transit,null,{timeout:90000})
 await page.evaluate(()=>{clearUi(true);createWalkMap();ambient=auto=useTilt=false;myLook.lockPx=32;myLook.shirt=2;myLook.hair=2;myLook.addon=1})
 const draw=async(t,still=false)=>Buffer.from(await page.evaluate(render,[t,still]),'base64')
 if(process.argv[2]==='preview'){
  let frames=[]
  for(const t of [.1,1.65,3.4,4.92,5.02,6.5,8,9.86,10.08,11.6,13.2,14.89,15.11,16.75,18.4,19.96]){
   const img=await draw(t,true)
   fs.writeFileSync(out+'preview-'+t+'.png',img)
   frames.push('<img width="404" src="data:image/png;base64,'+img.toString('base64')+'">')
  }
  const sheet=await browser.newPage({offline:true,viewport:{width:1616,height:909}})
  await sheet.setContent('<body style="margin:0;display:grid;grid-template-columns:repeat(4,404px)">'+frames.join('')+'</body>')
  await sheet.screenshot({path:out+'tour-sheet.png',fullPage:true})
 }else{
  const args=['-hide_banner','-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0']
  if(fs.existsSync('work/score.wav'))args.push('-i','work/score.wav','-af','volume=.72,afade=t=in:st=0:d=0.8,afade=t=out:st=17.6:d=2.34','-c:a','aac','-b:a','160k')
  args.push('-t',String(seconds),'-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:v','libx264','-crf','16','-preset','medium','-threads','4','-movflags','+faststart','outputs/西科校园-楼间漫游.mp4')
  ff=spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit'],windowsHide:true})
  await once(ff,'spawn')
  const done=once(ff,'exit')
  ff.stdin.on('error',e=>console.error(e.message))
  for(let i=0;i<fps*seconds;i++){
   const img=await draw(i/fps)
   if(ff.exitCode!=null)throw Error('ffmpeg stopped '+ff.exitCode)
   if(!ff.stdin.write(img))await once(ff.stdin,'drain')
   if(i%60===0)console.log(i)
  }
  ff.stdin.end();assert.equal((await done)[0],0)
 }
 assert.deepEqual(errors,[])
 console.log(process.argv[2]==='preview'?out+'tour-sheet.png':'outputs/西科校园-楼间漫游.mp4')
 }finally{if(ff&&ff.exitCode==null)ff.kill();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
