// 手机版布局回归：横竖屏来回旋转下的五项导航、搜索与帮助、导览与收藏面板、漫游操作区。
// 用法：node tests/mobile-layout.cjs [页面路径或地址]，省略时用项目 index.html。
// 同一份检查跑两遍：离线独立页与宿主内嵌（window.claude 存在）。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const home=pathToFileURL(process.argv[2]||'index.html').href
const nav=key=>`#uxNav [data-uxact="${key}"]`
// 961 以上的矮横屏仍需双手分区。宽超 1024 或高超 540 时检查桌面文案和位置恢复。
const MOBILE=[[320,568],[390,844],[667,375],[844,390],[932,430],[961,440],[1024,480],[1024,540]]
const SIZES=[...MOBILE,[1024,541],[1025,540],[1440,900]]
const MIN=44
const ACTS=['browse','tour','walk','favorites','settings']
const LABELS=['校园导览','开始导览','我的角色','收藏与分享','显示设置']
// 与手机版式选择器等价的判定：(max-width:820px)，或矮横屏 (max-width:1024px) and (max-height:540px) and (orientation:landscape)。
const phoneAt=(width,height)=>width<=820||(width<=1024&&height<=540&&width>height)
const near=(a,b)=>Math.abs(a-b)<=1
const round=n=>Math.round(n*10)/10

;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 const errors=[]
 async function open(host){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,offline:true,reducedMotion:'reduce',locale:'zh-CN'})
  page.setDefaultTimeout(24000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  if(host)await page.addInitScript(()=>{window.claude={use:async name=>name==='user'?{id:async()=>null}:null}})
  await page.goto(home)
  await page.waitForFunction(embedded=>!firstPaint&&!transit&&!!activeLayer&&profileReady&&!!window.__uxOpt&&document.documentElement.classList.contains('ux-host-embed')===embedded,host)
  return page
 }
 async function geometry(target){
  await target.waitFor({state:'visible'})
  await target.scrollIntoViewIfNeeded()
  return target.evaluate(el=>{
   const {left,top,width,height}=el.getBoundingClientRect(),x=left+width/2,y=top+height/2
   const hit=document.elementFromPoint(x,y)
   return {x,y,width,height,ok:el.contains(hit),hit:hit?.closest('button,input')?.id||hit?.id||hit?.tagName}
  })
 }
 async function tap(page,selector){
  const box=await geometry(typeof selector==='string'?page.locator(selector):selector)
  assert.ok(box.ok,`${selector} 中心点被遮挡 ${JSON.stringify(box)}`)
  await page.touchscreen.tap(box.x,box.y)
 }
 // 旋转到位后等版式真正切换：视口尺寸、版式查询与正文状态三者一致，再等两帧让样式落定。
