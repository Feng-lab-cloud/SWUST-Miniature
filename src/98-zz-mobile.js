// Phone layout uses the existing buttons so their events, state and focus order survive rotation.
;(() => {
  const query = '(max-width:820px), (max-width:1024px) and (max-height:540px) and (orientation:landscape)';
  const phone = matchMedia(query);
  const nav = document.getElementById('uxNav');
  if (!nav) return;
  const actions = {
    browse: ['地图', '<path d="m2.5 5 6-2.3 7 2.4 6-2.3v16l-6 2.4-7-2.4-6 2.4zM8.5 3v15.5m7-13.2v15.4"/>'],
    tour: ['导览', '<circle cx="5.5" cy="18.5" r="2.6"/><path d="M8.2 18.5h9.5a3 3 0 0 0 0-6H6a3 3 0 1 1 0-6h2M20 6.4c0 2.9-4.2 6-4.2 6s-4.1-3.1-4.1-6a4.15 4.15 0 1 1 8.3 0Z"/><circle cx="15.85" cy="6.4" r="1.25" fill="currentColor" stroke="none"/>'],
    walk: ['角色', '<circle cx="12" cy="7.3" r="4.4"/><path d="M4.1 21v-2.1c0-3.1 3.6-5.2 7.9-5.2s7.9 2.1 7.9 5.2V21zM8.6 14.4l3.4 3.1 3.4-3.1"/>'],
    favorites: ['收藏', '<path d="M6.4 2.8h11.2a1.8 1.8 0 0 1 1.8 1.8v16.6L12 17l-7.4 4.2V4.6a1.8 1.8 0 0 1 1.8-1.8Z"/><path d="M9.4 8.8h5.2"/>'],
    settings: ['设置', '<path d="M3 6.5h2.5m5.5 0h10M3 17.5h10m5.5 0H21"/><circle cx="8.2" cy="6.5" r="2.7"/><circle cx="15.8" cy="17.5" r="2.7"/>']
  };
  const icon = path => `<svg class="mobile-symbol" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  const labels = [];
  for (const button of nav.querySelectorAll('[data-uxact]')) {
    const [title, path] = actions[button.dataset.uxact] || [];
    const span = button.querySelector('span');
    if (!title || !span) continue;
    const long = span.textContent;
    button.insertAdjacentHTML('afterbegin', icon(path));
    labels.push(() => {
      span.textContent = phone.matches ? title : long;
      if (phone.matches) button.setAttribute('aria-label', title === '地图' ? '地图，返回校园' : long);
      else button.removeAttribute('aria-label');
    });
  }
  // The main navigation is hidden while walking. Reuse the same sheet without ending the walk.
  const walkSettings = document.createElement('button');
  walkSettings.type = 'button';
  walkSettings.id = 'walkSettings';
  walkSettings.title = '显示设置';
  walkSettings.setAttribute('aria-label', '显示设置');
  walkSettings.setAttribute('aria-controls', 'uxSettings');
  walkSettings.innerHTML = icon(actions.settings[1]);
  document.getElementById('quitWalk').before(walkSettings);
  // Chromium never synthesizes a click for a second finger while the first one still holds the
  // joystick, so these buttons would look dead mid-walk. Run them from pointerdown in exactly that
  // gesture and swallow the single click that gesture may still deliver; a later tap, a mouse
  // press and a keyboard activation are never touched.
  const secondFinger = button => {
    let arm = null; // the pointerId whose leftover click may still arrive
    const disarm = () => {
      if (arm === null) return;
      arm = null;
      button.removeEventListener('click', stop, true);
    };
    const stop = click => {
      if (click.detail === 0) return; // keyboard activation stays intact
      click.stopImmediatePropagation();
      disarm();
    };
    button.addEventListener('pointerdown', event => {
      // A fresh press is a fresh gesture: whatever the last finger still owed is moot by now.
      if (event.pointerId !== arm) disarm();
      if (event.pointerType !== 'touch' || !roam.active || roam.stickId === null) return;
      if (event.pointerId === roam.stickId) return;
      const id = arm = event.pointerId;
      button.addEventListener('click', stop, true);
      button.click(); // reuse the button's own handler instead of repeating the work
      // Listen on the window: leaving the walk hides this button, so a pointerup may land elsewhere.
      const release = up => {
        if (up.pointerId !== id) return;
        for (const type of ['pointerup', 'pointercancel']) window.removeEventListener(type, release, true);
        setTimeout(() => { if (arm === id) disarm(); }, 0); // this gesture's click lands first
      };
      for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, release, true);
    });
  };
  const openSettings = () => {
    stopInputs();
    walkSettings.focus({preventScroll:true});
    window.__uxOpt.openSettings();
  };
  walkSettings.addEventListener('click', openSettings);
  // Leaving, running and waving must work with the other hand too; running keeps the joystick and
  // leaving releases it through leaveWalk() itself.
  for (const id of ['walkSettings', 'quitWalk', 'goRun', 'sayHello']) secondFinger(document.getElementById(id));
  const help = document.getElementById('uxHelpBtn');
  help.insertAdjacentHTML('afterbegin', icon('<circle cx="12" cy="12" r="9.3"/><path d="M9.3 9a2.8 2.8 0 1 1 4.6 2.1c-1 .8-1.9 1.1-1.9 2.7M12 17h.01"/>'));
  const search = document.querySelector('#quickFind span');
  const original = search.textContent;
  const places = document.getElementById('tour');
  const input = document.getElementById('placeQuery');
  // Keep the list in place through blur. A finger tapping a result must not hit a newly inserted row.
  const beginSearch = () => {
    if (!phone.matches || places.hidden) return;
    places.classList.add('phone-search');
    places.scrollTop = 0;
  };
  input.addEventListener('focus', beginSearch);
  new MutationObserver(() => {
    if (places.hidden) places.classList.remove('phone-search');
  }).observe(places, {attributes:true, attributeFilter:['hidden']});
  // The native picker stays on top. Its collapsed label cannot wrap on small screens.
  const spawn = document.getElementById('spawn');
  const field = document.createElement('div');
  field.className = 'phone-spawn';
  const selected = document.createElement('span');
  selected.setAttribute('aria-hidden', 'true');
  spawn.before(field);
  field.append(spawn, selected);
  const syncSpawn = () => {
    const name = spawn.selectedOptions[0]?.label || '';
    if (selected.textContent !== name) selected.textContent = name;
  };
  spawn.addEventListener('input', syncSpawn);
  spawn.addEventListener('change', syncSpawn);
  // The building card selects the starting point just after rebuilding the options.
  new MutationObserver(syncSpawn).observe(spawn, {childList:true, subtree:true});
  const sync = () => {
    labels.forEach(update => update());
    syncSpawn();
    search.textContent = phone.matches ? '找楼' : original;
    if (!phone.matches) places.classList.remove('phone-search');
    else if (document.activeElement === input) beginSearch();
  };
  sync();
  phone.addEventListener('change', sync);
  const style = document.createElement('style');
  style.id = 'phone-layout';
  style.textContent = `
.mobile-symbol{display:none;pointer-events:none}
#walkSettings .mobile-symbol{display:block;width:21px;height:21px}
#walkerBar #walkSettings{background:#e9f0e5}
@media(max-width:355px), (min-width:556px) and (max-width:610px) and (orientation:landscape){
  body.ux-opt.walking #walkerBar #styleWalker{gap:4px;padding-inline:1px}
  body.ux-opt.walking #walkerBar #styleWalker #tinyPencil{display:none}
  body.ux-opt.walking #walkerBar #walkerFace{width:26px;height:30px}
  body.ux-opt.walking #walkerBar #quitWalk{gap:2px;padding-inline:4px}
}
.phone-spawn{min-width:0}.phone-spawn>span{display:none}
@media ${query}{
  body.ux-opt{--phone-host:0px;--phone-edge:max(10px,env(safe-area-inset-left),env(safe-area-inset-right));--phone-gap:76px;--phone-head:58px;--phone-shadow:0 2px 3px #0a302732,0 5px 16px #132c2a34;--phone-base:calc(var(--bottom) + var(--phone-host));--phone-shelf:calc(var(--phone-base) + var(--phone-gap))}
  html.ux-host-embed body.ux-opt{--phone-host:64px}
  body.ux-opt{--space:10px;--top:max(10px,env(safe-area-inset-top));--bottom:max(9px,env(safe-area-inset-bottom))}
  /* Make the first row a pair of aligned tools, leaving the map visible between them. */
  body.ux-opt header.box{left:var(--phone-edge);top:var(--top);height:48px;width:auto;gap:2px;padding:1px 2px 1px 4px;border-radius:15px;background:#123f38fa;box-shadow:var(--phone-shadow)}
  body.ux-opt #brand{display:flex;min-height:44px;padding:0 6px 0 3px;gap:6px}
  body.ux-opt #brand #crest{width:32px;height:32px;display:block}
  body.ux-opt #brand b{font-size:16px;letter-spacing:1.1px}
  body.ux-opt #brand small{font-size:9px;line-height:1.15;letter-spacing:.23px;margin-top:2px;color:#d1ead8}
  body.ux-opt #brand .caret,body.ux-opt #uxHintBar{display:none}
  body.ux-opt #quickFind{display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:44px;height:44px;width:auto;padding:0 10px;gap:5px;margin:0;border:0;border-radius:12px;color:#fffbec;background:#ffffff18;font-size:14px;font-weight:600;line-height:1.2}
  body.ux-opt #quickFind span{display:inline;font-size:14px}
  body.ux-opt #quickFind svg{width:19px;height:19px}
  body.ux-opt #uxHelpBtn{top:var(--top);right:var(--phone-edge);border-radius:15px;min-width:44px;height:48px;min-height:44px;padding:0 11px;gap:5px;background:var(--paper);color:var(--ink);font-size:13px;font-weight:700;box-shadow:var(--phone-shadow)}
  body.ux-opt #uxHelpBtn .mobile-symbol{display:block;width:18px;height:18px}
  /* A five-column dock. Keep it clear of the host toolbar and leave the scale above it. */
  html body.ux-opt #uxNav{top:auto;bottom:calc(var(--phone-base) + 3px);width:min(520px,calc(100vw - 2 * var(--phone-edge)));padding:4px;gap:2px;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));border:1px solid #10473b38;border-radius:18px;background:var(--paper);box-shadow:var(--phone-shadow)}
  body.ux-opt #uxNav .ux-navbtn{min-width:0;min-height:52px;width:100%;margin:0;padding:4px 1px;gap:3px;border-radius:13px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:transparent;color:#254f45;font-weight:650;font-size:13px;line-height:16px;letter-spacing:.05em}
  #uxNav .ux-navbtn small{display:none}
  body.ux-opt #uxNav .mobile-symbol{display:block;width:22px;height:22px;flex:none}
  body.ux-opt #uxNav .ux-navbtn[aria-current=true]{color:#fffdf3;background:#125849;font-weight:750}
  #uxNav .ux-navbtn[aria-current=true] .mobile-symbol{color:#ffda84}
  body.ux-opt #uxNav .ux-navbtn:active,body.ux-opt #quickFind:active{background:#e1ebd8;color:var(--ink)}
  body.ux-opt #uxNav .ux-navbtn:active .mobile-symbol{color:inherit}
  body.ux-opt #uxNav .ux-navbtn:focus-visible{outline:2px solid #d17a18;outline-offset:0}
  html body.ux-opt #mapScale{bottom:calc(var(--phone-base) + 72px);right:var(--phone-edge);font-size:12px;padding:4px 8px 6px;border-radius:9px}
  body.ux-opt:has(#tour:not([hidden]),#info:not([hidden])) :is(#mapScale,#uxContext,#toast){display:none!important}
  body.ux-opt.freeView:not(.walking) #toast:not([hidden]){bottom:calc(var(--phone-shelf) + 66px);pointer-events:none}
  body.ux-opt.freeView:not(.walking) #uxContextText{text-wrap:balance}
  html body.ux-opt #uxContext{top:auto;bottom:var(--phone-shelf);max-width:calc(100vw - var(--phone-edge) * 2);gap:8px;padding:4px 4px 4px 13px;border-radius:15px;line-height:1.4}
  #uxContext #uxContextBack{min-height:42px;padding-inline:13px;border-radius:11px;font-size:14px}
  body.ux-opt:not(.walking) #toast{bottom:var(--phone-shelf);width:max-content;max-width:calc(100vw - 32px);white-space:normal;text-align:center;font-size:13px}
  /* Browse and share have the same safe edges, baseline and control heights. */
  html body.ux-opt :is(#tour,#info,#uxSettings){--phone-room:calc(100dvh - var(--top) - var(--phone-head) - var(--phone-shelf));top:calc(var(--top) + var(--phone-head));bottom:auto;left:50%;right:auto;transform:translateX(-50%);max-height:var(--phone-room);width:min(460px,calc(100vw - var(--phone-edge) * 2));max-width:none;align-items:stretch;gap:9px;padding:11px 13px 14px;border-radius:18px;border:1px solid #12463c36;box-shadow:var(--phone-shadow);overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#b7cdbd transparent}
  body.ux-opt #tour>.line:first-child,body.ux-opt #info>.line:first-child{min-height:40px;gap:5px;align-items:center}
  #tour #tourHeading,#info #viewsTitle{font-size:17px;letter-spacing:0;line-height:1.25}
  #tour #exploreModels,#tour #viewSteps{padding:4px 8px;min-width:0;min-height:40px;margin:0;font-size:13px;border-radius:10px;gap:4px}
  #tour #exploreModels{margin-left:auto}#tour #exploreModels svg{display:none}
  body.ux-opt :is(#tour,#info) [data-close],body.ux-opt #closet #cancelLook{min-width:40px;min-height:40px;padding:6px;background:#eef1e5;border-radius:11px}
  #tour #seasonTour,#tour #tourBar button,#tour #northOverview,#tour #startFound,#chooseMode button,#info .views button,#info #cameraPrefs button{min-height:42px;font-size:14px;border-radius:10px}
  #tour #tourBar{display:grid;grid-template-columns:repeat(auto-fit,minmax(77px,1fr));gap:6px;flex-shrink:0}
  #tour #tourBar button{min-width:0;padding:5px 2px;gap:4px;background:#e7efe2;color:#174c40;font-size:13px;white-space:normal}
  #tour #tourBar button[aria-pressed=true]{background:#ffdf9b}
  #tour #tourBar #walkTour{background:var(--green);color:white}
  #tour #placeFind{gap:6px;top:-6px;box-shadow:0 -5px var(--paper),0 4px var(--paper)}
  #tour #placeQuery,#info #sceneCode{min-height:44px;font-size:16px;border-color:#91ac9e;border-radius:11px;background:white}
  #tour #placeCount{font-size:13px;min-width:4.6em;color:#34594e;font-variant-numeric:tabular-nums}
  #tour:is(.phone-search,.querying) #chart{display:none}
  #tour:is(.phone-search,.querying) :is(#seasonTour,#tourBar){order:4}
  #tour.phone-search #placeFind{position:sticky;top:-6px}
  #tour.phone-search #placeNone{order:2}
  #tour.phone-search #placeResults{order:2}
  #tour.phone-search #northOverview{scroll-margin-block:108px 6px}
  #tour #placeResults.oneStart{grid-template-columns:minmax(0,1fr) auto}
  #tour #placeResults.oneStart #startFound{text-align:center;justify-content:center}
  #tour #places button.pendingLocation{justify-content:flex-start}
  #tour #kinds{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}
  #tour #kinds button{min-height:38px;font-size:13px;border-radius:9px}
  #tour #places{gap:6px}
  #tour #places button,#tour #startFound{scroll-margin-block:108px 6px;min-height:42px;font-size:13px;white-space:normal;overflow-wrap:anywhere;line-height:1.4;padding:6px 7px;text-align:left;gap:6px}
  #tour #places i{font:600 11px/1.25 Consolas,monospace;color:#46685d}
  #tour #places .pendingLocation{grid-column:1/-1}
  #tour #northOverview{flex-wrap:wrap;line-height:1.5;white-space:normal;text-align:left}
  #info .views>div{display:grid;grid-template-columns:1.4fr .85fr 1.1fr}
  #info .views>div button{padding-inline:4px;min-width:0}
  #info .sceneDrop{min-width:36px;min-height:36px}
  #info .sceneGo b{white-space:normal;overflow-wrap:anywhere;line-height:1.45}
  #info #howto summary{padding-block:10px}#info #tilt::after{content:'关闭'}#info #tilt[aria-pressed=true]::after{content:'开启'}
  /* Top actions stay with the avatar. Movement and gestures occupy opposite corners. */
  html body.ux-opt.walking #uxContext{display:none!important}
  body.ux-opt.walking #walkerBar{top:calc(var(--top) + var(--phone-head));left:50%;transform:translateX(-50%);min-width:0;width:min(380px,calc(100vw - 2 * var(--phone-edge)));max-width:none;padding:4px;gap:4px;justify-content:space-between;border-radius:15px;box-shadow:var(--phone-shadow)}
  body.ux-opt.walking #walkerBar #styleWalker{flex:1;min-width:0;max-width:none;padding:0 4px;justify-content:flex-start;gap:6px}
  #walkerBar #styleWalker b{font-size:14px}#walkerBar #styleWalker small{font-size:12px;color:#405f52}
  body.ux-opt.walking #walkerBar button{min-width:44px;min-height:44px;padding:6px;border-radius:11px}
  body.ux-opt.walking #walkerBar :is(#chooseGoal,#quitWalk){background:#e9f0e5}
  body.ux-opt.walking #walkRoute{top:calc(var(--top) + var(--phone-head) + 61px);max-width:calc(100vw - 2 * var(--phone-edge));left:50%;transform:translateX(-50%);font-size:13px}
  #walkRoute #cancelTrail{min-width:40px;min-height:40px}
  html body.ux-opt.walking #walkPad{top:auto;bottom:calc(var(--phone-base) + 8px);left:calc(var(--phone-edge) + 7px);right:calc(var(--phone-edge) + 7px);transform:none;width:auto;padding:0;flex-direction:row;justify-content:space-between;align-items:center;pointer-events:none;z-index:8}
  #walkPad #stick,#walkPad #actionPair button{pointer-events:auto}
  body.ux-opt #stick{width:clamp(96px,28vw,116px);height:clamp(96px,28vw,116px);background:#143f37e0;box-shadow:0 0 0 1px #10372fa8,0 3px 10px #0d312c66}
  body.ux-opt #stick.engaged{background:#155847f5}
  body.ux-opt #actionPair{flex-direction:column-reverse;gap:9px;pointer-events:none}
  body.ux-opt #actionPair button{display:flex;gap:6px;min-height:46px;min-width:84px;width:auto;padding:0 10px;color:var(--ink);background:var(--paper);box-shadow:0 2px 0 #103e34a6,0 3px 9px #0e27284d;border:1px solid #143e347a;border-radius:14px;font-size:14px}
  body.ux-opt #actionPair #goRun[aria-pressed=true]{background:#ffd171;border-color:#74430d}
  html body.ux-opt.walking #toast{left:50%;top:auto;bottom:calc(var(--phone-base) + 139px);transform:translateX(-50%);width:max-content;max-width:calc(100vw - 32px);font-size:13px;overflow-wrap:anywhere;white-space:normal;text-align:center;text-wrap:balance}
  #walkRoute #routeLabel{white-space:normal;overflow-wrap:anywhere}
  #walkerBar #styleWalker>span:not(#tinyPencil){flex:0 1 auto;min-width:0;overflow:hidden}
  #walkerBar #styleWalker #tinyPencil{flex:none}
  #walkerBar #quitWalk::after{content:'退出';font-size:13px}
  #walkerBar #quitWalk svg{width:17px;height:17px}
  body.ux-opt.walking #mapScale{display:none}
  html body.ux-opt.walking :is(#tour,#info){--phone-room:calc(100dvh - var(--top) - var(--phone-head) - var(--phone-base))}
  html body.ux-opt.walking #uxSettings{bottom:var(--phone-base)}
  html body.ux-opt.walking #uxSettings #dock{max-width:100%}
  body.ux-opt.walking.ux-settings-open :is(#walkerBar,#walkPad,#walkRoute,#toast){visibility:hidden}
  body.ux-opt #route{min-width:0;width:min(420px,calc(100vw - 2 * var(--phone-edge)));top:auto;bottom:var(--phone-base);gap:3px;padding:5px 5px 7px 11px;box-shadow:var(--phone-shadow)}
  body.ux-opt #route button{min-width:44px;min-height:44px;padding:4px;width:44px;border-radius:11px}
  #route #chapter{min-width:0;white-space:pre-line;line-height:1.4;font-size:13px;overflow-wrap:anywhere;text-wrap:balance}
  #tour #seasonTour small{color:#344b39;opacity:1}
  #tour #placeHint{font-size:13px;line-height:1.6;padding:5px 9px;margin:0;border:0;border-radius:9px;color:#284e42;background:#ecf1e7}
  #tour.querying #placeHint{order:3}
  #modelRoom #roomNote{font-size:13px;line-height:1.55;text-wrap:pretty}
  #modelRoom .roomLinks{gap:5px}
  #modelRoom .roomLinks button{min-height:40px;border-radius:10px}
  #modelRoom #studioBar button{min-height:36px;min-width:37px;padding-inline:5px}
  #modelRoom #roomTools button{min-height:36px;min-width:36px;padding-inline:4px}
  #modelRoom #roomTools{left:8px;right:8px}
  #modelRoom .roomTop button{min-height:36px;min-width:36px;padding-inline:4px}
  #modelRoom .roomTop #roomSelect{min-height:36px}
  body.ux-opt #buildingCard{width:min(365px,calc(100vw - var(--phone-edge) * 2));max-height:calc(100dvh - var(--top) - var(--phone-head) - var(--phone-shelf));overflow:auto}
  body.ux-opt #buildingCard:not(.high){bottom:var(--phone-shelf)}
  #buildingCard #buildingActions button,#buildingCard #buildingTitle button{min-height:40px;min-width:40px;margin-block:0}
  body.ux-opt #show{bottom:var(--phone-base);left:var(--phone-edge);min-height:46px;min-width:46px;opacity:.92;border-radius:14px;box-shadow:var(--phone-shadow)}
  /* Shared paper, headings and rhythm across settings and character creation. */
  html body.ux-opt #uxSettings{bottom:var(--phone-shelf);max-height:none;gap:8px}
  #uxSettings .ux-set-head{align-items:center;gap:8px;flex:none}
  #uxSettings .ux-set-head h2{font-size:19px;line-height:1.28}
  #uxSettings #uxSettingsClose{border-radius:11px;padding:0 12px;min-height:42px;font-size:14px;color:var(--ink);font-weight:650;border:0;background:#e5eee1}
  #uxSettings .ux-set-note{color:#3b5e51;font-size:13px}
  #uxSettings>.ux-set-note{display:none}
  #uxSettings .ux-set,#uxSettings details{flex:none;margin:0}
  #uxSettings summary{min-height:44px;padding-block:10px;font-size:15px;font-weight:700;cursor:pointer;touch-action:manipulation}
  #uxSettings #controls #seasons{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px!important;padding:4px;background:#e8efe3;border:0;box-shadow:none;border-radius:13px}
  #uxSettings #controls #seasons button{justify-content:center!important;min-height:44px!important;font-size:15px!important;padding:4px!important}
  #uxSettings #seasons .ux-set-tip{display:none}
  #uxSettings #controls #weatherBox{padding:0;border:0;background:transparent;box-shadow:none}
  #uxSettings #controls #weather{padding:6px 12px!important;background:#eaf0e8;color:#173f39;min-height:44px!important}
  #uxSettings #weather :is(#weatherName,.caret){display:inline-flex;align-items:center}
  #uxSettings #weather .caret{width:16px;height:16px}
  #uxSettings .ux-set-btnrow button{min-height:42px;white-space:normal;border-radius:11px;font-size:13px}
  /* Native dialogs sit outside the map panels. Keep their bottom actions above the host bar too. */
  html.ux-host-embed body.ux-opt :is(#closet,#modelRoom){bottom:var(--phone-host);max-height:calc(100dvh - var(--phone-host) - 14px)}
  html.ux-host-embed #closet #avatarForm{max-height:calc(100dvh - var(--phone-host) - 20px)}
  html.ux-host-embed #uxGuide{padding-block:5px calc(5px + var(--phone-host))}
  html.ux-host-embed #uxGuide .uxg-card{max-height:calc(100dvh - var(--phone-host) - 10px)}
  #closet #shuffle,#closet #beginWalk{min-height:42px;font-size:14px;border-radius:11px}
  #closet #identity :is(input,select){min-height:42px;font-size:16px}
  #closet .phone-spawn{position:relative;display:grid;align-items:center;min-height:42px;border:1.5px solid #859779;border-radius:9px;background:#fffef6}
  #closet .phone-spawn:focus-within{outline:3px solid #c9761c;outline-offset:1px}
  #closet .phone-spawn>span{display:block;pointer-events:none;padding:5px 22px 5px 7px;font-weight:500;font-size:14px;line-height:1.35;overflow-wrap:anywhere;text-wrap:balance}
  #closet .phone-spawn::after{content:'';position:absolute;top:calc(50% - 5px);right:9px;width:6px;height:6px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg);pointer-events:none}
  #closet #identity .phone-spawn #spawn{position:absolute;inset:0;opacity:0;min-height:0;height:100%;margin:0;cursor:pointer}
  #closet #characterCard{min-width:0}
  #closet #studio :is(#turnL,#turnR){min-width:32px;min-height:34px;padding:2px}
  #closet #studio #tryWave{min-height:28px;padding:2px 10px;font-size:12px}
  #closet .options:not(.colors) button{min-height:39px;border-radius:10px}
  #closet #wardrobe .palette{gap:7px}#closet #wardrobe .palette legend{width:36px}
  #closet #wardrobe .palette .colors{gap:6px}
  #closet .closetBottom{background:#eff2e5}
  #closet.ux-role-onboard #uxRoleBoot{display:block;flex:none;padding:11px 13px 9px;background:#e9f1df}
  #closet.ux-role-onboard #uxRoleBoot :is(.ux-role-badge,#uxRoleFlow),#closet.ux-role-onboard :is(.walkIntro,.closetTop h2){display:none}
  #closet.ux-role-onboard #uxRoleBoot h1{font-size:18px;letter-spacing:0;line-height:1.35}
  #closet.ux-role-onboard #uxRoleBoot p{font-size:13px;line-height:1.5;text-wrap:pretty}
  #closet.ux-role-onboard .closetTop{justify-content:space-between;gap:8px}
  #closet.ux-role-onboard #cancelLook{padding-inline:10px;min-width:44px;font-size:13px;border:0}
  #closet.ux-role-onboard #beginWalk{flex:1;justify-content:center;min-width:0;gap:8px;min-height:44px}
  #uxGuide .uxg-top{display:flex;justify-content:space-between;align-items:center;padding:6px 10px}
  #uxGuide :is(.uxg-kicker,.uxg-eyebrow,.uxg-title small){display:none}
  #uxGuide .uxg-title{font-size:17px;letter-spacing:0}
  #uxGuide #uxGuideClose{flex:none;margin-left:auto;padding:0 11px;background:#fffced;color:#164638;font-weight:700;border-radius:11px}
  #uxGuide :is(.uxg-topclose,.uxg-tab,.uxg-navbtn,.uxg-check,.uxg-go){min-height:40px;font-size:13px}
  #uxGuide .uxg-tab{display:flex;align-items:center;justify-content:center;text-align:center;border-radius:10px}
  #uxGuide .uxg-tab :is(small,i){display:none}
  #uxGuide .uxg-foot{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:6px 10px}
  #uxGuide .uxg-foot .uxg-where{display:none}
  #uxGuide .uxg-navbtn{border-radius:10px}
  #uxGuide .uxg-navbtn:not(:disabled){background:#175744;color:#fffcef}
  #uxGuide .uxg-navbtn:disabled{color:#5a685a;opacity:1;background:transparent;border-color:#bfbda9}
  #uxGuide .uxg-task p,#uxGuide .uxg-lore,#uxGuide .uxg-keytable{font-size:13px;line-height:1.6}
  #uxGuide .uxg-check.on,#uxGuide .uxg-task.done .uxg-num{background:#185841;color:#fffef3}
  #uxGuide .uxg-taskbtns{gap:5px}
  #uxGuide .uxg-taskbtns button{min-width:44px;border-radius:10px}
  #uxGuide .uxg-page h2{font-size:19px;line-height:1.4}
  #uxGuide .uxg-page{overscroll-behavior:contain}
  #uxGuide .uxg-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
}
@media(max-width:510px){
  #modelRoom .roomTop{display:grid;grid-template-columns:36px minmax(0,1fr) 36px 36px;gap:4px}
  #modelRoom .roomTop nav{position:static;transform:none;display:grid;grid-template-columns:36px minmax(0,1fr) 36px;gap:2px}
  #modelRoom .roomTop nav #roomSelect{width:100%;min-width:0;padding-inline:3px}
  #modelRoom .roomTop button{width:36px}
}
@media(max-width:360px){
  body.ux-opt #quickFind span{display:none}
  body.ux-opt #uxHelpBtn{padding-inline:9px}
  html body.ux-opt :is(#tour,#uxSettings,#info){padding:9px 10px 12px;gap:7px}
  #tour #tourHeading{font-size:15px}#tour #exploreModels,#tour #viewSteps{padding-inline:6px;font-size:12px}
  #tour #tourBar svg,#tour #seasonTour svg{display:none}
  #tour #places button{padding-inline:4px;gap:4px}
  #closet .closetBottom{gap:6px}#closet #beginWalk{padding-inline:10px}
}
@media(max-width:1024px) and (orientation:landscape) and (max-height:540px){
  body.ux-opt{--phone-gap:62px;--phone-head:54px;--top:max(7px,env(safe-area-inset-top));--bottom:max(6px,env(safe-area-inset-bottom))}
  html body.ux-opt #uxNav{width:min(510px,calc(100vw - 2 * var(--phone-edge)));padding:3px;gap:3px;border-radius:16px}
  body.ux-opt #uxNav .ux-navbtn{min-height:44px;flex-direction:row;gap:6px;border-radius:12px;font-size:14px}
  body.ux-opt #uxNav .mobile-symbol{width:20px;height:20px}
  html body.ux-opt #mapScale{bottom:calc(var(--phone-base) + 61px)}
  html body.ux-opt :is(#tour,#info){width:min(390px,calc(100vw - 2 * var(--phone-edge)));left:var(--phone-edge);transform:none}
  body.ux-opt:has(#tour:not([hidden])){--phone-shelf:var(--phone-base)}
  body.ux-opt:has(#tour:not([hidden])) #uxNav{display:none!important}
  html body.ux-opt #uxSettings{top:var(--top);width:min(600px,calc(100vw - 2 * var(--phone-edge)));padding-block:8px}
  body.ux-opt #tour #placeFind{position:static}
  body.ux-opt #tour #chart{display:none}
  #uxGuide{padding:5px var(--phone-edge)}
  #uxGuide .uxg-card{height:calc(100dvh - 10px);border-radius:16px}
  #uxGuide .uxg-body{flex-direction:row}
  #uxGuide .uxg-tabs{flex:0 0 105px;grid-template-columns:1fr;align-content:start;overflow:auto;border:0;border-right:1px solid #b2bda2;padding:6px}
  #uxGuide .uxg-page{padding:10px 12px}
  #uxGuide .uxg-quests{grid-template-columns:1fr}
  #uxGuide .uxg-foot{grid-template-columns:repeat(2,minmax(0,165px));justify-content:center}
  #uxGuide .uxg-progress{display:none}
  body.ux-opt.walking #walkerBar{top:var(--top);left:auto;right:var(--phone-edge);transform:none;width:min(340px,calc(100vw - 245px - 2 * var(--phone-edge)))}
  body.ux-opt.walking #walkRoute{top:calc(var(--top) + 62px)}
  body.ux-opt #stick{width:92px;height:92px}
  body.ux-opt #actionPair button{min-height:44px}
  body.ux-opt.walking #walkPad{bottom:calc(var(--phone-base) + 3px)}
  html body.ux-opt.walking #toast:not([hidden]){display:block;bottom:calc(var(--phone-base) + 12px);max-width:calc(100vw - 260px);padding:7px 10px;pointer-events:none}
  #closet .closetTop,#closet .closetBottom{padding-block:5px}
  #closet.ux-role-onboard #uxRoleBoot p{display:none}
  @media(min-width:480px){
    #closet.ux-role-onboard #uxRoleBoot{position:absolute;inset:0 auto auto 0;max-width:calc(100% - 210px);height:52px;display:flex;align-items:center;padding:0 0 0 12px;background:none;border:0;pointer-events:none}
    #closet.ux-role-onboard #uxRoleBoot h1{font-size:17px;margin:0}
    #closet.ux-role-onboard .closetTop{justify-content:flex-end}
  }
  #closet #characterCard{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
  #closet #identity{flex:none}
  #closet #studio{flex:1 0 86px}
  #closet #wardrobe{gap:6px;padding-top:0}
  #closet #wardrobe .options:not(.colors) button{min-height:36px}
  #closet #wardrobe .palette{min-height:32px}
}
@media(min-width:480px) and (max-width:1024px) and (orientation:landscape) and (max-height:355px){
  #closet .closetBody{padding-block:2px 5px}
  #closet #characterCard{gap:6px;padding:0 1px 2px}
  #closet #identity{gap:4px;grid-template-columns:48px minmax(0,1fr)}
  #closet #identity label{white-space:nowrap;font-size:12px}
  #closet #studio{flex:1 0 74px}
  #closet #identity input,#closet .phone-spawn{min-height:40px}
  #closet .phone-spawn>span{font-size:13px;padding:3px 18px 3px 5px;line-height:1.28;text-wrap:pretty}
  #closet .phone-spawn::after{right:7px}
}
/* With a host toolbar and little height, the two fields get the top row alongside the preview.
   Keep one scroller for the whole form so a swipe on either side reveals the outfit options. */
@media(min-width:480px) and (max-width:1024px) and (orientation:landscape) and (max-height:400px){
  html.ux-host-embed #closet .closetBody{display:flex;flex-direction:column;align-items:stretch;gap:10px;overflow-y:auto;overflow-x:hidden;padding-block:4px 12px}
  html.ux-host-embed #closet #characterCard{display:grid;grid-template-columns:minmax(0,34%) minmax(0,1fr);gap:12px;align-items:center;flex:none;overflow:visible;padding:0}
  html.ux-host-embed #closet #identity{grid-template-columns:56px minmax(0,1fr);gap:7px;min-width:0}
  html.ux-host-embed #closet #identity label{font-size:13px;white-space:nowrap}
  html.ux-host-embed #closet #identity input,html.ux-host-embed #closet .phone-spawn{min-height:44px}
  html.ux-host-embed #closet .phone-spawn>span{font-size:14px;line-height:1.35;padding:4px 22px 4px 7px}
  html.ux-host-embed #closet #studio{height:clamp(104px,calc(100dvh - 218px),138px)}
  html.ux-host-embed #closet #wardrobe{flex:none;overflow:visible;padding:2px 4px 6px}
}
@media(max-width:555px) and (orientation:landscape) and (max-height:540px){
  body.ux-opt #quickFind span{display:none}
  body.ux-opt.walking #walkerBar{width:calc(100vw - 2 * var(--phone-edge));max-width:345px}
  body.ux-opt.walking header.box{display:none}
  body.ux-opt #uxNav .ux-navbtn{gap:3px;font-size:13px}
}
@media(prefers-reduced-motion:no-preference){
  @media ${query}{
    @keyframes phone-enter{from{opacity:0;translate:0 5px}to{opacity:1;translate:0 0}}
    #uxNav .ux-navbtn,#uxHelpBtn,#quickFind,#actionPair button,#walkerBar button{transition:background-color .14s,color .14s,scale .1s}
    :is(#uxNav,#actionPair,#walkerBar) button:active,#quickFind:active,#uxHelpBtn:active{scale:.95}
    :is(#tour,#info,#uxSettings,#walkerBar):not([hidden]){animation:phone-enter .15s ease-out}
    #uxNav.phone-first{animation:phone-enter .22s ease-out}
  }
}`;
  document.head.appendChild(style);
  if (phone.matches && matchMedia('(prefers-reduced-motion:no-preference)').matches) {
    nav.classList.add('phone-first');
    nav.addEventListener('animationend', () => nav.classList.remove('phone-first'), {once:true});
  }
})();
