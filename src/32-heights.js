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
 document.body.classList.toggle('relief',on);
 document.body.classList.toggle('contours',relief.lines)
}
function nextRelief(){
 if(room.open||closet.open||pointers.size||orbit.drag||firstPaint)return;
 if(orbit.software){toast('需要启用 WebGL 2 才能查看立体地形');return}
 const mode=relief.lines?0:relief.on?2:1;
 prepareTurn();orbit.ease=null;
 setRelief(mode>0,mode===2);
 // 第一次从原地图进入时展示全校。人物所在区域和已经调整好的取景保留。
 if(!orbit.active&&!roam.active){
  cam.overall=true;cam.x=middleX;cam.y=723;
  configureOrbit(mapHeading(atan2(-.678,.735)*180/PI),29)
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
