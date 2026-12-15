// 从离线单文件逐帧绘制。所有画面均由应用使用实际的地形、光照、道路和人物模型投影。
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url'),{spawn}=require('node:child_process'),{once}=require('node:events')
const fs=require('node:fs'),assert=require('node:assert/strict')
const preview=process.argv.includes('preview'),fps=30,seconds=39,width=1600,height=900
function render([t,still]){
 const ease=(x,l=0,r=1)=>smooth01((x-l)/(r-l))
 const set=(id,title,desc,style,tilt,yaw,u,v,range)=>{
  const walking=style>0
  if(walking!==roam.active){
   if(walking){enterWalk([u,v]);centerWalker(true);myLook.lockPx=34}
   else{freeCam.mode=0;leaveWalk(true);setRelief(true)}
  }
  if(walking){
   roam.x=u;roam.y=v;roam.follow=true;roam.moving=id===2||id===3;roam.face=2;
   roam.phase=t*9.18;roam.wave=0;roam.goal=null;roam.route.length=0;roam.keys.clear()
  }
  freeCam.mode=style;freeCam.zoom=1;freeCam.tilt=tilt;freeCam.range=range;
  freeCam.face={dir:2,yaw:id===3?22:yaw};freeCam.anchor=false;
  orbit.hot=0;orbit.ease=null;orbit.pivot=null
  Object.assign(cam,{x:u,y:v,overall:false,zoom:range})
  configureOrbit(yaw,style?34:tilt);orbit.imageKey='';paintOrbit(performance.now());dirty=false
  if(orbit.software||orbit.gpu.gl.getError())throw Error('帧渲染失败')
  const g=screenCtx,w=view.width,h=view.height;
  if(still==='plain')return;
  g.save();g.resetTransform()
  // 字幕和高程读数单独绘制在录制画面上，不修改游览界面。
  const band=g.createLinearGradient(0,h-197,0,h)
  band.addColorStop(0,'#143a3500');band.addColorStop(1,'#0e271fea')
  g.fillStyle=band;g.fillRect(0,h-197,w,197)
  const text=(str,x,y,size,fill,bold=560)=>{
   g.font=bold+' '+size+'px "Microsoft YaHei UI","Microsoft YaHei",sans-serif'
   g.fillStyle=fill;g.fillText(str,x,y)
  }
  g.fillStyle='#f8d183';g.fillRect(62,h-116,5,77)
  text(title,88,h-84,36,'#fffdf6',700)
  text(desc,88,h-42,22,'#f1f5ef')
  g.textAlign='right'
  text('西南科技大学   /   青义校区',w-65,h-80,23,'#fffdf6')
  const mark=id===2?'脚下估算海拔   '+round(relief.base+floorZ(u,v)/relief.unit)+' m':id===3?'环绕   '+round(yaw-22)+'°':id===4?'第一人称':id===1?'等高距   10 m':'参考图估算地形'
  text(mark,w-65,h-42,22,'#f8d183')
  if(!still){
   g.fillStyle='#f8d183';g.fillRect(0,h-5,t/39*w,5)
  }
  g.restore()
 }
 simTime=t+7;minutes=961;relief.lines=false;
 if(t<6){
  const m=ease(t,0,6)
  set(0,'西高东低','西侧山脊 · 龙山体育场 · 东区湖畔',0,28+m*6,311+13*m,1187,759,.215+.039*m)
 }else if(t<10){
  const m=ease(t,6,10)
  relief.lines=true
  set(1,'等高线下的青义校区','暖色为高地，蓝绿为低地。高程由参考图估算。',0,57-m*16,317.3+8*m,1074-42*m,738-37*m,.285+.148*m)
 }else if(t<17){
  const m=(t-10)/7
  const [x,y]=hillP(5+70*m,9)
  set(2,'从西区走下林间台阶','第一人称 · 向下看踏步，再抬头看校园',2,10+12*ease(m,.05,.4)-22*ease(m,.46,.98),225+13*sin(TAU*m),x,y,64)
 }else if(t<30){
  const m=(t-17)/13
  const yaw=22+365*(m-sin(TAU*m)*.68/TAU),k=sin(m*PI)
  const x=1186+8*sin(m*TAU),y=866.5-5*cos(m*TAU)
  set(3,'东八舞池','第三人称 · 跟随小人连续环绕一圈',1,25+24*k, yaw,x,y,84+18*k)
 }else{
  const m=ease(t,30,39)
  minutes=989+67*m
  set(4,'九洲湖畔','向湖面转头，抬头看逸夫图书馆',2,4-45*ease(t,33.7,38.85),186+106*m,1581,1009,60)
 }
 return view.toDataURL(still?'image/png':'image/jpeg',.958).split(',')[1]
}
;(async()=>{
 const browser=await chromium.launch({executablePath:require('./browser.cjs'),headless:true})
 fs.mkdirSync('work/relief16',{recursive:true});fs.mkdirSync('outputs',{recursive:true})
 const errors=[]
 let ff,done
 try{
  const p=await browser.newPage({viewport:{width,height},offline:true,reducedMotion:'reduce',locale:'zh-CN'})
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL('index.html').href+'#1194,866,1.235&t=17.18&s=0&w=0&d=1&l=0&o=0&r=35&p=31&g=1')
  await p.waitForFunction(()=>orbit.ready&&!busy&&!dirty,null,{timeout:58000})
  const gl=await p.evaluate(()=>{ambient=auto=false;clearUi(true);createWalkMap();return !!orbit.gpu&&!orbit.software})
  assert.ok(gl,'录制立体版需要 WebGL2')
  const draw=async (t,still=false)=>Buffer.from(await p.evaluate(render,[t,still]),'base64')
  for(const [name,t] of [['西高东低',.52],['地形等高线',8.64],['林间下行',10.6],['自由视角',17.3],['湖畔平视',30.4],['仰望逸夫馆',38.65]]){
   fs.writeFileSync('outputs/西科校园-'+name+'.png',await draw(t,true))
  }
  if(preview){
   const points=[0,4,6,9.95,10,11,13,15,16.96,17.01,18.2,19,21,23,25,27,28.3,29.95,30.01,32,34,36,38,38.96]
   for(let i=0;i<points.length;i++)fs.writeFileSync('work/relief16/shot'+String(i).padStart(2,'0')+'.png',await draw(points[i],true))
  }else{
   const args=['-hide_banner','-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0']
   if(fs.existsSync('work/score.wav'))args.push('-i','work/score.wav','-af','afade=t=in:st=0:d=1,afade=t=out:st=35.5:d=3.5','-c:a','aac','-b:a','176k','-shortest')
   args.push('-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-vcodec','libx264','-preset','medium','-crf','16','-threads','5','-movflags','+faststart','outputs/西科校园-地形与自由漫游.mp4')
   ff=spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit'],windowsHide:true})
   done=once(ff,'exit')
   for(let i=0;i<fps*seconds;i++){
    const data=await draw(i/fps,false)
    if(!ff.stdin.write(data))await once(ff.stdin,'drain')
    if(i%(fps*3)===0)console.log('rendered',i,Math.round(i/fps),'s')
   }
   ff.stdin.end();assert.equal((await done)[0],0)
  }
  assert.deepEqual(errors,[])
  console.log('OK',preview?'preview':fps*seconds+' frames')
 }finally{if(ff&&ff.exitCode==null)ff.kill();await browser.close()}
})().catch(err=>{console.error(err.stack);process.exitCode=1})
