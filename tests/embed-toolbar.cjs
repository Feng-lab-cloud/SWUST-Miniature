// 嵌入宿主工具栏避让：仅当 window.claude.use 可用时，窄屏导航、标尺与相关浮层预留底部 64px；桌面只上移标尺；离线版保持原布局。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 const errors=[],home=pathToFileURL(process.argv[2]||'index.html').href
 const viewports=[
  {width:375,height:812,mode:'narrow',label:'手机 375×812'},
  {width:320,height:568,mode:'narrow',label:'小屏 320×568'},
  {width:667,height:375,mode:'narrow',label:'横屏 667×375'},
  {width:900,height:700,mode:'mid',label:'窄桌面 900×700'},
  {width:1440,height:900,mode:'wide',label:'桌面 1440×900'}
 ]
 // 宿主运行时 window.claude.use 是异步能力入口（项目原有下载/云端存档逻辑也会调用它）。
 const hostInit=()=>{window.claude={use(name){if(name==='user')return Promise.resolve({id:async()=>null});return Promise.resolve(null)}}}
 try{
  const open=async(vp,host)=>{
   const page=await browser.newPage({viewport:{width:vp.width,height:vp.height},offline:true,reducedMotion:'reduce',locale:'zh-CN'})
   page.setDefaultTimeout(24000)
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,330))})
   page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
   if(host)await page.addInitScript(hostInit)
   const ready=()=>page.waitForFunction(()=>!transit&&activeLayer&&activeLayer.season===season&&!dirty&&(cam.overall?activeLayer.mini:!activeLayer.mini&&canDraw(activeLayer)))
   await page.goto(home);await ready();await page.waitForTimeout(450);await ready()
   await page.waitForFunction(()=>{const e=$('mapScale');if(!e||e.hidden)return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0})
   const read=()=>page.evaluate(()=>{
    const rect=sel=>{
     const el=document.querySelector(sel)
     if(!el)return {visible:false,left:0,top:0,right:0,bottom:0,width:0,height:0,gapBottom:0,gapRight:0}
     const r=el.getBoundingClientRect()
     return {visible:!el.hidden&&getComputedStyle(el).display!=='none'&&r.width>0&&r.height>0,left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height,gapBottom:innerHeight-r.bottom,gapRight:innerWidth-r.right}
    }
    const buttons=[...document.querySelectorAll('#uxNav .ux-navbtn')].map(el=>{
     const r=el.getBoundingClientRect()
     return {act:el.dataset.uxact,visible:r.width>0&&r.height>0,left:r.left,top:r.top,right:r.right,bottom:r.bottom}
    })
    return {vw:innerWidth,vh:innerHeight,hostClass:document.documentElement.classList.contains('ux-host-embed'),claude:!!window.claude?.use,
     hostRect:{left:innerWidth-132,top:innerHeight-60,right:innerWidth-12,bottom:innerHeight-12},
     nav:rect('#uxNav'),scale:rect('#mapScale'),context:rect('#uxContext'),hint:rect('#uxHintBar'),help:rect('#uxHelpBtn'),buttons}
   })
   const base=await read()
   let settings=null
   if(vp.mode==='narrow'){
    await page.locator('#uxNav [data-uxact="settings"]').click()
    await page.waitForFunction(()=>!$('uxSettings')||!$('uxSettings').hidden)
    settings=await page.evaluate(()=>{const el=$('uxSettings'),r=el.getBoundingClientRect();return {visible:!el.hidden&&r.width>0&&r.height>0,left:r.left,top:r.top,right:r.right,bottom:r.bottom,height:r.height,gapBottom:innerHeight-r.bottom,overflow:getComputedStyle(el).overflowY}})
   }
   await page.close()
   return {base,settings}
  }
  const overlaps=(a,b)=>a.visible&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
  const near=(a,b,tolerance=0.6)=>Math.abs(a-b)<tolerance
  for(const vp of viewports){
   const plain=await open(vp,false),host=await open(vp,true)
   assert.equal(plain.base.hostClass,false,`${vp.label}: 离线版不应加宿主避让类`)
   assert.equal(plain.base.claude,false,`${vp.label}: 离线版不应有 window.claude.use`)
   assert.equal(host.base.hostClass,true,`${vp.label}: 宿主存在时应加避让类`)
   assert.equal(host.base.claude,true)
   for(const [name,geo] of [['离线版',plain],['宿主',host]]){
    for(const key of ['nav','scale']){
     const r=geo.base[key]
     assert.ok(r.visible,`${vp.label} ${name}: ${key} 应可见`)
     assert.ok(r.left>=-0.5&&r.top>=-0.5&&r.right<=geo.base.vw+0.5&&r.bottom<=geo.base.vh+0.5,`${vp.label} ${name}: ${key} 应完整留在视口内`)
    }
   }
   for(const key of ['nav','scale','context','hint','help']){
    const r=host.base[key]
    if(r.visible)assert.equal(overlaps(r,host.base.hostRect),false,`${vp.label}: ${key} 不应被宿主右下角工具栏遮挡`)
   }
   for(const b of host.base.buttons){
    assert.ok(b.visible,`${vp.label}: 导航按钮 ${b.act} 应可见`)
    assert.equal(overlaps(b,host.base.hostRect),false,`${vp.label}: 导航按钮 ${b.act} 不应被宿主工具栏遮挡`)
    assert.ok(b.left>=-0.5&&b.right<=host.base.vw+0.5,`${vp.label}: 导航按钮 ${b.act} 应留在视口内`)
   }
   if(vp.mode==='narrow'){
    assert.ok(host.settings.visible,`${vp.label}: 宿主中显示设置应可打开`)
    assert.equal(overlaps(host.settings,host.base.hostRect),false,`${vp.label}: 显示设置不应被宿主工具栏遮挡`)
    assert.ok(host.settings.top>=-0.5&&host.settings.bottom<=host.base.vh+0.5,`${vp.label}: 显示设置应留在视口内`)
    assert.ok(host.settings.height>=100,`${vp.label}: 显示设置应保留可用的可滚动高度（实际 ${host.settings.height}）`)
    assert.equal(host.settings.overflow,'auto',`${vp.label}: 显示设置溢出应可滚动`)
    assert.ok(near(host.base.nav.gapBottom-plain.base.nav.gapBottom,64),`${vp.label}: 宿主导航应比离线版上移 64px`)
    assert.ok(near(host.base.scale.gapBottom-plain.base.scale.gapBottom,64),`${vp.label}: 宿主标尺应比离线版上移 64px`)
    assert.ok(near(plain.base.scale.top-host.base.scale.top,64),`${vp.label}: 宿主标尺只上移不横移`)
    assert.ok(near(plain.base.scale.gapRight,host.base.scale.gapRight),`${vp.label}: 宿主标尺右边距应保持`)
    assert.ok(near(plain.base.nav.top-host.base.nav.top,64),`${vp.label}: 宿主导航只上移不横移`)
    assert.ok(near(plain.base.nav.gapRight,host.base.nav.gapRight),`${vp.label}: 宿主导航左右位置应保持`)
    assert.ok(near(host.settings.gapBottom-plain.settings.gapBottom,64),`${vp.label}: 宿主显示设置应比离线版上移 64px`)
    assert.ok(near(plain.settings.height-host.settings.height,64),`${vp.label}: 宿主显示设置高度只减少预留的 64px`)
   }else if(vp.mode==='mid'){
    // 821–900px 宽的桌面布局：标尺已有 bottom+72px 的移动端上移规则，避免二次上移。
    assert.ok(near(plain.base.scale.gapBottom,host.base.scale.gapBottom),`${vp.label}: 已有上移规则的标尺不应二次上移`)
    assert.ok(near(plain.base.scale.gapRight,host.base.scale.gapRight),`${vp.label}: 标尺右边距应保持`)
    assert.ok(near(plain.base.nav.top,host.base.nav.top),`${vp.label}: 桌面顶部导航不应移动`)
   }else{
    assert.ok(near(host.base.scale.gapBottom-plain.base.scale.gapBottom,64),`${vp.label}: 宿主桌面标尺应比离线版上移 64px`)
    assert.ok(near(plain.base.scale.gapRight,host.base.scale.gapRight),`${vp.label}: 桌面标尺只上移不横移`)
    assert.ok(near(plain.base.scale.top-host.base.scale.top,64),`${vp.label}: 桌面标尺应整体上移`)
    assert.ok(near(plain.base.nav.top,host.base.nav.top),`${vp.label}: 桌面顶部导航不应移动`)
   }
   // 固定离线版基准，确认默认布局没有被本轮改动。
   if(vp.width===375&&vp.height===812){
    assert.ok(near(plain.base.nav.gapBottom,12),`离线手机导航应仍贴底（实际 ${plain.base.nav.gapBottom}）`)
    assert.ok(near(plain.base.scale.gapBottom,81),`离线手机标尺应保持原位置（实际 ${plain.base.scale.gapBottom}）`)
   }
   if(vp.width===1440&&vp.height===900){
    assert.ok(near(plain.base.scale.gapBottom,22),`离线桌面标尺应保持右下角原位（实际 ${plain.base.scale.gapBottom}）`)
    assert.ok(near(plain.base.scale.gapRight,22),`离线桌面标尺右边距应保持（实际 ${plain.base.scale.gapRight}）`)
   }
   console.log(`${vp.label}：宿主避让与离线原布局均通过`)
  }
  console.log('嵌入宿主工具栏避让布局正常；errors',errors.length)
  assert.equal(errors.length,0)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
