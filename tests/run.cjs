const {spawnSync}=require('node:child_process')
// 全部跑完再汇总：单个脚本失败不再中断后续检查，避免关键用例因前一个旧脚本失败而未运行。
// 失败判定只用两种可靠信号：子进程退出状态（各脚本失败时都会置非零退出码）与原有的 FAIL 文本；
// 另外要求每个脚本确实打印了东西，防止「一行没跑却退出 0」被当成通过。
const failures=[]
for(let [file,...args] of [['layout4'],['spacing17'],['north-terrain'],['north-guide'],['central18'],['vehicles'],['scene'],['focus14'],['orbit15'],['orbitframe15'],['orbitreel15'],['arena15'],['facades15'],['plan15'],['freelook16'],['relief16'],['terrain-default'],['target'],['mobile','phone'],['places18'],['journey'],['stress','stress'],['smallstart'],['player-size'],['landmarks-check'],['campus-guide'],['daylight'],['local-light'],['west-guide'],['guide10'],['lake'],['annex14'],['cove14'],['edge12'],['models12'],['stairs13'],['share13'],['studio14'],['portrait14'],['shore-walk12'],['trail14'],['profiles'],['arrivals'],['appearance'],['terrain','all'],['walk','custom'],['touchwalk','touch'],['weatherwalk','effects'],['weatherwalk','compat','fallback'],['run-trek','trek'],['playthrough'],['first-entry'],['embed-toolbar'],['ui183'],['mobile-layout'],['save-conflicts'],['map-fixes']]){
 const cmd='tests/'+file+'.cjs'
 console.log('\n▶',cmd)
 const result=spawnSync(process.execPath,[cmd,...args],{encoding:'utf8',windowsHide:true,timeout:660000})
 const log=(result.stdout||'').trim()
 console.log(log)
 if(result.stderr)console.error(result.stderr)
 if(result.error)console.error(result.error)
 const bad=result.status!==0||!!result.error||log.includes('FAIL')||!log||
   file==='layout4'&&log!=='[]'||
   file==='mobile'&&(!log.includes('Errors []')||/overlap |edge /.test(log))||
   file==='places18'&&!log.includes('errors []')||
   file==='stress'&&!log.includes('Failures []')||
   file==='save-conflicts'&&!log.includes('save-conflicts: 3 rounds passed')
 if(bad)failures.push(cmd)
}
if(failures.length){
 console.error('\n失败的检查：\n  '+failures.join('\n  '))
 process.exit(1)
}
console.log('All checks passed.')
