const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),fs=require('node:fs')
;(async()=>{
 const name=process.argv[2]||'visual',w=+(process.argv[3]||1370),h=+(process.argv[4]||865);
 if(!/^[a-z0-9_-]+$/i.test(name))throw Error(name)
 const out='work/architecture12/'+name+'/'
 fs.mkdirSync(out,{recursive:true})
 const b=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
 const p=await b.newPage({offline:true,viewport:{width:w,height:h},reducedMotion:'reduce',deviceScaleFactor:1})
 const errors=[]
 p.setDefaultTimeout(29000)
 p.on('pageerror',e=>{if(errors.length<3)console.log(e.stack.slice(0,510));errors.push(e.message)})
 await p.goto(pathToFileURL('index.html').href)
 await p.waitForFunction(()=>!firstPaint&&activeLayer&&overview&&!busy&&!transit)
 await p.click('#brand')
 await p.screenshot({path:out+'menu.png'})
 await p.click('#exploreModels')
 await p.waitForFunction(()=>room.open&&!roomFrame)
 await p.screenshot({path:out+'study.png'})
 const list=await p.evaluate(()=>studies.map(([i,t])=>[i,t]))
 for(let j=0;j<3;j++){
  let sheet=await p.evaluate(async({list,j})=>{
   const W=440,H=230,cv=makeCanvas(W*3,H*Math.ceil((list.length-2)/3)),q=use(cv)
   q.fillStyle='#f4f1de';q.fillRect(0,0,cv.width,cv.height)
   let n=0
   for(let k=0;k<list.length;k++){
    selectStudy(k);roomPreset(j)
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    const [i,t]=list[k];if([20,21].includes(i))continue
    const w=roomCanvas.width,h=roomCanvas.height,s=Math.min((W-4)/w,(H-18)/h)
    const x=W*(n%3),y=H*Math.floor(n/3)
    q.drawImage(roomCanvas,x+(W-w*s)*.5,y,w*s,h*s)
    q.fillStyle='#263636';q.font='13px sans-serif';q.fillText(k+' '+sites[i][0],x+32,y+H-4)
    n++
   }
   return cv.toDataURL('image/jpeg',.91).split(',')[1]
  },{list,j})
  fs.writeFileSync(out+'sheet'+j+'.jpg',Buffer.from(sheet,'base64'))
  console.log('sheet',j,list.length,errors.length)
 }
 await p.evaluate(()=>{selectStudy(studies.findIndex(([i])=>i===11));roomPreset(0)})
 await p.waitForFunction(()=>!roomFrame)
 await p.screenshot({path:out+'front-west.png'})
 assert(!errors.length)
 }finally{await b.close()}
})()
