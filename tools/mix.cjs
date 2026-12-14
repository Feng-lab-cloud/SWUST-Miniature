const fs=require('fs'),{spawnSync}=require('child_process')
let lengths=JSON.parse(fs.readFileSync('work/segments.json','utf8'))
let args=['-y','-hide_banner','-loglevel','error','-filter_complex_threads','3'],sum=0,v=''
for(let i=0;i<lengths.length;i++){
 let n=lengths[i]
 args.push('-ss',(sum/30).toFixed(7),'-t',(n/30).toFixed(7),'-threads','1','-i','work/frames.mp4')
 v+='['+i+':v]fps=30,format=yuv444p,settb=AVTB,setpts=PTS-STARTPTS[n'+i+'];'
 if(i>0){
  let from=i===1?'n0':'x'+(i-1)
  v+='['+from+'][n'+i+']xfade=transition=fade:duration=0.4:offset='+((sum-12*i)/30).toFixed(3)+'[x'+i+'];'
 }
 sum+=n
}
v+='[x7]fps=30,format=yuv420p[v]'
args.push('-i','work/score.wav','-filter_complex',v,'-map','[v]','-map','8:a','-c:v','libx264','-crf','19','-preset','fast','-threads','4','-maxrate','18M','-bufsize','36M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart','-metadata','title=微缩西科大 · 青义四季','-c:a','aac','-b:a','192k','-t','41','-progress','work/mix-progress.txt','outputs/SWUST-Seasons.mp4')
let res=spawnSync('ffmpeg',args,{stdio:'inherit',windowsHide:true});if(res.error)throw res.error;process.exitCode=res.status??1
