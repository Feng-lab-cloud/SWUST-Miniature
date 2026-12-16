const {spawnSync}=require('node:child_process')
for(let [file,...args] of [['layout4'],['spacing17'],['central18'],['vehicles'],['scene'],['focus14'],['orbit15'],['orbitframe15'],['orbitreel15'],['arena15'],['facades15'],['plan15'],['freelook16'],['relief16'],['target'],['mobile','phone'],['places18'],['journey'],['stress','stress'],['smallstart'],['player-size'],['landmarks-check'],['campus-guide'],['daylight'],['local-light'],['west-guide'],['guide10'],['lake'],['annex14'],['cove14'],['edge12'],['models12'],['stairs13'],['share13'],['studio14'],['portrait14'],['shore-walk12'],['trail14'],['profiles'],['arrivals'],['appearance'],['terrain','all'],['walk','custom'],['touchwalk','touch'],['weatherwalk','effects'],['weatherwalk','compat','fallback'],['run-trek','trek'],['playthrough']]){
 const cmd='tests/'+file+'.cjs'
 console.log('\n▶',cmd)
 const result=spawnSync(process.execPath,[cmd,...args],{encoding:'utf8',windowsHide:true,timeout:660000})
 const log=(result.stdout||'').trim()
 console.log(log)
 if(result.stderr)console.error(result.stderr)
 if(result.error)console.error(result.error)
 if(result.status!==0||log.includes('FAIL')||
    file==='layout4'&&log!=='[]'||
    file==='mobile'&&(!log.includes('Errors []')||/overlap |edge /.test(log))||
    file==='places18'&&!log.includes('errors []')||
    file==='stress'&&!log.includes('Failures []'))process.exit(1)
}
console.log('All checks passed.')
