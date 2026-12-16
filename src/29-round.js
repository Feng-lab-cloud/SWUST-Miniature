// 手动触发一次完整环看。轴心位于建筑体积中部，校图的纵深单位需要还原为平面距离。
// 水边、院落和场地的范围不能只取决于零散的看台、岛上的亭子或地面小标志。
const openSpaces=new Map([
 [4,[1165,642,4.5,61,12]],[practiceIndex,[1085,691,1,59,12]],[clinicStepsIndex,[1025,590,1,38,29]],
 [1,[1241,920,5,38,10]],[5,[866,576,1,117,7]],[8,[1404,772,9,138,24]],
 [9,[805,538,0,34,4]],[15,[1186,866.5,-3,37,7]],[16,[470,714,8,122,20]],
 [17,[1231,321,0,94,6]],[19,[1493,1015,0,107,9]],[25,[1906,1004,4,130,14]],
 [42,[1774,829,0,39,5]],[44,[785,511,0,41,4]]
]);
function reelTarget(i){
 if(openSpaces.has(i))return openSpaces.get(i);
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,floor=Infinity,roof=-Infinity;
 const parts=orbit.scene.picks.filter(p=>p.id===i);
 if(!parts.length)return [sites[i][4],sites[i][5],0,55,10];
 for(const {base,lo,h} of parts){
  floor=min(floor,lo);roof=max(roof,h);
  for(const [x,y] of base){x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y)}
 }
 const cx=(x0+x1)*.5,cy=(y0+y1)*.5;
 let r=18;
 for(const {base} of parts)for(const [x,y] of base)r=max(r,hypot(x-cx,(y-cy)/AXIS_Y));
 return [cx,cy,(floor+roof)*.5,r,roof-floor]
}
function reelFrame([x,y,z,r,h],pitch,yaw){
 const t=pitch*PI/180,a=yaw*PI/180;
 const offset=z*cos(t)/(sin(t)*AXIS_Z);
 const high=r*sin(t)+h*.5*cos(t)/AXIS_Z;
 // 用全周最大半径估算恒定倍率，长条形楼体转向时不反复缩放。
 const zoom=min(4.1,view.width*.35/r/baseScale,view.height*(view.clientHeight<500?.27:.32)/high/baseScale);
 return [x-sin(a)*offset,y-cos(a)*offset*AXIS_Y,zoom]
}
function stopOrbitReel(release=false){
 const q=orbit.reel;
 if(release)orbit.pivot=null;
 if(!q)return;
 // 取景完成后用右键或罗盘接手，继续围绕建筑转动。平移或缩放即恢复自由相机。
 if(!release&&q.target&&q.elapsed>=q.duration)orbit.pivot={i:q.i,target:q.target};
 orbit.reel=null;dirty=true;redrawAt=0;
 syncOrbit(orbit.ready&&orbit.land?.season===season)
}
function beginOrbitReel(i=-1){
 if(freeCam.mode)closeFree();
 if(room.open||closet.open||pointers.size||orbit.drag||firstPaint)return;
 if(orbit.reel){stopOrbitReel();return}
 prepareTurn();orbit.ease=null;
 clearTimeout(toastTimer);$('toast').hidden=true;
 if(i<0&&orbit.pivot)i=orbit.pivot.i;
 orbit.pivot=null;
 if(roam.active)i=-1;
 // 自由环看保留原有中心、俯角与跟随状态。选楼时先平滑靠近再开始转向。
 const duration=i<0||matchMedia('(prefers-reduced-motion: reduce)').matches?0:.68;
 orbit.reel={i,start:orbit.yaw,pitch:orbit.pitch,origin:[cam.x,cam.y,cam.zoom],elapsed:0,duration};
 if(i>=0){cam.overall=false;insetFocus=i}
 configureOrbit(orbit.yaw,orbit.pitch);
 view.focus({preventScroll:true})
}
function stepOrbitReel(dt){
 const q=orbit.reel;
 if(!q||!orbit.ready||orbit.land?.season!==season)return;
 // 切到后台的时间不计入已播放时长。首尾各一秒缓动，中段匀速。
 q.elapsed+=min(dt,.1);
 const t=clamp(q.elapsed-q.duration,0,24);
 const distance=t<1?t*t*.5:t>23?23-(24-t)**2*.5:t-.5;
 const yaw=t===24?q.start:q.start+360*distance/23;
 if(q.i>=0){
  q.target??=reelTarget(q.i);
  const [x,y,zoom]=reelFrame(q.target,q.pitch,yaw),k=q.duration?min(1,q.elapsed/q.duration):1;
  const f=k*k*(3-2*k);
  cam.x=lerp(q.origin[0],x,f);cam.y=lerp(q.origin[1],y,f);
  cam.zoom=lerp(q.origin[2],zoom,f)
 }
 configureOrbit(yaw,q.pitch);
 if(t===24)stopOrbitReel()
}
