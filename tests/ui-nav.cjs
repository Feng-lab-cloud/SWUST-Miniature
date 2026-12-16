// 共用导航层：只走页面上真实可见的入口，点击前核对命中目标，避免 Playwright 自动改点边缘掩盖遮挡。
// 供 tests/*.cjs require。导出的函数都是幂等的：面板已开时 openSettings 不会重复点。
const assert = require('node:assert/strict')

const NAV = key => `#uxNav [data-uxact="${key}"]`
const SETTINGS = '#uxSettings'
const SCRIM = '#uxScrim'
const CLOSE = '#uxSettingsClose'
const WALK_SETTINGS = '#walkSettings'

// 面板打开时 #uxScrim 铺满整屏（z=59），主导航点不到；漫游态整条主导航 display:none。
// 触摸判定只认 'ontouchstart' in window：本机 Windows 即使没开 hasTouch，maxTouchPoints 也报 10，
// 而 pointer:coarse 在 isMobile 单独开启时也会为真，两者都会让 touchscreen.tap 报「hasTouch must be enabled」。
const touchMode = page => page.evaluate(() => 'ontouchstart' in window)

// 只把浏览器认定「确实不可见」的元素排除掉（display:none / visibility:hidden / content-visibility:hidden），
// 宽高为 0 的隐藏元素本来也不会命中；绝不用它放宽对可见 UI 的要求。
const checkVisibility = (page, selector) => page.evaluate(sel => {
 const el = document.querySelector(sel)
 if (!el) return false
 if (el.checkVisibility) return el.checkVisibility({checkOpacity:false, checkVisibilityCSS:true})
 return el.getClientRects().length > 0
}, selector)

const isOpen = page => page.evaluate(([s, c]) => {
 const panel = document.querySelector(s), scrim = document.querySelector(c)
 return !!panel && !panel.hidden && !!scrim && !scrim.hidden
}, [SETTINGS, SCRIM])

const walking = page => page.evaluate(() => document.body.classList.contains('walking'))

