// 使用模型坐标生成近处行人的立体轮廓，步幅与人物在道路上的实际运动同向。
function nearPedestrian(m,x,y,z,person,angle,dir,t,hello,size=1){
 const rot=atan2(sin(angle)/AXIS_Y,cos(angle));
 const fx=cos(rot)*dir,fy=sin(rot)*dir;
 const skin='#ffc69b',hair=person.hair,shirt=person.color,pants=person.phase>.66?'#374b62':'#403b49';
 const step=sin(t*person.speed*2.7+person.start),rise=.072*abs(step),bike=person.bike;
 const point=(a,b,h)=>[x+(fx*a-fy*b)*size,y+(fy*a+fx*b)*AXIS_Y*size,z+h*AXIS_Z*size];
 function block(a,b,h,w,d,height,paint,stride=0){
  const ink=orbitRGB(paint);
  const pts=[];
  for(let k=0;k<8;k++)pts.push(point(a+(k&4?0:stride)+(k&1?w:-w)*.5,b+(k&2?d:-d)*.5,h+(k&4?height:0)));
  for(const [i,j,s,u,l,r,q] of bodyFaces){
   const normal=[l*fx-r*fy,l*fy+r*fx,q];
   for(const n of [i,j,s,i,s,u]){
    const p=pts[n];m.send(p,p[2],normal,ink,0,0,27,0)
   }
  }
 }
 let base=1.56+rise+(bike?.48:0);
 for(const sign of [-1,1]){
  const advance=sign*.58*step,lift=bike?.55+sign*.34*cos(t*person.speed*2.7+person.start):max(0,sign*.26*cos(t*person.speed*2.7+person.start));
  block(0,sign*.39,lift+.22,.58,.57,base-lift-.15,pants,advance);
  block(advance+.11,sign*.39,lift,.88,.62,.31,'#fff2d9');
  if(hello&&sign===1){
   block(.13,1.08,base+1.36,.54,.48,1.1,shirt);
   block(.22,1.09+.23*step,base+2.39,.51,.43,.67,skin)
  }else{
   const forward=bike?.89:-advance;
   block(.02,sign*.938,base+1.03,.56,.47,.79,shirt,forward*.52);
   block(.08+forward*.52,sign*.938,base+.23,.44,.424,.86,skin,forward*.48)
  }
 }
 block(0,0,base-.12,1.04,1.62,1.959,shirt);
 if(person.pack)block(-.61,0,base+.18,.71,1.33,1.44,person.phase>.38?'#425364':'#884a31');
 block(.048,0,base+1.883,1.59,1.62,1.465,skin);
 block(-.067,0,base+3.06,1.94,1.96,.781,hair);
 block(-.67,0,base+2.26,.58,1.78,.92,hair);
 for(const sign of [-1,1]){
  block(.06,.823*sign,base+2.73,.94,.22,.483,hair);
  block(.855,.423*sign,base+2.581,.078,.171,.247,'#422d33')
 }
 if(person.phase<.14){
  block(-.039,0,base+3.394,2.014,2.04,.64,'#d95842');
  block(.66,0,base+3.335,1.67,1.998,.18,'#ffedbf')
 }
 if(bike){
  for(const u of [-1.64,1.64]){
   block(u,0,0,1.71,.23,1.8,'#37434a');
   block(u,0,.28,1.14,.266,1.22,'#c1d0c6')
  }
  block(0,0,1.14,3.26,.21,.326,'#b35837');block(1.44,0,1.25,.21,.26,1.46,'#405361');
  block(1.38,0,2.6,.21,1.85,.18,'#343743')
 }
 if(weather===1){
  block(.5,.91,base+.51,.115,.115,4.21,'#514746');
  block(.06,0,base+4.34,3.81,4.06,.31,person.color);block(.06,0,base+4.63,3.17,3.19,.32,person.color)
 }
}
const bodyFaces=[
 [0,1,5,4,0,-1,0],[1,3,7,5,1,0,0],[3,2,6,7,0,1,0],
 [2,0,4,6,-1,0,0],[4,5,7,6,0,0,1],[0,2,3,1,0,0,-1]
];
