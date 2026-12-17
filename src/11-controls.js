const icons={
 circleView:'M20 9a8.5 5.5 0 1 1-5-2.2m-2-3.4 3.6 3.7-4 2.6M12 12v4',
 bookmark:'M6 3.5h12a1 1 0 0 1 1 1V21l-7-4.5L5 21V4.5a1 1 0 0 1 1-1Z',
 architecture:'M2 20h20M4 20V8l6-4v16M10 8h9v12M13 11h3m-3 3h3m-3 3h3M7 10v2m0 3v2',
 edit:'M4 16L17 3l4 4L8 20l-5 1zM15 5l4 4',
 dice:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2zM8 8h.3M12 12h.3M16 16h.3M16 8h.3M8 16h.3',
 aim:'M19.5 12a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M2 12h4M18 12h4M12 2v4M12 18v4M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 way:'M4 21V4m0 1 7-2 4 2 5-1v10l-5 1-4-2-7 2',
 run:'M17 4a1.7 1.7 0 1 1-3.4 0A1.7 1.7 0 1 1 17 4M6 10l3-3 5 1-3 6 4 2 2 5M14 8l3 4h4M10 14l-3 5H3M2 11h2',
 hand:'M6.5 13 3 10q-2-1-1 1l4 7q2 4 7 3 6 0 6-7V8q0-2-2-1l-1 6V4q-1-2-2 0v7l-2-8q-1-2-2 0l1 9-3-7q-2-1-2 1zM19 2l2 2m1 4v2',
 move:'M3 12h18M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4M7 8l-4 4 4 4m10-8 4 4-4 4',
 film:'M3 4h18v16H3zM7 4v16m10-16v16M3 8h4M3 12h4M3 16h4M17 8h4M17 12h4M17 16h4M7 12h10',
 back:'M15 6l-6 6 6 6',next:'M9 6l6 6-6 6',
 silent:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',
 audio:'M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m2.8-11a9.8 9.8 0 0 1 0 14',
 atlas:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2z M9 3v15m6-12v15',
 tag:'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0M14.3 10a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 0 1 4.6 0',
 info:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 11v5m0-9v.5',
 shot:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 hide:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 show:'M3 3l6 6M3 9h6V3m12 0-6 6m6 0h-6V3M3 21l6-6m-6 0h6v6m12 0-6-6m6 0h-6v6',
 add:'M4 12h16M12 4v16',minus:'M4 12h16',
 home:'M4 11l8-7 8 7v9h-6v-6h-4v6H4z',
 play:'M7 4l12 8-12 8z',pause:'M8 5v14m8-14v14',close:'M5 5l14 14M5 19L19 5',
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 moon:'M19 16A9 9 0 0 1 8 4a9 9 0 1 0 11 12z',
 rain:'M5 14a4 4 0 0 1 0-8A6 6 0 0 1 16 7a4 4 0 1 1 1 7zM7 17l-1 3m6-3-1 3m6-3-1 3',
 snow:'M12 2v20M3 7l18 10M3 17L21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4m12 14-1-4 4-1M3 14l4 1-1 4M21 10l-4-1 1-4',
 cloud:'M5 18a4.5 4.5 0 0 1-.4-9A6 6 0 0 1 16 9a4.5 4.5 0 1 1 .5 9Z'
};
const svg=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" stroke="'+(k==='sun'?'#c97726':k==='moon'?'#44516e':'currentColor')+'" stroke-width="'+(k==='pause'?3.3:2)+'" stroke-linecap="round" stroke-linejoin="round" fill="'+(k==='play'?'currentColor':k==='moon'?'#f9cf70':'none')+'"><path d="'+icons[k]+'"/>'+(k==='sun'?'<circle cx="12" cy="12" r="5" fill="#ffc548" stroke-width="1.7"/>':'')+'</svg>';
// 图标会随状态重绘，重绘后要把设置面板里的中文说明补回去，否则按钮只剩图标。
// 开关类按钮的说明改成当前动作（暂停/继续、打开/关闭），读屏与低视力用户才知道按下会发生什么。
const actionTips=new Set(['play','motion','sound','routePause']);
function setIcon(id,k,title){
 let el=$(id),tip=el.querySelector('.ux-set-tip'),text=tip?actionTips.has(id)?title:tip.textContent:'';
 el.innerHTML=svg(k);el.title=title;el.setAttribute('aria-label',title);
 if(text){const span=document.createElement('span');span.className='ux-set-tip';span.textContent=text;el.appendChild(span)}
}
document.querySelectorAll('[data-icon]').forEach(el=>{el.innerHTML=svg(el.dataset.icon)+el.textContent;el.setAttribute('aria-label',el.title||el.textContent)});
let dirty=true,panel='',toastTimer=0,lastMinute=-1,lastMode=-1,showNames=false,tourHandle=0,destination=0,firstPaint=true;
const sites=[
 ['东8楼',1145,843,1.54,1140,796],
 ['四海湖心岛',1254,921,1.68,1241,914],
 ['逸夫图书馆',1566,979,1.59,1610,957],
 ['东区体育馆',1968,1021,1.58,1992,1022],
 ['五洲苑',1165,642,2.83,1166,641],
 ['龙山体育场',866,576,2.07,866,576],
 ['科大花园',724,1043,1.17,714,1018],
 ['东5行政楼',1368,1085,1.77,1367,1077],
 ['东苑宿舍区',1436,766,1.23,1408,772],
 ['西区游泳池',796,532,1.83,805,538],
 ['东门',1664,1139,1.68,1750,1188],
 ['西区图书馆',645,563,1.76,645,563],
 ['东1教学楼',1486,962,1.89,1485,956],
 ['西1教学楼',643,474,1.75,642,463],
 ['科大苑',1640,855,1.73,1651,847],
 ['东八舞池',1186,863,2.4,1186,862],
 ['西苑宿舍区',481,719,1.75,470,714],
 ['驾校训练场',1209,327,1.56,1231,321],
 ['科技之光',1550,1077,2.1,1550,1058],
 ['九洲湖',1493,1015,1.48,1487,1016],
 ['东2教学楼',1423,974,1.88,1427,964],
 ['东3教学楼',1373,999,1.88,1374,990],
 ['东4教学楼',1342,1030,1.88,1342,1021],
 ['东6楼A座',1616,1131,2.47,1613,1116],
 ['东7楼A座',1675,1095,2.47,1676,1076],
 ['东区运动场',1906,1004,1.37,1914,1006],
 ['龙山苑',671,628,2.85,674,622],
 ['西2教学楼',630,532,2.32,627,526],
 ['西4楼',585,639,2.61,583,634],
 ['校医院',1009,544,2.48,1007,542],
 ...addedSites.map(a=>a.slice(0,6))
];
const northUpperStart=sites.length-northUpperSites.length;
const isNorthUpper=i=>i>=northUpperStart&&i<sites.length;
// 地图上保留短标签，选地点时说明待核实的具体内容。
function northStatus(i){return northNumberPending(northUpperRows[i-northUpperStart][0])?'楼号及位置暂定':'位置暂定'}
function siteTitle(i){return sites[i][0]+(isNorthUpper(i)?'（暂定）':'')}
const practiceIndex=northUpperStart-centralSites.length,clinicStepsIndex=practiceIndex+1;
const annexStart=practiceIndex-annexSites.length,stairStart=annexStart-stairSites.length,tourTotal=stairStart-residentialSites.length;
const stairSite=i=>i>=stairStart&&i<annexStart||i===clinicStepsIndex;
// 校图未标明的北苑楼号位置在名称和说明中单独标记。
// 用正式名称作为索引。游览顺序和旧存档中的出发地点编号相互兼容。
const placeNotes={
 '东8楼':['教学','弧廊朝向东八舞池，正中门廊上开圆形天窗，背侧四翼围着橙色圆厅。'],
 '四海湖心岛':['湖景','小岛在东8楼前的四海湖中，默认步行至湖岸。'],
 '逸夫图书馆':['图书馆','从九洲湖边登上宽台阶，入口上方是扇形玻璃窗。圆盘形屋盖下能看见两层环廊。'],
 '东区体育馆':['体育','弧形屋面两端翘起，长边与跑道平行。沿两侧草坡之间的台阶可以看到入口拱窗。'],
 '五洲苑':['食堂','原学生七食堂，两片弧形餐厅夹着露天平台。由中区球场上台阶，沿花池可走到宿舍一侧的弧形广场。'],
 '龙山体育场':['体育','西区田径场。红色环道围住条纹草坪，球门后还有横向小场。往校医院方向可到龙山长阶。'],
 '科大花园':['住宅','住宅沿弯曲的街巷成组排列。'],
 '东5行政楼':['行政','从旗杆旁转到主楼和弧形裙楼之间，能看见圆弧玻璃转角、雨棚和两列苏铁。'],
 '东苑宿舍区':['住宿','宿舍围绕内院布置，楼间以连廊相接。'],
 '西区游泳池':['体育','与球场相邻，旁边就是龙山体育场。'],
 '东门':['校门','沿校名石后的中轴往里走，经过东6楼和东7楼。'],
 '西区图书馆':['图书馆','从林荫路一侧沿两段台阶到达入口。屋顶有两个大小不同的天井，侧边伸出短翼。'],
 '东1教学楼':['教学','靠逸夫图书馆的一栋，玻璃转角与双层弧形露台朝向九洲湖。'],
 '西1教学楼':['教学','两侧翼楼向内折回，蓝色分格玻璃和深色门柱正对小广场。'],
 '科大苑':['食堂','原学生五食堂，靠广场的一角是内凹门厅。'],
 '东八舞池':['广场','三组弧形座阶围着下沉舞池，沿窄石阶走到红框和彩色圆环围成的场地中央。'],
 '西苑宿舍区':['住宿','西区图书馆和龙山苑以西的宿舍群，可按楼号查找西苑各楼。'],
 '驾校训练场':['训练','环形车道围着分组排列的练习车位。'],
 '科技之光':['雕塑','位于东门中轴线上，靠近九洲湖。'],
 '九洲湖':['湖景','东1至东4教学楼沿湖呈扇形排列。'],
 '东2教学楼':['教学','位于东1和东3之间，临湖一侧有绿色玻璃转角和悬挑屋檐。'],
 '东3教学楼':['教学','位于东2和东4之间，两支斜撑托起面向九洲湖的宽檐。'],
 '东4教学楼':['教学','临湖楼群靠东5行政楼的一端，弧形连廊串起沿湖的四栋教学楼。'],
 '东6楼A座':['东区','沿东门阶梯走到平台，可以穿过东6的架空门廊。上面是玻璃连廊和带天窗的金属顶盖。'],
 '东7楼A座':['东区','与东6楼隔叠水相望，靠东区运动场一侧。砖红外翼向后转折，主楼中间是架空的玻璃连廊。'],
 '东区运动场':['体育','临近东门和东区体育馆，跑道旁设有看台。'],
 '龙山苑':['食堂','原学生二食堂，在西区图书馆旁。'],
 '西2教学楼':['教学','西1与西区图书馆之间，中央有天井。'],
 '西4楼':['西区','靠近龙山苑，几段短楼翼相连。'],
 '校医院':['校内服务','门诊楼面朝龙山体育场一侧的路口，旁边的龙山长阶下通东苑和五洲苑。'],
 ...Object.fromEntries(addedSites.map(a=>[a[0],a.slice(8,10)]))
};
function siteInfo(i){
 const name=sites[i][0];
 if(i===1&&roam.active)return bridgeOn?['湖景','当前已开启虚构栈桥，实景资料未见这座桥。']:['湖景','从东八舞池一侧的湖岸可以望见四海湖心岛。'];
 return placeNotes[name]
}
function siteHint(i){return siteInfo(i).join(' · ')}
function showPlace(i,arrived=false){
 hideTip();
 const name=roam.active?walkLabel(i):siteTitle(i), [type,note]=siteInfo(i);
 const title=(arrived?'已到达 ':'')+name;
 toast(title,arrived?3600:4850);
 const node=$('toast'),header=document.createElement('strong'),badge=document.createElement('small'),desc=document.createElement('span');
 header.textContent=title;badge.textContent=type;desc.textContent=note;
 header.append(badge);node.replaceChildren(header,desc);node.classList.add('placeToast')
}
function announceArrival(label){
 const i=sites.findIndex((s,j)=>walkLabel(j)===label);
 if(i>=0)showPlace(i,true);else toast(label?'已到达 '+label:'已移动到所选位置')
}

