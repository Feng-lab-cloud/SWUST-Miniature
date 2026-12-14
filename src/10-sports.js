// 与场地局部坐标重合的跑道、足球场和水道。
const pitches=[
 [866,576,-.78,86,42],[1914,1006,-.72,91,45],
 [1085,691,-.94,62,40]
];
function lap(w,h,lane,d){
 const r=h-lane,straight=2*(w-h),q=straight*.5,bend=PI*r,u=mod(d,2*straight+2*bend);
 if(u<straight)return [-q+u,-r];
 if(u<straight+bend){let a=(u-straight)/r-PI*.5;return [q+r*cos(a),r*sin(a)]}
 if(u<2*straight+bend)return [q-(u-straight-bend),r];
 let a=(u-2*straight-bend)/r+PI*.5;return [-q+r*cos(a),r*sin(a)]
}
function player(X,Y,f,t,id,away){
 if(blocked(X,Y-4)||blocked(X,Y-2)||blocked(X,Y-.75))return;
 let shirt=away?'#dc5142':'#f9f6e1',shorts=away?'#f5e8c9':'#315681',limb='#dba77b',phase=sin(t*9.1+id*1.9);
 oval(X+.93,Y+.32,1.57,.48,'#2f344b66');
 let s=phase*.67;
 for(let a of [-1,1]){
  let u=X+a*(.33+s);
  rect(u-.26,Y-1.54,.59,1.44,limb);
  rect(u-.34+f*.22,Y-.42,.76,.51,'#503847');
  rect(X-.3+a*(.91-s*.43),Y-3.1,.53,1.49,limb)
 }
 rect(X-.82,Y-1.99,1.66,.76,shorts);
 rect(X-.86,Y-3.56,1.77,1.79,shirt);
 rect(X-.69,Y-4.85,1.4,1.46,limb);
 rect(X-.79,Y-5.04,1.52,.76,'#40313a');
 if(id%3===0)rect(X-.68,Y-4.93,1.65,.58,shirt)
}
function drawGames(t,{h,n}){
 if(h<6.3||h>21.8||weather===1||weather===2||scale<1.03)return;
 for(let j=0;j<pitches.length;j++){
  const [x,y,r,w,d]=pitches[j];if(!visible(x,y,116,85))continue;
  let P=(u,v)=>[x+u*cos(r)-v*sin(r),y+.6*(u*sin(r)+v*cos(r))];
  if(j!==2)for(let i=0;i<11;i++){
   let a=(i+1)*27+j*55+t*(6.4+hash(i+21)*3.65),lane=2+1.32*(i%5);
   let [X,Y]=P(...lap(w,d,lane,a)),[ahead]=P(...lap(w,d,lane,a+1));
   if(!visible(X,Y,5))continue;
   player(X,Y,ahead>X?1:-1,t,i,i%3)
  }
  if(n>.56&&j!==1)continue;
  const f=j===2?.84:1;
  const tx=t*.65+j*2.86;
  let bx=29*sin(tx*.61)+7*sin(tx*1.83),by=12*cos(tx*.84);
  let all=[];
  for(let team of [-1,1]){
   for(let i=0;i<8;i++){
    let u=(i===0?team*51.5:team*(i<4?31:10)+bx*.43+4*sin(tx*.9+i*5));
    let v=i===0?by*.28:i<4?15*(i-2)+3.6*cos(tx+i*2):9*(i-5.5)+by*.43+4*sin(tx+i*2);
    if(i===5){u=bx+team*3.3;v=by+team*(1.34+.6*cos(tx))}
    let [X,Y]=P(u*f,v*f);all.push([X,Y,team<0?1:-1,t,i,team<0])
   }
  }
  all.sort((a,b)=>a[1]-b[1]);for(let a of all)player(...a);
  let [X,Y]=P(bx*f,by*f);
  if(!blocked(X,Y)){oval(X+.55,Y,.88,.36,'#212a385c');oval(X,Y-.55-abs(sin(t*2))*.83,.71,.7,'#fff6dc')}
 }
 if(season===1&&h>9&&h<19){
  for(let [x,y,r,w,d] of [[804,537,-.8,28,18],[1774,831,-.73,25,16]]){
   if(!visible(x,y,42))continue;
   for(let i=1;i<7;i++){
    let a=w-4,v=i*4-d+2,u=abs(mod(t*(4.1+hash(i)*2.3)+i*17,4*a)-2*a)-a;
    let X=x+u*cos(r)-v*sin(r),Y=y+.6*(u*sin(r)+v*cos(r));
    if(blocked(X,Y))continue;
    oval(X,Y,1.82,.66,'#defff5a6');oval(X,Y-.61,.67,.68,i%2?'#ff663d':'#355391');
    rect(X+.49*sin(t*11+i),Y-.4,.54,.91,'#ffe2bb')
   }
  }
 }
}
function drawBirds(t,L){
 if(weather===1||L.n>.44||scale<1.15||!visible(1260,899,380,155))return;
 for(let i=0;i<6;i++){
  let travel=mod(t*12+i*6,480),x=1040+travel,y=945-travel*.36+9*sin(t*.43+i*.32)+abs(i-2)*6;
  if(!visible(x,y,9)||travel<5||travel>469)continue;
  let p=sin(t*7+i*.43);
  if(!blocked(x-11,y+23))oval(x-11,y+23,2.06,.64,'#29403538');
  line([[x-2.6,y-.96*p],[x-.77,y-.41],[x,y],[x+1.59,y-1.04],[x+2.66,y-1.8*p]],.67,'#284c5e');
  rect(x-.94,y-.84,2.27,.71,'#fbfae7')
 }
}

