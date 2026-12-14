// 使用可交互场景本身绘制春日时段册，保留台阶上的小人，不带操作界面。
const fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),{chromium}=require('playwright-core')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('./browser.cjs'),headless:true})
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1392,height:892},deviceScaleFactor:1.5,reducedMotion:'reduce',locale:'zh-CN'})
  const errors=[]
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.goto(pathToFileURL('index.html').href)
  await p.waitForFunction(()=>activeLayer&&overview&&!busy&&!dirty&&!firstPaint)
  const payload=await p.evaluate(async()=>{
   ambient=false;openStudy()
   const wait=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
   await wait()
   const w=1824,h=2084,x0=60,y0=202,cell=836,bh=505,margin=32
   const can=makeCanvas(w,h),g=use(can,false)
   const dark='#103f35',sage='#51756b',gold='#dbaa58',pale='#f8f5e8'
   const type=(label,x,y,size,weight,tone,align='left',font='"Microsoft YaHei",sans-serif')=>{
    g.textAlign=align;g.fillStyle=tone;g.font=weight+' '+size+'px '+font;g.fillText(label,x,y)
   }
   rect(0,0,w,h,pale,g)
   rect(0,0,w,169,dark,g)
   // 藏书楼圆盘形屋顶的简笔图。
   g.save();g.translate(116,84);g.strokeStyle='#f6d692';g.lineCap='round';g.lineWidth=4
   const arc=(r,y,a=0,b=TAU,k=.22)=>{g.beginPath();g.ellipse(0,y,r,r*k,0,a,b);g.stroke()}
   arc(49,-22);arc(49,-16,0,PI);arc(40,10,0,PI,.14)
   for(let a of [-40,-26,-13,0,13,26,40])line([[a,-15+10*sqrt(1-(a/49)**2)],[a,11+5*sqrt(1-(a/40)**2)]],3,'#f6d692',g)
   arc(17,-25,PI,TAU,.54);line([[-43,24],[43,24]],4,'#f6d692',g);line([[-52,34],[52,34]],4,'#f6d692',g)
   g.restore()
   type('青义湖畔的一天',203,111,69,700,'#fff9e7')
   type('西南科技大学',w-x0,78,37,600,'#fff9e7','right')
   type('青义校区   /   春日光影',w-x0,124,26,500,'#d5e7cf','right')
   const scenes=[[10,0,.069,.37],[11,.123,.151,.34],[7,.548,.227,0],[13,.47,.221,0],[12,.44,.204,.43],[0,0,.069,0]]
   const hours=phaseMinutes()
   for(const [j,[k,angle,slope,t]] of scenes.entries()){
    const x=x0+(j%2)*(cell+margin),y=y0+floor(j/2)*599
    selectStudy(k);Object.assign(roomView,{h:j,angle,slope,zoom:1,dx:0,dy:0});stagePlayer.place=t
    repaintStudy();await wait()
    g.save();g.beginPath();g.roundRect(x,y,cell,bh,15);g.clip()
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
    const frame=img=>{
     const a=max(cell/img.width,bh/img.height),ww=img.width*a,hh=img.height*a
     g.drawImage(img,x+(cell-ww)*.5,y+(bh-hh)*.5,ww,hh)
    }
    frame(roomCanvas)
    if(!document.getElementById('stepActor').hidden)frame(document.getElementById('stepActor'))
    g.restore()
    const label=studies[k][1]==='hill'?'林荫双阶':sites[studies[k][0]][0]
    const lineY=y+bh+52
    type(timesOfDay[j][0],x+2,lineY,34,700,dark)
    type(stamp(hours[j]),x+94,lineY-1,29,600,sage,'left','Consolas,monospace')
    rect(x+199,lineY-25,3,26,gold,g)
    type(label,x+226,lineY,32,600,dark)
    type('0'+(j+1),x+cell-4,lineY,27,600,'#749388','right','Consolas,monospace')
   }
   rect(x0,2001,w-2*x0,2,'#c3cdbd',g)
   type('西科校园   ·   建筑与台阶近看',x0,2055,27,600,dark)
   type('代码绘制的微缩场景，时刻与光照为示意',w-x0,2055,24,500,sage,'right')
   closeStudy(false)
   return can.toDataURL('image/png').split(',')[1]
  })
  assert.deepEqual(errors,[])
  fs.mkdirSync('outputs',{recursive:true})
  fs.writeFileSync('outputs/西科校园-一日光影.png',Buffer.from(payload,'base64'))
  console.log('六个时段 · 1824 × 2084')
 }finally{await browser.close()}
})()