function toast(s,ms=1800){clearTimeout(toastTimer);$('toast').classList.remove('placeToast');$('toast').textContent=s;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,ms)}
function toggle(name=''){stopOrbitReel();closeBuilding();
 panel=panel===name?'':name;
 if(panel&&roam.active)stopInputs();if(panel&&freeCam.mode){exitCapture();freeCam.held.clear()}dirty=true;
 for(let [id,btn] of [['tour','brand'],['weatherChoices','weather'],['info','about'],['lightPicker','clockBtn']]){
  $(id).hidden=panel!==id;$(btn).classList.toggle('active',panel===id);$(btn).setAttribute('aria-expanded',String(panel===id))
 }
 if(panel==='lightPicker')updateMoments();
 if(panel==='tour'){$('placeQuery').value='';kindFilter='全部';filterPlaces();$('tour').scrollTop=0;chart()}if(panel==='info'){viewField();renderPins();$('info').scrollTop=0}
}
const miniScale=min(518/W,296/H),miniLeft=(532-W*miniScale)/2,miniTop=(316-H*miniScale)/2;
function chart(){
 let el=$('chart'),g=use(el);g.fillStyle=paper;g.fillRect(0,0,532,316);if(!overview){g.font="22px sans-serif";g.fillStyle="#355040";g.fillText("正在绘制全景…",185,180);return}
 let f=miniScale;g.drawImage(overview.base,miniLeft,miniTop,W*f,H*f);
 g.lineWidth=3;g.strokeStyle='#fffbe2';g.beginPath();mapFrame(g,(worldLeft-leftEdge)*f+miniLeft,worldTop*f+miniTop,f);g.stroke();
 g.strokeStyle='#174941';g.lineWidth=1.5;g.stroke();
 markWalkOnChart(g)
}
let chartView=null,labelsView=null;
function displayUi(t,l){
 document.body.classList.toggle("aerial",cam.overall===true);let m=floor(minutes);
 if(m!==lastMinute){
  $('hour').value=m;$('clock').textContent=[floor(m/60),m%60].map(j=>String(j).padStart(2,'0')).join(':');
  $('clockBtn').setAttribute('aria-label','选择光影时段，当前 '+stamp(m));$('hour').setAttribute('aria-valuetext',$('clock').textContent);lastMinute=m;if(panel==='lightPicker')updateMoments()
 }
 let mode=l.n>.51?1:0;if(lastMode!==mode){if(weather===0)$('weatherGlyph').innerHTML=svg(mode?'moon':'sun');$('sun').innerHTML=svg(mode?'moon':'sun');lastMode=mode}
 if(panel==='tour'){
  const key=[overview?.ticket,overview?.season,cam.x,cam.y,scale,orbit.active,orbit.yaw,orbit.pitch,view.width,view.height,roam.x,roam.y,roam.next,roam.route.length,roam.active].join(',');
  if(chartView!==key){chart();chartView=key}
 }else chartView=null;
 const labelKey=showNames?[worldLeft,worldTop,worldWidth,worldHeight,orbit.active,orbit.yaw,orbit.pitch,freeCam.tilt,freeCam.mode,view.clientWidth,view.clientHeight,roam.active,roam.x,roam.y,bridgeOn,panel,cam.overall,!!overview].join(','):'';
 if(showNames&&labelKey!==labelsView){
  let used=[],cw=view.clientWidth,ch=view.clientHeight;
  const inset=miniMedia.matches&&overview&&!cam.overall&&panel!=='tour'&&panel!=='info'?$('inset').getBoundingClientRect():null;
  const [selfX,selfY]=roam.active?mapPoint(roam.x,roam.y,surfaceHeight(roam.x,roam.y)):[0,0];
  [...$('labels').children].forEach((label,i)=>{
   let [name,x,y,z,u,v]=sites[i];
   if(i===1&&roam.active&&!bridgeOn)[u,v]=shoreStart;
   let [a,b]=orbitSpot(i,u,v);
   a*=cw/view.width;b*=ch/view.height;
   let nearMe=roam.active&&abs(a-selfX*cw/view.width)<95&&abs(b-selfY*ch/view.height+36)<70;
   const upper=isNorthUpper(i),gap=upper&&cw<=500?28:32,edge=upper?(cw<=500?52:64):48;
   const detailed=cw/worldWidth>2.8||upper&&cw/worldWidth>=1.8;
   const behindInset=inset&&inset.width&&a-edge<inset.right+5&&b>inset.top-5&&b-32<inset.bottom+5;
   const topLimit=upper&&cw<=820&&ch<=500&&a>248+edge&&a<cw-90-edge?36:104;
   const available=!nearMe&&!behindInset&&(i<tourTotal||stairSite(i)||i===practiceIndex||detailed)&&(i!==8||cw/worldWidth<=2.8)&&a>edge&&a<cw-edge&&b>topLimit&&b<ch-69&&!used.some(([k,j])=>abs(k-a)<(upper&&cw>500?124:106)&&abs(j-b)<gap);
   if(label.hidden===available)label.hidden=!available;
   if(available){label.style.left=round(a)+'px';label.style.top=round(b)+'px';used.push([a,b])}
  })
 }
 
 labelsView=labelKey;updateInset();updateMapScale();
 if(firstPaint){$('loading').hidden=true;firstPaint=false}
}
// 导览只在当前画面加载完成后计时，切到后台时停止推进。
const reel=[
 ['东八晨光',1182,850,1.11,0,0,427,548],
 ['四海湖心岛',1241,917,2.03,0,0,592,616],
 ['龙山体育场',843,557,1.82,1,0,662,692],
 ['东门',1696,1156,1.8,2,0,935,1027],
 ['东八暮雨',1178,846,1.73,2,1,1048,1114],
 ['湖畔初雪',1202,865,1.15,3,2,948,1040],
 ['逸夫图书馆',1551,989,1.59,0,0,1090,1252],
 ['校园灯火',1185,855,1.04,0,0,1255,1270]
];
function refreshTour(){
 const film=tourHandle===2;
 $('route').hidden=!tourHandle;
 $('walkTour').innerHTML=svg(tourHandle===1?'pause':'play')+(tourHandle===1?'停止巡游':'自动巡游');
 $('seasonTour').innerHTML=svg(film?'pause':'film')+(film?'停止四季漫游':'四季漫游')+'<small>08 幕</small>';
 if(!tourHandle)return;
 let list=film?reel:sites.slice(0,tourTotal);
 $('chapter').textContent=String(destination+1).padStart(2,'0')+' / '+String(list.length).padStart(2,'0')+'　'+list[destination][0];
 setIcon('routePause',tourPaused?'play':'pause',tourPaused?'继续导览':'暂停导览')
}
let tourElapsed=0,tourPaused=false;
function stopTour(){
 if(!tourHandle)return;
 tourHandle=0;tourPaused=false;refreshTour();dirty=true
}
function chooseChapter(i){
 tourElapsed=0;
 destination=mod(i,tourHandle===2?reel.length:tourTotal);
 $('routeProgress').style.transform='scaleX(0)';
 if(tourHandle===2){
  let [name,x,y,z,s,w,m]=reel[destination];
  minutes=m;playTime(false);changeWeather(w);
  if(season!==s){season=s;seasonUI();rebuild()}
  if(innerHeight>innerWidth)z*=.88;
  travel(x,y,z)
 }else jump(destination,false);
 refreshTour()
}
function beginTour(mode){
 if(roam.active)leaveWalk(true);
 if(tourHandle===mode){stopTour();if(panel)toggle();return}
 clearTimeout(toastTimer);$('toast').hidden=true;
 tourHandle=mode;tourPaused=false;chooseChapter(0)
}
function updateTour(dt){
 if(!tourHandle||tourPaused||transit||panel||!activeLayer||activeLayer.season!==season)return;
 const p=cameraPlan(cam.x,cam.y,cam.zoom);if(orbit.active?!orbit.ready:p?!layerReady(activeLayer,p):!activeLayer.mini)return;
 const duration=tourHandle===2?6.5:5.8;
 tourElapsed+=dt;
 const f=clamp(tourElapsed/duration);
 if(tourHandle===2){
  let [,,,,,,m1,m2]=reel[destination];minutes=lerp(m1,m2,f*f*(3-2*f));dirty=true
 }
 $('routeProgress').style.transform='scaleX('+f+')';
 if(f>=1){
  if(tourHandle===2&&destination===reel.length-1){stopTour();toast('四季漫游结束 · 现在可以自由探索');return}
  chooseChapter(destination+1)
 }
}
$('routeBack').onclick=()=>chooseChapter(destination-1);
$('routeNext').onclick=()=>chooseChapter(destination+1);
$('routePause').onclick=()=>{tourPaused=!tourPaused;refreshTour()};
$('routeExit').onclick=stopTour;
$('walkTour').onclick=()=>beginTour(1);
$('seasonTour').onclick=()=>beginTour(2);
function endReel(){if(tourHandle===2)stopTour()}
function interact(){stopOrbitReel(true);orbit.ease=null;hideTip();closeBuilding();insetFocus=-1;
 if(panel)toggle();transit=null;if(tourHandle)stopTour();if(cam.overall){
  if(orbit.active){[cam.x,cam.y]=orbit.pose.ground(view.width*.5,view.height*.5)}
  else cam.y=worldTop+worldHeight*.5;
  cam.overall=false;viewport()
 }dirty=true
}
function travel(x,y,z,overall=false){if(freeCam.mode)closeFree();stopOrbitReel(true);orbit.ease=null;hideTip();closeBuilding();rememberInset(x,y);
 if(panel)toggle();cam.overall=overall;
 let toZ=clamp(z,minMapZoom(),5);
 let distance=hypot(x-cam.x,y-cam.y),sweep=clamp((distance-65)/950);
 let duration=clamp(380+distance*.78+abs(Math.log(toZ/cam.zoom))*200,430,1380);
 transit={x:cam.x,y:cam.y,z:cam.zoom,toX:x,toY:y,toZ,sweep,start:performance.now(),duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:duration};
 redrawAt=0;dirty=true
}
function moveCamera(t){
 let m=transit,f=m.duration?clamp((t-m.start)/m.duration):1,r=f*f*(3-2*f);
 cam.x=lerp(m.x,m.toX,r);cam.y=lerp(m.y,m.toY,r);
 cam.zoom=max(minMapZoom(),Math.exp(lerp(Math.log(m.z),Math.log(m.toZ),r))/(1+1.37*m.sweep*sin(r*PI)));
 if(f>=1){transit=null;if(m.pivot&&orbit.active)orbit.pivot=m.pivot}
}
function jump(i,show=true){
 if(roam.active){chooseWalkTarget(siteSpot(i),walkLabel(i));return}
 if(freeCam.mode)closeFree();
 let [name,x,y,z]=sites[i];
 if(innerHeight>innerWidth){x=lerp(x,sites[i][4],.48);z*=.9}
 [x,y]=orbitFocus(i,x,y);focusPlace(x,y,z);insetFocus=i;if(show)showPlace(i)
}
function fullView(){if(roam.active){stopInputs();detachWalker()}stopTour();travel(middleX,723,fitScale/baseScale,true);toast(roam.active?(roam.mode==='walk'?'点选地点步行前往':'点选地点直接到达'):'全校鸟瞰 · 点选位置看近景')}
function home(){if(faceLevel())return;if(roam.active){centerWalker();return}stopTour();travel(1194,866,1.235)}
function pinch(f,x=innerWidth/2,y=innerHeight/2){
 if(freeCam.mode){zoomFree(f);return}
 interact();let old=cam.zoom,lock=roam.active&&roam.follow;cam.zoom=clamp(old*f,lock?.68:minMapZoom(),5);
 if(lock){roam.walkZoom=cam.zoom;x=innerWidth/2;y=innerHeight/2}
 let ratio=view.width/innerWidth/baseScale*(1/old-1/cam.zoom);
 const [dx,dy]=panDelta((x-innerWidth/2)*ratio,(y-innerHeight/2)*ratio);
 cam.x+=dx;cam.y+=dy;viewport();redrawAt=performance.now()+122
}
let pointers=new Map(),previewTap=null,roofTap=null,ignoreDoubleUntil=0;
function focusPlace(x,y,z){
 // 靠近图边时在上限内适当放大，使所选位置尽量居中。
 let zx=.412*view.width/(baseScale*max(1,min(x-leftEdge,rightEdge-x)));
 let zy=.412*view.height/(baseScale*max(1,min(y-99,1353-y)));
 travel(x,y,max(z,min(2.35,max(zx,zy))))
}
function pointToWorld(x,y){return orbit.active?orbitPoint(x,y):[worldLeft+x*worldWidth/view.clientWidth,worldTop+y*worldHeight/view.clientHeight]}
let previousPress=null,doubleInView=false;
view.onpointerdown=e=>{
 if(orbit.drag||freeDown(e)||startTurn(e))return;
 stopOrbitReel();
 // 触屏在不同地点先后点按相同的屏幕位置也可能产生原生双击。
 if(!pointers.size&&e.button===0){
  doubleInView=!!previousPress&&abs(cam.x-previousPress.x)<1&&abs(cam.y-previousPress.y)<1&&abs(cam.zoom-previousPress.zoom)<.002;
  previousPress={x:cam.x,y:cam.y,zoom:cam.zoom}
 }else{previousPress=null;doubleInView=false}
 if(roam.active){beginWalkTap(e);view.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);view.focus({preventScroll:true});return}
 if(transit&&performance.now()<ignoreDoubleUntil&&!pointers.size)return;
 roofTap=!firstPaint&&!tourHandle&&!panel&&!cam.overall&&!transit&&!pointers.size&&e.button===0&&!document.body.classList.contains('clean')?{x:e.clientX,y:e.clientY,id:e.pointerId}:null;
 if(cam.overall&&!pointers.size&&!transit){
  const panelOpen=!!panel;
  if(panelOpen)toggle();
  previewTap={x:e.clientX,y:e.clientY,id:e.pointerId,hideOnly:panelOpen}
 }else{
  previewTap=null;interact()
 }
 view.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)
};
view.onpointermove=e=>{
 if(dragTurn(e)||freeMove(e))return;
 let a=pointers.get(e.pointerId);if(!a)return;
 if(roam.active&&updateWalkTap(e))return;
 if(roofTap){
  if(roofTap.id===e.pointerId&&hypot(e.clientX-roofTap.x,e.clientY-roofTap.y)<6)return;
  roofTap=null
 }
 if(previewTap){
  if(hypot(e.clientX-previewTap.x,e.clientY-previewTap.y)<6)return;
  previewTap=null;interact()
 }
 let b=[...pointers.values()].find(p=>p!==a);
 if(b){
  twistTouch(a,b,e);pointers.set(e.pointerId,e);return
 }
 let q=view.width/view.clientWidth/scale;
 const [dx,dy]=panDelta((a.clientX-e.clientX)*q,(a.clientY-e.clientY)*q);
 cam.x+=dx;cam.y+=dy;
 pointers.set(e.pointerId,e);viewport();redrawAt=performance.now()+125;dirty=true
};
view.onpointerup=view.onpointercancel=view.onlostpointercapture=e=>{
 if(endTurn(e)||freeUp(e))return;
 if(pointers.size<=2)orbit.twist=null;
 endWalkTap(e);
 if(previewTap?.id===e.pointerId){
  const tap=previewTap;previewTap=null;
  if(!tap.hideOnly&&e.type==='pointerup'){
   const [x,y]=pointToWorld(tap.x,tap.y);
   if(hitCtx.isPointInPath(path(campus),x,y,'evenodd')){
    ignoreDoubleUntil=performance.now()+540;
    focusPlace(x,y,innerHeight>innerWidth?.87:1.22)
   }
  }
 }
 pointers.delete(e.pointerId);dirty=true;redrawAt=0;
 if(roofTap?.id===e.pointerId){
  const t=roofTap;roofTap=null;
  if(e.type==='pointerup'&&!pointers.size&&!roam.active&&!transit&&!panel&&!cam.overall&&hypot(t.x-e.clientX,t.y-e.clientY)<6)inspectSite(t.x,t.y)
 }
};
const hitCtx=use(makeCanvas(1,1));
view.onwheel=e=>{e.preventDefault();if(e.shiftKey){turnMap(0,-Math.sign(e.deltaY||e.deltaX)*4,true);return}pinch(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-280,280)*.00158),e.clientX,e.clientY)};
view.ondblclick=e=>{if(doubleInView&&!roam.active&&performance.now()>ignoreDoubleUntil)pinch(1.65,e.clientX,e.clientY)};
$('plus').onclick=()=>pinch(1.32);$('minus').onclick=()=>pinch(1/1.32);$('home').onclick=home;
$('brand').onclick=()=>toggle('tour');$('weather').onclick=()=>toggle('weatherChoices');$('about').onclick=()=>toggle('info');
$('overview').onclick=$('flyall').onclick=fullView;
$('chart').onpointerdown=e=>{
 let a=$('chart').getBoundingClientRect(),x=leftEdge+((e.clientX-a.left)*532/a.width-miniLeft)/miniScale,y=((e.clientY-a.top)*316/a.height-miniTop)/miniScale;
 if(!hitCtx.isPointInPath(path(campus),x,y,'evenodd')){toast('点小地图里的校园区域定位');return}
 if(roam.active){chooseWalkTarget([x,y]);return}
 stopTour();focusPlace(x,y,max(cam.zoom,1.14))
};
sites.forEach(([name],i)=>{
 let btn=document.createElement('button');btn.innerHTML='<i>'+String(i+1).padStart(2,'0')+'</i>'+name;btn.onclick=()=>{stopTour();jump(i)};
 let marker=document.createElement('button');marker.textContent=siteTitle(i);marker.onclick=btn.onclick;
 if(isNorthUpper(i)){
  btn.classList.add('pendingLocation');btn.lastChild.textContent=name+' · '+northStatus(i);
  marker.classList.add('pendingLocation')
 }
 btn.title=marker.title=placeNotes[name].join(' · ');
 $('labels').append(marker);$('places').append(btn)
});