// 面板内的滚动容器（#uxSettings 自身 overflow:auto）。外层页面不滚，所以只看最近的滚动祖先。
const scrollFix = (target, delta) => target.evaluate((el, dy) => {
 let node = el.parentElement
 while (node && node !== document.body) {
  const style = getComputedStyle(node)
  if (/(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 1) { node.scrollTop += dy; return true }
  node = node.parentElement
 }
 return false
}, delta)

const measure = target => target.evaluate(el => {
 const {left, top, width, height} = el.getBoundingClientRect(), x = left + width / 2, y = top + height / 2
 const hit = document.elementFromPoint(x, y)
 return {x, y, width, height, ok: el.contains(hit), hit: hit?.closest('button,input,a,select')?.id || hit?.id || hit?.tagName, viewport: [innerWidth, innerHeight]}
})

async function geometry(target) {
 await target.waitFor({state: 'visible'})
 // 设置面板自带 sticky 标题与 scroll-padding，scrollIntoViewIfNeeded 常把目标停在标题下面，
 // 于是「已经滚进视野」但中心点仍被标题压住。统一滚到视口中线，再按中心命中结果上下各试一次。
 await target.evaluate(el => el.scrollIntoView({block: 'center', inline: 'nearest', behavior: 'instant'}))
 let box = await measure(target)
 if (!box.ok) {
  const step = Math.max(60, Math.round(box.viewport[1] / 3))
  for (const dy of [step, -step, step * 2, -step * 2]) {
   if (!await scrollFix(target, dy)) break
   box = await measure(target)
   if (box.ok) break
  }
 }
 return box
}

// 真实指针点击，且先断言中心点确实落在目标上（同 tests/ui183.cjs 的判定）。
async function tap(page, selector) {
 const el = typeof selector === 'string' ? page.locator(selector) : selector
 const box = await geometry(el)
 assert.ok(box.ok, `${typeof selector === 'string' ? selector : '元素'} 中心点被遮挡 ${JSON.stringify(box)}`)
 if (await touchMode(page)) await page.touchscreen.tap(box.x, box.y)
 else await page.mouse.click(box.x, box.y)
 return box
}

// 不再提供「边缘兜底点击」：可滚动列表由 geometry 滚到视口中线后仍要求中心命中，
// 中心被遮住就是真实缺陷，直接由 tap 的断言报失败。

async function openSettings(page) {
 if (await isOpen(page)) return
 if (await walking(page)) {
  // 漫游态主导航整条隐藏，只能用 walkerBar 里同一张设置表。
  await tap(page, WALK_SETTINGS)
 } else {
  await tap(page, NAV('settings'))
 }
 await page.waitForFunction(([s, c]) => {
  const panel = document.querySelector(s), scrim = document.querySelector(c)
  return !!panel && !panel.hidden && !!scrim && !scrim.hidden
 }, [SETTINGS, SCRIM])
}

async function closeSettings(page) {
 if (!await isOpen(page)) return
 // 有些控件（#clean 等）点击后 uxSyncState 会在下一帧自动收起面板（98-ux-opt.js:738），
 // 此时再把 #uxSettingsClose 当可见按钮去点就会等不到。先让出两帧再确认一次。
 await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
 if (!await isOpen(page)) return
 await tap(page, CLOSE)
 await page.waitForFunction(([s, c]) => {
  const panel = document.querySelector(s), scrim = document.querySelector(c)
  return !!panel && panel.hidden && !!scrim && scrim.hidden
 }, [SETTINGS, SCRIM])
}

// 面板内控件：先确保面板可见，再展开祖先 details，最后真实点击。
async function setting(page, selector) {
 await openSettings(page)
 const target = page.locator(selector)
 const groups = target.locator('xpath=ancestor::details[not(@open)]/summary')
 for (let count = await groups.count(); count; count = await groups.count()) {
  await tap(page, groups.first())
  assert.ok((await groups.count()) < count, `${selector} 的设置分组未展开`)
 }
 return tap(page, target)
}

// 面板内控件点一下就走：面板开着时 #uxScrim 铺满全屏，之后的拖动、滚轮、画布点击都会落在遮罩上，
// 所以凡是要接着操作地图的调用点用这个，别用只开不关的 setting。
async function pick(page, selector) {
 const box = await setting(page, selector)
 await closeSettings(page)
 return box
}

// 天气：0 晴 / 1 小雨 / 2 飘雪 / 3 多云。
// 断言看的是场景真实状态（weather 变量、#weatherName、#weather 的 aria-label、四个选项的 aria-pressed），
// 不看按钮外观；同时核对相机没被这次点击带偏（面板内点选不应改变视角）。
// 选项必须中心命中（tap）：t2 已把 #weatherChoices 改成正常流布局，若中心仍被遮住就是真实缺陷，应报失败。
async function weather(page, index) {
 const before = await page.evaluate(() => [cam.x, cam.y, cam.zoom, cam.overall])
 await openSettings(page)
 // #weather 是开关：已经展开时再点会收起，所以先看 hidden。
 if (await page.evaluate(() => document.getElementById('weatherChoices').hidden)) await tap(page, '#weather')
 await page.waitForFunction(() => {
  const box = document.getElementById('weatherChoices')
  return !!box && !box.hidden && box.children.length >= 4
 })
 await tap(page, `#weatherChoices button:nth-child(${index + 1})`)
 await page.waitForFunction(i => {
  const box = document.getElementById('weatherChoices')
  const name = document.getElementById('weatherName').textContent
  const pressed = [...box.children].map(b => b.getAttribute('aria-pressed'))
  return weather === i && pressed[i] === 'true' && pressed.filter(v => v === 'true').length === 1 &&
   document.getElementById('weather').getAttribute('aria-label') === '天气 · ' + name
 }, index)
 const after = await page.evaluate(() => [cam.x, cam.y, cam.zoom, cam.overall])
 assert.deepEqual(after, before, '切换天气把视角带偏了')
 await closeSettings(page)
 return page.evaluate(() => [weather, document.getElementById('weatherName').textContent])
}

// 季节：0 春 / 1 夏 / 2 秋 / 3 冬。同样只认真实场景状态与 aria-pressed，并核对视角未变；选项同样必须中心命中。
async function season(page, index) {
 const before = await page.evaluate(() => [cam.x, cam.y, cam.zoom, cam.overall])
 await openSettings(page)
 await tap(page, `#seasons button:nth-child(${index + 1})`)
 await page.waitForFunction(i => season === i && [...document.getElementById('seasons').children]
  .filter((b, j) => b.getAttribute('aria-pressed') === 'true').length === 1 &&
  document.getElementById('seasons').children[i].getAttribute('aria-pressed') === 'true', index)
 const after = await page.evaluate(() => [cam.x, cam.y, cam.zoom, cam.overall])
 assert.deepEqual(after, before, '切换季节把视角带偏了')
 await closeSettings(page)
 await ready(page)
 return page.evaluate(() => season)
}

// 滑杆这类需要鼠标拖动的控件：只滚进视野并返回盒子，不点击（避免误改数值）。
// 同样走 geometry 的居中滚动，并核对中心命中：sticky 标题压住滑杆时拖动会落到标题上。
async function scrollTo(page, selector) {
 await openSettings(page)
 const box = await geometry(page.locator(selector))
 assert.ok(box && box.width > 0 && box.height > 0, `${selector} 没有可用的盒子 ${JSON.stringify(box)}`)
 assert.ok(box.ok, `${selector} 中心点被遮挡 ${JSON.stringify(box)}`)
 return box
}

// 主导航：漫游态下 settings 走 walkerBar；其余项在漫游态本就不可用，交给调用方先退出漫游。
async function nav(page, key) {
 if (key === 'settings' && await walking(page)) return openSettings(page)
 return tap(page, NAV(key))
}

// 统一场景就绪谓词：图层已建、没有待重绘、没有转场。
// 注意 activeLayer/dirty/transit 都是脚本顶层 let，不在 window 上，只能按标识符直接读。
async function ready(page) {
 await page.waitForFunction(() => typeof activeLayer !== 'undefined' && !!activeLayer && !dirty && !transit)
}

module.exports = {NAV, SETTINGS, SCRIM, CLOSE, WALK_SETTINGS, tap, nav, openSettings, closeSettings, setting, pick, weather, season, scrollTo, ready, checkVisibility, isOpen, walking, geometry}
