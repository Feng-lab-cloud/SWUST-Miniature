// 可选的本地合成环境声。只响应用户手势，切到后台立即暂停。
let audioEngine=null,soundOn=false;
function createSound(){
 const ac=new AudioContext(),master=ac.createGain(),air=ac.createGain(),rainBand=ac.createGain(),windFilter=ac.createBiquadFilter(),rainFilter=ac.createBiquadFilter();
 master.gain.value=0;air.gain.value=0;rainBand.gain.value=0;
 master.connect(ac.destination);air.connect(master);rainBand.connect(master);
 windFilter.type='lowpass';windFilter.frequency.value=880;windFilter.Q.value=.37;windFilter.connect(air);
 rainFilter.type='bandpass';rainFilter.frequency.value=2900;rainFilter.Q.value=.38;rainFilter.connect(rainBand);
 const buffer=ac.createBuffer(2,ac.sampleRate*4,ac.sampleRate);
 for(let ch=0;ch<2;ch++){let pcm=buffer.getChannelData(ch);for(let i=0;i<pcm.length;i++)pcm[i]=Math.random()*2-1}
 let src=ac.createBufferSource();src.buffer=buffer;src.loop=true;src.connect(windFilter);src.connect(rainFilter);src.start();
 function note(start,duration,f1,f2,volume,side){
  let osc=ac.createOscillator(),g=ac.createGain(),pan=ac.createStereoPanner();
  osc.type='sine';osc.frequency.setValueAtTime(f1,start);osc.frequency.exponentialRampToValueAtTime(f2,start+duration*.75);
  g.gain.setValueAtTime(.00001,start);g.gain.exponentialRampToValueAtTime(volume,start+duration*.18);g.gain.exponentialRampToValueAtTime(.00001,start+duration);
  pan.pan.value=side;osc.connect(g);g.connect(pan);pan.connect(master);osc.start(start);osc.stop(start+duration+.02)
 }
 let next=0;
 function refresh(){
  if(!soundOn||ac.state!=='running')return;
  let t=ac.currentTime,night=lighting().n>.7;
  air.gain.setTargetAtTime(weather===1?.115:weather===3?.08:.055,t,.41);
  windFilter.frequency.setTargetAtTime(675+172*sin(t*.27)+121*sin(t*.37),t,.75);
  rainBand.gain.setTargetAtTime(weather===1?.064:0,t,.39);
  if(t<next)return;
  let side=Math.random()*1.55-.775;
  if(weather===1){
   let f=660+Math.random()*980;note(t+.02,.092,f,f*.65,.0065,side);next=t+.28+Math.random()*.54
  }else if(night){
   if(season!==3)for(let i=0;i<5;i++)note(t+i*.105,.053,3870,4020,.007,side);
   next=t+2+Math.random()*3.9
  }else{
   let base=1570+Math.random()*1010;
   note(t,.21,base,base*1.51,.017,side);note(t+.17,.16,base*1.56,base*1.09,.013,side);
   if(Math.random()<.56)note(t+.42,.24,base*.9,base*1.36,.013,side);
   next=t+3.9+Math.random()*4.75
  }
 }
 const timer=setInterval(refresh,270);
 return {ac,master,refresh,timer}
}
$('sound').onclick=async()=>{
 try{
  audioEngine??=createSound();
  let {ac,master}=audioEngine;
  if(!soundOn){await ac.resume();soundOn=true;master.gain.setTargetAtTime(.73,ac.currentTime,.13);audioEngine.refresh()}
  else{soundOn=false;master.gain.setTargetAtTime(0,ac.currentTime,.046);setTimeout(()=>{if(!soundOn)ac.suspend()},250)}
  setIcon('sound',soundOn?'audio':'silent',soundOn?'关闭环境音':'打开环境音');
  $('sound').setAttribute('aria-pressed',String(soundOn));toast(soundOn?'环境音已打开':'环境音已关闭')
 }catch(e){soundOn=false;toast('此浏览器无法播放环境音')}
};
document.addEventListener('visibilitychange',()=>{if(soundOn){if(document.hidden)audioEngine.ac.suspend();else audioEngine.ac.resume()}});

