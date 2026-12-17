// 存档并发与恢复回归：迟到读档、立即提交、取消恢复、读写失败、双页退出、正常续玩。
// 页面由当前 src 按 build.cjs 的拼法在临时目录重新生成，不改项目根 index.html。
const {chromium} = require('playwright-core');
const {pathToFileURL} = require('node:url');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), assert = require('node:assert/strict');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const SITE = 'https://campus.test/';
// 无视角码启动默认是立体地形加全校斜视；本用例验证平面视图流程，统一从旧平面视角码进入。
const PLANAR='#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0'

function buildInline() {
  const js = fs.readdirSync(SRC).filter(n => n.endsWith('.js')).sort()
    .map(n => fs.readFileSync(path.join(SRC, n), 'utf8')).join('\n');
  new Function(js);
  const shell = fs.readFileSync(path.join(SRC, 'shell.html'), 'utf8');
  if (!shell.includes('<!--scripts-->')) throw new Error('missing scripts marker');
  const html = shell.replace('<!--scripts-->', () => '<script>\n' + js + '\n</script>');
  // 集成测试直接测传入的产物（项目 index.html 或外部构建页），不覆盖任何固定文件；
  // 只有单独调试时才在临时目录里现拼一份，路径由 SWUST_PROFILE_DIR 指定，默认取系统临时目录。
  if (process.env.SWUST_HTML) return path.resolve(process.env.SWUST_HTML);
  const dir = process.env.SWUST_PROFILE_DIR || fs.mkdtempSync(path.join(os.tmpdir(), 'swust-183-'));
  fs.mkdirSync(dir, {recursive: true});
  const out = path.join(dir, 'save-conflicts-index.html');
  fs.writeFileSync(out, html);
  return out;
}

const CLOUD = {look: {nick: '云端小人', hair: 3, hairDye: 1, skin: 2, cut: 2, shirt: 4, lower: 1, addon: 2, lockPx: 30}, sizeMode: 'fixed', point: [1169, 670], rev: 1};

function hostOpts(extra) {
  return Object.assign({cloud: JSON.parse(JSON.stringify(CLOUD)), manual: false, failGetAt: 0, failSet: false}, extra || {});
}

async function addHost(page, opts) {
  await page.addInitScript((opts) => {
    window.__gets = 0; window.__sets = []; window.__cloud = JSON.parse(JSON.stringify(opts.cloud || null));
    window.__openGate = () => {}; window.__gate = new Promise(r => { window.__openGate = r; });
    window.claude = {use: async (name) => {
      if (name === 'user') return {id: async () => 'u1'};
      if (name !== 'db') return null;
      return {doc: () => ({
        get: async () => {
          const n = ++window.__gets;
          if (opts.manual) await window.__gate;
          if (opts.failGetAt && n === opts.failGetAt) throw new Error('mock get fail ' + n);
          if (!window.__cloud) return {exists: false, data: () => null};
          return {exists: true, data: () => JSON.parse(JSON.stringify(window.__cloud))};
        },
        set: async (d) => {
          window.__sets.push(JSON.parse(JSON.stringify(d)));
          if (opts.failSet) throw new Error('mock set fail');
          window.__cloud = JSON.parse(JSON.stringify(d));
        }
      })}
    }};
  }, opts);
}

// 跨页共享的 mock 宿主：数据留在 Node 侧，两个同源页面读到同一份记录；
// setDelayAt 让第 N 次 set 故意慢下来，用来制造“两页都想写”的窗口。
async function addSharedHost(ctx, opts) {
  const state = {cloud: opts.cloud ? JSON.parse(JSON.stringify(opts.cloud)) : null, gets: 0, sets: []};
  await ctx.exposeFunction('__hostGet', async () => {
    state.gets++;
    if (opts.getDelayMs) await new Promise(r => setTimeout(r, opts.getDelayMs));
    if (opts.failGetAt && state.gets === opts.failGetAt) throw new Error('mock get fail ' + state.gets);
    return state.cloud ? JSON.parse(JSON.stringify(state.cloud)) : null;
  });
  await ctx.exposeFunction('__hostSet', async (d) => {
    state.sets.push(JSON.parse(JSON.stringify(d)));
    if (opts.setDelayAt && state.sets.length === opts.setDelayAt) await new Promise(r => setTimeout(r, opts.setDelayMs || 500));
    if (opts.failSet) throw new Error('mock set fail');
    state.cloud = JSON.parse(JSON.stringify(d));
    return true;
  });
  await ctx.exposeFunction('__hostState', () => ({gets: state.gets, sets: state.sets.length, cloud: state.cloud}));
  await ctx.addInitScript(() => {
    window.__sets = [];
    window.claude = {use: async (name) => {
      if (name === 'user') return {id: async () => 'u1'};
      if (name !== 'db') return null;
      return {doc: () => ({
        get: async () => {
          const d = await window.__hostGet();
          return d ? {exists: true, data: () => d} : {exists: false, data: () => null};
        },
        set: async (d) => { window.__sets.push(JSON.parse(JSON.stringify(d))); await window.__hostSet(d); }
      })};
    }};
  });
  return state;
}

const waitBase = p => p.waitForFunction(() => !firstPaint && !!activeLayer && canDraw(activeLayer), null, {timeout: 15000});
const waitLoaded = p => p.waitForFunction(() => profileReady && !firstPaint && !transit && !!activeLayer && canDraw(activeLayer), null, {timeout: 15000});

function collectErrors(p) { const errs = []; p.on('pageerror', e => errs.push(e.message)); return errs; }

// waitForFunction 的 async 谓词返回的是 Promise，判定恒为真（会立刻返回）。
// 跨页共享宿主的状态只能在 Node 侧轮询：这里统一用 evaluate + 轮询。
async function waitHost(page, pred, timeout = 8000) {
  const t0 = Date.now();
  for (;;) {
    const st = await page.evaluate(() => window.__hostState());
    if (pred(st)) return st;
    if (Date.now() - t0 > timeout) throw new Error('waitHost timeout; last=' + JSON.stringify(st));
    await new Promise(r => setTimeout(r, 40));
  }
}

// 页内条件（可 async，因为走 evaluate 而不是 waitForFunction）轮询。
async function waitEval(page, fn, timeout = 8000, label = 'waitEval') {
  const t0 = Date.now();
  for (;;) {
    if (await page.evaluate(fn)) return true;
    if (Date.now() - t0 > timeout) throw new Error(label + ' timeout');
    await new Promise(r => setTimeout(r, 40));
  }
}

