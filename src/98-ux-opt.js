/* 98-ux-opt.js — 体验优化层：分层导航、情境工具条、首次进入引导。 */
(function uxOptimize(){
  'use strict';
  const byId = id => document.getElementById(id);
  const LS = {welcome: 'swust-ux-welcome-seen-v1', primary: 'swust-ux-primary-mode-v1'};
  let welcomeStep = 0;
  let welcome = null, settings = null, scrim = null;
  let uxSettingsOpener = null;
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
        {id:'g-zoom', title:'缩放地图', desc:'双指捏合缩小，张开放大。也可以滚动鼠标滚轮或双击放大。', keys:['双指','滚轮','双击']},
        {id:'g-building', title:'点一栋楼', desc:'轻点楼体看简介。选「从这里出发」，就能在楼外开始漫游。', keys:['点楼体']},
        {id:'g-search', title:'搜一个地点', desc:'点放大镜找楼，或按 / 搜索。试试「东苑二十五」「西苑7A」或「二食堂」。', keys:['找楼','/'], go:'search'}
      ]},
    {name:'校园导览', sub:'第一关 · 路线探索', kicker:'第一关 · 路线探索', title:'跟着 49 站，逛遍校园', lead:'点手机底栏的「导览」，或在电脑上点「开始导览」。',
      tasks:[
        {id:'g-tour', title:'打开校园导览', desc:'在列表里选一个地点，或点「自动巡游」依次游览 49 个地标。', keys:['导览','M'], go:'tour'},
        {id:'g-next', title:'换站和暂停', desc:'巡游时用进度条旁的箭头换站，点暂停键停留。再点一次继续。', keys:['←','→','空格']},
        {id:'g-bird', title:'全校鸟瞰', desc:'点「全校鸟瞰」看全图，再点地图上的任意位置看近景。', keys:['全校鸟瞰']},
        {id:'g-steps', title:'看台阶', desc:'在导览里点「看台阶」，可切换台阶路口、东门叠水和东八舞池。', keys:['看台阶']},
        {id:'g-season', title:'四季漫游', desc:'点「四季漫游」看八幕校园风景。电脑上也可以按 R 开始或结束。', keys:['R']}
      ]},
    {name:'我的角色', sub:'第二关 · 角色养成', kicker:'第二关 · 角色养成', title:'创建你的校园分身', lead:'点手机底栏的「角色」，或在电脑上点「我的角色」。',
      tasks:[
        {id:'g-role', title:'选一个出发地点', desc:'挑外观、取昵称、选起点，再点「开始漫游」。', keys:['角色','P'], go:'role'},
        {id:'g-walk', title:'移动和转头', desc:`左手按住摇杆移动，右手滑动画面转头。点空地可自动绕路，点小旗能搜 ${sites.length} 个地点。`, keys:['摇杆','WASD','方向键']},
        {id:'g-run', title:'跑步和挥手', desc:'按住摇杆时，另一只手也能点「跑步」或「挥手」。点顶部调节图标切换天气和视角。', keys:['Shift 跑步','E 挥手','F 跟随','X 停步']},
        {id:'g-wear', title:'换一套造型', desc:'漫游时点头像或按 P 换装。在衣柜底部可选「固定屏幕大小」或「与路人等比例」。', keys:['头像','P'], go:'role'},
        {id:'g-leave', title:'退出漫游', desc:'点工具栏的「退出」回到地图。自动步行时，按 Esc 停步，再按一次退出。', keys:['退出','Esc']}
      ]},
    {name:'显示设置', sub:'第三关 · 场景魔术', kicker:'第三关 · 场景魔术', title:'把校园调成你喜欢的样子', lead:'点手机底栏的「设置」，或在电脑上点「显示设置」。',
      tasks:[
        {id:'g-seasonw', title:'四季与天气', desc:'在「季节与天气」里选一个季节，再点天气按钮，试试雨天或雪天。', keys:['设置'], go:'settings'},
        {id:'g-time', title:'时间与光影', desc:'拖动时间条看光影变化，点太阳或月亮切换昼夜。普通地图下按空格可播放或暂停一天。', keys:['空格']},
        {id:'g-terrain', title:'地形与等高线', desc:'打开页面已是立体地形；点「立体地形」或按 Y 切到 10 米等高线，再按一次关闭地形起伏，再按一次恢复立体地形。', keys:['Y']},
        {id:'g-free', title:'自由视角', desc:'点「自由视角」或按 C，在环绕、第一人称和地图间切换。拖动画面看四周，按 0 返回地图。', keys:['C','0']},
        {id:'g-rotate', title:'旋转与俯仰', desc:'双指转动地图，或按住鼠标右键拖动。横向调整方位，纵向调整俯仰。', keys:['双指','右键拖动']},
        {id:'g-hide', title:'隐藏界面', desc:'点「隐藏界面」看完整画面，点左下角按钮恢复。电脑上按 H 切换。', keys:['H']},
        {id:'g-favorite', title:'收藏一个视角', desc:'点手机底栏的「收藏」或按 B，再点「收藏」保存当前视角。点「复制视角码」可在另一个页面打开同一机位。', keys:['收藏','B'], go:'favorites'}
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
body:has(#route:not([hidden])) :is(#uxNav,#uxContext){display:none!important}
#uxContext button{flex:none;white-space:nowrap}
@media(max-width:820px){
  #uxContext{width:max-content;max-width:calc(100vw - 28px)}
  body:has(#tour:not([hidden])) #uxContext{display:none!important}
}
@media(max-width:820px) and (max-height:600px){
  body:has(#tour:not([hidden])) #uxNav{display:none!important}
  #tour{max-height:calc(100dvh - var(--top) - var(--bottom) - 68px);overflow-y:auto}
}
@media (min-width:821px){
  body.ux-opt #quickFind span{display:inline}
  body.ux-opt :is(#quickFind,#uxHelpBtn){min-width:44px;min-height:44px}
}
/* 单排时为左侧校徽和搜索保留 274px，另留间隙及半排导航的宽度。 */
@media (min-width:1025px){
  #uxNav{left:max(50%,calc(var(--space) + 532px))}
}
@media (min-width:821px) and (max-width:1024px){
  #uxNav{top:calc(var(--top) + 70px)}
  #uxContext{top:calc(var(--top) + 136px)}
}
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
.ux-softbtn{border:1px solid var(--rim);border-radius:999px;background:#fffdf0;padding:4px 11px;cursor:pointer;font:inherit;font-size:12px;font-weight:600;color:#1c3d33}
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
#uxSettings .ux-set-row .ux-set-tip{margin-left:auto;flex:0 1 auto;min-width:0;font-size:13px;line-height:1.4;font-weight:600;color:inherit;opacity:1;white-space:normal;text-align:right}
#uxSettings #controls #weatherChoices[hidden]{display:none!important}
#uxSettings #controls #weatherChoices:not([hidden]){position:static;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;width:100%;padding:0;box-shadow:none;border:none}
#uxSettings #controls #weatherChoices button{justify-content:center!important;min-height:44px!important;border:1px solid #c0cfc2}
#uxSettings #clockBtn.active{color:var(--ink);background:#e8efe3}
@media (min-width:1025px), (min-width:821px) and (min-height:541px){
  #uxSettings{align-items:stretch;scroll-padding-top:56px;padding-top:0}
  #uxSettings>*{flex:none}
  #uxSettings .ux-set-head{align-items:center;position:sticky;top:0;z-index:5;min-height:52px;background:var(--paper);padding:5px 0;border-bottom:1px solid #a9b9a4}
  #uxSettings .ux-set-head h2{font-size:19px;margin:0}
  #uxSettings #uxSettingsClose{background:var(--rim);color:var(--paper);border-radius:11px;min-height:44px;font-size:14px;padding-inline:12px}
  #uxSettings #controls #seasons{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr));background:#e8efe3;border:0;box-shadow:none}
  #uxSettings #controls #seasons button{justify-content:center!important;min-height:44px!important}
  #uxSettings #controls #seasons .ux-set-tip{display:none}
  #uxSettings #weatherBox{box-shadow:none;border:1px solid #c0cfc2}
  #uxSettings #dock #play{border-radius:11px}
}
#uxSettings #dock #hour{width:100%!important;min-width:0!important}
#uxSettings #orbitPad #orbitDial{flex:none}
@media (max-width:820px){
  #uxSettings #controls,#uxSettings #orbitPad,#uxSettings #utility,#uxSettings #tools,#uxSettings #dock{flex-direction:column!important;align-items:stretch!important;justify-content:flex-start!important}
  #uxSettings #utility .box{flex-direction:column!important;width:100%!important}
}
/* 仅嵌入带右下角悬浮工具栏的宿主（window.claude.use 可用）时避让；离线版保持原布局。 */
@media (max-width:820px){
  html.ux-host-embed #uxNav{bottom:calc(var(--bottom) + 67px)}
  html.ux-host-embed #uxContext{bottom:calc(var(--bottom) + 132px)}
  html.ux-host-embed #uxSettings{bottom:calc(var(--bottom) + 134px)}
  html.ux-host-embed #mapScale{bottom:calc(var(--bottom) + 136px)}
}
@media (min-width:901px) and (min-height:601px){
  html.ux-host-embed #mapScale{bottom:calc(var(--bottom) + 64px)}
}
`;
  const style = document.createElement('style');
  style.id = 'ux-opt-style';
  style.textContent = css;
  document.head.appendChild(style);
  document.body.classList.add('ux-opt');

  const syncHostEmbed = () => {
    if (window.claude?.use) document.documentElement.classList.add('ux-host-embed');
  };
  syncHostEmbed();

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

  /* ---------- 角色中心 / 手动创建角色 ---------- */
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
    byId('closet').addEventListener('close', () => {
      if (!roleOnboarding) return;
      roleOnboarding = false;
      uxRoleChrome(false);
    });
    const clo = byId('closet');
    if (clo) new MutationObserver(() => {
      if (!clo.open && roleOnboarding) { roleOnboarding = false; uxRoleChrome(false); }
    }).observe(clo, {attributes: true, attributeFilter: ['open']});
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
          <tr><td><span class="uxg-key">Esc</span> <span class="uxg-key">Home</span></td><td>返回 · 地图回到四海湖畔</td></tr>
          <tr><td><span class="uxg-key">+</span> <span class="uxg-key">-</span> <span class="uxg-key">方向键</span> <span class="uxg-key">空格</span></td><td>普通地图下缩放、平移、播放或暂停一天</td></tr>
          <tr><td><span class="uxg-key">←</span> <span class="uxg-key">→</span> <span class="uxg-key">空格</span></td><td>巡游时换站、暂停或继续</td></tr>
          <tr><td><span class="uxg-key">WASD</span> <span class="uxg-key">方向键</span> <span class="uxg-key">G</span></td><td>自由视角下移动、转头、锁定鼠标</td></tr>
          <tr><td><span class="uxg-key">[</span> <span class="uxg-key">]</span> <span class="uxg-key">,</span> <span class="uxg-key">.</span></td><td>旋转 15° · 俯仰 5°</td></tr>
          <tr><td><span class="uxg-key">0</span> <span class="uxg-key">Y</span> <span class="uxg-key">V</span> <span class="uxg-key">N</span> <span class="uxg-key">O</span> <span class="uxg-key">C</span></td><td>回正 · 地形 · 正俯视 · 北向上 · 环看 · 自由视角</td></tr>
        </tbody></table></div>
        <div><h3>建筑近看</h3><table class="uxg-keytable"><tbody>
          <tr><td><span class="uxg-key">1</span>–<span class="uxg-key">6</span></td><td>晨光、正午、午后、落日、暮蓝、夜色</td></tr>
          <tr><td><span class="uxg-key">G</span> <span class="uxg-key">PageUp</span></td><td>小人合影 · 切换建筑（PageDown）</td></tr>
          <tr><td><span class="uxg-key">Home</span> <span class="uxg-key">Esc</span></td><td>返回正面 · 关闭近看</td></tr>
        </tbody></table>
        <h3>小人漫游</h3><table class="uxg-keytable"><tbody>
          <tr><td><span class="uxg-key">WASD</span> <span class="uxg-key">方向键</span></td><td>移动角色</td></tr>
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
    if (document.body.classList.contains('freeView') || (typeof freeCam !== 'undefined' && freeCam && freeCam.mode)) {
      try { if (typeof closeFree === 'function') { closeFree(); return; } } catch (e) {}
    }
    // 环看演示（O）正在转时，「地图」只停住转台，与 Esc 和罗盘旋钮同一语义。
    if (typeof orbit !== 'undefined' && orbit && orbit.reel) { stopOrbitReel(); return; }
    // 普通地图「回到校园」与 Home 同义：飞回四海湖畔，保留立体地形和当前朝向。
    // 不再顺手点 #orbitToggle —— 普通状态下那等于误转罗盘 45°，会把默认朝向改掉。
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
      <div class="ux-set-head"><h2>显示设置</h2><button type="button" id="uxSettingsClose" class="ux-set-close">关闭</button></div>
      <section class="ux-set"><h3>季节与天气</h3><div id="uxSetWeather"></div></section>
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
    terrainToggle: '立体地形与 10 米等高线 · Y', freeLook: '拖动画面看四周 · C', orbitToggle: '右键拖动或双指旋转',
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
      let tip = (b.id === 'terrainToggle' && typeof reliefTip === 'function') ? reliefTip() : (UX_SET_TIPS[b.id] || b.title || b.getAttribute('aria-label') || '');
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
    try { if (typeof panel !== 'undefined' && (panel === 'info' || panel === 'tour')) toggle(panel); } catch (e) {}
    const ae = document.activeElement;
    if (ae && ae !== document.body && !(settings && settings.contains(ae))) uxSettingsOpener = ae;
    settings.hidden = false;
    scrim.hidden = false;
    document.body.classList.add('ux-settings-open');
    try { byId('uxSettingsClose').focus({preventScroll: true}); } catch (e) {}
  }
  function uxCloseSettings() {
    if (!settings) return;
    const wasOpen = !settings.hidden;
    settings.hidden = true;
    scrim.hidden = true;
    document.body.classList.remove('ux-settings-open');
    try { if (typeof panel !== 'undefined' && (panel === 'weatherChoices' || panel === 'lightPicker')) toggle(); } catch (e) {}
    if (wasOpen) {
      const op = uxSettingsOpener;
      uxSettingsOpener = null;
      if (op && op.focus && document.contains(op) && op.offsetParent !== null) { try { op.focus({preventScroll: true}); } catch (e) {} }
      else {
        const navBtn = document.querySelector('#uxNav [data-uxact="settings"]');
        if (navBtn && navBtn.offsetParent !== null) { try { navBtn.focus({preventScroll: true}); } catch (e) {} }
      }
    }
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
  let uxStateKey = null, uxStateMsg = null, uxStateActive = null;
  function uxSetActive(key) {
    if (uxStateActive === key) return;
    uxStateActive = key;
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
    if (document.body.classList.contains('clean') && settings && !settings.hidden) uxCloseSettings();
    if (settings && !settings.hidden && ((byId('info') && !byId('info').hidden) || (byId('tour') && !byId('tour').hidden))) uxCloseSettings();
    let key = 'browse', msg = '';
    const room = byId('modelRoom');
    if (settings && !settings.hidden) { key = 'settings'; }
    else if (room && room.open) { key = 'browse'; msg = '建筑近看中 · 拖动看立面 · 按 Esc 返回'; }
    else if (document.body.classList.contains('walking')) { key = 'walk'; msg = '小人漫游中 · WASD 移动 · P 换装 · Esc 退出'; }
    else if (typeof tourHandle !== 'undefined' && tourHandle) {
      key = 'tour';
      const t = (byId('chapter') && byId('chapter').textContent) || '';
      msg = (tourHandle === 2 ? '四季漫游' : '校园导览') + (t ? ' · ' + t : '');
    } else if (byId('tour') && !byId('tour').hidden) {
      key = 'tour'; msg = '校园导览已打开 · 选一个地点开始';
    } else if (byId('info') && !byId('info').hidden) { key = 'favorites'; }
    else if (document.body.classList.contains('freeView')) { key = 'browse'; msg = '自由视角中 · 按 0 返回地图'; }
    else if (document.body.classList.contains('clean')) { msg = ''; }
    if (key === uxStateKey && msg === uxStateMsg) return;
    uxStateKey = key; uxStateMsg = msg;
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
    if (e.key === '?') {
      if (e.isComposing || e.keyCode === 229) return;
      const t = e.target;
      if (t && (t.isContentEditable || (t.tagName && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) return;
      e.preventDefault(); e.stopImmediatePropagation(); uxOpenGuide();
    }
  }, true);

  window.addEventListener('load', () => setTimeout(uxAfterLoad, 150), {once: true});
  if (document.readyState === 'complete') setTimeout(uxAfterLoad, 150);

  function uxAfterLoad() {
    // 首次打开、刷新或打开视角链接时只显示可操作地图；角色与欢迎页都由用户主动进入。
    syncHostEmbed();
    uxSyncState();
    uxTick();
  }

  window.__uxOpt = { showWelcome: () => uxShowWelcome(true), beginRole: uxBeginRoleOnboarding, roleCenter: uxOpenRoleCenter, openSettings: uxOpenSettings, closeSettings: uxCloseSettings, replay: () => uxShowWelcome(true), sync: uxSyncState, openGuide: uxOpenGuide, closeGuide: uxCloseGuide };
})();