// 不用「五个图标可见」判定，因为漫游时五项导航整体隐藏，图标本来就不该出现。
async function rotate(page,[width,height]){
  await page.setViewportSize({width,height})
  await page.waitForFunction(([w,h,phone])=>{
   if(innerWidth!==w||innerHeight!==h)return false
   const matches=matchMedia('(max-width:820px), (max-width:1024px) and (max-height:540px) and (orientation:landscape)').matches
   return matches===phone&&document.body.classList.contains('ux-opt')
  },[width,height,phoneAt(width,height)])
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
 }
 function layout(){
  const visible=el=>{if(!el)return false;const s=getComputedStyle(el),r=el.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&s.opacity!=='0'&&r.width>0&&r.height>0}
  const rect=el=>{const r=el.getBoundingClientRect();return [round(r.left),round(r.top),round(r.width),round(r.height)]}
  const free=el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!hit&&el.contains(hit)}
  const navEl=document.getElementById('uxNav')
  const symbols=[...document.querySelectorAll('.mobile-symbol')].filter(visible)
  const qf=document.getElementById('quickFind'),help=document.getElementById('uxHelpBtn')
  return {
   viewport:[innerWidth,innerHeight],
   overflow:[document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight],
   nav:rect(navEl),
   navVisible:visible(navEl),
   navText:(navEl.innerText||'').replace(/\s+/g,''),
   buttons:[...navEl.querySelectorAll('[data-uxact]')].map(b=>{
    // 只看承载文字的最内层元素，避免把整块按钮算成标签。
    const labels=[...b.querySelectorAll('span,small,b,em,i,strong')]
     .filter(e=>visible(e)&&(e.textContent||'').trim()&&![...e.children].some(c=>visible(c)))
    const svg=b.querySelector('svg.mobile-symbol')
    return {act:b.dataset.uxact,rect:rect(b),
     labels:labels.map(e=>({text:e.textContent.trim(),rect:rect(e),clipped:e.scrollWidth>e.clientWidth+1})),
     symbol:svg?{visible:visible(svg),rect:rect(svg)}:null,
     imgs:[...b.querySelectorAll('img')].filter(visible).length,
     aria:b.getAttribute('aria-label'),
     text:(b.innerText||'').replace(/\s+/g,''),
     hit:free(b)}
   }),
   symbols:symbols.length,
   symbolOutside:symbols.filter(s=>{const r=s.getBoundingClientRect();return r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5}).length,
   quickFind:{rect:rect(qf),aria:qf.getAttribute('aria-label'),text:(qf.innerText||'').replace(/\s+/g,''),hit:free(qf)},
   help:{rect:rect(help),text:(help.innerText||'').replace(/\s+/g,''),hit:free(help)},
   current:[...navEl.querySelectorAll('[aria-current="true"]')].map(b=>b.dataset.uxact)
  }
 }
 function checkMobile(m,[width,height]){
  const tag=`${width}x${height}`
  assert.deepEqual(m.current,['browse'],`${tag} 导航当前项应只有「地图」`)
  assert.equal(m.buttons.length,5,`${tag} 五项导航数量不对`)
  const widths=m.buttons.map(b=>b.rect[2]),heights=m.buttons.map(b=>b.rect[3])
  const gaps=m.buttons.slice(1).map((b,i)=>b.rect[0]-(m.buttons[i].rect[0]+m.buttons[i].rect[2]))
  assert.ok(Math.max(...widths)-Math.min(...widths)<=1,`${tag} 五项按钮不等宽 ${widths}`)
  assert.ok(Math.max(...gaps)-Math.min(...gaps)<=1,`${tag} 五项按钮间距不一致 ${gaps}`)
  m.buttons.forEach((b,i)=>{
   assert.equal(b.act,ACTS[i],`${tag} 导航顺序 ${b.act}`)
   assert.ok(b.rect[2]>=MIN-.5&&b.rect[3]>=MIN-.5,`${tag} ${b.act} 触控范围 ${b.rect[2]}x${b.rect[3]} 小于 ${MIN}`)
   assert.equal(b.labels.length,1,`${tag} ${b.act} 应只有一个可见标签，实际 ${JSON.stringify(b.labels.map(l=>l.text))}`)
   const label=b.labels[0]
   assert.ok(label.text.length>=1&&label.text.length<=4,`${tag} ${b.act} 短标签过长「${label.text}」`)
   assert.ok(!label.clipped,`${tag} ${b.act} 标签被截断「${label.text}」`)
   assert.ok(label.rect[0]>=b.rect[0]-1&&label.rect[0]+label.rect[2]<=b.rect[0]+b.rect[2]+1&&label.rect[1]>=b.rect[1]-1&&label.rect[1]+label.rect[3]<=b.rect[1]+b.rect[3]+1,`${tag} ${b.act} 标签溢出按钮`)
   assert.ok(b.symbol&&b.symbol.visible,`${tag} ${b.act} 缺少内联 svg.mobile-symbol`)
   assert.equal(b.imgs,0,`${tag} ${b.act} 不应用 img 当图标`)
   assert.ok((b.aria||'').trim().length>=2,`${tag} ${b.act} 缺少可读名称`)
   assert.ok(b.hit,`${tag} ${b.act} 中心点被遮挡`)
  })
  // 五个导航图标 + 搜索旁不算 + 指引一个：重复注入会让数量翻倍。
  assert.equal(m.symbols,6,`${tag} 可见 mobile-symbol 应为 6 个，实际 ${m.symbols}`)
  assert.equal(m.symbolOutside,0,`${tag} 有 mobile-symbol 超出视口`)
  assert.ok(m.quickFind.rect[2]>=MIN-.5&&m.quickFind.rect[3]>=MIN-.5,`${tag} 搜索触控 ${m.quickFind.rect[2]}x${m.quickFind.rect[3]} 小于 ${MIN}`)
  assert.ok(m.quickFind.hit,`${tag} 搜索按钮中心点被遮挡`)
  assert.ok((m.quickFind.aria||'').length>=2,`${tag} 搜索按钮缺少可读名称`)
  assert.ok(m.help.rect[2]>=MIN-.5&&m.help.rect[3]>=MIN-.5,`${tag} 帮助触控 ${m.help.rect[2]}x${m.help.rect[3]} 小于 ${MIN}`)
  assert.ok(m.help.hit,`${tag} 帮助按钮中心点被遮挡`)
  assert.ok(m.help.text.length>=1,`${tag} 帮助按钮没有可见文字`)
  assert.ok(m.navVisible,`${tag} 五项导航应可见`)
  assert.ok(m.nav[1]+m.nav[3]>height*.6,`${tag} 五项导航应贴近底部，实际 top=${m.nav[1]}`)
  assert.ok(m.nav[0]>=-.5&&m.nav[0]+m.nav[2]<=width+.5,`${tag} 五项导航左右越界`)
  assert.ok(m.nav[1]+m.nav[3]<=height+.5,`${tag} 五项导航底部越界`)
  assert.deepEqual(m.overflow,[0,0],`${tag} 页面出现滚动 ${m.overflow}`)
 }
 function checkDesktop(m,[width,height]){
  const tag=`${width}x${height}`
  assert.equal(m.symbols,0,`${tag} 桌面版不应显示 mobile-symbol`)
  assert.equal(m.symbolOutside,0,`${tag} 桌面版不应有 mobile-symbol`)
  assert.equal(m.buttons.length,5,`${tag} 五项导航数量不对`)
  m.buttons.forEach((b,i)=>{
   assert.equal(b.act,ACTS[i],`${tag} 导航顺序 ${b.act}`)
   assert.equal(b.text.slice(0,LABELS[i].length),LABELS[i],`${tag} ${b.act} 文案未还原「${b.text}」`)
   assert.equal(b.aria,null,`${tag} ${b.act} 桌面版不应保留 aria-label`)
   assert.equal(b.imgs,0,`${tag} ${b.act} 不应用 img 当图标`)
   assert.ok(b.hit,`${tag} ${b.act} 中心点被遮挡`)
  })
  // 原文案只能出现一次：注入图标或改文案时把长标签重复塞进按钮会在这里暴露。
  for(const label of LABELS)assert.equal(m.navText.split(label).length-1,1,`${tag} 导航文案「${label}」重复`)
  assert.ok(m.nav[1]<height/2,`${tag} 桌面版五项导航应留在顶部，实际 top=${m.nav[1]}`)
  assert.equal(m.quickFind.text,'搜地点/',`${tag} 搜索按钮文案未还原「${m.quickFind.text}」`)
  assert.equal(m.help.text,'新手指引',`${tag} 帮助按钮文案未还原「${m.help.text}」`)
  assert.deepEqual(m.overflow,[0,0],`${tag} 页面出现滚动 ${m.overflow}`)
 }
 // 旋转往返：同一尺寸去一次、回来再量一次，结果必须逐项相同。
 async function browseRound(page,host){
  const label=host?'嵌入':'离线'
  const first=new Map()
  for(const size of SIZES){
   await rotate(page,size)
   const m=await page.evaluate(layout)
   const tag=`${size[0]}x${size[1]}`
   if(phoneAt(...size))checkMobile(m,size)
   else checkDesktop(m,size)
   first.set(tag,m)
  }
  for(const size of [...SIZES].reverse()){
   await rotate(page,size)
   const m=await page.evaluate(layout)
   const tag=`${size[0]}x${size[1]}`
   if(phoneAt(...size))checkMobile(m,size)
   else checkDesktop(m,size)
   const before=first.get(tag)
   for(const key of ['nav','navText','symbols','quickFind','help','current','overflow'])assert.deepEqual(m[key],before[key],`${label} ${tag} 旋转往返后 ${key} 不一致`)
   assert.deepEqual(m.buttons,before.buttons,`${label} ${tag} 旋转往返后按钮不一致`)
  }
  console.log(`${label}：${SIZES.map(s=>s.join('x')).join('、')} 去回旋转的导航、搜索、帮助与桌面文案均通过`)
 }
 async function panel(page,kind,[width,height]){
  const id=kind==='tour'?'tour':'info',tag=`${width}x${height} ${kind==='tour'?'导览':'收藏'}`
  await tap(page,kind==='tour'?nav('tour'):nav('favorites'))
  await page.waitForFunction(key=>{const el=document.getElementById(key);return !el.hidden&&el.getBoundingClientRect().width>0},id)
  const info=await page.evaluate(key=>{
   const el=document.getElementById(key),r=el.getBoundingClientRect(),navEl=document.getElementById('uxNav'),nr=navEl.getBoundingClientRect()
   return {rect:[r.left,r.top,r.width,r.height],viewport:[innerWidth,innerHeight],
    inner:[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight],
    navVisible:getComputedStyle(navEl).display!=='none'&&nr.width>0,navTop:nr.top,
    overflow:[document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight]}
  },id)
  const [left,top,w,h]=info.rect,[vw,vh]=info.viewport
  assert.ok(left>=-.5&&top>=-.5,`${tag} 面板左上越界 ${JSON.stringify(info.rect)}`)
  assert.ok(left+w<=vw+.5&&top+h<=vh+.5,`${tag} 面板右下越界 ${JSON.stringify(info.rect)}`)
  assert.ok(info.inner[0]<=1,`${tag} 面板出现横向滚动 ${info.inner[0]}`)
  assert.ok(info.navVisible?top+h<=info.navTop+.5:true,`${tag} 面板压住五项导航 ${top+h}>${info.navTop}`)
  assert.deepEqual(info.overflow,[0,0],`${tag} 打开面板后页面滚动 ${info.overflow}`)
  await page.keyboard.press('Escape')
  await page.waitForFunction(key=>document.getElementById(key).hidden,id)
  const closed=await page.evaluate(()=>({overflow:[document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight],
   hidden:['tour','info'].every(k=>document.getElementById(k).hidden)}))
  assert.ok(closed.hidden,`${tag} 收起后面板未隐藏`)
  assert.deepEqual(closed.overflow,[0,0],`${tag} 收起后页面滚动 ${closed.overflow}`)
 }
 function walking(){
  const rect=el=>{const r=el.getBoundingClientRect();return [round(r.left),round(r.top),round(r.width),round(r.height)]}
  const free=el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!hit&&el.contains(hit)}
  const stick=document.getElementById('stick'),pair=document.getElementById('actionPair')
  return {viewport:[innerWidth,innerHeight],stick:rect(stick),pair:rect(pair),
   pad:rect(document.getElementById('walkPad')),bar:rect(document.getElementById('walkerBar')),
   run:rect(document.getElementById('goRun')),hello:rect(document.getElementById('sayHello')),
   hit:[free(stick),free(document.getElementById('goRun')),free(document.getElementById('sayHello'))],
   overflow:[document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight]}
 }
 function checkWalking(m,[width,height]){
  const tag=`${width}x${height} 漫游`
  const [sx,sy,sw,sh]=m.stick,[px,py,pw,ph]=m.pair
  assert.ok(sw>=MIN-.5&&sh>=MIN-.5,`${tag} 摇杆 ${sw}x${sh} 小于 ${MIN}`)
  assert.ok(sx+sw<=width/2,`${tag} 摇杆应在左半屏，实际右边界 ${sx+sw}`)
  assert.ok(px>=sx+sw-.5,`${tag} 动作组应完全在摇杆右侧 ${px}<${sx+sw}`)
  assert.ok(px+pw/2>width/2,`${tag} 动作组应在右半屏，中心 ${px+pw/2}`)
  assert.ok(px+pw<=width+.5&&py+ph<=height+.5,`${tag} 动作组越界 ${JSON.stringify(m.pair)}`)
  for(const [name,r] of [['跑步',m.run],['挥手',m.hello]])
   assert.ok(r[2]>=MIN-.5&&r[3]>=MIN-.5,`${tag} ${name}按钮 ${r[2]}x${r[3]} 小于 ${MIN}`)
  assert.ok(m.hit.every(Boolean),`${tag} 摇杆或动作按钮中心点被遮挡 ${JSON.stringify(m.hit)}`)
  assert.ok(m.pad[0]>=-.5&&m.pad[0]+m.pad[2]<=width+.5,`${tag} 漫游操作区左右越界`)
  assert.ok(m.pad[1]+m.pad[3]<=height+.5,`${tag} 漫游操作区底部越界`)
  assert.ok(m.bar[1]>=-.5&&m.bar[1]+m.bar[3]<=height+.5,`${tag} 角色条越界 ${JSON.stringify(m.bar)}`)
  assert.deepEqual(m.overflow,[0,0],`${tag} 页面出现滚动 ${m.overflow}`)
 }
 async function walkRound(page,host){
  const label=host?'嵌入':'离线'
  await tap(page,nav('walk'))
  const spawn=await page.evaluate(()=>[...document.getElementById('spawn').options].map(o=>o.value).find(v=>v))
  assert.ok(spawn,`${label} 角色面板没有可用的出发地点`)
  await page.locator('#spawn').selectOption(spawn)
  await tap(page,'#beginWalk')
  await page.waitForFunction(()=>roam.active&&!closet.open&&document.body.classList.contains('walking'))
  const first=new Map()
  for(const size of MOBILE){
   await rotate(page,size)
   const m=await page.evaluate(walking)
   checkWalking(m,size)
   first.set(size.join('x'),m)
  }
  for(const size of [...MOBILE].reverse()){
   await rotate(page,size)
   const m=await page.evaluate(walking)
   checkWalking(m,size)
   const before=first.get(size.join('x'))
   for(const key of ['stick','pair','run','hello','pad'])assert.deepEqual(m[key],before[key],`${label} ${size.join('x')} 漫游旋转往返后 ${key} 不一致`)
  }
  await tap(page,'#quitWalk')
  await page.waitForFunction(()=>!roam.active&&!transit&&!document.body.classList.contains('walking'))
  await rotate(page,[390,844])
  assert.ok((await page.evaluate(layout)).navVisible,`${label} 退出漫游后五项导航未恢复`)
  console.log(`${label}：漫游摇杆在左、动作组在右，跑步与挥手 ${MIN} 以上，去回旋转均通过`)
 }
 try{
  const page=await open(false)
  await browseRound(page,false)
  for(const size of MOBILE){await rotate(page,size);await panel(page,'tour',size);await panel(page,'favorites',size)}
  await rotate(page,[390,844])
  await walkRound(page,false)
  await page.close()
  const embedded=await open(true)
  await browseRound(embedded,true)
  for(const size of MOBILE){await rotate(embedded,size);await panel(embedded,'tour',size);await panel(embedded,'favorites',size)}
  await rotate(embedded,[390,844])
  await walkRound(embedded,true)
  await embedded.close()
  assert.deepEqual(errors,[])
  console.log(`手机版式回归通过：${MOBILE.length} 个手机尺寸与 1440x900 桌面，横竖屏来回旋转，离线与宿主两种加载方式`)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
