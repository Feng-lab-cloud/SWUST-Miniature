
// 各季节有不同的日出、日落时间。同一个按钮始终选中相近的日照阶段。
const timesOfDay=[
 ['晨光','#9bcbdc','#fff4c0','#f9bc89','#567575'],
 ['正午','#65b7dc','#d5f3f4','#fff8ba','#528279'],
 ['午后','#80c4d5','#fae6bf','#ffd661','#457266'],
 ['落日','#bba1b7','#ffcb76','#ff8252','#6a5264'],
 ['暮蓝','#334877','#87729d','#f3a099','#263554'],
 ['夜色','#102541','#254765','#4c6690','#102639']
];
function phaseMinutes(s=season){
 let {rise,set}=sunState(720,s,0);
 return [rise+.69,(rise+set)/2,set-2.84,set-.68,set+.58,set+2.28].map(t=>round(t*60))
}
const stamp=t=>[floor(t/60),floor(t)%60].map(k=>String(k).padStart(2,'0')).join(':');
function postcard(ctx,j){
 const [label,sky,haze,air,ink]=timesOfDay[j],night=j>=4;
 let grad=ctx.createLinearGradient(0,0,0,33);
 grad.addColorStop(0,sky);grad.addColorStop(.66,haze);grad.addColorStop(1,air);
 rect(0,0,86,46,grad,ctx);
 let x=[19,39,56,65,57,64][j],y=[22,9,16,26,28,12][j],sun=j<4?'#fff9cb':'#fef4d9';
 if(j!==4){
  halo(x,y,j<4?14:8,sun,ctx,1);
  oval(x,y,j===5?3.74:5.22,j===5?3.74:5.22,sun,0,ctx)
 }
 if(night){
  for(let i=0;i<(j===4?6:19);i++)rect(floor(82*hash(i+48))+1,2+floor(18*hash(i+129)),1.08,1.08,'#ffefbdc2',ctx)
 }else{
  for(let i of [0,1])line([[41+i*6,12+i*2],[43+i*6,13+i*2],[45+i*6,11+i*2]],.8,ink,ctx)
 }
 polygon([[-4,32],[3,25],[13,27],[27,19],[40,26],[53,24],[66,29],[87,24],[87,40],[0,40]],ink+'5a',null,0,ctx);
 const water=ctx.createLinearGradient(0,33,0,46);
 water.addColorStop(0,ink);water.addColorStop(1,sky);rect(0,33,86,13,water,ctx);
 for(let i=0;i<12;i++){
  let w=2+hash(i+25)*10;
  rect(x-w/2-3+hash(i+11)*7,34+hash(i+47)*12,w,.91,j===4?'#ffa6839c':'#fffdb09c',ctx)
 }
 for(let i of [1,7,12,51,74,81]){
  rect(i-1,28,1.6,6,ink,ctx);oval(i,26+(i===51?4:0),4.4,4.8,ink,0,ctx)
 }
 rect(21,24,25,10,ink,ctx);rect(18,29,31,5,ink,ctx);
 for(let u=24;u<=44;u+=5)rect(u,20,1.6,6,ink,ctx);
 oval(33,20,14.55,3.6,ink,-.06,ctx);
 line([[19,20],[24,21],[37,21.5],[48,19]],1.05,j>2?'#ffbd73':'#fff1c5',ctx);
 rect(0,33,86,1.5,ink,ctx);
 for(let u=22;u<=45;u+=3.6)rect(u,28,2.25,1.95,j>=4?'#ffd889':sky+'be',ctx);
 if(night)for(let i=0;i<4;i++){
  rect(20+i*7,36,4,1,'#ffd88c8b',ctx);rect(22+i*7,39,2.4,1,'#ffc2756d',ctx)
 }
}
function updateMoments(){
 if(!$('momentList').children.length)return;
 let v=phaseMinutes(),L=lighting();
 let skyProgress=((L.rise/24)*100).toFixed(2),warm=((L.set/24)*100).toFixed(2);
 $('hour').style.setProperty('--dawn',skyProgress+'%');
 $('hour').style.setProperty('--dusk',warm+'%');
 $('seasonCaption').textContent=S0[season]+'日 · '+stamp(round(L.rise*60))+' 日出 / '+stamp(round(L.set*60))+' 日落';
 [...$('momentList').children].forEach((button,j)=>{
  button.querySelector('small').textContent=stamp(v[j]);
  button.setAttribute('aria-pressed',String(abs(minutes-v[j])<1))
 })
}
for(let [j,[name]] of timesOfDay.entries()){
 const button=document.createElement('button');
 button.type='button';button.dataset.moment=String(j);
 const tile=makeCanvas(172,92);tile.setAttribute('aria-hidden','true');let g=use(tile);
 g.scale(2,2);postcard(g,j);
 button.innerHTML='<b>'+name+'</b><small></small>';button.prepend(tile);
 button.onclick=()=>{endReel();playTime(false);minutes=phaseMinutes()[j];toggle();dirty=true;toast(name+' · '+stamp(minutes),1120)};
 $('momentList').append(button)
}
$('clockBtn').onclick=()=>toggle('lightPicker');

let frameLight=null;
function pedestrianShadow(x,y,h,L,riding=false,source=incidentAt(x,y),bulb=lampAt(x,y,L)){
 const f=h/5.49;
 oval(x,y+.08*f,1.28*f,.46*f,'#16233864',.02);
 if(bulb&&bulb.power>.05){
  let a=c.globalAlpha;
  c.globalAlpha=a*bulb.power*.62;
  const dx=-h*bulb.u*1.28,dy=-h*bulb.v*1.28;
  line([[x,y],[x+dx*.72,y+dy*.72]],f*(riding?1.95:1.34),'#0e1633');
  oval(x+dx*.8,y+dy*.8,f*(.8+.38*hypot(bulb.u,bulb.v)),f*.69,'#131937',atan2(dy,dx));
  c.globalAlpha=a
 }
 if(L.sun*source<.06)return;
 let a=c.globalAlpha;
 c.globalAlpha=a*L.sun*source*.39;
 let dx=L.dx*h*.9,dy=L.dy*h*.9;
 line([[x,y],[x+dx*.68,y+dy*.68]],f*(riding?1.95:1.26),'#172748');
 oval(x+dx*.85,y+dy*.85,(.91+.35*hypot(L.dx,L.dy))*f,.66*f,'#172748',atan2(dy,dx));
 c.globalAlpha=a
}

