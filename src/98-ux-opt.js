/* 98-ux-opt.js — 体验优化层：分层导航、情境工具条、首次进入引导。 */
(function uxOptimize(){
  'use strict';
  const byId = id => document.getElementById(id);
  const LS = {welcome: 'swust-ux-welcome-seen-v1', primary: 'swust-ux-primary-mode-v1'};
  let welcomeStep = 0;
  let welcome = null, settings = null, scrim = null;
  let stateFrame = 0;

  /* ---------- 操作指南：校园探索者任务书（游戏化指引） ---------- */
  const GUIDE_KEY = 'swust-ux-guide-progress-v1';
  let guide = null, guideChapter = 0;
  let guideDone = {};
  try { guideDone = JSON.parse(localStorage.getItem(GUIDE_KEY) || '{}') || {}; } catch (e) { guideDone = {}; }
  const GUIDE_CHAPTERS = [
    {name:'初到校园', sub:'序章 · 教学关', kicker:'序章 · 教学关', title:'先学会在校园里走', lead:'欢迎，探索者！完成下面的任务，就能在地图上行动自如。',
      tasks:[
        {id:'g-drag', title:'拖动地图', desc:'按住画面拖动，就能平移整张校园地图。', keys:['拖动']},
        {id:'g-zoom', title:'缩放地图', desc:'滚轮或双指缩放；双击也能放大。放大后拖动，看清楼和路。', keys:['滚轮 / 双指','双击']},
        {id:'g-building', title:'点一栋楼', desc:'轻点楼体看简介；点「看近景」看代表立面，或「从这里出发」走到楼外。', keys:['点楼体']},
        {id:'g-search', title:'搜一个地点', desc:'按 / 或点左上角放大镜，搜楼号、用途或旧称：试试「东苑二十五」「西苑7A」「二食堂」。', keys:['/'], go:'search'}
      ]},
    {name:'校园导览', sub:'第一关 · 路线探索', kicker:'第一关 · 路线探索', title:'跟着 49 站，逛遍校园', lead:'点校名或按 M 进入导览；照着任务走，一圈就看完整座校园。',
      tasks:[
        {id:'g-tour', title:'打开校园导览', desc:'点校名，或按 M 打开校园导览。里面有 49 个地标和「自动巡游」。', keys:['M'], go:'tour'},
        {id:'g-next', title:'上一站 / 下一站', desc:'导览中按 ← / → 翻站，空格 暂停或继续；屏幕上的进度会告诉你第几站。', keys:['←','→','空格']},
        {id:'g-bird', title:'全校鸟瞰', desc:'点导览面板里的「全校鸟瞰」看全图；点选一个位置再看近景。', keys:['全校鸟瞰']},
        {id:'g-steps', title:'看台阶', desc:'点校名 →「看台阶」，可切换台阶路口、东门叠水、东八舞池。', keys:['看台阶']},
        {id:'g-season', title:'四季漫游', desc:'按 R 开始或结束四季漫游。', keys:['R']}
      ]},
    {name:'我的角色', sub:'第二关 · 角色养成', kicker:'第二关 · 角色养成', title:'创建你的校园分身', lead:'你的角色就是你：挑外观、取昵称、选一个出发地点，然后开始漫游。',
      tasks:[
        {id:'g-role', title:'打开「我的角色」', desc:'点顶部「我的角色」：挑外观、取昵称、选出发地点，点「开始漫游」。', keys:['我的角色'], go:'role'},
        {id:'g-walk', title:'用 WASD 走起来', desc:'小人漫游：WASD、方向键或手机左手摇杆移动；点空地会自动绕路，点旗帜可搜 100 个地点。', keys:['W','A','S','D']},
        {id:'g-run', title:'跑、挥手、跟随', desc:'按住 Shift 跑步，E 挥手，F 跟随，X 停止自动步行。', keys:['Shift','E','F','X']},
        {id:'g-wear', title:'换一套造型', desc:'漫游中按 P 换装；弹层底部可在「固定屏幕大小」和「与路人等比例」间切换。', keys:['P'], go:'role'},
        {id:'g-leave', title:'退出漫游', desc:'Esc 先停止自动步行，再按一次退出，回到普通地图。', keys:['Esc']}
      ]},
    {name:'显示设置', sub:'第三关 · 场景魔术', kicker:'第三关 · 场景魔术', title:'把校园调成你喜欢的样子', lead:'四季、天气、时间、地形、视角和收藏，都收在这一关的「显示设置」里。',
      tasks:[
        {id:'g-seasonw', title:'四季与天气', desc:'打开「显示设置 → 季节与天气」，切换四季、查看天气变化。', keys:['显示设置'], go:'settings'},
        {id:'g-time', title:'时间与光影', desc:'拖时间条看一天的光影；空格 播放一天，点太阳或月亮切换昼夜。', keys:['空格']},
        {id:'g-terrain', title:'地形与等高线', desc:'按 Y 或点「地形」：地形 → 10 米等高线 → 关闭，循环切换。', keys:['Y']},
        {id:'g-free', title:'自由视角', desc:'按 C 在环绕、第一人称和地图间切换；WASD 移动，方向键转头，G 锁定鼠标，0 返回地图。', keys:['C','G','0']},
        {id:'g-rotate', title:'旋转与俯仰', desc:'按 [ / ] 转 15°，, / . 调俯仰；V 正俯视，N 北向上，0 回正，O 环看。', keys:['[',']',',','.','V','N','O']},
        {id:'g-hide', title:'隐藏界面', desc:'按 H 隐藏或恢复界面；T 移轴景深，L 地名标注。', keys:['H','T','L']},
        {id:'g-favorite', title:'收藏一个视角', desc:'按 B 打开「我的视角」。点书签收藏当前视角，点复制图标得视角码。', keys:['B'], go:'favorites'}
      ]},
    {name:'键位图鉴', sub:'隐藏关 · 高手速查', kicker:'隐藏关 · 键位图鉴', title:'全部快捷键，一图收好', lead:'把这张键位图收进口袋。', keys:true},
    {name:'地图图鉴', sub:'设定集 · 地图来源', kicker:'设定集 · 地图来源', title:'这座校园是怎么画出来的', lead:'地图由代码绘制，楼高、线路和班次均为示意。', lore:true}
  ];
  const guideTotal = () => GUIDE_CHAPTERS.reduce((n,c)=>n+((c.tasks||[]).length),0);
  const guideDoneCount = () => { let n=0; GUIDE_CHAPTERS.forEach(c=>(c.tasks||[]).forEach(t=>{if(guideDone[t.id])n++})); return n; };
  const guideSave = () => { try { localStorage.setItem(GUIDE_KEY, JSON.stringify(guideDone)); } catch (e) {} };

  /* ---------- style ---------- */
  const css = String.raw`
#uxNav{position:fixed;left:50%;top:var(--top);transform:translateX(-50%);z-index:30;display:flex;align-items:center;gap:4px;padding:5px;background:var(--paper);border:2px solid var(--rim);border-radius:16px;box-shadow:4px 6px 0 rgba(32,89,71,.2)}
.ux-navbtn{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:68px;min-height:40px;padding:4px 10px;border:0;border-radius:10px;background:transparent;color:var(--ink);font:inherit;font-size:13px;line-height:1.2;cursor:pointer}
.ux-navbtn:hover{background:#e1ecd5}
.ux-navbtn:focus-visible{outline:2px solid var(--green);outline-offset:2px}
.ux-navbtn.ux-active{background:var(--green);color:#fff}
.ux-navbtn small{font-size:11px;opacity:.8;line-height:1.3}
#uxHelpBtn{position:fixed;right:var(--space);top:var(--top);z-index:30;min-width:88px}
#uxHintBar{position:fixed;left:50%;bottom:var(--bottom);transform:translateX(-50%);z-index:6;padding:4px 12px;border-radius:999px;background:rgba(255,249,232,.92);border:1px solid #93ad95;font-size:12px;color:var(--ink);pointer-events:none;white-space:nowrap}
#uxContext{position:fixed;left:50%;top:calc(var(--top) + 58px);transform:translateX(-50%);z-index:31;display:flex;align-items:center;gap:8px;padding:5px 8px 5px 13px;background:#183c34;color:#fff8df;border-radius:999px;font-size:13px;box-shadow:0 2px 8px rgba(0,0,0,.22)}
#uxContext button{border:0;border-radius:999px;background:#fff8df;color:#183c34;padding:3px 10px;cursor:pointer;font:inherit;font-size:12px}
body.walking #uxNav,body.walking #uxHelpBtn,body.walking #uxHintBar{display:none!important}
body.ux-opt #avatarLaunch{display:none!important}
body.ux-opt>#controls,body.ux-opt>#orbitPad,body.ux-opt>#utility,body.ux-opt>#tools,body.ux-opt>#dock{display:none!important}
#uxScrim{position:fixed;inset:0;z-index:59;background:rgba(18,42,34,.34)}
#uxSettings{position:fixed;top:calc(var(--top) + 52px);right:var(--space);bottom:var(--bottom);width:min(420px,calc(100vw - 20px));z-index:60;display:flex;flex-direction:column;gap:10px;overflow:auto;padding:14px 14px 18px;background:var(--paper);border:2px solid var(--rim);border-radius:18px;box-shadow:6px 8px 0 rgba(32,89,71,.25)}
#uxSettings .ui{position:static!important;left:auto!important;right:auto!important;top:auto!important;bottom:auto!important;transform:none!important;z-index:auto!important;align-items:center!important;box-shadow:none!important}
#uxSettings #controls,#uxSettings #orbitPad,#uxSettings #utility,#uxSettings #tools,#uxSettings #dock{display:flex!important;flex-wrap:wrap!important;gap:5px!important;padding:0!important;width:100%!important;background:transparent!important;border:0!important}
#uxSettings #tools{flex-direction:row!important}
#uxSettings #tools .box{flex-direction:row!important}
#uxSettings #dock #hour{flex:1;min-width:190px;width:auto}
#uxSettings #lightPicker{position:static!important;width:100%!important;max-height:none!important;box-shadow:none!important}
.ux-set-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.ux-set-head h2{margin:2px 0 0;font-size:22px;text-align:left}
.ux-kicker{font-size:12px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#53725f}
.ux-set-close{border:1px solid var(--rim);background:#fffdf0;border-radius:999px;padding:3px 10px;cursor:pointer;font:inherit;font-size:12px}
#uxSettings section.ux-set{border-top:1px solid #a9b9a4;padding-top:9px}
#uxSettings h3{margin:0 0 6px;font-size:14px}
#uxSettings .ux-set-note{margin:5px 0 0;font-size:12.5px;line-height:1.5;color:#3f5647}
.ux-set-btnrow{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}
.ux-softbtn{border:1px solid var(--rim);border-radius:999px;background:#fffdf0;padding:4px 11px;cursor:pointer;font:inherit;font-size:12px}
.ux-softbtn:hover{background:#e1ecd5}
.ux-overlay{position:fixed;inset:0;z-index:100;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(15,38,31,.64);backdrop-filter:blur(3px)}
.ux-welcome-card{width:min(680px,100%);max-height:calc(100dvh - 36px);overflow:auto;background:var(--paper);border:3px solid var(--rim);border-radius:22px;box-shadow:0 20px 50px rgba(0,0,0,.35);padding:22px 28px 20px;color:var(--ink)}
.ux-welcome-top{display:flex;justify-content:space-between;align-items:center;gap:10px}
.ux-welcome-top .ux-kicker{color:var(--green)}
.ux-linkbtn{border:0;background:transparent;text-decoration:underline;cursor:pointer;color:#476253;font:inherit;font-size:12px}
.ux-stepdots{display:flex;gap:6px;margin:14px 0 8px}
.ux-stepdots i{width:22px;height:4px;border-radius:99px;background:#c7d2c0;display:block}
.ux-stepdots i.on{background:var(--green)}
.ux-wstep h2{margin:4px 0 8px;font-size:clamp(27px,3.5vw,38px);line-height:1.15;letter-spacing:.01em}
.ux-wstep p{margin:8px 0;font-size:15px;line-height:1.75}
.ux-wstep .ux-note{color:#3f5647;font-size:13px}
.ux-gestures{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0 4px}
.ux-gesture{border:1px solid #a6b8a1;border-radius:12px;padding:10px 11px;background:#fffdf0;font-size:13px;line-height:1.5}
.ux-gesture b{display:block;font-size:14px}
.ux-gesture span{font-size:13px;color:#435b4c}
.ux-kbd{display:inline-block;border:1px solid #93aa93;border-bottom-width:2px;border-radius:5px;background:#fff;padding:0 5px;font:inherit;font-size:12px;font-weight:700}
.ux-choices{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:14px 0 8px}
.ux-choice{display:flex;flex-direction:column;align-items:flex-start;gap:5px;text-align:left;border:2px solid var(--rim);border-radius:14px;padding:12px 12px 10px;background:#fffdf0;cursor:pointer;color:var(--ink);font:inherit}
.ux-choice:hover,.ux-choice:focus-visible{background:#e5efd9;outline:2px solid var(--green)}
.ux-choice b{font-size:16px}.ux-choice span{font-size:13px;line-height:1.55;color:#3f5647}.ux-choice em{font-size:12px;font-style:normal;color:var(--green);font-weight:700}
.ux-welcome-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px;border-top:1px solid #a9b9a4;padding-top:10px}
.ux-next{border:2px solid var(--rim);border-radius:999px;background:var(--green);color:#fffdf3;padding:8px 22px;font:inherit;font-weight:800;cursor:pointer}
.ux-next:hover{filter:brightness(1.1)}
#uxWelcomeKey{font-size:12px;color:#3f5647}
#uxWelcomeOptions{display:flex;flex-direction:column;gap:8px}
#uxRoleBoot{display:flex;align-items:center;gap:12px;padding:11px 22px 10px;background:linear-gradient(180deg,#e5efd0,#f5eed8);border-bottom:1px solid #a9b9a4}
#uxRoleBoot[hidden]{display:none}
#uxRoleBoot .ux-role-badge{flex:none;border-radius:999px;background:var(--green);color:#fff;padding:5px 11px;font-size:12px;font-weight:800;letter-spacing:.05em}
#uxRoleBoot h1{margin:0 0 2px;font-size:22px;line-height:1.15;letter-spacing:.05em}
#uxRoleBoot p{margin:0;font-size:13px;line-height:1.45;color:#355344}
#uxRoleFlow{display:flex;gap:5px;list-style:none;margin:0 0 0 auto;padding:0;flex:none}
#uxRoleFlow li{border:1px solid #9ab096;border-radius:999px;background:#fffdf0;padding:3px 8px;font-size:11px;white-space:nowrap;color:#355344}
#uxRoleFlow li b{color:var(--green)}
#closet.ux-role-onboard .closetTop h2{color:#164b3c}
#closet.ux-role-onboard #cancelLook{border:1px solid var(--rim);border-radius:999px;min-width:0;width:auto;padding:2px 9px;font-size:12px}
#closet.ux-role-onboard #cancelLook::after{content:'先逛逛'}
@media (max-width:820px){
  #uxRoleBoot{display:block;padding:8px 14px 7px}
  #uxRoleBoot h1{font-size:19px}
  #uxRoleBoot p{font-size:12px}
  #uxRoleFlow{display:none}
  #closet.ux-role-onboard #cancelLook::after{content:'先逛逛'}
}
@media (max-width:820px){
  #uxNav{top:auto;bottom:calc(var(--bottom) + 3px);width:calc(100vw - 12px);justify-content:space-between;border-radius:16px;padding:4px;gap:2px}
  .ux-navbtn{flex:1 1 0;min-width:0;min-height:52px;padding:3px 2px;font-size:11px}
  .ux-navbtn small{display:none}
  #uxHintBar{display:none}
  #uxHelpBtn{top:calc(var(--top) + 2px);right:var(--space);min-width:70px;font-size:12px;padding:4px 7px}
  #uxContext{top:auto;bottom:calc(var(--bottom) + 68px)}
  #uxSettings{top:calc(var(--top) + 46px);right:7px;bottom:calc(var(--bottom) + 70px);width:calc(100vw - 14px)}
  #uxSettings section.ux-set{display:block!important}
  #uxSettings #orbitPad,#uxSettings #utility{flex-direction:row!important;align-items:center!important;justify-content:flex-start!important}
  #uxSettings #utility .box{flex-direction:row!important;width:auto!important;flex-wrap:wrap!important}
  #uxSettings #orbitPad #orbitToggle{flex-direction:row!important;gap:4px!important}
  #uxSettings #orbitPad #orbitToggle[aria-pressed=true]{min-width:0!important}
  #uxSettings #orbitPad :is(#freeLook,#terrainToggle){width:auto!important;min-width:0!important;padding-inline:8px!important;font-size:13px!important}
  #uxSettings #orbitPad button,#uxSettings #utility button{min-height:34px!important;height:auto!important}
  #uxSettings #orbitPad :is(#orbitLeft,#orbitRight,#orbitUp,#orbitDown,#orbitReset){display:inline-flex!important}
  #uxSettings #orbitPad #orbitDial{display:block!important}
  #uxSettings #orbitPad #orbitReset{border:1px solid #204b3d25!important;border-radius:999px!important;padding:4px 8px!important}
  .ux-welcome-card{padding:18px 16px 16px}
  .ux-gestures,.ux-choices{grid-template-columns:1fr}
  .ux-choice{padding:9px 10px}
}
@media (max-width:520px){.ux-navbtn{font-size:10px}.ux-welcome-top .ux-kicker{font-size:10px}}
/* ---------- 操作指南：校园探索者任务书 ---------- */
#uxGuide{z-index:120;padding:12px}
#uxGuide .uxg-card{width:min(980px,100%);height:min(780px,calc(100dvh - 24px));display:flex;flex-direction:column;overflow:hidden;background:var(--paper);border:3px solid var(--rim);border-radius:22px;box-shadow:0 22px 60px rgba(0,0,0,.4);color:var(--ink)}
.uxg-top{display:flex;align-items:center;gap:16px;padding:12px 20px;background:linear-gradient(90deg,#163f35,#205947 60%,#3f6e54);color:#fff8df;flex:none}
.uxg-brand{display:flex;flex-direction:column;gap:1px}
.uxg-kicker{font-size:10.5px;font-weight:800;letter-spacing:.16em;color:#f6dc8e}
.uxg-title{margin:0;font-size:23px;letter-spacing:.03em}
.uxg-title small{font-size:12px;font-weight:400;opacity:.8;margin-left:8px}
.uxg-progress{margin-left:auto;min-width:210px}
.uxg-progtext{display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;color:#fff8df}
.uxg-progbar{height:9px;border-radius:99px;border:1px solid #886;background:#17372e;overflow:hidden}
.uxg-progbar i{display:block;height:100%;background:linear-gradient(90deg,#f0c24e,#9bd45d);width:0%}
.uxg-topclose{border:1px solid #ffffff66;border-radius:999px;background:transparent;color:#fff8df;cursor:pointer;font:inherit;font-size:12px;padding:4px 10px}
.uxg-body{display:flex;min-height:0;flex:1}
.uxg-tabs{flex:0 0 188px;display:flex;flex-direction:column;gap:4px;padding:10px 8px;background:#e9e3c6;border-right:2px solid #b6bea5;overflow:auto}
.uxg-tab{display:block;width:100%;border:2px solid transparent;border-radius:11px;background:transparent;color:#274c3d;text-align:left;padding:8px 9px;cursor:pointer;font:inherit}
.uxg-tab:hover{background:#f7f1d8}
.uxg-tab.on{background:#1e5a47;border-color:#0f3c31;color:#fff8df}
.uxg-tab b{display:block;font-size:13px}
.uxg-tab small{display:block;font-size:10.5px;opacity:.75}
.uxg-tab i{display:block;font-size:10px;font-style:normal;margin-top:2px}
.uxg-page{flex:1;min-width:0;overflow:auto;padding:18px 22px 16px}
.uxg-page .uxg-eyebrow{margin:0 0 3px;font-size:11px;font-weight:800;letter-spacing:.14em;color:#5e7c62}
.uxg-page h2{margin:0 0 5px;font-size:26px;line-height:1.2}
.uxg-lead{margin:0 0 12px;font-size:14px;line-height:1.65;color:#365242}
.uxg-quests{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.uxg-task{display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:8px;align-items:start;padding:9px 10px;border:2px solid #a7b89f;border-radius:13px;background:#fffdf0}
.uxg-task.done{border-color:#5f9a63;background:#e6f0d8}
.uxg-num{display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9px;background:#dcead1;color:#1f5a47;font-size:13px;font-weight:800}
.uxg-task.done .uxg-num{background:#5f9a63;color:#fff}
.uxg-task h3{margin:0;font-size:15px;line-height:1.35}
.uxg-task p{margin:3px 0 4px;font-size:12.5px;line-height:1.5;color:#3c5746}
.uxg-tag{display:inline-block;margin-left:5px;border-radius:999px;padding:0 5px;background:#e4d99a;color:#5a4b1d;font-size:10px;font-weight:700}
.uxg-keys{display:flex;flex-wrap:wrap;gap:3px}
.uxg-key{display:inline-block;border:1px solid #8ea48e;border-bottom-width:2px;border-radius:4px;background:#fff;padding:0 4px;font-size:10.5px;font-weight:700;white-space:nowrap}
.uxg-taskbtns{display:flex;flex-direction:column;gap:3px}
.uxg-check,.uxg-go{border:1px solid #89a08a;border-radius:999px;background:#fffdf0;padding:2px 7px;cursor:pointer;font:inherit;font-size:11px;white-space:nowrap}
.uxg-check.on{background:#5f9a63;border-color:#3c7740;color:#fff}
.uxg-go{background:#1e5a47;color:#fff8df;border-color:#123e31}
.uxg-shortcutwrap{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:8px}
.uxg-keytable{width:100%;border-collapse:collapse;font-size:12.5px}
.uxg-keytable td{padding:4px 5px;border-bottom:1px solid #c5cfb9}
.uxg-keytable td:first-child{width:84px;white-space:nowrap}
.uxg-lore{margin:8px 0 0;padding:10px 13px;border-left:4px solid #6b9a6d;background:#eef3df;border-radius:0 10px 10px 0;font-size:12.5px;line-height:1.6}
.uxg-lore a{color:#1f5a47}
.uxg-foot{display:flex;align-items:center;gap:8px;padding:8px 16px;border-top:2px solid #b6bea5;background:#e9e3c6;flex:none}
.uxg-foot .uxg-navbtn{border:1px solid #7d967d;border-radius:999px;background:#fffdf0;padding:5px 13px;cursor:pointer;font:inherit;font-size:12px}
.uxg-foot .uxg-navbtn:disabled{opacity:.35;cursor:default}
.uxg-foot .uxg-where{margin-left:auto;font-size:11px;color:#506452}
@media (max-width:820px){
  #uxGuide{padding:5px}
  #uxGuide .uxg-card{height:calc(100dvh - 10px);border-radius:15px}
  .uxg-top{padding:8px 11px;gap:8px}
  .uxg-title{font-size:17px}.uxg-title small{display:none}
  .uxg-progress{display:none}
  .uxg-body{flex-direction:column}
  .uxg-tabs{flex:none;flex-direction:row;flex-wrap:wrap;overflow:visible;border-right:0;border-bottom:2px solid #b6bea5;padding:5px}
  .uxg-tab{flex:1 1 30%;min-width:0;width:auto;padding:5px 7px;font-size:12px}
  .uxg-tab small,.uxg-tab i{display:none}
  .uxg-page{padding:10px 11px 12px}
  .uxg-page h2{font-size:20px}
  .uxg-quests{grid-template-columns:1fr}
  .uxg-shortcutwrap{grid-template-columns:1fr}
  .uxg-foot{padding:5px 8px}.uxg-foot .uxg-where{display:none}
}

/* ---------- 显示设置：每个图标单独成行，并带一行中文说明 ---------- */
#uxSettings #controls,#uxSettings #orbitPad,#uxSettings #utility,#uxSettings #tools,#uxSettings #dock{display:flex!important;flex-direction:column!important;flex-wrap:nowrap!important;align-items:stretch!important;justify-content:flex-start!important;gap:5px!important;width:100%!important}
#uxSettings #seasons,#uxSettings #weatherBox,#uxSettings #utility .box,#uxSettings #tools .box{display:flex!important;flex-direction:column!important;align-items:stretch!important;gap:5px!important;width:100%!important}
#uxSettings .ux-set-row{display:flex!important;align-items:center!important;justify-content:flex-start!important;gap:9px!important;width:100%!important;min-width:0!important;height:auto!important;min-height:42px!important;padding:6px 11px!important;text-align:left!important}
#uxSettings .ux-set-row[hidden]{display:none!important}
#uxSettings .ux-set-row .ux-set-tip{margin-left:auto;flex:none;font-size:11.5px;line-height:1.3;font-weight:500;color:inherit;opacity:.7;white-space:nowrap}
#uxSettings #dock #hour{width:100%!important;min-width:0!important}
#uxSettings #orbitPad #orbitDial{flex:none}
@media (max-width:820px){
  #uxSettings #controls,#uxSettings #orbitPad,#uxSettings #utility,#uxSettings #tools,#uxSettings #dock{flex-direction:column!important;align-items:stretch!important;justify-content:flex-start!important}
  #uxSettings #utility .box{flex-direction:column!important;width:100%!important}
}
`;
  const style = document.createElement('style');
  style.id = 'ux-opt-style';
  style.textContent = css;
  document.head.appendChild(style);
  document.body.classList.add('ux-opt');

  const hasSeen = () => { try { return localStorage.getItem(LS.welcome) === '1'; } catch (e) { return false; } };
  const markSeen = () => { try { localStorage.setItem(LS.welcome, '1'); } catch (e) {} };

  /* ---------- nav + context + hint ---------- */
  function buildNav() {
    const nav = document.createElement('nav');
    nav.id = 'uxNav';
    nav.className = 'ui ux-nav';
    nav.setAttribute('aria-label', '主导航');
    nav.innerHTML = [
      '<button type="button" class="ux-navbtn" data-uxact="browse"><span>校园导览</span><small>漫游地图</small></button>',
      '<button type="button" class="ux-navbtn" data-uxact="tour"><span>开始导览</span><small>49 站</small></button>',
      '<button type="button" class="ux-navbtn" data-uxact="walk"><span>我的角色</span><small>创建 · 换装 · 漫游</small></button>',
      '<button type="button" class="ux-navbtn" data-uxact="favorites"><span>收藏与分享</span><small>视角码</small></button>',
      '<button type="button" class="ux-navbtn" data-uxact="settings"><span>显示设置</span><small>季节 · 天气 · 时间</small></button>'
    ].join('');
    document.body.appendChild(nav);

    const help = document.createElement('button');
    help.id = 'uxHelpBtn';
    help.className = 'ui box';
    help.type = 'button';
    help.textContent = '新手指引';
    help.title = '打开校园探索者任务书';
    document.body.appendChild(help);

    const hint = document.createElement('div');
    hint.id = 'uxHintBar';
    hint.className = 'ui';
    hint.textContent = '拖动地图 · 滚轮缩放 · 点楼看简介 · 按 ? 打开新手指引';
    document.body.appendChild(hint);

    const ctx = document.createElement('div');
    ctx.id = 'uxContext';
    ctx.className = 'ui';
    ctx.hidden = true;
    ctx.innerHTML = '<span id="uxContextText"></span><button type="button" id="uxContextBack">返回校园</button>';
    document.body.appendChild(ctx);

    nav.addEventListener('click', e => {
      const b = e.target.closest('.ux-navbtn');
      if (!b) return;
      const act = b.dataset.uxact;
      if (act === 'tour') { byId('brand').click(); }
      else if (act === 'walk') { uxOpenRoleCenter(); }
      else if (act === 'favorites') { uxOpenFavorites(); }
      else if (act === 'settings') { uxOpenSettings(); }
      else { uxBackToCampus(); }
    });
    help.addEventListener('click', uxOpenGuide);
    byId('uxContextBack').addEventListener('click', uxBackToCampus);
  }

  /* ---------- 角色中心 / 首次进入创建角色 ---------- */
  let roleOnboarding = false;
  function buildRoleBoot() {
    if (byId('uxRoleBoot')) return;
    const form = byId('avatarForm');
    const el = document.createElement('div');
    el.id = 'uxRoleBoot';
    el.hidden = true;
    el.innerHTML = '<span class="ux-role-badge">第 1 步 · 创建角色</span><div><h1 id="uxRoleBootTitle">创建你的校园角色</h1><p>先给自己捏个像素小人：挑外观、取昵称、选出发地点，再点「创建角色，开始漫游」。</p></div><ol id="uxRoleFlow"><li><b>①</b> 挑外观</li><li><b>②</b> 起名 · 选起点</li><li><b>③</b> 开始漫游</li></ol>';
    form.insertBefore(el, form.firstChild);
    byId('avatarForm').addEventListener('submit', () => {
      if (!roleOnboarding) return;
      roleOnboarding = false;
      uxRoleChrome(false);
      markSeen();
    });
    byId('cancelLook').addEventListener('click', () => {
      if (!roleOnboarding) return;
      roleOnboarding = false;
      uxRoleChrome(false);
    });
  }
  function uxRoleChrome(on) {
    const boot = byId('uxRoleBoot');
    if (boot) boot.hidden = !on;
    byId('closet').classList.toggle('ux-role-onboard', on);
    byId('closetTitle').textContent = on ? '你的角色外观' : '我的角色';
    const bw = byId('beginWalk'); if (bw) { const s = bw.querySelector('span'); if (s) s.textContent = on ? '创建角色，开始漫游' : '开始漫游'; }
    const cl = byId('cancelLook'); if (cl) cl.title = on ? '先不创建，直接看地图' : '取消';
  }
  function uxBeginRoleOnboarding(force) {
    buildRoleBoot();
    roleOnboarding = true;
    uxRoleChrome(true);
    byId('avatarLaunch').click();
    uxRoleChrome(true);
  }
  function uxOpenRoleCenter() {
    buildRoleBoot();
    roleOnboarding = false;
    uxRoleChrome(false);
    byId('avatarLaunch').click();
  }

  function uxOpenFavorites() {
    uxCloseSettings();
    const about = byId('about');
    if (about && about.getAttribute('aria-expanded') !== 'true') about.click();
  }
  function uxOpenGuide() {
    uxCloseSettings();
    if (!guide) buildGuide();
    guideChapter = 0;
    guide.hidden = false;
    document.body.classList.add('ux-guide-open');
    uxGuideRender();
  }
  function uxCloseGuide() {
    if (!guide) return;
    guide.hidden = true;
    document.body.classList.remove('ux-guide-open');
  }
  function uxGuideGo(act) {
    uxCloseGuide();
    if (act === 'search') { const qf = byId('quickFind'); if (qf) qf.click(); }
    else if (act === 'tour') { const b = byId('brand'); if (b) b.click(); }
    else if (act === 'role') uxOpenRoleCenter();
    else if (act === 'settings') uxOpenSettings();
    else if (act === 'favorites') uxOpenFavorites();
  }
  function buildGuide() {
    guide = document.createElement('div');
    guide.id = 'uxGuide';
    guide.className = 'ux-overlay';
    guide.hidden = true;
    guide.setAttribute('role', 'dialog');
    guide.setAttribute('aria-modal', 'true');
    guide.setAttribute('aria-labelledby', 'uxGuideTitle');
    guide.innerHTML = `
      <div class="uxg-card">
        <header class="uxg-top">
          <div class="uxg-brand"><span class="uxg-kicker">NEW PLAYER GUIDE · 校园探索者任务书</span><h2 class="uxg-title" id="uxGuideTitle">西科校园 · 新手指引<small>边玩边学</small></h2></div>
          <div class="uxg-progress"><div class="uxg-progtext"><span>探索进度</span><span id="uxGuideCount">0 / 0</span></div><div class="uxg-progbar"><i id="uxGuideBar"></i></div></div>
          <button type="button" class="uxg-topclose" id="uxGuideClose">✕ 关闭</button>
        </header>
        <div class="uxg-body">
          <nav class="uxg-tabs" id="uxGuideTabs" aria-label="指引章节"></nav>
          <section class="uxg-page" id="uxGuidePage"></section>
        </div>
        <footer class="uxg-foot">
          <button type="button" class="uxg-navbtn" id="uxGuidePrev">← 上一章</button>
          <button type="button" class="uxg-navbtn" id="uxGuideNext">下一章 →</button>
          <span class="uxg-where" id="uxGuideWhere"></span>
        </footer>
      </div>`;
    document.body.appendChild(guide);
    guide.addEventListener('click', e => {
      if (e.target === guide) { uxCloseGuide(); return; }
      const tab = e.target.closest('[data-uxgchap]');
      if (tab) { guideChapter = Number(tab.dataset.uxgchap) || 0; uxGuideRender(); return; }
      const ck = e.target.closest('[data-uxgcheck]');
      if (ck) { const id = ck.dataset.uxgcheck; if (guideDone[id]) delete guideDone[id]; else guideDone[id] = 1; guideSave(); uxGuideRender(); return; }
      const go = e.target.closest('[data-uxggo]');
      if (go) uxGuideGo(go.dataset.uxggo);
    });
    byId('uxGuideClose').addEventListener('click', uxCloseGuide);
    byId('uxGuidePrev').addEventListener('click', () => { if (guideChapter > 0) { guideChapter--; uxGuideRender(); } });
    byId('uxGuideNext').addEventListener('click', () => { if (guideChapter < GUIDE_CHAPTERS.length - 1) { guideChapter++; uxGuideRender(); } });
  }
  function uxGuideRender() {
    const c = GUIDE_CHAPTERS[guideChapter];
    const total = guideTotal(), done = guideDoneCount();
    byId('uxGuideCount').textContent = done + ' / ' + total;
    byId('uxGuideBar').style.width = total ? Math.round(done / total * 100) + '%' : '0%';
    byId('uxGuideTabs').innerHTML = GUIDE_CHAPTERS.map((x, i) => `<button type="button" class="uxg-tab${i === guideChapter ? ' on' : ''}" data-uxgchap="${i}" aria-current="${i === guideChapter ? 'true' : 'false'}"><b>${x.name}</b><small>${x.sub}</small><i>${(x.tasks || []).length ? (x.tasks.filter(t => guideDone[t.id]).length + ' / ' + x.tasks.length + ' 已点亮') : '收集页'}</i></button>`).join('');
    let html = `<p class="uxg-eyebrow">${c.kicker}</p><h2>${c.title}</h2><p class="uxg-lead">${c.lead}</p>`;
    if (c.tasks) {
      html += '<div class="uxg-quests">' + c.tasks.map((t, i) => {
        const on = !!guideDone[t.id];
        return `<article class="uxg-task${on ? ' done' : ''}" data-uxgtask="${t.id}">
          <span class="uxg-num">${String(i + 1).padStart(2, '0')}</span>
          <div><h3>${t.title}${on ? '<span class="uxg-tag">已点亮</span>' : ''}</h3><p>${t.desc}</p><div class="uxg-keys">${t.keys.map(k => `<span class="uxg-key">${k}</span>`).join('')}</div></div>
          <div class="uxg-taskbtns"><button type="button" class="uxg-check${on ? ' on' : ''}" data-uxgcheck="${t.id}">${on ? '已点亮 ✓' : '点亮'}</button>${t.go ? `<button type="button" class="uxg-go" data-uxggo="${t.go}">去试试 →</button>` : ''}</div>
        </article>`;
      }).join('') + '</div>';
    } else if (c.keys) {
      html += `<div class="uxg-shortcutwrap">
        <div><h3>全局快捷键</h3><table class="uxg-keytable"><tbody>
          <tr><td><span class="uxg-key">/</span></td><td>搜地点</td></tr>
          <tr><td><span class="uxg-key">M</span> <span class="uxg-key">L</span> <span class="uxg-key">R</span> <span class="uxg-key">T</span></td><td>导览 · 标注 · 四季漫游 · 景深</td></tr>
          <tr><td><span class="uxg-key">B</span> <span class="uxg-key">P</span> <span class="uxg-key">H</span> <span class="uxg-key">?</span></td><td>收藏 · 我的角色 · 隐藏界面 · 本指南</td></tr>
          <tr><td><span class="uxg-key">Esc</span> <span class="uxg-key">Home</span> <span class="uxg-key">空格</span></td><td>返回 · 回到四海湖畔 · 播放一天</td></tr>
          <tr><td><span class="uxg-key">+</span> <span class="uxg-key">-</span> <span class="uxg-key">方向键</span></td><td>缩放 · 平移</td></tr>
          <tr><td><span class="uxg-key">[</span> <span class="uxg-key">]</span> <span class="uxg-key">,</span> <span class="uxg-key">.</span></td><td>旋转 15° · 俯仰 5°</td></tr>
          <tr><td><span class="uxg-key">0</span> <span class="uxg-key">Y</span> <span class="uxg-key">V</span> <span class="uxg-key">N</span> <span class="uxg-key">O</span> <span class="uxg-key">C</span></td><td>回正 · 地形 · 正俯视 · 北向上 · 环看 · 自由视角</td></tr>
        </tbody></table></div>
        <div><h3>建筑近看</h3><table class="uxg-keytable"><tbody>
          <tr><td><span class="uxg-key">1</span>–<span class="uxg-key">6</span></td><td>晨光、正午、午后、落日、暮蓝、夜色</td></tr>
          <tr><td><span class="uxg-key">G</span> <span class="uxg-key">PageUp</span></td><td>小人合影 · 切换建筑（PageDown）</td></tr>
          <tr><td><span class="uxg-key">Home</span> <span class="uxg-key">Esc</span></td><td>返回正面 · 关闭近看</td></tr>
        </tbody></table>
        <h3>小人漫游</h3><table class="uxg-keytable"><tbody>
          <tr><td><span class="uxg-key">WASD</span></td><td>移动（普通地图也可用方向键）</td></tr>
          <tr><td><span class="uxg-key">Shift</span> <span class="uxg-key">E</span> <span class="uxg-key">F</span> <span class="uxg-key">X</span></td><td>跑步 · 挥手 · 跟随 · 停止自动步行</td></tr>
          <tr><td><span class="uxg-key">P</span> <span class="uxg-key">Esc</span></td><td>原地换装 · 退出漫游</td></tr>
        </tbody></table></div>
      </div>`;
    } else if (c.lore) {
      html += `<div class="uxg-lore">
        <p>布局参照 <a href="https://gis.swust.edu.cn/#/home?campus=78924" target="_blank" rel="noopener noreferrer">青义校区地图</a>。对照 <a href="https://gis.swust.edu.cn/images/VR/swust2022vr/html/index.html" target="_blank" rel="noopener noreferrer">校园 VR</a>、<a href="https://english.swust.edu.cn/2024/0606/c11219a196919/page.htm" target="_blank" rel="noopener noreferrer">教学设施实景</a> 和 <a href="https://english.swust.edu.cn/2024/0606/c11219a196922/page.htm" target="_blank" rel="noopener noreferrer">学校航拍</a> 调整地标。参考现场导览牌核对建筑布局。清华楼参照<a href="https://sichuan.scol.com.cn/ggxw/202109/58268720.html" target="_blank" rel="noopener noreferrer">楼前实景</a>。模型由代码绘制，楼高、线路和班次均为示意。<a href="https://www.swust.edu.cn/11131/list.htm" target="_blank" rel="noopener noreferrer">校图说明页</a>标注数据截至 2024 年 5 月，本版展示青义主校区。</p>
        <p>选「四海湖心岛」时，漫游默认走到岸边的四海湖观景台。点小旗，开启「虚构栈桥」可体验上岛。实景资料未见这座桥，请勿据此导航。海拔由参考图估算，地形对水面、操场和楼基做了局部调整，不能作测量依据。</p>
        <p>完整文字说明仍在「收藏与分享（B）→ 操作说明与地图来源」。</p>
      </div>`;
    }
    byId('uxGuidePage').innerHTML = html;
    byId('uxGuidePrev').disabled = guideChapter === 0;
    byId('uxGuideNext').disabled = guideChapter === GUIDE_CHAPTERS.length - 1;
    byId('uxGuideWhere').textContent = `第 ${guideChapter + 1} / ${GUIDE_CHAPTERS.length} 章 · 进度保存在本机`;
  }

  function uxBackToCampus() {
    const room = byId('modelRoom');
    if (room && room.open) { byId('roomClose').click(); return; }
    if (document.body.classList.contains('walking')) { byId('quitWalk').click(); return; }
    if (typeof tourHandle !== 'undefined' && tourHandle) { try { stopTour(); } catch (e) {} }
    else if (typeof panel !== 'undefined' && panel) { try { toggle(); } catch (e) {} return; }
    if (document.body.classList.contains('freeView')) { const fl = byId('freeLook'); if (fl && fl.getAttribute('aria-pressed') === 'true') fl.click(); }
    try { if (typeof orbit !== 'undefined' && orbit && orbit.active) byId('orbitToggle').click(); } catch (e) {}
    byId('home').click();
  }

  /* ---------- settings panel ---------- */
  function buildSettings() {
    scrim = document.createElement('div');
    scrim.id = 'uxScrim';
    scrim.className = 'ui';
    scrim.hidden = true;
    document.body.appendChild(scrim);

    settings = document.createElement('aside');
    settings.id = 'uxSettings';
    settings.className = 'ui';
    settings.hidden = true;
    settings.setAttribute('aria-label', '显示设置');
    settings.innerHTML = `
      <div class="ux-set-head"><div><span class="ux-kicker">显示设置</span><h2>按你的方式看校园</h2></div><button type="button" id="uxSettingsClose" class="ux-set-close">关闭</button></div>
      <p class="ux-set-note">常用显示项在这里，其余浏览类设置在「校园导览」或「收藏与分享」。点击遮罩或按 Esc 关闭。</p>
      <section class="ux-set"><h3>季节与天气</h3><div id="uxSetWeather"></div><p class="ux-set-note">切换四季、查看天气变化；数值即时生效。</p></section>
      <section class="ux-set"><h3>地图工具与视角</h3><div id="uxSetView"></div><p class="ux-set-note">旋转、地形与自由视角都在这里。</p></section>
      <section class="ux-set"><h3>时间与光影</h3><div id="uxSetPlay"></div><p class="ux-set-note">拖动时间条看一天的光影。</p></section>
      <section class="ux-set"><h3>更多</h3>
        <div class="ux-set-btnrow">
          <button type="button" class="ux-softbtn" id="uxReplayWelcome">重新创建角色</button>
          <button type="button" class="ux-softbtn" id="uxOpenGuide2">新手指引 · 校园探索者任务书</button>
        </div>
      </section>
    `;
    document.body.appendChild(settings);

    // Move the existing controls into the settings sheet (originals, with their listeners intact).
    byId('uxSetWeather').appendChild(byId('controls'));
    byId('uxSetView').appendChild(byId('orbitPad'));
    byId('uxSetView').appendChild(byId('utility'));
    byId('uxSetView').appendChild(byId('tools'));
    byId('uxSetPlay').appendChild(byId('dock'));
    byId('uxSetPlay').appendChild(byId('lightPicker'));

    byId('uxSettingsClose').addEventListener('click', uxCloseSettings);
    scrim.addEventListener('click', uxCloseSettings);
    byId('uxReplayWelcome').addEventListener('click', () => { uxCloseSettings(); uxBeginRoleOnboarding(true); });
    byId('uxOpenGuide2').addEventListener('click', uxOpenGuide);

    // Keep wheel scrolling inside the settings sheet from zooming the map.
    settings.addEventListener('wheel', e => e.stopPropagation(), {passive: true});
    settings.addEventListener('pointerdown', e => e.stopPropagation());
    uxDecorateSettings();
  }

  /* ---------- settings rows: every icon gets its own row and a Chinese hint ---------- */
  const UX_SET_TIPS = {
    overview: '查看全校全景', tags: '显示或隐藏地名标注', sound: '打开或关闭环境音', about: '收藏与分享 · 操作说明',
    motion: '暂停或继续场景动画', snap: '保存无界面截图', clean: '隐藏或恢复界面', plus: '放大画面', home: '回到四海湖畔', minus: '缩小画面',
    play: '播放一天的光影', timeIcon: '白天与夜晚切换', clockBtn: '选择光影时段',
    terrainToggle: '查看西高东低的地形 · Y', freeLook: '拖动画面看四周 · C', orbitToggle: '右键拖动或双指旋转',
    freeCapture: '锁定鼠标，移动鼠标转头 · G', orbitLeft: '向左旋转 15° · [', orbitRight: '向右旋转 15° · ]',
    orbitUp: '升高视点 · 俯看', orbitDown: '降低视点 · 看立面', orbitReset: '恢复原始方向与俯仰 · 0'
  };
  function uxDecorateSettings() {
    const root = byId('uxSettings');
    if (!root) return;
    root.querySelectorAll('#controls button, #orbitPad button, #utility button, #tools button, #dock button').forEach(b => {
      if (b.dataset.uxSetRow === '1') return;
      b.dataset.uxSetRow = '1';
      b.classList.add('ux-set-row');
      let tip = UX_SET_TIPS[b.id] || b.title || b.getAttribute('aria-label') || '';
      if (b.id === 'orbitReset') tip = '恢复原始方向与俯仰 · 0';
      const txt = (b.textContent || '').trim();
      if (!b.id && ['春', '夏', '秋', '冬'].includes(txt)) tip = '切换到' + txt + '季';
      if (b.id === 'weather') tip = '点击切换天气';
      if (!tip) return;
      const span = document.createElement('span');
      span.className = 'ux-set-tip';
      span.textContent = tip;
      b.appendChild(span);
    });
  }

  function uxOpenSettings() {
    if (!settings) return;
    settings.hidden = false;
    scrim.hidden = false;
    document.body.classList.add('ux-settings-open');
  }
  function uxCloseSettings() {
    if (!settings) return;
    settings.hidden = true;
    scrim.hidden = true;
    document.body.classList.remove('ux-settings-open');
    try { if (typeof panel !== 'undefined' && panel) toggle(); } catch (e) {}
  }

  /* ---------- welcome / onboarding ---------- */
  function buildWelcome() {
    welcome = document.createElement('div');
    welcome.id = 'uxWelcome';
    welcome.className = 'ux-overlay';
    welcome.hidden = true;
    welcome.setAttribute('role', 'dialog');
    welcome.setAttribute('aria-modal', 'true');
    welcome.setAttribute('aria-labelledby', 'uxWelcomeTitle');
    welcome.innerHTML = `
      <div class="ux-welcome-card">
        <div class="ux-welcome-top"><span class="ux-kicker">第一次进入 · 30 秒上手</span><button type="button" id="uxWelcomeSkip" class="ux-linkbtn">跳过，直接逛</button></div>
        <div class="ux-stepdots" aria-hidden="true"><i class="on"></i><i></i><i></i></div>

        <section class="ux-wstep" data-uxstep="0">
          <p class="ux-eyebrow ux-kicker">01 / 03 · 先认识地图</p>
          <h2 id="uxWelcomeTitle">这是你的西科校园。</h2>
          <p>青义校区的整张地图都在这个文件里：拖动是平移，滚轮或双指是缩放。点一栋楼，就能看它的简介和近看。</p>
          <div class="ux-gestures">
            <div class="ux-gesture"><b>拖动地图</b><span>平移整个校园</span></div>
            <div class="ux-gesture"><b>滚轮 / 双指</b><span>放大、缩小</span></div>
            <div class="ux-gesture"><b>点楼体</b><span>看简介，沿楼外走</span></div>
          </div>
          <p class="ux-note">按 <span class="ux-kbd">?</span> 打开新手指引。</p>
        </section>

        <section class="ux-wstep" data-uxstep="1" hidden>
          <p class="ux-eyebrow ux-kicker">02 / 03 · 上面这条是主导航</p>
          <h2>常驻常用，其余收进「显示设置」。</h2>
          <p>顶部（手机在底部）的五项随时能点：<b>校园导览</b>回地图，<b>开始导览</b>跟 49 站讲解，<b>我的角色</b>创建 · 换装 · 漫游，<b>收藏与分享</b>存视角码，<b>显示设置</b>管季节、天气和时间。</p>
          <p>屏幕显示「正在：校园导览」时，点旁边的 <b>返回校园</b> 就能一键回到普通地图。按 <span class="ux-kbd">M</span> 也能开导览，<span class="ux-kbd">B</span> 开收藏与分享。</p>
        </section>

        <section class="ux-wstep" data-uxstep="2" hidden>
          <p class="ux-eyebrow ux-kicker">03 / 03 · 现在开始，选一个</p>
          <h2>想先怎么逛？</h2>
          <div class="ux-choices">
            <button type="button" class="ux-choice" data-uxchoice="tour"><b>跟讲解走</b><span>49 站校园导览，一站一站看。</span><em>第一次来，推荐</em></button>
            <button type="button" class="ux-choice" data-uxchoice="walk"><b>自己走</b><span>设置小人，在校园里漫步。</span></button>
            <button type="button" class="ux-choice" data-uxchoice="free"><b>先随便看</b><span>关掉引导，自己探索。</span></button>
          </div>
          <p class="ux-note">随时可重看：显示设置 → 更多 → 重新创建角色。</p>
        </section>

        <div class="ux-welcome-foot"><span id="uxWelcomeKey">按 Esc 可随时跳过</span><button type="button" id="uxWelcomeNext" class="ux-next">下一步 →</button></div>
      </div>`;
    document.body.appendChild(welcome);
    welcome.addEventListener('click', e => {
      if (e.target === welcome) uxSkipWelcome();
      const choice = e.target.closest('[data-uxchoice]');
      if (choice) uxFinishWelcome(choice.dataset.uxchoice);
    });
    byId('uxWelcomeSkip').addEventListener('click', uxSkipWelcome);
    byId('uxWelcomeNext').addEventListener('click', () => uxSetWelcomeStep(welcomeStep + 1));
  }

  function uxSetWelcomeStep(i) {
    welcomeStep = Math.max(0, Math.min(2, i));
    welcome.querySelectorAll('.ux-wstep').forEach((el, n) => { el.hidden = n !== welcomeStep; });
    welcome.querySelectorAll('.ux-stepdots i').forEach((el, n) => { el.classList.toggle('on', n <= welcomeStep); });
    byId('uxWelcomeNext').hidden = welcomeStep === 2;
    byId('uxWelcomeNext').textContent = welcomeStep === 1 ? '选一个开始 →' : '下一步 →';
  }

  function uxShowWelcome(force) {
    if (!welcome) buildWelcome();
    if (!force && hasSeen()) return;
    welcomeStep = 0;
    uxSetWelcomeStep(0);
    welcome.hidden = false;
    document.body.classList.add('ux-welcome-open');
    try { byId('uxWelcomeNext').focus({preventScroll: true}); } catch (e) {}
  }
  function uxSkipWelcome() { uxFinishWelcome('skip'); }
  function uxFinishWelcome(choice) {
    welcome.hidden = true;
    document.body.classList.remove('ux-welcome-open');
    markSeen();
    if (choice === 'tour') {
      setTimeout(() => { const b = byId('brand'); if (b) b.click(); }, 30);
    } else if (choice === 'walk') {
      setTimeout(() => { const b = byId('avatarLaunch'); if (b) b.click(); }, 30);
    } else if (choice === 'free') {
      try { localStorage.setItem(LS.primary, 'free'); } catch (e) {}
    }
  }

  /* ---------- state strip ---------- */
  function uxSetActive(key) {
    document.querySelectorAll('.ux-navbtn').forEach(b => {
      const active = b.dataset.uxact === key;
      b.classList.toggle('ux-active', active);
      if (active) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
  }
  function uxSyncState() {
    const ctx = byId('uxContext');
    const text = byId('uxContextText');
    if (!ctx || !text) return;
    let key = 'browse', msg = '';
    const room = byId('modelRoom');
    if (room && room.open) { key = 'browse'; msg = '建筑近看中 · 拖动看立面 · 按 Esc 返回'; }
    else if (document.body.classList.contains('walking')) { key = 'walk'; msg = '小人漫游中 · WASD 移动 · P 换装 · Esc 退出'; }
    else if (typeof tourHandle !== 'undefined' && tourHandle) {
      key = 'tour';
      const t = (byId('chapter') && byId('chapter').textContent) || '';
      msg = (tourHandle === 2 ? '四季漫游' : '校园导览') + (t ? ' · ' + t : '');
    } else if (byId('tour') && !byId('tour').hidden) {
      key = 'tour'; msg = '校园导览已打开 · 选一个地点开始';
    } else if (document.body.classList.contains('freeView')) { key = 'browse'; msg = '自由视角中 · 按 0 返回地图'; }
    else if (document.body.classList.contains('clean')) { msg = ''; }
    ctx.hidden = !msg;
    if (msg) text.textContent = '正在：' + msg;
    uxSetActive(key);
  }
  function uxTick() { uxSyncState(); then(uxTick); }
  const then = cb => requestAnimationFrame(cb);

  /* ---------- labels / init ---------- */
  function uxTidyLabels() {
    const vt = byId('viewsTitle'); if (vt) vt.textContent = '收藏与分享';
    const ab = byId('about'); if (ab) ab.title = '收藏与分享与操作说明 · B';
    const qf = byId('quickFind'); if (qf) { const s = qf.querySelector('span'); if (s) s.textContent = '搜地点 /'; qf.title = '搜地点或楼号 · /'; qf.setAttribute('aria-keyshortcuts', '/'); }
    const al = byId('avatarLaunch'); if (al) al.title = '我的角色：创建、换装、开始漫游';
  }

  buildNav();
  buildSettings();
  buildRoleBoot();
  uxRoleChrome(false);
  uxTidyLabels();
  buildWelcome();

  window.addEventListener('keydown', e => {
    if (welcome && !welcome.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); uxSkipWelcome(); return; }
      if (e.key === 'Tab') return;
      e.stopImmediatePropagation();
      if (e.key === 'Enter' && !e.target.closest('button')) { e.preventDefault(); byId('uxWelcomeNext').click(); }
      return;
    }
    if (guide && !guide.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); uxCloseGuide(); return; }
      if (e.key === 'Tab') return;
      e.stopImmediatePropagation();
      return;
    }
    if (settings && !settings.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); uxCloseSettings(); return; }
      if (e.key === 'Tab') return;
      e.stopImmediatePropagation();
      return;
    }
    if (e.key === '?') { e.preventDefault(); e.stopImmediatePropagation(); uxOpenGuide(); }
  }, true);

  window.addEventListener('load', () => setTimeout(uxAfterLoad, 150), {once: true});
  if (document.readyState === 'complete') setTimeout(uxAfterLoad, 150);

  function uxAfterLoad() {
    let hasProfile = false;
    try { hasProfile = !!localStorage.getItem('swust.qingyi.walk.v1'); } catch (e) {}
    if (!hasSeen() && !hasProfile) uxBeginRoleOnboarding();
    else if (!hasSeen()) markSeen();
    uxSyncState();
    uxTick();
  }

  window.__uxOpt = { showWelcome: () => uxShowWelcome(true), beginRole: uxBeginRoleOnboarding, roleCenter: uxOpenRoleCenter, openSettings: uxOpenSettings, closeSettings: uxCloseSettings, replay: () => uxShowWelcome(true), sync: uxSyncState, openGuide: uxOpenGuide, closeGuide: uxCloseGuide };
})();