// 同一地点常见的中文数字、楼号、校内简称均可检索。别名只用于查找，正式地名用于显示。
const locationAliases={
 0:'东八 东八教学楼',1:'四海湖 中心湖 湖心小岛 湖心岛 四海湖观景台',2:'东区图书馆 新区图书馆 逸夫馆',
 3:'体育馆 新区体育馆',4:'五洲苑食堂',5:'老区运动场 西区体育场 西区运动场 老区操场 西区操场 龙山操场',
 7:'行政楼 东五教学楼',9:'老区游泳池',10:'东大门 新区校门 校名石',11:'老区图书馆 西图',
 12:'东一教学楼',13:'西一教学楼 环境友好能源材料国家重点实验室',14:'科大苑餐厅 科大苑食堂 五食堂 学生五食堂 学生第五食堂 原学生五食堂 5食堂',15:'东八广场 舞池 东八台阶 露天看台 看台 下沉广场 阶梯',
 16:'西苑宿舍区 西区学生宿舍 西苑生活区',18:'科技之光广场 雕塑',19:'九洲湖 九州湖 逸夫湖畔',20:'东二教学楼',21:'东三教学楼',22:'东四教学楼',
 23:'东六楼 东六A座 博雅轩 博雅轩教工餐厅',24:'东七楼 东七A座',25:'东区体育场 新区运动场 新区操场 东区操场',
 26:'龙山苑食堂 龙山苑餐厅 龙山食堂 原学生二食堂 学生二食堂 第二食堂 西区二食堂 2食堂',
 27:'西二教学楼 西二楼 西2楼',28:'西四楼 西4号楼',29:'医院 校内医院',
 ...Object.fromEntries(addedSites.map((a,j)=>[j+sites.length-addedSites.length,a[10]]))
};
for(const [n,name] of [[1,'清芬苑'],[2,'龙山苑'],[4,'梧桐苑'],[5,'科大苑'],[6,'龙溪苑'],[7,'五洲苑']]){
 const i=sites.findIndex(a=>a[0]===name);
 locationAliases[i]+=' '+n+'食堂 学生'+n+'食堂 原学生'+n+'食堂 第'+n+'食堂 学生第'+n+'食堂'
}
function normalizePlace(s){
 const digit='〇一二三四五六七八九';
 return s.normalize('NFKC').toLowerCase().replace(/[\s.·-]/g,'')
  .replace(/号(?:楼|栋)?|栋/g,'').replace(/([ab])座$/,'$1').replace(/[零〇一二三四五六七八九十]+/g,m=>{
   m=m.replace(/零/g,'〇');
   if(!m.includes('十'))return [...m].map(c=>digit.indexOf(c)).join('');
   const [a,b]=m.split('十');return String((a?digit.indexOf(a):1)*10+(b?digit.indexOf(b):0))
  })
}
function matchesPlace(word,q){
 const j=word.indexOf(q);
 return j>=0&&(!/\d$/.test(q)||!/\d/.test(word[j+q.length]||''))
}
const placeKinds=['全部','教学','食堂','宿舍','运动','景观'];
let kindFilter='全部';
const placeTerms=sites.map(([name],i)=>{
 const kind=placeNotes[name][0];
 let tab=kind==='食堂'?'食堂':['住宿','宿舍'].includes(kind)?'宿舍':
  ['教学','图书馆','实验','教学区','东区','实训'].includes(kind)||name==='西4楼'?'教学':
  ['体育','训练'].includes(kind)?'运动':['雕塑','湖景','广场','校门','景观'].includes(kind)?'景观':'';
 const terms=[name,kind,tab,...(locationAliases[i]||'').split(' ')];
 if(/^[东西]\d/.test(name)&&!name.includes('实训'))terms.push(name.replace('教学楼','楼'),name.replace('楼A座','A'));
 return {tab,words:[...new Set(terms.filter(Boolean).map(normalizePlace))]}
});
for(const kind of placeKinds){
 const b=document.createElement('button');b.type='button';b.textContent=kind;
 b.onclick=()=>{kindFilter=kind;$('placeQuery').value='';filterPlaces();$('tour').scrollTop=0};
 $('kinds').append(b)
}
function filterPlaces(){
 const raw=normalizePlace($('placeQuery').value);
 const q=/^(校?医院|龙山|中区|五洲苑|7食堂)(楼梯|台阶|阶梯|长阶)$/.test(raw)?'龙山长阶':/^(龙山苑|第?2食堂|第?2餐厅)(台阶|阶梯)$/.test(raw)?'台阶路口':/^(东6|东7|东6东7)(台阶|阶梯)$/.test(raw)?'东门叠水台阶':raw;
 let total=0,match=-1;
 [...$('kinds').children].forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===kindFilter)));
 [...$('places').children].forEach((button,i)=>{
  const {tab,words}=placeTerms[i];
  // 单独输入东二、东三、东四时沿用原先的主楼快捷入口。
  const matchMain=(i<annexStart||!/^东[234]$/.test(q))&&(i!==clinicStepsIndex||!/^校?医院$/.test(q));
  const ok=matchMain&&(kindFilter==='全部'||tab===kindFilter)&&(!q||words.some(n=>matchesPlace(n,q))||matchesPlace(normalizePlace(button.lastChild.textContent),q));
  button.hidden=!ok;if(ok){total++;match=i}
 });
 $('placeCount').textContent=q||kindFilter!=='全部'?total+' / '+sites.length:sites.length+' 处';
 $('placeNone').hidden=total!==0;
 // 楼群地形入口只在搜索结果确实落在北苑上层楼号时出现：既要求查询指向北苑，
 // 也要求有可见的北苑 4 至 8 号楼命中，避免「宿舍」这类泛词或北苑 1 至 3 号楼误开入口。
 const northQuery=/北苑|北区/.test(q);
 const northHit=[...$('places').children].some((button,i)=>!button.hidden&&isNorthUpper(i));
 $('northOverview').hidden=!northQuery||!northHit||document.body.classList.contains('walking');
 const hint=$('placeHint');hint.hidden=total!==1;$('places').classList.toggle('single',total===1);
 hint.textContent=total===1?siteHint(match):'';
 const launch=total===1&&!document.body.classList.contains('walking');
 $('tour').classList.toggle('querying',!!q);
 $('placeResults').classList.toggle('oneStart',launch);$('startFound').hidden=!launch;
 if(launch){
  $('startFound').textContent=match===1?'从湖岸出发':'从这里出发';
  $('startFound').onclick=()=>startFromBuilding(match)
 }
}
$('placeQuery').addEventListener('input',()=>{kindFilter='全部';filterPlaces();$('tour').scrollTop=0});
$('placeQuery').addEventListener('keydown',e=>{
 if(e.isComposing||e.keyCode===229)return;
 if(e.key==='Enter'){
  e.preventDefault();let target=$('places').querySelector('button:not([hidden])');
  if(target){$('placeQuery').blur();target.click()}
 }
 if(e.key==='Escape'&&e.currentTarget.value){
  e.preventDefault();e.stopPropagation();e.currentTarget.value='';kindFilter='全部';filterPlaces()
 }
});
filterPlaces();

