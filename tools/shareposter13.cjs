const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const cwd=fs.existsSync('src/01-base.js')?'':'work/'
const folder='work/architecture12/',current=cwd+'index.html',old=(cwd?cwd+'v11-base/':'history/v11/')+'campus.html'
;(async()=>{
 const usePrevious=false;fs.mkdirSync('outputs',{recursive:true})
 const b=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
 const width=1590,height=940,p=await b.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce',locale:'zh-CN',offline:true})
 const errors=[]
 p.on('pageerror',e=>{console.log(e.stack.slice(0,360));errors.push(e.message)})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 const ready=()=>p.waitForFunction(()=>!!activeLayer&&!activeLayer.mini&&!transit&&!firstPaint&&!busy&&!dirty&&!!overview&&canDraw(activeLayer)&&activeLayer.season===season&&layerReady(activeLayer,cameraPlan(cam.x,cam.y,cam.zoom))&&!seekingLight,null,{timeout:50000})
 await p.goto(pathToFileURL(usePrevious?old:current).href)
 await ready()
 await p.evaluate(()=>{clearUi(true);useTilt=false;simTime=11.37;ambient=false;playTime(false);dirty=true})

 await p.evaluate(()=>{minutes=1010;travel(1183,859,1.317);redrawAt=0;dirty=true})
 await ready()
 const qr=fs.readFileSync(cwd?'outputs/西科校园-新版二维码.png':'tools/miniature-share.png').toString('base64')
 const result=await p.evaluate(async q=>{
  const img=new Image();img.src='data:image/png;base64,'+q;await img.decode()
  const badge=new Image()
  const mark=$('crest').cloneNode(true)
  mark.setAttribute('xmlns','http://www.w3.org/2000/svg');mark.setAttribute('width','240');mark.setAttribute('height','210')
  badge.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(mark))
  await badge.decode()
  const card=makeCanvas(1080,1440),g=card.getContext('2d'),ink='#113f35',paper='#fff9e8',mid='#356558',white='#fffdf4'
  const fill=(x,y,w,h,s)=>{g.fillStyle=s;g.fillRect(x,y,w,h)}
  const font=(s,x,y,h,b=500,c=ink,align='left',spacing=0,family="Microsoft YaHei")=>{
   g.fillStyle=c;g.font=b+' '+h+'px "'+family+'", "Microsoft YaHei UI",sans-serif';g.textAlign=align;g.letterSpacing=spacing+'px';g.fillText(s,x,y);g.letterSpacing='0px'
  }
  fill(0,0,1080,1440,paper)
  const wide=1080,hi=922,sw=view.height/hi*wide
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  g.drawImage(view,(view.width-sw)*.5,0,sw,view.height,0,0,wide,hi)
  g.fillStyle=ink
  g.beginPath();g.roundRect(50,0,375,98,[0,0,17,17]);g.fill()
  g.drawImage(badge,74,16,70,61)
  font('西南科技大学',164,45,29,700,white,'left',2)
  font('青义校区  ·  微缩漫游',165,76,21,500,'#bfe1c6','left',1.6)
  fill(0,hi,1080,9,'#ecc369')
  fill(0,hi+9,1080,4,ink)
  const drawFriend=(style,x,y,face,wave,step)=>{
   const t=avatarTile({...initialLook,...style},face,step,false,false,wave),px=4
   g.fillStyle='#ddd9b6';g.beginPath();g.ellipse(x,y-6,40,8,0,0,Math.PI*2);g.fill()
   g.imageSmoothingEnabled=false;g.drawImage(t,x-t.width*px/2,y-t.height*px,t.width*px,t.height*px)
  }
  drawFriend({hair:2,shirt:1,addon:0},553,1126,0,1,0)
  drawFriend({hair:3,shirt:3,addon:1,lower:1},649,1126,0,0,1)
  font('来西科逛逛',58,1101,90,700,ink,'left',-2)
  font('沿四海湖散步，一路逛到东八舞池。',63,1188,35,500,ink)
  fill(64,1236,565,2,'#cad4b9')
  font('手机用摇杆，电脑用 WASD 移动',63,1302,31,500,mid)
  font('非官方校园模型  ·  浏览器打开，无需登录',64,1372,25,500,'#527466')
  g.imageSmoothingEnabled=false;g.drawImage(img,708,978,344,344)
  font('扫码进入校园',880,1374,33,700,ink,'center',3)
  return card.toDataURL('image/png').split(',')[1]
 },qr)
 fs.writeFileSync('outputs/西科校园-分享卡.png',Buffer.from(result,'base64'))
 console.log('分享卡 1080 x 1440',result.length)
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
