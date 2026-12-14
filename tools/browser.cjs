const {existsSync}=require('node:fs')
const files=[process.env.BROWSER_PATH,'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe','C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe','C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge','/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/google-chrome']
module.exports=files.find(p=>p&&existsSync(p))
if(!module.exports)throw Error('请用 BROWSER_PATH 指定 Edge 或 Chromium 浏览器路径。')
