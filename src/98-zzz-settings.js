// The touch sheet keeps the original controls and reading order. Use the same media query as the phone navigation.
;(() => {
  const sheet = document.getElementById('uxSettings');
  if (!sheet) return;
  // Use the same action at first paint and after a toggle, including reduced-motion mode.
  for (const button of sheet.querySelectorAll('#motion,#sound,#play')) {
    const tip = button.querySelector('.ux-set-tip');
    if (tip && button.title) tip.textContent = button.title;
  }
  // Reveal the new choices inside the sheet even when the clock sits at the bottom edge.
  sheet.querySelector('#clockBtn')?.addEventListener('click', () => {
    const picker = sheet.querySelector('#lightPicker');
    if (picker && !picker.hidden) picker.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  });
  const style = document.createElement('style');
  style.id = 'phone-settings';
  style.textContent = `
/* A second row of controls or the active route occupies the space used by the desktop shortcut hint. */
body.ux-opt.walking:has(#walkRoute:not([hidden])) #uxContext{display:none!important}
@media (max-width:984px){
  html body.ux-opt.walking #uxContext{display:none!important}
}
@media (min-width:821px) and (max-width:1024px) and (min-height:541px){
  body.ux-opt.walking #walkerBar{gap:5px;border-radius:16px}
  body.ux-opt.walking #walkerBar button,body.ux-opt.walking #actionPair button{min-width:44px;min-height:44px;border-radius:11px}
  body.ux-opt.walking #walkerBar #quitWalk::after{content:'退出';font-size:13px}
}
@media (max-width:820px), (max-width:1024px) and (max-height:540px) and (orientation:landscape){
  html body.ux-opt #uxSettings{--tile:#edf2e9;--divider:#c9d8ca;--pad:6px;scroll-padding-block:58px 10px;gap:5px;padding-top:0}
  #uxSettings .ux-set-head{position:sticky;top:0;z-index:5;min-height:56px;background:var(--paper);border-bottom:1px solid var(--divider);padding-block:6px}
  #uxSettings .ux-set-head h2{font-size:18px;margin:0}
  #uxSettings #uxSettingsClose{min-height:44px;background:#194f42;color:#fffdf1}
  #uxSettings .ux-set{border:0;padding:0;min-width:0}
  #uxSettings .ux-set>.ux-set-note{display:none}
  #uxSettings :is(#uxSetView,#uxSetPlay,#uxSetWeather){min-width:0;padding:0 0 6px}
  #uxSettings #uxSetView{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--pad)}
  #uxSettings #uxSetView :is(#orbitPad,#tools,#utility),#uxSettings #uxSetView :is(#utility,#tools) .box,#uxSettings #uxSetPlay #dock{position:static!important;display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--pad)!important;padding:0!important;margin:0!important;min-width:0!important;max-width:100%!important;width:100%!important;align-items:stretch!important;background:none;border:0;box-shadow:none;transform:none!important}
  #uxSettings #uxSetView :is(#utility,#tools){grid-template-columns:minmax(0,1fr)}
  #uxSettings #uxSetView #tools .box{grid-template-columns:repeat(3,minmax(0,1fr))}
  #uxSettings #uxSetView #orbitPad{grid-template-columns:repeat(6,minmax(0,1fr))}
  #uxSettings #uxSetView #orbitPad button{grid-column:span 2}
  #uxSettings #uxSetView #orbitPad :is(#terrainToggle,#freeLook){grid-column:span 3}
  #uxSettings #uxSetView #orbitPad :is(#freeCapture,#orbitToggle[aria-pressed=false]){grid-column:1/-1}
  #uxSettings #uxSetView :is(#orbitPad,#utility,#tools) button[hidden],#uxSettings #uxSetPlay [hidden]{display:none!important}
  #uxSettings #uxSetView :is(#orbitPad,#utility,#tools) button:not([hidden]),#uxSettings #uxSetPlay #dock button:not([hidden]){display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;min-height:52px!important;height:auto!important;min-width:0!important;width:100%!important;max-width:none!important;gap:3px!important;padding:7px 3px!important;border:0!important;border-radius:11px!important;white-space:normal;line-height:1.3;text-align:center!important;font-size:14px!important;touch-action:manipulation}
  #uxSettings #uxSetView :is(#orbitPad,#tools,#utility) button:not([aria-pressed=true]):not(.active),#uxSettings #uxSetPlay #dock :is(#timeIcon,#clockBtn):not(.active){background:var(--tile);color:#173f36}
  #uxSettings #uxSetView #orbitPad #orbitToggle{touch-action:none}
  #uxSettings #uxSetView #orbitPad #orbitToggle[aria-pressed=false] .ux-set-tip{display:none}
  #uxSettings #uxSetView #orbitPad #orbitToggle[aria-pressed=false]::after{content:'双指转动地图';font-size:13px;font-weight:550}
  #uxSettings #uxSetView #tools .box:has(#snap[hidden]){grid-template-columns:repeat(2,minmax(0,1fr))}
  #uxSettings #uxSetView #orbitPad #orbitToggle[aria-pressed=true]{background:#d6e9dc;color:#194a40}
  #uxSettings #uxSetView #orbitPad #freeLook[aria-pressed=true]{background:#194f42;color:#fffdf1}
  #uxSettings #uxSetView #orbitPad #freeLook #freeLabel{font-size:14px}
  #uxSettings #uxSetView #orbitPad #freeLook .ux-set-tip{font-size:13px}
  #uxSettings #uxSetView #orbitPad #orbitReset{background:#e3ebdd}
  #uxSettings #uxSetView :is(#snap,#clean,#about,#tags,#overview,#plus,#minus) .ux-set-tip{display:none}
  #uxSettings #uxSetView :is(#snap,#clean,#about,#tags,#overview,#plus,#minus)::after{font-size:13px;font-weight:600;line-height:1.35}
  #uxSettings #snap::after{content:'保存截图'}#uxSettings #clean::after{content:'隐藏界面'}
  #uxSettings #about::after{content:'收藏与分享'}#uxSettings #overview::after{content:'全校全景'}
  #uxSettings #tags::after{content:'显示地名'}#uxSettings #tags[aria-pressed=true]::after{content:'隐藏地名'}
  #uxSettings #plus::after{content:'放大'}#uxSettings #minus::after{content:'缩小'}
  #uxSettings #uxSetView #orbitPad #orbitToggle:not([aria-pressed=true]),#uxSettings #uxSetView #orbitPad #freeCapture,#uxSettings #uxSetPlay #dock #clockBtn{flex-direction:row!important;gap:8px!important}
  #uxSettings #uxSetView #orbitPad #orbitToggle[aria-pressed=true] .ux-set-tip,#uxSettings #uxSetView #orbitPad #terrainToggle .ux-set-tip,#uxSettings #uxSetView #orbitPad #orbitReset .ux-set-tip{display:none}
  #uxSettings #uxSetView #orbitPad #terrainToggle svg{display:block}
  #uxSettings #uxSetView #orbitPad #orbitDial{display:block;width:22px;height:22px}
  #uxSettings :is(#uxSetView,#uxSetPlay) .ux-set-row .ux-set-tip{font-size:13px;font-weight:550;letter-spacing:0;line-height:1.35;margin:0;white-space:normal;text-align:center;opacity:1;text-wrap:balance;overflow-wrap:anywhere;max-width:100%}
  #uxSettings #uxSetView #orbitPad :is(#orbitLeft,#orbitRight,#orbitUp,#orbitDown) .ux-set-tip{display:none}
  #uxSettings #uxSetView #orbitPad :is(#orbitLeft,#orbitRight,#orbitUp,#orbitDown)::after{font-size:13px;font-weight:550}
  #uxSettings #orbitLeft::after{content:'左转 15°'}#uxSettings #orbitRight::after{content:'右转 15°'}
  #uxSettings #orbitUp::after{content:'升高视点'}#uxSettings #orbitDown::after{content:'降低视点'}
  #uxSettings #uxSetPlay #dock :is(#clockBtn,#hour){grid-column:1/-1}
  #uxSettings #uxSetPlay #dock #hour{max-width:none;height:44px;min-height:44px;margin:0}
  #uxSettings #uxSetPlay #lightPicker{padding:5px;border:none;background:transparent}
  #uxSettings #uxSetPlay #lightPicker button,#uxSettings #controls #weatherChoices button,#uxSettings .ux-set-btnrow button{min-height:44px!important}
  #uxSettings .ux-set-btnrow{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));margin:0;gap:var(--pad)}
  #uxSettings .ux-set-btnrow button{padding:6px;line-height:1.45;text-wrap:balance;white-space:normal}
  #uxSettings button:active{filter:brightness(.94)}
}
@media (min-width:480px) and (max-width:1024px) and (orientation:landscape) and (max-height:540px){
  html body.ux-opt #uxSettings{bottom:var(--phone-base);gap:2px;scroll-padding-top:54px}
  #uxSettings .ux-set-head{min-height:50px;padding:3px 0}
  #uxSettings #uxSetWeather #controls{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px!important;align-items:start!important}
  #uxSettings #uxSetWeather #controls #seasons{padding:2px;gap:2px!important}
  #uxSettings #uxSetWeather #controls #weatherBox{min-height:48px;padding:2px 0}
  #uxSettings #uxSetWeather #controls #weather{justify-content:center!important;gap:5px!important;padding-inline:5px!important}
  #uxSettings #weather .ux-set-tip{display:none}
  #uxSettings #uxSetView{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;column-gap:10px}
  #uxSettings #uxSetView #orbitPad{grid-row:span 2}
  #uxSettings #uxSetView :is(#tools,#utility){grid-column:2}
  #uxSettings #uxSetView #orbitPad:not(:has(#orbitToggle[aria-pressed=true])){grid-row:1}
  #uxSettings #uxSetView:has(#orbitToggle[aria-pressed=false]) #tools{grid-column:1/-1;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px!important}
  #uxSettings #uxSetPlay #dock{grid-template-columns:repeat(2,minmax(0,1fr)) minmax(0,1.4fr)}
  #uxSettings #uxSetPlay #dock #clockBtn{grid-column:auto}
}
`;
  document.head.appendChild(style);
})();
