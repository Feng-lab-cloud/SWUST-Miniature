// 所有存储均在 Playwright 的临时浏览器上下文内，新旧页面同源的例子由本地路由模拟。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 const current='index.html',old='history/v9/campus.html',legacy='swust.miniature.walk.v1',modern='swust.qingyi.walk.v1'
 const before=JSON.stringify({look:{nick:'小杉',hair:1,shirt:5,cut:0},point:[1186,866.5]})
// 无视角码启动默认是立体地形加全校斜视；本用例验证平面视图流程，统一从旧平面视角码进入。
const PLANAR='#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0'
 try{
  for(const file of [true,false]){
   const errors=[],p=await b.newPage({offline:true,reducedMotion:'reduce',viewport:{width:1112,height:748}})
   p.on('pageerror',e=>errors.push(e.message))
   const ready=()=>p.waitForFunction(()=>profileReady&&!firstPaint&&!transit&&!!activeLayer&&canDraw(activeLayer))
   if(file){
    await p.addInitScript(([k,v])=>{if(localStorage.getItem(k)===null)localStorage.setItem(k,v)},[legacy,before])
    await p.goto(pathToFileURL(current).href+PLANAR)
   }else{
    const site='https://campus.test/'
    await p.route('**/*',r=>{
     const u=r.request().url()
     if(u===site+'old'||u===site+'new')return r.fulfill({contentType:'text/html; charset=utf-8',body:fs.readFileSync(u.endsWith('old')?old:current,'utf8')})
     return r.abort()
    })
    await p.goto(site+'old'+PLANAR)
    await ready()
    await p.evaluate(([k,v])=>localStorage.setItem(k,v),[legacy,before])
    await p.goto(site+'new'+PLANAR)
   }
   await ready()
   assert.equal(await p.evaluate(()=>myLook.nick),file?'小杉':'小西')
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),modern),null)
   await p.click('#uxNav [data-uxact="walk"]');await p.fill('#nick','湖小青')
   await p.click('[data-kind="hair"][data-value="3"]')
   await p.click('[data-kind="shirt"][data-value="2"]')
   await p.selectOption('#spawn','26');await p.click('#beginWalk');await ready()
   const read=async k=>p.evaluate(k=>localStorage.getItem(k),k)
   const actual=JSON.parse(await read(modern));assert.equal(actual.look.nick,'湖小青');assert.equal(actual.look.hair,3);assert.equal(actual.look.shirt,2)
   assert.deepEqual(actual.point,await p.evaluate(()=>siteSpot(26).map(short)))
   assert.equal(await read(legacy),before)
   await p.reload();await ready()
   assert.deepEqual(await p.evaluate(()=>[myLook.nick,myLook.hair,myLook.shirt,storedPoint]),['湖小青',3,2,actual.point])
   if(!file){
    await p.goto('https://campus.test/old'+PLANAR);await ready()
    assert.deepEqual(await p.evaluate(()=>[myLook.nick,myLook.hair,myLook.shirt,storedPoint]),['小杉',1,5,[1186,866.5]])
    assert.equal(await read(legacy),before)
   }
   assert.deepEqual(errors,[])
   console.log(file?'Local file upgrade passed':'Shared origin isolation passed')
   await p.close()
  }
 }finally{await b.close()}
})()
