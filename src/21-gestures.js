// 天气小细节随人物移动。用地面坐标记录脚印，平移镜头时保留落脚位置。
function rememberFeet(dx,dy,d){
 if(weather!==1&&weather!==2)return;
 if(roam.steps<roam.footAt)return;
 roam.footAt=roam.steps+(roam.fast?2.7:2.1);
 const a=atan2(dy,dx),s=roam.rightFoot?.51:-.51;
 roam.rightFoot=!roam.rightFoot;
 const x=roam.x-dy*s/d,ground=roam.y+dx*s/d;
 roam.prints.push({x,ground,y:floorY(x,ground),a,t:roam.ticks,w:weather});
 if(roam.prints.length>28)roam.prints.shift()
}
function drawPrints(){
 if(!roam.active||cam.overall||scale<1.65||!roam.prints.length)return;
 for(let p of roam.prints){
  if(p.w!==weather||!visible(p.x,p.y,2))continue;
  let f=(roam.ticks-p.t)/(p.w===1?.65:2.8);
  if(f>=1)continue;
  c.save();c.globalAlpha=.82*(1-f);
  if(p.w===1){
   const r=1.1+2.6*f;
   c.beginPath();c.ellipse(p.x,p.y,r,r*.46,0,0,TAU);c.strokeStyle='#d4faff';c.lineWidth=.33;c.stroke()
  }else{
   oval(p.x+.12,p.y+.12,.85,.42,'#fffefb',p.a);
   oval(p.x,p.y,.77,.36,'#456182',p.a)
  }
  c.restore()
 }
}
// 伞面从主角衣服取色，伞沿留在眼睛上方。
let canopies=new Map();
function umbrellaTile(){
 const tone=lookColor(myLook,'shirt');
 if(canopies.has(tone))return canopies.get(tone);
 let tile=makeCanvas(44,40),g=use(tile);
 function px(x,y,w,h,s){g.fillStyle=s;g.fillRect(x,y,w,h)}
 const line='#302c40',rim=color(tone,'#282139',.48),light=color(tone,'#fff9da',.48),white='#fff4d0';
 px(31,15,2,21,line);px(30,15,1,21,'#f9cc83');px(29,35,4,2,line);px(27,33,3,3,line);
 px(21,0,2,5,line);
 const widths=[4,8,11,14,16,17,18,19,20,20,21,21];
 for(let [i,w] of widths.entries())px(22-w,3+i,2*w,3,line);
 for(let i=0;i<widths.length;i++){
  let w=widths[i];
  px(23-w,4+i,2*w-2,1,i>7?rim:tone);
  let t=2+floor(i*.53);
  px(22-t,4+i,t*2,1,i>8?tone:light);
  let shade=round((w-t)*.52);
  px(22-t-shade,4+i,shade,1,i>8?light:white);
  px(22+t,4+i,shade,1,i>8?light:white)
 }
 for(let [x,w] of [[2,7],[9,5],[14,16],[30,5],[35,7]]){
  px(x,16,w,2,line);px(x+1,16,w-2,1,x===9||x===30?light:rim)
 }
 px(12,7,3,1,white);px(10,8,2,1,white);px(19,4,4,1,'#fffeeb');
 canopies.set(tone,tile);return tile
}
function answerHello(x,y,index,a){
 const t=1.65-roam.wave-.14-index*.09-a.phase*.1;
 if(t<0)return;
 const k=1.19,side=x>roam.x?-1:1;
 c.save();c.translate(x,y);
 if(weather!==1){
  const v=sin(t*19)*.54+1.32;
  rect(side*.92-.37,-3.7,.75,1.34,a.color);
  rect(side*v-.36,-4.34,.78,1.4,'#f9b68d')
 }
 c.translate(0,(weather===1?-9.35:-7)-t*1.9);
 c.globalAlpha=clamp(roam.wave*4);
 c.scale(k,k);
 for(let [row,w] of [[-5,2],[-4,3],[-3,3],[-2,2],[-1,1]]){
  let col=row<-2?'#ff7166':'#ef5655';
  if(row===-5){
   rect(-1.1,-2,.74,.39,col);rect(.36,-2,.74,.39,col);
  }else rect(-w*.47,row*.4,w*.94,.42,col)
 }
 rect(-.88,-1.58,.47,.36,'#fff8eb');
 c.restore()
}