async function openViaNav(p) {
  await p.click('#uxNav [data-uxact="walk"]');
  await p.waitForFunction(() => document.getElementById('closet').open === true, null, {timeout: 5000});
}

async function suite(browser, htmlPath, round) {
  const url = pathToFileURL(htmlPath).href + PLANAR;
  const done = [];

  // 1) 迟到的读只填草稿：不挡地图，也不抹掉开始前已指定的楼号。
  {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    const p = await ctx.newPage(); const errs = collectErrors(p);
    await addHost(p, hostOpts({manual: true}));
    await p.goto(url); await waitBase(p);
    assert.equal(await p.evaluate(() => profileReady), false, 'profileReady should wait for the pending read');
    assert.equal(await p.evaluate(() => loadState), 'pending');
    await p.evaluate(() => startFromBuilding(9));
    assert.equal(await p.evaluate(() => document.getElementById('closet').open), true);
    assert.equal(await p.evaluate(() => document.getElementById('spawn').value), '9');
    await p.evaluate(() => window.__openGate());
    await waitLoaded(p);
    assert.equal(await p.evaluate(() => myLook.nick), '云端小人');
    assert.equal(await p.evaluate(() => document.getElementById('spawn').value), '9', 'late read must not wipe chosen building');
    assert.equal(await p.evaluate(() => document.getElementById('nick').value), '云端小人');
    assert.equal(await p.evaluate(() => draftLook.hair), 3);
    assert.equal(await p.evaluate(() => [...document.getElementById('spawn').options].some(o => o.value === 'saved' && o.textContent.includes('上次停留处'))), true, 'late stored point offers the saved spot');
    assert.deepEqual(await p.evaluate(() => storedPoint), [1169, 670]);
    assert.deepEqual(errs, []);
    await ctx.close(); done.push('delayed-fill-keeps-building');
  }

  // 2) 读档未决时立即提交：新选择保留，旧档未改的字段并回来，写回用新 rev。
  {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    const p = await ctx.newPage(); const errs = collectErrors(p);
    await addHost(p, hostOpts({manual: true}));
    await p.goto(url); await waitBase(p);
    await openViaNav(p);
    await p.fill('#nick', '我的新名字');
    await p.click('[data-kind="hair"][data-value="4"]');
    await p.selectOption('#spawn', '26');
    await p.click('#beginWalk');
    assert.equal(await p.evaluate(() => queuedSave), true);
    assert.equal(await p.evaluate(() => window.__sets.length), 0, 'nothing may be written before the read settles');
    await p.evaluate(() => window.__openGate());
    await waitLoaded(p);
    await p.waitForFunction(() => window.__sets.length >= 1, null, {timeout: 5000});
    const st = await p.evaluate(() => ({nick: myLook.nick, hair: myLook.hair, shirt: myLook.shirt, sets: window.__sets.slice()}));
    assert.equal(st.nick, '我的新名字');
    assert.equal(st.hair, 4, 'explicit choice wins');
    assert.equal(st.shirt, 4, 'untouched field merged from the late read');
    assert.equal(st.sets[0].look.nick, '我的新名字');
    assert.equal(st.sets[0].look.hair, 4);
    assert.equal(st.sets[0].look.shirt, 4);
    assert.equal(st.sets[0].rev, 2);
    assert.deepEqual(errs, []);
    await ctx.close(); done.push('submit-before-load-merges');
  }

  // 3) 读档期间改了草稿 → 不抢草稿；取消后能恢复加载结果。
  {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    const p = await ctx.newPage(); const errs = collectErrors(p);
    await addHost(p, hostOpts({manual: true}));
    await p.goto(url); await waitBase(p);
    await openViaNav(p);
    await p.click('[data-kind="hair"][data-value="4"]');
    await p.evaluate(() => window.__openGate());
    await p.waitForFunction(() => loadState === 'ready' && profileReady);
    assert.equal(await p.evaluate(() => draftLook.hair), 4, 'draft is not overwritten');
    assert.equal(await p.evaluate(() => document.getElementById('nick').value), '小西');
    assert.equal(await p.evaluate(() => !!deferredProfile), true);
    await p.click('#cancelLook');
    assert.equal(await p.evaluate(() => myLook.nick), '云端小人');
    assert.equal(await p.evaluate(() => myLook.hair), 3);
    assert.equal(await p.evaluate(() => deferredProfile), null);
    await openViaNav(p);
    assert.equal(await p.evaluate(() => document.getElementById('nick').value), '云端小人');
    assert.equal(await p.evaluate(() => draftLook.hair), 3);
    assert.equal(await p.evaluate(() => window.__sets.length), 0);
    assert.deepEqual(errs, []);
    await ctx.close(); done.push('cancel-restores-loaded');
  }

  // 4) 读失败：不崩、不把未知当空档去覆盖云端；读档只做一次 get（不重复回读）。
  for (const [label, failAt] of [['read-fail', 1]]) {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    const p = await ctx.newPage(); const errs = collectErrors(p);
    await addHost(p, hostOpts({failGetAt: failAt}));
    await p.goto(url); await waitLoaded(p);
    assert.equal(await p.evaluate(() => window.__gets), 1, 'loadPlayer should read once');
    assert.equal(await p.evaluate(() => loadState), 'local');
    assert.equal(await p.evaluate(() => walkStore), null);
    await openViaNav(p); await p.fill('#nick', '读失败后'); await p.click('#beginWalk');
    await p.waitForTimeout(100);
    assert.equal(await p.evaluate(() => window.__sets.length), 0, 'must not overwrite cloud after read failure');
    assert.deepEqual(errs, []);
    await ctx.close(); done.push(label);
  }

  // 5) 写失败：提示仍可见，页面不崩。
  {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    const p = await ctx.newPage(); const errs = collectErrors(p);
    await addHost(p, hostOpts({failSet: true}));
    await p.goto(url); await waitLoaded(p);
    await openViaNav(p); await p.fill('#nick', '写失败'); await p.click('#beginWalk');
    await p.waitForFunction(() => saveWarned === true, null, {timeout: 5000});
    assert.ok((await p.evaluate(() => document.getElementById('toast').textContent)).includes('当前环境仅在本次打开期间保留小人'));
    assert.equal(await p.evaluate(() => document.getElementById('toast').hidden), false);
    assert.deepEqual(errs, []);
    await ctx.close(); done.push('write-fail-visible');
  }

  // 6) 双页：旧页退出时不覆盖新版本；被驳回时草稿提示在面板里可见。
  {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    await ctx.route('**/*', r => {
      const u = r.request().url();
      if (u === SITE + 'new') return r.fulfill({contentType: 'text/html; charset=utf-8', body: fs.readFileSync(htmlPath, 'utf8')});
      return r.abort();
    });
    const p1 = await ctx.newPage(); const errs = collectErrors(p1);
    await p1.goto(SITE + 'new' + PLANAR); await waitLoaded(p1);
    await openViaNav(p1); await p1.fill('#nick', '甲'); await p1.click('[data-kind="hair"][data-value="3"]');
    await p1.selectOption('#spawn', '26'); await p1.click('#beginWalk');
    await p1.waitForFunction(() => JSON.parse(localStorage.getItem('swust.qingyi.walk.v1')).look.nick === '甲');
    const p2 = await ctx.newPage(); const errs2 = collectErrors(p2);
    await p2.goto(SITE + 'new' + PLANAR); await waitLoaded(p2);
    assert.equal(await p2.evaluate(() => myLook.nick), '甲');
    await openViaNav(p2); await p2.fill('#nick', '乙'); await p2.click('[data-kind="shirt"][data-value="2"]');
    await p2.selectOption('#spawn', '27'); await p2.click('#beginWalk');
    await p2.waitForFunction(() => JSON.parse(localStorage.getItem('swust.qingyi.walk.v1')).look.nick === '乙');
    const raw2 = await p2.evaluate(() => localStorage.getItem('swust.qingyi.walk.v1'));
    await p1.evaluate(() => leaveWalk());
    await p1.waitForFunction(() => myLook.nick === '乙');
    assert.equal(await p1.evaluate(() => localStorage.getItem('swust.qingyi.walk.v1')), raw2, 'old page must not overwrite new save');
    assert.equal(JSON.parse(raw2).look.nick, '乙');
    await p1.waitForFunction(() => { const t = document.getElementById('toast'); return t && !t.hidden && t.textContent.includes('其他页面更新'); }, null, {timeout: 2000});
    assert.deepEqual(await p1.evaluate(() => storedPoint), JSON.parse(raw2).point, 'conflict adopts other page position');
    // 再有一次别页写入，让旧页的保存再次被驳回，同时旧页面板里还留着草稿。
    await p2.evaluate(() => { const k = 'swust.qingyi.walk.v1'; const x = JSON.parse(localStorage.getItem(k)); x.rev = (x.rev || 0) + 1; x.look.nick = '丙'; localStorage.setItem(k, JSON.stringify(x)); });
    // 被驳回时留下草稿：提示在衣柜面板内也可见。
    await p1.evaluate(() => openCloset());
    await p1.evaluate(() => { document.getElementById('nick').value = '草稿'; document.getElementById('nick').dispatchEvent(new Event('input', {bubbles: true})); });
    await p1.evaluate(() => savePlayer(true));
    await p1.waitForFunction(() => { const n = document.getElementById('closetNotice'); return n && !n.hidden; }, null, {timeout: 5000});
    assert.ok((await p1.evaluate(() => document.getElementById('closetNotice').textContent)).includes('其他页面更新'));
    assert.deepEqual(errs, []); assert.deepEqual(errs2, []);
    await ctx.close(); done.push('two-tab-exit-no-overwrite');
  }

  // 7) 正常续玩：没有提交过衣柜也能把漫游位置保存下来（位置不被 profileChange 挡住）。
  {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    const p = await ctx.newPage(); const errs = collectErrors(p);
    await addHost(p, hostOpts({}));
    await p.goto(url); await waitLoaded(p);
    assert.equal(await p.evaluate(() => myLook.nick), '云端小人');
    assert.deepEqual(await p.evaluate(() => storedPoint), [1169, 670]);
    await p.evaluate(() => { createWalkMap(); enterWalk(siteSpot(26)); roam.x = 1234; roam.y = 888; leaveWalk(); });
    await p.waitForFunction(() => window.__sets.length >= 1, null, {timeout: 5000});
    const s = await p.evaluate(() => window.__sets[window.__sets.length - 1]);
    assert.deepEqual(s.point, await p.evaluate(() => [short(1234), short(888)]));
    assert.equal(await p.evaluate(() => window.__sets.length), 1);
    assert.deepEqual(errs, []);
    await ctx.close(); done.push('normal-walk-position-saves');
  }

  // 8) 连续两次立即保存：排队执行时取最新 rev，依次递增，不撞版本。
  {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    const p = await ctx.newPage(); const errs = collectErrors(p);
    await addHost(p, hostOpts({}));
    await p.goto(url); await waitLoaded(p);
    await p.evaluate(() => { myLook.nick = '连一'; saveNow(); myLook.nick = '连二'; saveNow(); });
    await p.waitForFunction(() => window.__sets.length >= 2, null, {timeout: 5000});
    assert.deepEqual(await p.evaluate(() => window.__sets.map(x => [x.rev, x.look.nick])), [[2, '连一'], [3, '连二']]);
    assert.equal(await p.evaluate(() => loadRev), 3);
    assert.deepEqual(errs, []);
    await ctx.close(); done.push('queued-saves-rev');
  }

  // 9) 排队后遇到别页更新：本页排队中的旧快照全部作废，不写回。
  {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    const p = await ctx.newPage(); const errs = collectErrors(p);
    await addHost(p, hostOpts({}));
    await p.goto(url); await waitLoaded(p);
    await p.evaluate(() => { window.__cloud.rev = 2; window.__cloud.look.nick = '别页'; myLook.nick = '旧快照'; saveNow(); saveNow(); });
    await p.waitForFunction(() => myLook.nick === '别页', null, {timeout: 5000});
    await p.waitForTimeout(80);
    assert.equal(await p.evaluate(() => window.__sets.length), 0, 'stale conflict invalidates queued snapshots');
    assert.equal(await p.evaluate(() => loadRev), 2);
    assert.deepEqual(errs, []);
    await ctx.close(); done.push('stale-invalidates-queued');
  }

  // 10) 旧版存档缺字段：checkLook 归一后再比，不误报冲突，续写 rev 正常。
  {
    const legacy = {look: {nick: '旧版'}, sizeMode: 'fixed', point: [1169, 670], rev: 0};
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    const p = await ctx.newPage(); const errs = collectErrors(p);
    await addHost(p, hostOpts({cloud: legacy}));
    await p.goto(url); await waitLoaded(p);
    assert.equal(await p.evaluate(() => window.__gets), 1);
    assert.equal(await p.evaluate(() => myLook.nick), '旧版');
    await p.evaluate(() => saveNow());
    await p.waitForFunction(() => window.__sets.length >= 1, null, {timeout: 5000});
    assert.equal(await p.evaluate(() => window.__sets[0].rev), 1);
    assert.equal(await p.evaluate(() => window.__sets[0].look.nick), '旧版');
    assert.deepEqual(errs, []);
    await ctx.close(); done.push('legacy-fields-no-false-conflict');
  }

  // 11) 旧页被驳回后：重复离开、延时保存也不得再悄悄覆盖新页。
  {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    await ctx.route('**/*', r => {
      const u = r.request().url();
      if (u === SITE + 'new') return r.fulfill({contentType: 'text/html; charset=utf-8', body: fs.readFileSync(htmlPath, 'utf8')});
      return r.abort();
    });
    const a = await ctx.newPage(); const errs = collectErrors(a);
    await a.goto(SITE + 'new' + PLANAR); await waitLoaded(a);
    await openViaNav(a); await a.fill('#nick', '甲'); await a.selectOption('#spawn', '26'); await a.click('#beginWalk');
    await a.waitForFunction(() => JSON.parse(localStorage.getItem('swust.qingyi.walk.v1')).look.nick === '甲');
    const b = await ctx.newPage(); const errs2 = collectErrors(b);
    await b.goto(SITE + 'new' + PLANAR); await waitLoaded(b);
    await openViaNav(b); await b.fill('#nick', '乙'); await b.selectOption('#spawn', '27'); await b.click('#beginWalk');
    await b.waitForFunction(() => JSON.parse(localStorage.getItem('swust.qingyi.walk.v1')).look.nick === '乙');
    const rawB = JSON.parse(await b.evaluate(() => localStorage.getItem('swust.qingyi.walk.v1')));
    await a.evaluate(() => leaveWalk());
    await a.waitForFunction(() => myLook.nick === '乙');
    assert.deepEqual(await a.evaluate(() => storedPoint), rawB.point);
    await a.evaluate(() => { enterWalk(storedPoint.slice()); leaveWalk(); });
    await a.waitForTimeout(80);
    let cur = JSON.parse(await b.evaluate(() => localStorage.getItem('swust.qingyi.walk.v1')));
    assert.equal(cur.look.nick, '乙'); assert.deepEqual(cur.point, rawB.point);
    const revBefore = cur.rev;
    await b.evaluate(() => { const k = 'swust.qingyi.walk.v1'; const x = JSON.parse(localStorage.getItem(k)); x.rev = (x.rev || 0) + 1; x.look.nick = '丙'; localStorage.setItem(k, JSON.stringify(x)); });
    await a.evaluate(() => savePlayer(false));
    await a.waitForTimeout(900);
    cur = JSON.parse(await b.evaluate(() => localStorage.getItem('swust.qingyi.walk.v1')));
    assert.equal(cur.look.nick, '丙');
    assert.equal(cur.rev, revBefore + 1);
    assert.deepEqual(errs, []); assert.deepEqual(errs2, []);
    await ctx.close(); done.push('old-page-repeat-and-delay-no-overwrite');
  }

  // 12) 读档未决时打开又取消衣柜：不崩、不写、读档结果照常落到面板。
  {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    const p = await ctx.newPage(); const errs = collectErrors(p);
    await addHost(p, hostOpts({manual: true}));
    await p.goto(url); await waitBase(p);
    await openViaNav(p);
    await p.click('[data-kind="hair"][data-value="4"]');
    await p.click('#cancelLook');
    assert.equal(await p.evaluate(() => document.getElementById('closet').open), false);
    assert.equal(await p.evaluate(() => profileReady), false, 'cancel must not force the pending read to settle');
    assert.equal(await p.evaluate(() => window.__sets.length), 0, 'cancel writes nothing');
    await p.evaluate(() => window.__openGate());
    await waitLoaded(p);
    assert.equal(await p.evaluate(() => myLook.nick), '云端小人');
    assert.equal(await p.evaluate(() => myLook.hair), 3, 'late read lands even though the draft was cancelled');
    assert.equal(await p.evaluate(() => deferredProfile), null);
    assert.equal(await p.evaluate(() => window.__sets.length), 0);
    assert.deepEqual(errs, []);
    await ctx.close(); done.push('cancel-during-pending-read');
  }

  // 13) 旧页仍在漫游：别页改名并换位后，旧页连续 blur / visibilitychange / pagehide
  //     都不重新 enterWalk，也不得把新页的位置写回去。
  {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    await ctx.route('**/*', r => {
      const u = r.request().url();
      if (u === SITE + 'new') return r.fulfill({contentType: 'text/html; charset=utf-8', body: fs.readFileSync(htmlPath, 'utf8')});
      return r.abort();
    });
    const a = await ctx.newPage(); const errs = collectErrors(a);
    await a.goto(SITE + 'new' + PLANAR); await waitLoaded(a);
    await openViaNav(a); await a.fill('#nick', '甲'); await a.selectOption('#spawn', '26'); await a.click('#beginWalk');
    await a.waitForFunction(() => JSON.parse(localStorage.getItem('swust.qingyi.walk.v1')).look.nick === '甲');
    assert.equal(await a.evaluate(() => roam.active), true);
    const oldPoint = await a.evaluate(() => [short(roam.x), short(roam.y)]);

    const b = await ctx.newPage(); const errs2 = collectErrors(b);
    await b.goto(SITE + 'new' + PLANAR); await waitLoaded(b);
    await openViaNav(b); await b.fill('#nick', '乙'); await b.selectOption('#spawn', '27'); await b.click('#beginWalk');
    await b.waitForFunction(() => JSON.parse(localStorage.getItem('swust.qingyi.walk.v1')).look.nick === '乙');
    const rawB = JSON.parse(await b.evaluate(() => localStorage.getItem('swust.qingyi.walk.v1')));
    assert.notDeepEqual(rawB.point, oldPoint, 'other page really moved');

    // 旧页仍在漫游，靠被动事件（不是重新 enterWalk）触发保存。
    await a.evaluate(() => { window.dispatchEvent(new Event('blur')); });
    await a.waitForFunction(() => myLook.nick === '乙', null, {timeout: 5000});
    assert.deepEqual(await a.evaluate(() => storedPoint), rawB.point, 'conflict adopts other page position');
    assert.deepEqual(await a.evaluate(() => [short(roam.x), short(roam.y)]), rawB.point, 'roam follows the adopted point');
    assert.equal(await a.evaluate(() => roam.active), true);

    // 再连续触发隐藏与退出：都不写回，也不再提示第二次覆盖。
    await a.evaluate(() => {
      Object.defineProperty(document, 'hidden', {configurable: true, get: () => true});
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('pagehide'));
    });
    await a.waitForTimeout(120);
    let cur = JSON.parse(await b.evaluate(() => localStorage.getItem('swust.qingyi.walk.v1')));
    assert.equal(cur.look.nick, '乙');
    assert.deepEqual(cur.point, rawB.point, 'passive saves must not write the old page position');
    assert.equal(cur.rev, rawB.rev);

    // 明确续玩仍然可保存：换装提交后写回自己的新位置。
    // hidden 是只读 getter，直接赋值不生效；删掉自建的属性再恢复可见，才能触发真实的 visibilitychange。
    await a.evaluate(() => { delete document.hidden; });
    // 漫游中 #uxNav 被 body.walking 隐藏，走键盘 p 打开衣柜（真实可见操作路径）。
    await a.keyboard.press('p');
    await a.waitForFunction(() => document.getElementById('closet').open === true, null, {timeout: 5000});
    await a.fill('#nick', '甲二'); await a.click('#beginWalk');
    await a.waitForFunction(() => JSON.parse(localStorage.getItem('swust.qingyi.walk.v1')).look.nick === '甲二', null, {timeout: 5000});
    cur = JSON.parse(await b.evaluate(() => localStorage.getItem('swust.qingyi.walk.v1')));
    assert.equal(cur.look.nick, '甲二', 'explicit play still saves');
    assert.deepEqual(errs, []); assert.deepEqual(errs2, []);
    await ctx.close(); done.push('active-roam-passive-saves-no-overwrite');
  }

  // 14) 读档已就绪，只改昵称、不选起点：存档位置与固定身高（lockPx=30）都沿用，不被这次提交冲掉。
  {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    const p = await ctx.newPage(); const errs = collectErrors(p);
    await addHost(p, hostOpts({}));
    await p.goto(url); await waitLoaded(p);
    assert.equal(await p.evaluate(() => myLook.lockPx), 30);
    await openViaNav(p);
    assert.equal(await p.evaluate(() => document.getElementById('spawn').value), 'saved', 'saved spot is the default choice');
    await p.fill('#nick', '只改昵称');
    await p.click('#beginWalk');
    await p.waitForFunction(() => window.__sets.length >= 1, null, {timeout: 5000});
    const s14 = await p.evaluate(() => window.__sets[0]);
    assert.equal(s14.look.nick, '只改昵称');
    assert.equal(s14.look.lockPx, 30, 'untouched fixed height stays');
    assert.equal(s14.sizeMode, 'fixed');
    assert.deepEqual(s14.point, [1169, 670], 'unpicked start keeps the stored spot');
    assert.equal(s14.rev, 2);
    assert.equal(await p.evaluate(() => pointTouched), false);
    assert.deepEqual(errs, []);
    await ctx.close(); done.push('nick-only-ready-keeps-point-and-lock');
  }

  // 15) 读档还没回来就只改昵称提交：迟到的位置和固定身高仍要落在存档里，不能被这次提交抹掉。
  {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    const p = await ctx.newPage(); const errs = collectErrors(p);
    await addHost(p, hostOpts({manual: true}));
    await p.goto(url); await waitBase(p);
    await openViaNav(p);
    assert.equal(await p.evaluate(() => loadState), 'pending');
    await p.fill('#nick', '先提交再回读');
    await p.click('#beginWalk');
    assert.equal(await p.evaluate(() => queuedSave), true);
    assert.equal(await p.evaluate(() => window.__sets.length), 0, 'nothing written before the read settles');
    await p.evaluate(() => window.__openGate());
    await waitLoaded(p);
    await p.waitForFunction(() => window.__sets.length >= 1, null, {timeout: 5000});
    const s15 = await p.evaluate(() => window.__sets[0]);
    assert.equal(s15.look.nick, '先提交再回读');
    assert.equal(s15.look.lockPx, 30, 'late read still supplies the fixed height');
    assert.equal(s15.sizeMode, 'fixed');
    assert.deepEqual(s15.point, [1169, 670], 'late point survives the early submit');
    assert.equal(s15.rev, 2);
    assert.deepEqual(await p.evaluate(() => storedPoint), [1169, 670]);
    assert.deepEqual(errs, []);
    await ctx.close(); done.push('nick-only-pending-keeps-point-and-lock');
  }

  // 16) 原地换装：提交后写回脚下这个位置，而不是沿用旧存档位置。
  {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    const p = await ctx.newPage(); const errs = collectErrors(p);
    await addHost(p, hostOpts({}));
    await p.goto(url); await waitLoaded(p);
    await p.evaluate(() => { createWalkMap(); enterWalk(siteSpot(26)); roam.x = 1201; roam.y = 803; });
    await p.keyboard.press('p');
    await p.waitForFunction(() => document.getElementById('closet').open === true, null, {timeout: 5000});
    assert.equal(await p.evaluate(() => document.getElementById('spawn').value), 'here');
    await p.fill('#nick', '原地换装');
    await p.click('#beginWalk');
    await p.waitForFunction(() => window.__sets.length >= 1, null, {timeout: 5000});
    const s16 = await p.evaluate(() => window.__sets[0]);
    assert.deepEqual(s16.point, await p.evaluate(() => [short(1201), short(803)]), 'in-place change writes the spot under the walker');
    assert.deepEqual(await p.evaluate(() => storedPoint), await p.evaluate(() => [short(1201), short(803)]));
    assert.equal(s16.look.nick, '原地换装');
    assert.equal(s16.look.lockPx, 30);
    assert.deepEqual(errs, []);
    await ctx.close(); done.push('here-writes-current-spot');
  }

  // 17) 旧页 leaveWalk 被驳回：leaveWalk 会立刻清掉 toast，提示必须留到下一轮事件仍然可见；
  //     之后的重复保存也不得覆盖新页。本地存档是同步 setItem，pagehide 里可靠；
  //     宿主 walkStore.set 是异步 Promise，pagehide 里只能尽力而为，不在这里冒充完全可靠。
  {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    await ctx.route('**/*', r => {
      const u = r.request().url();
      if (u === SITE + 'new') return r.fulfill({contentType: 'text/html; charset=utf-8', body: fs.readFileSync(htmlPath, 'utf8')});
      return r.abort();
    });
    const a = await ctx.newPage(); const errs = collectErrors(a);
    await a.goto(SITE + 'new' + PLANAR); await waitLoaded(a);
    await openViaNav(a); await a.fill('#nick', '甲'); await a.selectOption('#spawn', '26'); await a.click('#beginWalk');
    await a.waitForFunction(() => JSON.parse(localStorage.getItem('swust.qingyi.walk.v1')).look.nick === '甲');
    const b = await ctx.newPage(); const errs2 = collectErrors(b);
    await b.goto(SITE + 'new' + PLANAR); await waitLoaded(b);
    await openViaNav(b); await b.fill('#nick', '乙'); await b.selectOption('#spawn', '27'); await b.click('#beginWalk');
    await b.waitForFunction(() => JSON.parse(localStorage.getItem('swust.qingyi.walk.v1')).look.nick === '乙');
    const rawB = await b.evaluate(() => localStorage.getItem('swust.qingyi.walk.v1'));
    // 真实离开操作：leaveWalk 内部 savePlayer(true) 被驳回后立刻隐藏 toast。
    await a.evaluate(() => leaveWalk());
    await a.waitForFunction(() => myLook.nick === '乙', null, {timeout: 5000});
    await a.waitForFunction(() => {
      const t = document.getElementById('toast');
      return t && !t.hidden && t.textContent.includes('其他页面更新');
    }, null, {timeout: 2000});
    assert.equal(await a.evaluate(() => localStorage.getItem('swust.qingyi.walk.v1')), rawB, 'old page exit must not overwrite the new save');
    // 再离开一次 + 延时保存：仍不覆盖。
    await a.evaluate(() => { leaveWalk(); savePlayer(false); });
    await a.waitForTimeout(900);
    assert.equal(await a.evaluate(() => localStorage.getItem('swust.qingyi.walk.v1')), rawB);
    assert.deepEqual(errs, []); assert.deepEqual(errs2, []);
    await ctx.close(); done.push('leavewalk-conflict-toast-visible');
  }

  // 18) 两个同源页面同时保存同一个宿主存档：Web Locks 独占段内重读最新版本，
  //     只允许一方写回，另一方提示冲突并采纳胜者，不再互相覆盖。
  {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    await ctx.route('**/*', r => {
      const u = r.request().url();
      if (u === SITE + 'new') return r.fulfill({contentType: 'text/html; charset=utf-8', body: fs.readFileSync(htmlPath, 'utf8')});
      return r.abort();
    });
    // 两页都先打开并读档，再让甲提交、乙在甲的慢写窗口内提交——
    // 这样“没有独占段”时乙一定读到旧版本并覆盖，而不是等甲落定后才来。
    const st = await addSharedHost(ctx, {cloud: CLOUD, setDelayAt: 1, setDelayMs: 2500});
    const a = await ctx.newPage(); const errsA = collectErrors(a);
    await a.goto(SITE + 'new' + PLANAR); await waitLoaded(a);
    assert.equal(await a.evaluate(() => navigator.locks ? 'yes' : 'no'), 'yes', 'Web Locks must exist for this case');
    const b = await ctx.newPage(); const errsB = collectErrors(b);
    await b.goto(SITE + 'new' + PLANAR); await waitLoaded(b);
    await openViaNav(a); await a.fill('#nick', '甲');
    await openViaNav(b); await b.fill('#nick', '乙');
    await a.click('#beginWalk');
    // 甲的第一笔 set 被刻意拖慢：set 已开始但还没落定，此时锁在甲手里，乙也来提交。
    await waitHost(a, s => s.sets >= 1);
    assert.equal(st.sets.length, 1);
    await b.click('#beginWalk');
    // 有锁：乙等到锁、读到甲写下的新版本、判定冲突、采纳胜者，宿主只写一次。
    // 没锁：乙直接读到旧版本并写第二笔——先等到任一结果，再用“只写一次”报出真正的问题。
    await waitEval(b, async () => {
      const h = await window.__hostState();
      return h.sets >= 2 || myLook.nick === '甲';
    }, 12000, 'two-tab settle');
    assert.equal(st.sets.length, 1, 'only the winner writes the host record');
    await b.waitForFunction(() => myLook.nick === '甲', null, {timeout: 4000});
    await b.waitForFunction(() => {
      const t = document.getElementById('toast');
      return t && !t.hidden && t.textContent.includes('其他页面更新');
    }, null, {timeout: 4000});
    const host = await waitHost(a, s => !!s.cloud && s.cloud.rev === 2);
    assert.equal(host.sets, 1, 'only the winner writes the host record');
    assert.equal(host.cloud.look.nick, '甲', 'loser must not overwrite the winner');
    assert.equal(host.cloud.rev, 2);
    assert.equal(await a.evaluate(() => storeLockState), 'locked');
    assert.equal(await b.evaluate(() => storeLockState), 'locked');
    assert.equal(await b.evaluate(() => loadRev), 2, 'loser adopts the winning revision');
    assert.deepEqual(await b.evaluate(() => storedPoint), [1169, 670]);
    assert.deepEqual(errsA, []); assert.deepEqual(errsB, []);
    await ctx.close(); done.push('two-tabs-lock-single-winner');
  }

  // 19) 宿主禁用/没有 Web Locks：退回原来的版本检查路径，不重跑写操作，也不重复提示。
  {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    await ctx.route('**/*', r => {
      const u = r.request().url();
      if (u === SITE + 'new') return r.fulfill({contentType: 'text/html; charset=utf-8', body: fs.readFileSync(htmlPath, 'utf8')});
      return r.abort();
    });
    await ctx.addInitScript(() => { try { Object.defineProperty(navigator, 'locks', {value: undefined, configurable: true}); } catch (e) {} });
    const st = await addSharedHost(ctx, {cloud: CLOUD, setDelayAt: 1, setDelayMs: 500});
    const a = await ctx.newPage(); const errsA = collectErrors(a);
    await a.goto(SITE + 'new' + PLANAR); await waitLoaded(a);
    assert.equal(await a.evaluate(() => navigator.locks ? 'yes' : 'no'), 'no', 'locks must be unavailable here');
    // 乙页必须在甲写回之前读到旧版本，否则它只是“读到新版本再改”，谈不上冲突。
    const b = await ctx.newPage(); const errsB = collectErrors(b);
    await b.goto(SITE + 'new' + PLANAR); await waitLoaded(b);
    assert.equal(await b.evaluate(() => loadRev), 1, 'loser starts from the old revision');
    await openViaNav(a); await a.fill('#nick', '甲'); await a.click('#beginWalk');
    await waitHost(a, s => !!s.cloud && s.cloud.rev === 2);
    await openViaNav(b); await b.fill('#nick', '乙'); await b.click('#beginWalk');
    // 无锁时靠版本检查：乙读到 rev 2 后仍然拒绝覆盖，并采纳胜者。
    await b.waitForFunction(() => myLook.nick === '甲', null, {timeout: 8000});
    const host = await waitHost(a, () => true);
    assert.equal(host.sets, 1, 'fallback path must not duplicate the write');
    assert.equal(host.cloud.look.nick, '甲');
    assert.equal(await a.evaluate(() => storeLockState), 'none');
    assert.equal(await b.evaluate(() => storeLockState), 'none');
    assert.deepEqual(errsA, []); assert.deepEqual(errsB, []);
    await ctx.close(); done.push('no-locks-version-check-fallback');
  }

  // 20) 旧记录整段没有 look：不再用默认造型覆盖、也不因读 lockPx 抛异常；
  //     同版本同快照不重复写，改了昵称才写回并保留位置。
  {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    const p = await ctx.newPage(); const errs = collectErrors(p);
    await addHost(p, hostOpts({cloud: {point: [1169, 670], rev: 1}}));
    await p.goto(url); await waitLoaded(p);
    assert.equal(await p.evaluate(() => loadRev), 1, 'legacy revision is adopted');
    assert.equal(await p.evaluate(() => myLook.nick), '小西', 'no look means keep the default, not a crash');
    assert.equal(await p.evaluate(() => myLook.lockPx), null);
    assert.deepEqual(await p.evaluate(() => storedPoint), [1169, 670], 'legacy point is still adopted');
    assert.notEqual(await p.evaluate(() => baseLook), null, 'baseLook is filled even without look');
    // 缺 look 的快照比较不得抛异常。
    assert.equal(await p.evaluate(() => sameSnapshot({point: [1169, 670], rev: 1}, {look: {...myLook}, sizeMode: 'world', point: [1169, 670]})), true);
    assert.equal(await p.evaluate(() => sameSnapshot({look: {nick: '别处'}, rev: 1}, {look: {...myLook}, sizeMode: 'world', point: [1169, 670]})), false);
    // 同版本同快照：不写。
    await p.evaluate(() => saveNow());
    await p.waitForTimeout(150);
    assert.equal(await p.evaluate(() => window.__sets.length), 0, 'identical snapshot must not be written again');
    // 只改昵称：写回 rev+1，位置保留，lockPx 保持 null（不凭空定格）。
    await p.evaluate(() => { myLook.nick = '旧档补名'; saveNow(); });
    await p.waitForFunction(() => window.__sets.length >= 1, null, {timeout: 5000});
    const s20 = await p.evaluate(() => window.__sets[0]);
    assert.equal(s20.look.nick, '旧档补名');
    assert.equal(s20.look.lockPx, null);
    assert.equal(s20.sizeMode, 'world');
    assert.deepEqual(s20.point, [1169, 670]);
    assert.equal(s20.rev, 2);
    assert.deepEqual(errs, []);
    await ctx.close(); done.push('legacy-no-look-safe');
  }

  // 21) 空档：确认旧档不存在后立即提交新角色，默认固定屏幕身高 lockPx>0 且存为 fixed。
  {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    const p = await ctx.newPage(); const errs = collectErrors(p);
    await addHost(p, hostOpts({cloud: null}));
    await p.goto(url); await waitLoaded(p);
    assert.equal(await p.evaluate(() => loadState), 'ready');
    assert.equal(await p.evaluate(() => window.__gets), 1, 'empty store read once');
    assert.equal(await p.evaluate(() => window.__cloud), null, '旧档确认不存在');
    assert.equal(await p.evaluate(() => myLook.lockPx), null, 'no old look means no stored lock before submit');
    await openViaNav(p);
    await p.fill('#nick', '新角色');
    await p.click('#beginWalk');
    await p.waitForFunction(() => window.__sets.length >= 1, null, {timeout: 5000});
    const s21 = await p.evaluate(() => window.__sets[0]);
    assert.equal(s21.look.nick, '新角色');
    assert.ok(s21.look.lockPx > 0, 'new role default lockPx must be positive');
    assert.equal(s21.sizeMode, 'fixed');
    assert.equal(s21.rev, 1);
    assert.deepEqual(errs, []);
    await ctx.close(); done.push('empty-store-first-submit-default-fixed');
  }

  // 22) 读档未决先提交且没手动选身高：迟到的旧档显式 world/0 与 fixed/30 都要采纳。
  for (const [label, lateLock, lateMode] of [['late-world-zero', 0, 'world'], ['late-fixed-30', 30, 'fixed']]) {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    const p = await ctx.newPage(); const errs = collectErrors(p);
    const lateCloud = JSON.parse(JSON.stringify(CLOUD)); lateCloud.look.lockPx = lateLock; lateCloud.sizeMode = lateMode;
    await addHost(p, hostOpts({manual: true, cloud: lateCloud}));
    await p.goto(url); await waitBase(p);
    await openViaNav(p);
    assert.equal(await p.evaluate(() => loadState), 'pending');
    assert.equal(await p.evaluate(() => draftLockPicked), false);
    await p.click('#beginWalk');
    assert.equal(await p.evaluate(() => queuedSave), true);
    assert.equal(await p.evaluate(() => window.__sets.length), 0, 'nothing written before the read settles');
    await p.evaluate(() => window.__openGate());
    await waitLoaded(p);
    await p.waitForFunction((v) => myLook.lockPx === v, lateLock, {timeout: 5000});
    assert.equal(await p.evaluate(() => myLook.lockPx), lateLock, 'late lockPx ' + label + ' must be adopted');
    assert.equal(await p.evaluate(() => myLook.lockPx ? 'fixed' : 'world'), lateMode, 'late size mode ' + label + ' must be adopted');
    await p.waitForTimeout(150);
    assert.equal(await p.evaluate(() => window.__sets.length), 0, 'adopted snapshot equals the late record: no write needed');
    assert.deepEqual(errs, []);
    await ctx.close(); done.push('pending-unpicked-height-adopts-' + label);
  }

  // 23) 手工选 world 或 fixed 后立即提交：迟到的相反选择不得撤销手工选择。
  for (const [label, btn, lateLock, lateMode, wantMode] of [
    ['manual-world-vs-late-fixed', '#sizeWorld', 30, 'fixed', 'world'],
    ['manual-fixed-vs-late-world', '#sizeScreen', 0, 'world', 'fixed']
  ]) {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    const p = await ctx.newPage(); const errs = collectErrors(p);
    const lateCloud = JSON.parse(JSON.stringify(CLOUD)); lateCloud.look.lockPx = lateLock; lateCloud.sizeMode = lateMode;
    await addHost(p, hostOpts({manual: true, cloud: lateCloud}));
    await p.goto(url); await waitBase(p);
    await openViaNav(p);
    await p.click(btn);
    assert.equal(await p.evaluate(() => draftLockPicked), true);
    const picked = await p.evaluate(() => draftLook.lockPx);
    if (wantMode === 'world') assert.equal(picked, 0); else assert.ok(picked > 0, 'fixed choice must be captured before submit');
    await p.click('#beginWalk');
    assert.equal(await p.evaluate(() => queuedSave), true);
    assert.equal(await p.evaluate(() => window.__sets.length), 0, 'nothing written before the read settles');
    await p.evaluate(() => window.__openGate());
    await waitLoaded(p);
    assert.equal(await p.evaluate(() => myLook.lockPx), picked, 'late contrary read must not undo manual choice');
    await p.waitForFunction(() => window.__sets.length >= 1, null, {timeout: 5000});
    const s23 = await p.evaluate(() => window.__sets[0]);
    assert.equal(s23.look.lockPx, picked);
    assert.equal(s23.sizeMode, wantMode);
    assert.equal(s23.rev, 2);
    assert.deepEqual(errs, []);
    await ctx.close(); done.push(label);
  }

  // 24) 读档未决先提交（未选起点）后真实 WASD 移动并松开：迟到的 [1169,670] 不得把人拽回旧点。
  {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    const p = await ctx.newPage(); const errs = collectErrors(p);
    await addHost(p, hostOpts({manual: true}));
    await p.goto(url); await waitBase(p);
    await openViaNav(p);
    assert.equal(await p.evaluate(() => loadState), 'pending');
    assert.equal(await p.evaluate(() => spawnPicked), false);
    await p.click('#beginWalk');
    assert.equal(await p.evaluate(() => pendingImplicitSpot), true);
    assert.equal(await p.evaluate(() => storedPoint), null);
    const start = await p.evaluate(() => [roam.x, roam.y]);
    await p.keyboard.down('d');
    await p.waitForFunction(([x, y]) => Math.hypot(roam.x - x, roam.y - y) > 5, start, {timeout: 5000});
    await p.keyboard.up('d'); await p.waitForTimeout(250);
    const before = await p.evaluate(() => [short(roam.x), short(roam.y)]);
    assert.ok(Math.hypot(before[0] - start[0], before[1] - start[1]) > 5, 'WASD really moved the walker');
    assert.equal(await p.evaluate(() => window.__sets.length), 0, 'pending read: no write yet');
    await p.evaluate(() => window.__openGate());
    await waitLoaded(p);
    await p.waitForFunction(() => window.__sets.length >= 1, null, {timeout: 5000});
    assert.deepEqual(await p.evaluate(() => [short(roam.x), short(roam.y)]), before, 'late read must not undo a real WASD move');
    assert.deepEqual(await p.evaluate(() => storedPoint), before);
    const s24 = await p.evaluate(() => window.__sets[0]);
    assert.deepEqual(s24.point, before);
    assert.equal(s24.rev, 2);
    assert.equal(await p.evaluate(() => pointTouched), true);
    assert.equal(await p.evaluate(() => pendingImplicitSpot), false);
    assert.deepEqual(errs, []);
    await ctx.close(); done.push('pending-wasd-move-keeps-point');
  }

  // 25) 读档未决先提交（未选起点）后经地点直接跳转：迟到的旧位置也不得覆盖。
  {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    const p = await ctx.newPage(); const errs = collectErrors(p);
    await addHost(p, hostOpts({manual: true}));
    await p.goto(url); await waitBase(p);
    await openViaNav(p);
    await p.click('#beginWalk');
    await p.evaluate(() => { setWalkMode('jump'); jump(2); });
    await p.waitForTimeout(120);
    const before = await p.evaluate(() => [short(roam.x), short(roam.y)]);
    assert.notDeepEqual(before, [1169, 670], 'jump really moved the walker');
    assert.equal(await p.evaluate(() => window.__sets.length), 0, 'pending read: no write yet');
    await p.evaluate(() => window.__openGate());
    await waitLoaded(p);
    await p.waitForFunction(() => window.__sets.length >= 1, null, {timeout: 5000});
    assert.deepEqual(await p.evaluate(() => [short(roam.x), short(roam.y)]), before, 'late read must not undo a jump destination');
    assert.deepEqual(await p.evaluate(() => storedPoint), before);
    const s25 = await p.evaluate(() => window.__sets[0]);
    assert.deepEqual(s25.point, before);
    assert.equal(s25.rev, 2);
    assert.equal(await p.evaluate(() => pointTouched), true);
    assert.equal(await p.evaluate(() => pendingImplicitSpot), false);
    assert.deepEqual(errs, []);
    await ctx.close(); done.push('pending-jump-keeps-point');
  }

  // 26) 读档未决先提交但完全没移动：迟到的旧位置照常采纳，不重复写。
  {
    const ctx = await browser.newContext({viewport: {width: 1112, height: 748}, reducedMotion: 'reduce'});
    const p = await ctx.newPage(); const errs = collectErrors(p);
    await addHost(p, hostOpts({manual: true}));
    await p.goto(url); await waitBase(p);
    await openViaNav(p);
    await p.click('#beginWalk');
    await p.waitForTimeout(200);
    const before = await p.evaluate(() => [short(roam.x), short(roam.y)]);
    assert.notDeepEqual(before, [1169, 670], 'no movement: still at the default spawn spot');
    await p.evaluate(() => window.__openGate());
    await waitLoaded(p);
    await p.waitForTimeout(250);
    assert.deepEqual(await p.evaluate(() => [short(roam.x), short(roam.y)]), [1169, 670], 'no movement: late old point is adopted');
    assert.deepEqual(await p.evaluate(() => storedPoint), [1169, 670]);
    assert.equal(await p.evaluate(() => pointTouched), false);
    assert.equal(await p.evaluate(() => window.__sets.length), 0, 'adopted snapshot equals the late record: no write needed');
    assert.deepEqual(errs, []);
    await ctx.close(); done.push('pending-no-move-adopts-old-point');
  }
  console.log('round ' + round + ': ' + done.join(', '));
}

(async () => {
  const htmlPath = buildInline();
  const browser = await chromium.launch({executablePath: require('../tools/browser.cjs'), headless: true});
  try {
    for (let round = 1; round <= 3; round++) await suite(browser, htmlPath, round);
    console.log('save-conflicts: 3 rounds passed');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
