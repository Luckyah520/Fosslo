// Exercise the card code and local summaries without network access or a WebView.
const fs=require('node:fs'),assert=require('node:assert/strict')
const load=n=>fs.readFileSync('assets/'+n,'utf8')
const src=load('index.html')
const section=(a,b)=>{let i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)}
const brief=load('briefing.js')
assert.doesNotMatch(brief,/\b(?:fetch|XMLHttpRequest|localStorage)\b/)
const code=[brief,load('offline.js'),section('const channels=', 'const icons='),section('const manualInfo=', 'function repoTags('),section('function localIntro(', 'let previews'),section('function slide(', 'const sizeSummary=')].join('\n')
const api=new Function('const target="zh-CN",ls={auto:"1"},keyOf=r=>r.n.toLowerCase(),esc=String,svg=()=>"",bookMark="",repoMark="",count=()=>"",tagMarkup=()=>"";\n'+code+'\nreturn {Briefing,slide,ls,summaryFor,offline,seed}')()
const summarize=(d,raw='',n='demo/example')=>api.summaryFor({n,d},raw)
let n=0
function verify(x,info){assert(x,info);n++}
for(const [name,doc] of Object.entries(api.offline)){
 const r=api.seed.find(x=>x.n.toLowerCase()===name.toLowerCase())
 const result=api.summaryFor(r,doc.raw)
 verify(result.native&&result.localDetail&&result.lead&&result.detail&&!api.Briefing.similar(result.lead,result.detail),name+JSON.stringify(result))
 verify(api.slide(r,0).includes(result.lead),name)
}
const fixture=['# Welcome','## Installation','Run npm install to download videos.','## Features','- Convert PDF files to Markdown.','- Batch rename files.','## Roadmap','- Password manager','## Sponsor','Donate to the tool.'].join('\n')
const result=summarize('A revolutionary next-generation tool',fixture)
verify(result.lead.includes('PDF')&&result.lead.includes('Markdown'),result.lead)
verify(result.detail.includes('改名'),result.detail)
verify(summarize('Mailbird setup guide for Windows 11 and 10, email configuration','','u/Mailbird-Windows-Setup-Guide').lead.includes('配置邮箱'))
verify(!summarize('A curated list of clipboard managers').lead.includes('保存复制'))
verify(!summarize('This project does not convert PDF to HTML').lead.includes('转成'))
verify(summarize('A Python library for converting JSON to CSV').lead.includes('给开发者用的库'))
verify(summarize('A command-line tool to convert PNG to WebP').lead.includes('命令行'))
verify(summarize('A bilingual web page translation extension').lead.includes('对照'))
verify(summarize('暂无简介','## 功能\n- 批量压缩图片并导出到本地。').lead.includes('压缩'))
verify(!summarize('暂无简介','## Usage\n\`\`\`\nconvert JPG to PNG\n\`\`\`').lead.includes('转成'))
verify(!summarize('暂无简介','## Features\n- Detect ad blocker detection scripts').lead.includes('拦截网页'))
verify(!summarize('暂无简介','## Roadmap\n- Convert PNG to JPG').lead.includes('转成'))
verify(!summarize('暂无简介','## Install\n- Download videos\n## Features\n- Record your screen').lead.includes('下载'))
const app=summarize('A free open-source macOS app for on-device AI dictation and bot-free meeting notes','## Features\\n- Guide: Record a meeting.')
verify(app.lead.includes('说话')&&app.detail.includes('不需要额外邀请'),app.lead)
verify(!summarize('Open-source LLM observability platform','Guide: Record a meeting.').lead.includes('Guide'))
verify(summarize('Self-hosted remote browser isolation (RBI).').lead.includes('远程操作'))
verify(summarize('ZTools brings application search, quick launch and plugins together.').lead.includes('搜应用'))
verify(api.Briefing.readable('ZTools 将应用程序搜索、快速启动和插件实用程序集成到单个桌面入口点中：','ZTools').includes('直接')||api.Briefing.readable('ZTools 将应用程序搜索、快速启动和插件实用程序集成到单个桌面入口点中：','ZTools').includes('搜应用'))
verify(api.Briefing.readable('通过连接家里的电脑，你可以在手机上查看文件。')==='通过连接家里的电脑，你可以在手机上查看文件。')
for(const s of ['自托管。','Self-hosted.','A fast open-source app','跨平台工具','macOS']){
 const item=summarize(s,'Replace Notion and your Claude Code terminals with one open-source app where AI agents run your work like a small company.')
 verify(item.lead.includes('工作区')&&item.lead.includes('分工'),item.lead)
}
verify(!api.Briefing.vague('Self-hosted RSS reader'))
api.ls.auto='0'
verify(!summarize('A clipboard manager for Windows').lead.includes('剪贴板'))
console.log('Card summary checks passed:',n)
