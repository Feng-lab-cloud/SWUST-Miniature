// 只对画面上下两端做渐变的缩采样，保持中间一带清晰。
let useTilt=true,optics=null,opticFade=null;
function lens(){
 if(!useTilt||orbit.active&&orbit.pitch>=89.999||cam.overall||!orbit.active&&activeLayer?.mini||worldWidth>1050||scale<1.04)return;
 const w=view.width,h=view.height,band=round(h*.283),power=clamp((scale-1.04)/.9);
 const down=clamp(w/345,2.45,5.3);
 const bw=round(w/down),bh=round(band/down);
 if(bw<1||bh<1)return;
 if(!optics||optics.canvas.width!==bw||optics.canvas.height!==2*bh){
  optics=use(makeCanvas(bw,bh*2),false);
  optics.imageSmoothingEnabled=true;optics.imageSmoothingQuality='low';
  opticFade=optics.createLinearGradient(0,0,0,2*bh);
  for(let [f,k] of [[0,.955],[.12,.73],[.27,.32],[.485,0],[.60,0],[.84,.36],[1,.91]])
   opticFade.addColorStop(f,'rgba(0,0,0,'+k+')')
 }
 optics.globalCompositeOperation='source-over';
 optics.drawImage(view,0,0,w,band,0,0,bw,bh);
 optics.drawImage(view,0,h-band,w,band,0,bh,bw,bh);
 optics.globalCompositeOperation='destination-in';
 optics.fillStyle=opticFade;optics.fillRect(0,0,bw,bh*2);
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='low';
 c.globalAlpha=power;
 c.drawImage(optics.canvas,0,0,bw,bh,0,0,w,band);
 c.drawImage(optics.canvas,0,bh,bw,bh,0,h-band,w,band);c.restore()
}
$('tilt').onclick=()=>{
 useTilt=!useTilt;$('tilt').setAttribute('aria-pressed',String(useTilt));dirty=true;
 toast('移轴景深已'+(useTilt?'开启':'关闭'))
};
