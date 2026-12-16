// 医院临体育场一侧为高门框，面向长阶和东苑的一侧为纵向蓝玻璃开间。
function orbitHillQuarter(m){
 const {mark,tile,circle,rail,gable}=m;
 const p=project(1008,553,-.754),q=(u,v)=>p(-v,u);
 const wall='#e6e5e0',rim='#fcf9ec',ash='#c2c3c6',dark='#465366',glass='#47789f',steel='#a6adb0',red='#ba2822';
 mark(29,259,undefined,clinicHigh);
 tile(p,1.68,0,39.64,31,-.83,9.16,wall,'#bebbb1',1,3);
 tile(p,1.68,0,39.64,27.8,9.08,11.61,'#8a8782','#bcb3a4',1,1);
 tile(p,1.68,0,40.24,31.4,11.52,12.36,wall,'#c7c5bb',0,1,5);
 tile(p,10,-4,7,5,12.26,13.61,ash,rim);
 for(const side of [-1,1]){
  for(let i=-17;i<21;i+=4.2){
   tile(p,i,side*15,.38,.66,9.06,11.55,wall,rim,0,1,0,true)
  }
  tile(p,2,side*15.4,39.4,.23,12.32,12.76,ash,rim,0,1,0,true);
  for(let j=0;j<4;j++)tile(p,11.7+j*2.55,side*15.64,2.46,.62,.59,11.73,glass,ash,2,3,0,true)
 }
 // 门厅凹进正面，门框之上是通透的顶层走廊。
 tile(q,0,18.29,31,.4,.25,10.14,glass,glass,2,3);
 tile(q,-11.36,19.8,8.28,3.43,-.7,8.85,glass,ash,2,3);
 for(let i=-15.33;i< -7;i+=1.39)tile(q,i,21.65,.22,.39,.05,9.26,wall,rim,0,1,0,true);
 for(const [u,w] of [[-7.7,1.4],[9.6,11.8]])tile(q,u,20.24,w,2.63,-.65,12.34,wall,rim);
 tile(q,-1.7,20,11.37,3.16,10.53,12.34,wall,rim);
 tile(q,-1.7,20.1,11.93,4.17,3.47,4.11,wall,rim);
 for(let i of [-6.6,-4.7,3.1])circle(...q(i,19.67),.27,.02,10.61,steel,rim,0,1,8);
 for(const [w,height] of [[1.48,.47],[.45,1.49]])tile(q,8.05,21.68,w,.16,10.68-height/2,10.68+height/2,red,red,0,1,0,true);
 stoneText(m,(u,v)=>q(u+8.05,v),21.64,1.53,1.52,9.65,4);
 // 道路和平台之间有一条独立的直阶。固定标高只对打开地势的模型生效。
 const s=clinicStair;
 eachTread(clinicRuns,0,clinicLength,(a,b,h,step)=>{
  mark(clinicStepsIndex,933,undefined,h);
  tile(s,(a+b)/2,0,b-a,7.48,-1.58,.056,'#938274',step?'#d7c9b5':'#ece1cb');
  if(step)rail(s(b-.043,-3.73),s(b-.043,3.73),.069,.056,.071,'#f2e4c9');
  for(const v of [-3.92,3.92]){
   tile(s,(a+b)*.5,v,b-a,.52,-1.84,.26,'#9f9b90','#dfdccd',0,1,0,true)
  }
 });
 // 扶手随地形抬升，在水平模式下也能贴住踏步。
 mark(clinicStepsIndex);
 for(const k of [-1,1]){
  const v=k*3.84;
  const pt=(u,t,h)=>[...s(u,v+t),h];
  for(const [i,[a,b]] of clinicRuns.entries()){
   const next=clinicRuns[i+1]?.[0]??clinicLength;
   const spans=[[a,b],[b,next]];
   if(!i)spans.unshift([0,a]);
   for(const [l,r] of spans){
    gable([pt(l,-.07,.98),pt(r,-.07,.98),pt(r,.07,.98),pt(l,.07,.98)],rim);
    for(const t of [-.07,.07])gable([pt(l,t,.86),pt(r,t,.86),pt(r,t,.98),pt(l,t,.98)],'#535f60');
    for(let j=0;j<(r-l>3?2:1);j++)circle(...s(lerp(l,r,j*.5),v),.078,.19,.92,'#4b5757',steel,0,1,6)
   }
   if(i%3===0){
    circle(...s(b,v),.18,.23,1.21,'#616865',dark,0,1,7);
    circle(...s(b,v),.23,1.17,1.51,'#ffeaca',rim,9,1,7)
   }
  }
 }
}