$('tags').onclick=()=>{showNames=!showNames;$('labels').hidden=!showNames;$('tags').setAttribute('aria-pressed',String(showNames));dirty=true};
function clearUi(flag){closeBuilding();if(panel)toggle();document.body.classList.toggle('clean',flag);$('show').hidden=!flag;dirty=true}
$('clean').onclick=()=>clearUi(true);$('show').onclick=()=>clearUi(false);
document.querySelectorAll('[data-close]').forEach(a=>a.onclick=()=>toggle());

// 每次只发一个任务，后续输入会覆盖待办时刻。松手立即请求当前时刻的完整光照。
let previewLight=false,seekTimer=0;
function finishSeek(){
 clearTimeout(seekTimer);
 if(!previewLight)return;
 previewLight=false;seekingLight=true;dirty=true
}
function cancelSeek(){
 clearTimeout(seekTimer);previewLight=seekingLight=false;
 lightQueued=null
}
function seekTime(value){
 if(panel==='lightPicker')toggle();endReel();
 if(auto)playTime(false);
 minutes=value;seekingLight=true;previewLight=true;dirty=true;
 clearTimeout(seekTimer);seekTimer=setTimeout(finishSeek,85)
}
function playTime(flag){
 playLight=!!flag;cancelSeek();
 auto=flag;setIcon('play',auto?'pause':'play',auto?'暂停时间':'播放一天');dirty=true
}
$('play').onclick=()=>{if(panel==='lightPicker')toggle();endReel();playTime(!auto)};
$('hour').oninput=e=>seekTime(+e.target.value);
$('hour').onchange=finishSeek;
$('hour').addEventListener('pointerdown',()=>setupSunWorker());
$('timeIcon').onclick=()=>{if(panel==='lightPicker')toggle();endReel();minutes=lighting().n>.5?925:1215;playTime(false)};
$('motion').onclick=()=>{stopOrbitReel();ambient=!ambient;if(!ambient){playTime(false);if(tourHandle){tourPaused=true;refreshTour()}}setIcon('motion',ambient?'pause':'play',ambient?'暂停场景动画':'继续场景动画');dirty=true;toast(ambient?'场景动画已恢复':'场景已暂停')};
const weathers=['晴天','小雨','飘雪','多云'],skyIcons=['sun','rain','snow','cloud'];
function changeWeather(i){
 weather=i;$('weatherName').textContent=weathers[i];$('weatherGlyph').innerHTML=svg(i===0&&lighting().n>.51?'moon':skyIcons[i]);
 $('weather').setAttribute('aria-label','天气 · '+weathers[i]);[...$('weatherChoices').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));dirty=true
}
weathers.forEach((name,i)=>{let b=document.createElement('button');b.innerHTML=svg(skyIcons[i])+name;b.onclick=()=>{endReel();changeWeather(i);toggle()};$('weatherChoices').append(b)});
function seasonUI(){updateMoments();[...$('seasons').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(season===j)))}
;[...$('seasons').children].forEach((b,j)=>b.onclick=()=>{
 endReel();if(season===j)return;
 const phase=phaseMinutes().findIndex(m=>abs(m-minutes)<.5);
  season=j;if(phase>=0&&!auto)minutes=phaseMinutes()[phase];seasonUI();dirty=true;
 rebuild()
});
document.addEventListener('keydown',e=>{
 if(closet.open||e.isComposing||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.key==='Escape'){if(orbit.reel){stopOrbitReel();return}if(!$('buildingCard').hidden){closeBuilding();return}if(panel)toggle();else{stopTour();clearUi(false)}return}
 if(e.target.id==='placeQuery'||e.target.id==='sceneCode'||(e.target.type==='range'&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageDown','PageUp'].includes(e.key))||(e.target.tagName==='BUTTON'&&e.key===' '))return;
 if(tourHandle&&!room.open&&e.target.id!=='placeQuery'&&e.target.id!=='sceneCode'){
  const tk=e.key.toLowerCase();
  if(tk==='arrowright'||tk==='arrowleft'){e.preventDefault();chooseChapter(destination+(tk==='arrowright'?1:-1));return}
  if(e.key===' '||e.key==='Spacebar'){e.preventDefault();tourPaused=!tourPaused;refreshTour();return}
 }
 if(!room.open&&mapKeys(e))return;
 let k=e.key.toLowerCase(),dx=(k==='arrowright')-(k==='arrowleft'),dy=(k==='arrowdown')-(k==='arrowup');
 if(dx||dy){e.preventDefault();interact();const [u,v]=panDelta(dx*worldWidth*.1,dy*worldHeight*.1);cam.x+=u;cam.y+=v;redrawAt=performance.now()+90;return}
 let keyMap={'b':'about','m':'brand','l':'tags','h':$('show').hidden?'clean':'show','home':'home','r':'seasonTour','t':'tilt','+':'plus','=':'plus','-':'minus',' ':'play'};
 if(roam.active&&k==='r')return;
 if(keyMap[k]){e.preventDefault();$(keyMap[k]).click()}
});
let downloads=null;
if(window.claude?.use){
 $('snap').hidden=$('studioShot').hidden=true;
 window.claude.use('downloads').then(d=>{downloads=d;$('snap').hidden=$('studioShot').hidden=!d}).catch(()=>{})
}
async function saveCampusPng(canvas,filename){
  let data=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!data)throw Error('画布导出失败');
  if(downloads)await downloads.save({filename,data});
  else{const el=document.createElement('a');el.href=URL.createObjectURL(data);el.download=filename;el.click();setTimeout(()=>URL.revokeObjectURL(el.href),6000)}
}
$('snap').onclick=async()=>{
 try{
  if(seekingLight||orbit.ease||!activeLayer||activeLayer.season!==season||transit||dirty||(orbit.active?(!orbit.ready||orbit.land.season!==season):!cam.overall&&cameraPlan(cam.x,cam.y,cam.zoom)&&activeLayer.mini)){toast('画面正在加载，请稍后保存');return}
  let filename='SWUST-'+S0[season]+'-'+$('clock').textContent.replace(':','')+'.png';
  await saveCampusPng(view,filename);
  toast('已生成校园截图')
 }catch(e){toast('未保存截图')}
};
window.onresize=()=>{if(transit)moveCamera(transit.start+transit.duration+1);resize();dirty=true};
document.onvisibilitychange=()=>{lastPaint=performance.now();dirty=true};
function start(){
 if(!hasViewport()){requestAnimationFrame(start);return}
 refreshTour();changeWeather(0);seasonUI();resize();
 // 无视角码时默认进入立体地形的全校斜视；任何显式视角码（含旧平面码、近看码）仍按码恢复。
 if(location.hash)showLinkedScene(location.hash,true);else defaultReliefView();
 initLandscape();rebuild();
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){ambient=false;setIcon('motion','play','继续场景动画')}
 requestAnimationFrame(frame)
}
