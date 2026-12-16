// 无网环境验证本地收藏、视角码和输入回退。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
 const errors=[],where=pathToFileURL('index.html').href
 fs.mkdirSync('work/tests',{recursive:true})
 for(const [width,height] of [[1280,800],[390,844],[320,568],[720,360]]){
 const mobile=width<800
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,offline:true,isMobile:mobile,hasTouch:mobile,locale:'zh-CN',reducedMotion:'reduce'})
 const ev=(fn,args)=>p.evaluate(fn,args),tap=x=>mobile?p.tap(x):p.click(x)
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,290))})
 p.setDefaultTimeout(34000)
 await p.addInitScript(()=>{
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async v=>{window.testCopied=v}}})
 })
 const ready=()=>p.waitForFunction(()=>!roomFrame&&room.open&&activeLayer&&!transit&&!firstPaint)
 const result=await p.goto(where+'#steps')
 assert(result.ok());await ready()
 const code=await ev(()=>encodeStudy())
 assert.equal(code,'#steps')
 const bad=await ev(()=>['#look-42','#steps&x=23','#cascade&z=-2','#dance&y=NaN','#dance&s=2&s=3','#dance&p=1','#steps&name=1','#constructor','#east6&z=4','#east6&a=5'].filter(parseStudy))
 assert.deepEqual(bad,[])
 await tap('#roomSide');await tap('#roomMore');await ready()
 await tap('#copyModel')
 const copied=await ev(()=>window.testCopied)
 assert.equal(copied,await ev(()=>encodeStudy()))

 assert(copied.startsWith('#steps')&&!copied.includes('nick')&&!copied.includes('user')&&!copied.includes('://'))
 await tap('#pinStudy');await tap('#pinStudy')
 assert.equal(await ev(()=>savedPins.length),1)
 await p.screenshot({path:'work/tests/share-view-'+width+'.png'})
 await p.goto(where+'#dance');await p.waitForFunction(()=>room.open&&!roomFrame&&stagePlayer.type==='dance')
 await p.goto(where+copied.slice(copied.indexOf('#')));await p.waitForFunction(()=>room.open&&!roomFrame&&stagePlayer.type==='hill'&&roomView.zoom>1.2)
 assert.equal(await ev(()=>encodeStudy()),copied.slice(copied.indexOf('#')))
 await p.goto(where+'#east6&a=0.593&p=0.3&s=2');await p.waitForFunction(()=>room.open&&!roomFrame&&studies[roomView.k][0]===23&&season===2)
 await tap('#roomClose');await p.waitForFunction(()=>!room.open&&activeLayer&&overview&&!transit)
 await tap('#uxNav [data-uxact="favorites"]');await tap('#saveScene')
 const link=await ev(()=>window.testCopied)
 assert.equal(link,await ev(()=>encodeView()))
 await ev(()=>{navigator.clipboard.writeText=async()=>{throw new Error('模拟拒绝剪贴板')};document.execCommand=()=>false})
 await tap('#saveScene')
 assert(await ev(()=>document.activeElement===$('sceneCode')&&$('sceneCode').value===encodeView()&&$('sceneCode').selectionStart===0))
 await ev(()=>{navigator.clipboard.writeText=async s=>{window.testCopied=s}})
 await tap('#pinMap')
 await p.waitForFunction(()=>savedPins.length===2)
 await p.screenshot({path:'work/tests/pin-view-'+width+'.png'})
 await p.reload();await p.waitForFunction(()=>activeLayer&&!transit&&!busy&&!dirty&&overview)
 await tap('#uxNav [data-uxact="favorites"]')
 assert.deepEqual(await ev(()=>savedPins.map(t=>t.code)),[link,copied])
 assert.strictEqual(await ev(()=>document.querySelectorAll('.sceneGo').length),2)
 await tap('.sceneCard:first-child .sceneDrop')
 assert.equal(await ev(()=>savedPins.length),1)
 await tap('#undoPin')
 assert.equal(await ev(()=>savedPins.length),2)
 await tap('.sceneCard:last-child .sceneGo')
 await p.waitForFunction(()=>room.open&&stagePlayer.type==='hill'&&!roomFrame)
 assert.equal(await ev(()=>encodeStudy()),copied)
 await tap('#roomClose');await p.waitForFunction(()=>!room.open&&!dirty&&!transit)
 await tap('#uxNav [data-uxact="favorites"]');await p.fill('#sceneCode',copied);await tap('#openScene');await ready()
 assert.equal(await ev(()=>encodeStudy()),copied)
 await tap('#roomClose')
 await ev(()=>{navigator.clipboard.writeText=async()=>{throw new Error('blocked')};document.execCommand=()=>false})

 await p.goto(where+'#cascade');await p.waitForFunction(()=>room.open&&!roomFrame&&stagePlayer.type==='watersteps')
 await tap('#copyModel')
 assert(await ev(()=>!$('modelUrl').hidden&&$('modelUrl').value===encodeStudy()))
 await tap('#roomClose')
 const checks=await ev(()=>{
  const prev=JSON.stringify(savedPins),thumb=savedPins[0].thumb
  let bad=[null,[],3,{}, {code:'#steps',thumb:'https://invalid.invalid/'},{code:'file:///x#steps',thumb},{code:'#steps',thumb},{code:'#steps',thumb}]
  localStorage.setItem(pinStore,JSON.stringify(bad));const ok=readPins().length===1
  localStorage.setItem(pinStore,prev)
  return ok
 })
 assert.equal(checks,true)
 console.log('local views',width,height,copied)
 await p.close()
 }
 assert.deepEqual(errors,[])
 console.log('Offline scene codes, thumbnail restore, clipboard fallback and input validation passed')
 }finally{await browser.close()}
})()
