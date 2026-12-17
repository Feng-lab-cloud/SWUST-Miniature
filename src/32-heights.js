// 地势开关在顶视、环绕和小人漫游中使用同一份高程。仅切等高线时只改着色参数。
function setRelief(on,lines=false){
 const changed=relief.on!==!!on;
 relief.on=!!on;relief.lines=relief.on&&!!lines;
 if(changed){
  orbit.ready=false;orbit.fit=null;orbit.fitArea=null;
  labelsView=chartView=lastMapXY=null
 }
 orbit.imageKey='';orbit.controlKey='';dirty=true;redrawAt=0;
 updateRelief()
}
// 正交镜头的屏幕横向对应平面等距，透视镜头随景深变化，不能共用一根标尺。
let mapScaleKey='';
function updateMapScale(){
 const box=$('mapScale'),hide=!!(freeCam.mode||roam.active||room.open||panel||tourHandle||transit);
 if(box.hidden!==hide)box.hidden=hide;
 if(hide||!worldWidth)return;
 const px=view.clientWidth/worldWidth/metresPerUnit;
 const limit=scaleBarLimit(view.clientWidth)/px,unit=10**floor(Math.log10(limit));
 const metres=unit*(limit>=5*unit?5:limit>=2*unit?2:1),width=round(metres*px*10)/10;
 // 与地形按钮同口径：都取可行走面 floorZ（含台阶、平台、舞池下沉），
 // 否则同一视角下按钮报 466 米而标尺报 474 米。水平比例仍按平面距离算。
 const height=relief.on&&!cam.overall&&hitCtx.isPointInPath(path(campus),cam.x,cam.y,'evenodd')?round(relief.base+floorZ(cam.x,cam.y)/relief.unit):0;
 const key=[metres,width,height].join('/');
 if(key===mapScaleKey)return;
 mapScaleKey=key;
 $('scaleLength').style.width=width+'px';$('scaleLength').textContent=metres+' 米';
 $('scaleHeight').hidden=!height;$('scaleHeight').textContent=height?'中心海拔约 '+height+' 米':''
}
// 地形按钮在「显示设置」里的一行动作说明：从默认的立体地形起算，三态各说下一步。
function reliefTip(){
 const on=relief.on;
 return on?(relief.lines?'点按关闭地形起伏 · Y':'点按切到 10 米等高线 · Y'):'点按打开立体地形 · Y'
}
function updateRelief(){
 const on=relief.on,button=$('terrainToggle'),label=$('terrainLabel'),stat=$('terrainStat');
 const x=roam.active?roam.x:cam.x,y=roam.active?roam.y:cam.y;
 const height=on?round(relief.base+floorZ(x,y)/relief.unit):0;
 const meter=cam.overall&&!roam.active?'西高东低':(!roam.active&&!hitCtx.isPointInPath(path(campus),x,y,'evenodd'))?'校外':'约 '+height+' m';
 const state=[on,relief.lines,roam.active,on?meter:''].join('/');
 if(state===relief.stat)return;
 relief.stat=state;
 const flag=on?(relief.lines?'等高线':'立体地形'):'地形';
 label.textContent=flag;
 stat.textContent=on?meter:'';
 stat.hidden=!on;
 button.setAttribute('aria-pressed',String(on));
 button.title=on?(roam.active?'小人脚下':'地图中心')+' · '+meter+' · '+(relief.lines?'等高距 10 米 · 点按关闭':'点按显示 10 米等高线')+' · Y':'查看西高东低的地形 · Y';
 button.setAttribute('aria-label',button.title);
 // 「显示设置」里的说明行与按钮标题同源，随三态同步，避免同一控件两处说法矛盾。
 const tip=reliefTip();
 button.dataset.uxTip=tip;
 const tipEl=button.querySelector('.ux-set-tip');if(tipEl)tipEl.textContent=tip;
 document.body.classList.toggle('relief',on);
 document.body.classList.toggle('contours',relief.lines)
}
// 搜索结果里的楼群视角沿用当前季节与时间，按可用宽高保留五栋楼和梧桐苑。
$('northOverview').onclick=()=>{
 if(roam.active||room.open||closet.open||firstPaint)return;
 if(freeCam.mode)closeFree();
 stopOrbitReel(true);prepareTurn();orbit.planBack=null;orbit.ease=null;
 const w=view.clientWidth,h=view.clientHeight;
 const pixels=min(w/174,max(1.82,(h/2-113)/66));
 const zoom=min(max(1.8,1.82*view.width/w/baseScale),pixels*view.width/w/baseScale);
 if(!showNames)$('tags').click();
 if(orbit.software){configureOrbit(null);toast('当前设备显示平面图，立体地形需要 WebGL 2')}
 else{setRelief(true);configureOrbit(350,43)}
 travel(855,313,zoom);view.focus({preventScroll:true})
};
// 全校斜视取景：北朝上、俯角 29°。首次按 Y 与无视角码启动共用，只设状态。
function campusReliefView(){
 cam.overall=true;cam.x=middleX;cam.y=723;
 configureOrbit(mapHeading(atan2(-.678,.735)*180/PI),29)
}
// 无视角码打开页面时的默认状态：立体地形加全校斜视，与首次按 Y 的结果一致。
function defaultReliefView(){
 setRelief(true,false);campusReliefView()
}
function nextRelief(){
 if(room.open||closet.open||pointers.size||orbit.drag||firstPaint)return;
 if(orbit.software){toast('需要启用 WebGL 2 才能查看立体地形');return}
 const mode=relief.lines?0:relief.on?2:1;
 prepareTurn();orbit.ease=null;
 setRelief(mode>0,mode===2);
 // 第一次从原地图进入时展示全校。人物所在区域和已经调整好的取景保留。
 if(!orbit.active&&!roam.active){
  if(insetFocus>=0&&sites[insetFocus][0].startsWith('北苑')){
   configureOrbit(332,43)
  }else campusReliefView()
 }else if(!orbit.active)configureOrbit(0,defaultPitch);
 else viewport();
 if(freeCam.saved){freeCam.saved.relief=relief.on;freeCam.saved.lines=relief.lines}
 toast(mode===1?'西高东低 · 高程据参考图估算':mode===2?'等高距 10 米 · 暖色较高，蓝绿较低':'已关闭地形起伏',2520);
 view.focus({preventScroll:true})
}
function setupRelief(){
 $('terrainToggle').onclick=nextRelief;
 updateRelief()
}
