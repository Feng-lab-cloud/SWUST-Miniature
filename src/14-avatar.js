// 角色外观与逐像素动画，预览和地图共用一套造型。
const outfitOptions={
 hair:['短发','齐肩','马尾','卷发','丸子头'],
 hairDye:[['墨黑','#383144'],['茶棕','#86513c'],['栗红','#b45040'],['浅金','#e3aa53'],['靛青','#456596'],['银灰','#b2b5c4']],
 skin:[['米白','#ffe2bf'],['蜜桃','#ffc494'],['小麦','#da9964'],['古铜','#ae704c'],['深棕','#774736']],
 cut:['卫衣','校队夹克','条纹衫','背带裤'],
 shirt:[['橘红','#eb6036'],['金黄','#ffbc37'],['湖绿','#278b73'],['天蓝','#4896cd'],['樱粉','#ed89a6'],['紫罗兰','#8c71c5'],['米白','#fff2cb'],['藏青','#39445e']],
 lower:[['牛仔蓝','#3b6184'],['深灰','#384055'],['卡其','#ba8a58'],['军绿','#577455'],['白色','#ece6db']],
 addon:['双肩包','眼镜','鸭舌帽','耳机']
};
const initialLook={nick:'小西',hair:0,hairDye:0,skin:1,cut:1,shirt:0,lower:0,addon:1,lockPx:null};
let myLook={...initialLook},draftLook=null,avatarImages=new Map();
function nickText(value){
 return Array.from(String(value||'').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,8).join('')||initialLook.nick
}
function checkLook(value){
 let out={...initialLook};if(!value||typeof value!=='object')return out;
 out.nick=nickText(value.nick);
 if(value.lockPx===0||Number.isFinite(value.lockPx)&&value.lockPx>=5&&value.lockPx<=180)out.lockPx=value.lockPx;
 for(let k of Object.keys(outfitOptions)){
  let end=k==='addon'?16:outfitOptions[k].length,v=value[k];
  if(Number.isInteger(v)&&v>=0&&v<end)out[k]=v
 }
 return out
}
const lookColor=(o,k)=>outfitOptions[k][o[k]][1];
function avatarTile(o,dir=0,step=0,blink=false,running=false,wave=0){
 let key=Object.keys(outfitOptions).map(k=>o[k]).join('.')+'|'+[dir,step,+blink,+running,wave].join('.');
 if(avatarImages.has(key))return avatarImages.get(key);
 if(avatarImages.size>160)avatarImages.clear();
 // 脚底锚点 (16,34)。方向从正面顺时序切到右、背、左。
 let tile=makeCanvas(32,36),g=use(tile,true);
 const ink='#292638',h=lookColor(o,'hairDye'),f=lookColor(o,'skin'),a=lookColor(o,'shirt'),p=lookColor(o,'lower');
 const deep=(col,k=.33)=>color(col,'#221c36',k),lite=(col,k=.28)=>color(col,'#fffbe3',k);
 const hs=deep(h),hl=lite(h,.24),fs=deep(f,.21),fl=lite(f),as=deep(a,.28),al=lite(a),ps=deep(p,.25),pl=lite(p,.20),white='#fff6da';
 const back=dir===2,side=dir%2===1,pack=o.addon&1,glasses=o.addon&2,hat=o.addon&4,phones=o.addon&8;
 const foot=[0,1,2,1,0,-1,-2,-1][step],up=abs(foot)===2?1:0;
 const point=(x,y,w,d,col)=>{g.fillStyle=col;g.fillRect(x,y,w,d)};
 g.translate(4,2);
 if(dir===3){g.translate(24,0);g.scale(-1,1)}
 let jacket=o.cut===1,over=o.cut===3;
 function limb(sign){
  let gait=foot*sign,extend=running?2:1;
  let x=side?10+gait*extend:(sign<0?7:12),y=side?max(0,-gait-(running?0:1)):max(0,-gait);
  if(side&&!foot)x+=sign;
  point(x,24,5,7-y,ink);point(x+1,24,3,6-y,sign===1?p:ps);
  point(x+1,25,1,3-y/2,pl);point(x,29-y,5+(side?1:0),3,ink);point(x+1,29-y,side?4:3,2,white);
  point(x+1,29-y,side?2:1,1,as);point(x+(side?2:1),31-y,3,1,'#423748')
 }
 limb(-1);limb(1);g.save();g.translate(running&&side?1:0,-up);
 const px=point;
 if((o.hair===2||o.hair===1)&&!back){
  if(o.hair===1){px(4,10,16,9,hs);px(5,11,14,9,h)}
  else{const x=side?0:3;px(x+1,9,5,10+up,hs);px(x,14+up,5,5,h);px(x,18+up,3,3,hs);px(x+1,11,2,6,hl);px(x+2,9,5,2,a)}
 }
 if(pack&&side){
  px(3,18,7,8,ink);px(4,16,5,10,ink);px(4,18,5,7,'#37796e');px(4,21,4,4,'#1b554c');px(4,21,3,1,'#f8b95d');px(5,17,3,2,'#5cae84')
 }
 let u=side?8:6,w=side?9:12;
 px(u,17,w,10,ink);px(u+1,17,w-2,9,as);px(u+1,18,w-3,7,a);px(u+1,18,2,5,al);
 px(10,15,4,4,fs);px(11,16,3,3,f);
 if(!back){
  if(o.cut===0){
   px(8,17,3,2,as);px(13,17,3,2,as);px(10,20,1,2,white);px(14,20,1,3,white);
   px(9,23,6,2,as);px(10,23,4,1,al)
  }
  if(jacket){px(side?15:11,18,1,8,white);px(9,18,2,1,as);px(13,20,2,2,white);px(u+1,25,w-2,1,white)}
  if(o.cut===2){for(let j of [20,23])px(u+1,j,w-2,2,white)}
 }
 if(over){
  px(u+2,18,2,6,pl);px(u+w-4,18,2,6,pl);px(u+1,21,w-2,6,p);
  px(u+2,21,1,1,'#f7bd41');px(u+w-3,21,1,1,'#f7bd41');px(10,23,4,2,ps)
 }
 if(pack&&!back){px(u+1,18,1,6,'#224d47');px(u+1,21,2,1,'#e7be66');if(!side){px(16,18,1,6,'#244e49');px(15,21,2,1,'#e7be66')}}
 function arm(sign){
  let x=sign<0?4:16,y=19;
  if(side){x=10-sign*foot;y=19+abs(foot)*.5}
  else y+=sign*foot*.5;
  if(sign===1&&wave&&!back&&!side){
   let v=wave===2?2:0;
   px(16,18,5,5,ink);px(19,15,4,6,ink);px(17,19,3,3,white);px(20,16,2,4,jacket?white:a);px(19+v,13,4,4,ink);px(20+v,13,2,3,f);px(21+v,12,1,2,f);return
  }
  if(side&&sign<0)return;
  y=round(y);
  px(x,y,4,7,ink);px(x+1,y,2,4,jacket?white:as);px(x+1,y+1,2,2,jacket?'#fff4da':a);
  px(x+1,y+4,2,2,f);px(x+1,y+3,2,1,jacket?a:al)
 }
 arm(-1);arm(1);
 if(back&&pack){
  px(7,18,10,8,ink);px(8,17,8,10,ink);px(8,18,8,8,'#30665e');px(9,18,6,5,'#4e9c78');
  px(9,22,6,3,'#183f42');px(9,23,6,2,'#367869');px(10,22,4,1,'#f4bd58');px(11,19,2,2,white)
 }
 // 头发底色、耳朵和脸；保留清晰轮廓，避免缩小时五官混在一起。
 px(6,5,12,12,ink);px(5,6,14,9,ink);px(7,16,10,2,ink);
 px(6,6,12,10,h);px(8,16,8,1,hs);
 if(!back){
  let x=side?9:6;
  px(x,9,side?10:12,6,f);px(x+1,15,side?8:10,2,fs);px(x+1,14,side?8:10,2,f);
  if(!side){px(4,11,2,3,fs);px(18,11,2,3,fs)}
  else{px(9,12,2,2,fs);px(18,12,2,2,fl);px(19,14,1,1,fs)}
  for(let ex of side?[15]:[8,14]){
   px(ex,11+(blink?1:0),2,blink?1:3,ink);
   if(!blink)px(ex,11,1,1,'#fffbef');
   px(ex-1,14,2,1,color(f,'#e45451',.44))
  }
  if(glasses){let col='#282f44';for(let ex of side?[15]:[8,14]){
    px(ex-1,10,4,1,col);px(ex-1,14,4,1,col);px(ex-2,11,1,3,col);px(ex+3,11,1,3,col)
   }px(10,11,side?4:4,1,col)}
  px(side?17:11,15,2,1,'#94514a')
 }
 if(o.hair===3){
  for(let [x,y] of [[4,7],[5,4],[8,3],[11,4],[14,3],[16,5],[17,7]]){
   px(x,y,4,4,hs);px(x+1,y-1,2,1,hs);px(x+1,y,3,3,h);px(x+1,y,1,1,hl)
  }
  px(5,9,2,3,h);px(8,8,2,2,h);px(11,8,3,2,h)
 }else{
  px(5,5,14,4,hs);px(7,4,10,5,hs);px(8,3,7,3,hs);
  px(6,6,12,2,h);px(7,5,10,3,h);px(9,4,6,2,h);
  px(7,6,3,1,hl);px(9,5,4,1,hl);
  if(o.hair===0){px(5,6,4,5,h);px(9,7,3,2,h);px(13,6,2,4,h);px(10,2,3,2,h);px(14,3,2,2,h)}
  else{px(5,8,3,3,h);px(8,8,9,1,h);if(!side)px(16,8,3,3,h);px(10,9,2,1,h);px(7,6,1,3,hl)}
  if(o.hair===4){
   px(8,0,7,5,hs);px(7,1,9,3,hs);px(9,0,5,4,h);px(9,1,3,1,hl);px(8,3,7,1,a)
  }
 }
 if(side){px(5,9,4,6,h);px(6,14,4,2,hs);px(9,10,2,3,h);px(9,13,2,2,f)}
 if(o.hair===1){px(4,8,3,11,hs);px(5,9,1,8,hl);if(!side){px(17,8,3,11,hs);px(17,9,2,9,h)}if(back)px(6,13,12,6,h)}
 if(back&&o.hair===2){
  px(9,10,6,2,a);px(9,12,6,8,hs);px(10,12,4,9,h);px(11,13,1,6,hl);px(12+up,20,3,2,h)
 }
 if(hat){
  px(5,4,14,5,ink);px(7,2,10,4,ink);px(8,3,8,4,a);px(6,5,12,4,a);px(7,5,3,2,al);
  px(side?11:5,8,side?12:14,2,as);px(side?13:6,8,side?10:12,1,al);
  if(!back){px(side?15:11,5,3,2,white);px(side?16:12,4,1,4,white)}else px(10,7,4,2,ink)
 }
 if(phones){
  px(5,5,1,7,ink);px(6,4,2,2,ink);px(8,3,8,1,ink);px(16,4,2,2,ink);
  for(let x of side?[7]:[3,17]){px(x,10,4,6,ink);px(x+1,11,2,4,white);px(x+1,12,2,2,'#6999b2')}
 }
 g.restore();avatarImages.set(key,tile);return tile
}
