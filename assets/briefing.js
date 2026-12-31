// On-device extractive summaries. A topic is never evidence of a capability.
const Briefing=(()=>{
 const action=/\b(?:compil|convert|turn|translat|summariz|watch|view|read|play|generat|remov|renam|transcrib|transfer|stream|download|detect|compress|monitor|search|find|organiz|block|filter|edit|shar|export|import|sav|extract|manag|automate|sync|record|captur|track|compare|build|creat|host|send|back up|run|deploy|collect|scan|visualiz|connect|control|provid|support)(?:e|es|s|ing|ed)?\b|同步|整理|追踪|记录|识别|将.+转|转换|管理|提取|制作|翻译|查找|自动|下载|保存|备份|生成|编辑|屏蔽|搜索|导出|查看|分享|监控|播放|解析|上传|压缩/i
 const signal=/\b(?:lets you|helps you|allows you to|designed to|you can|tool (?:for|to)|app (?:for|to)|used (?:to|for)|use .{1,32} to|enables you to)\b|可以|用来|用于|让你|帮你|能够/i
 const type=/\b(?:compiler|manager|recorder|blocker|player|client|editor|downloader|extension|plugin|viewer|converter|assistant|server|library|toolkit|framework|app|application|guide|dashboard|tool|service|platform)\b|工具|应用|客户端|插件|教程|资料库|扩展|编辑器|管理器/i
 const noise=/^(?:guide[: ]|tutorial[: ]|guides[: ]|watch (?:the|this|a) (?:video|demo)|learn (?:more|how)|how it works|what is |check (?:the|out)|documentation[: ]|make sure|after (?:the |you )|default controls|supported browsers|nightly|bleeding.edge|to debug|open a |read more|find a detailed|thank|we (?:are|would)|our team|there are|how (?:do|to)|to get|for the desktop|start building|this is a representative|some of the features|this (?:file|folder|directory)|you (?:must|need|should)|[|!#<>$~]|by |see |please |note[ :]|for more|here['’]s|this (?:project|repository) is (?:not|licensed)|if you|to (?:start|install|run|build|use)|first,|step \d|install\b|download (?:this|the latest|now)|click |open (?:a |the )?terminal|run (?:the |this |following |npm|pip|docker)|npm |pip |git |docker |curl |[a-z]:\\|使用方法|欢迎|如果你|安装步骤|首先|点击|感谢|请先|本项目与)|https?:|www\.|(?:\S+@\S+\.\S+)|\b(?:gradlew|command below|source code|build from source|dependencies|debugging|available options|grateful|sponsor\w*|donat\w*|contribut\w*|license|copyright|releases?|changelog|documentation|disclaimer|affiliated|pull requests?|not endorsed|not associated|roadmap|coming soon|planned|todo|badge|discord server)\b|give .{0,20}star|buy me a coffee|免责声明|赞助|捐赠|更新日志|交流群|官方无关|点个星|暂不支持|计划支持|尚未|暂无简介|另见|[\u2500-\u257f]|[|]{2}/i
 const negative=/\b(?:not|never|cannot|can't|doesn't|won't|unable to|no longer|lack[s]?|unsupported|will|might|could|planned)\b|不支持|无法|不再|不可|不能|不会|尚未|未实现|计划|预计/i
 const features=/^(?:key |main |core |powerful )?(?:features?|highlights?|what (?:it does|you can do)|use cases?|capabilities|功能|主要功能|核心功能|特色|特性|使用场景|亮点)/i
 const skip=/^(?:how to (?:install|run|build)|quick ?start|start here|getting started|requirements|prerequisites|setup|installation|install\b|usage|build(?:$| from| instructions)|tests?\b|testing\b|configuration|deployment|license|credits|security|develop|roadmap|plans?|todo|faq|change ?log|screenshots|downloads?|links|contribut|sponsor|support\b|disclaimer|examples?|安装|快速开始|配置|捐赠|常见问题|更新|计划|开发|声明|致谢|鸣谢|截图|如何使用|使用方法|免责声明)/i
 const plain=s=>String(s||'').replace(/\[[ xX✔✓]\]\s*/g,'').replace(/!\[[^\]]*\]\([^)]*\)/g,' ').replace(/\[([^\]]+)\](?:\([^)]*\)|\[[^\]]*\])/g,'$1').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&(?:nbsp|gt|lt|quot);/g,' ').replace(/[*\x60]/g,'').replace(/(?:^|\s)_[^ ]+_(?=\s|$)/g,x=>x.replaceAll('_','')).replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu,'').replace(/\s+/g,' ').replace(/^[\s:·•—–>-]+/,'').trim()
 function vague(input){
  const s=input.trim().replace(/[\s.!?。，！：、:·—,]+$/g,'')
  return !s||/^(?:(?:an?|the|your|better|best|new|powerful|simple|free|fast|secure|modern|beautiful|lightweight|open[ -]source|self[ -]hosted|cross[ -]platform|local[ -]first|next[ -]generation|privacy[ -]first|ai[ -]powered|windows|macos|android|ios|linux|web|desktop|app|application|project|software|tool|platform|solution|and|for|自托管|开源|免费|跨平台|轻量|高效|安全|简洁|应用|工具|软件|项目|平台|桌面端|本地优先|的)[ ,、，·.-]*)+$/i.test(s)
 }
 function candidates(r,raw){
  const rows=[],seen=new Set()
  function add(line,source,priority){
   const str=plain(line.replace(/\[\]\([^)]*\)/g,' ').replace(/\[(?:!\[)[^\n]+/g,' '))
   if(str.length>1600||str.split('|').length>2)return
   for(let s of str.split(/(?<=[。！？])|(?<=[.!?])\s+(?=[A-Z])/u).slice(0,4)){
    s=s.trim()
    if(/\b(?:installation guide|install script|verify your setup|benchmark harness(?:es)?|run it yourself|removes? the engine|test coverage|build instructions)\b|拆除.{0,4}发动机/i.test(s))continue
         // Reject bare section titles, colon lead-ins, troubleshooting commands and doc-index pointers.
     if(/[:：;；]$/.test(s))continue
     if(/^(?:update and remove|remove|supported agents?|open it anywhere|documentation|how it works|quick start|installation|features?|usage|requirements?|license|readme|overview|getting started|changelog|notes?|todo)\b/i.test(s)&&s.length<42)continue
     if(/\b(?:claude plugin list|run (?:the )?(?:command|setup|npx|doctor)|--apply\b|read the conflicts|next steps;|what setup wrote|remove what setup|for anything else, run)/i.test(s))continue
     if(/^(?:to (?:check|verify|update|remove|uninstall|debug|see if)|if (?:nothing|it|the) (?:changed|works?|looks?))/i.test(s))continue
     if(/^(?:send (?:hands|needs)|replies? (?:are|go)|buttons? (?:are|do|show)|you can always write)/i.test(s))continue
     const configNoise=/(?:@(?:resource|require|grant|match|include|exclude|connect)\b|\b(?:login (?:info|information|credentials?|data)|credentials? (?:are |is )?(?:stored|saved)|(?:is |are )?(?:stored|saved) (?:in|to|at) |config(?:uration)? file|settings? file|install(?:ing)? (?:the )?dependencies|requires? (?:node\.?js|python|rust|go|java|jdk|docker|git)|(?:npm|pnpm|yarn|pip|uv|cargo|brew|apt(?:-get)?)\s+(?:install|add|run))\b|登录信息.*(?:保存|存储|位置)|(?:配置|设置)文件.*(?:保存|存储|位于)|安装依赖|运行前(?:请)?先安装|环境依赖)/i.test(s)
    const codeLine=/^(?:const|let|var|function|class|import|export|return|def|public|private|static|async)\s+|=>\s*\{|\{\s*[\w"']+\s*:|;\s*$/.test(s)
    if(configNoise||codeLine||vague(s)||/^\s*(?:\$|>>>|--|#)|--[a-z]+\b|\w+\(\)|^[^\s]+:\/\//i.test(s)||noise.test(s)||negative.test(s)||seen.has(s.toLowerCase()))continue
    if(s.length>205){
     s=s.split(/[,，;；]\s*(?=and |with |which |while |so |built |可以|支持|同时|并且)/i)[0]
    }
    if(s.length>205||s.length<(/[\u3400-\u9fff]/.test(s)?5:10)||/[\x60{}]/.test(s)||(/^[\d\W_]+$/.test(s)&&!/\p{L}/u.test(s)))continue
    const verb=action.test(s),kind=type.test(s),direct=signal.test(s)
    const exact=source==='README'&&s.toLowerCase().startsWith(r.n.split('/')[1].toLowerCase()+' ')
    const core=/\b(?:compiles?|converts?|transforms?)\b.{1,70}\b(?:to|into)\b/i.test(s)
    const fileMechanics=/\b(?:write[sn]?\b[^.]{0,40}\b(?:file|\.md|markdown|json)|stored (?:in|on)|file you can read and edit|own block of)/i.test(s);const score=priority+Number(core)*5+Number(source==='简介'&&(verb||kind||direct))*2+Number(exact)*3+Number(rows.length<4)+4*verb+3*direct+2*kind+(s.length<118?1:0)-3*Number(s.length>160)-4*Number(fileMechanics)-3*Number(/\b(?:powerful|revolutionary|next.generation|ultimate|world.s first|best ever|seamless)\b/i.test(s)&&!verb)
    seen.add(s.toLowerCase());rows.push({s,source,score,verb,kind})
   }
  }
  add(String(r.d||''),'简介',3)
  const text=String(raw||'').slice(0,44000).replace(/<!--[\s\S]*?(?:-->|$)|<(pre|code|script|style|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<h[1-6][^>]*>/gi,'\n## ').replace(/<\/?(?:br|p|div|li|h[1-6])\b[^>]*>/gi,'\n')
  let section='',fence='',block='',ignore=0
  const flush=()=>{if(block)add(block,'README',section==='features'?2:1);block=''}
  for(const row of text.split(/\r?\n/)){
   if(rows.length>=52)break
   const line=row.trim(),mark=line.match(/^(\x60{3,}|~{3,})/)
   if(mark){flush();if(!fence)fence=mark[1][0];else if(fence===mark[1][0])fence='';continue}
   if(fence)continue
   const head=line.match(/^(#{1,6})\s+(.+)/)
   if(head){
    flush()
    const h=plain(head[2])
    if(ignore&&head[1].length>ignore)continue
    ignore=skip.test(h)?head[1].length:0
    section=features.test(h)?'features':''
    if(!ignore&&!section&&h.length<110&&action.test(h))add(h,'README',1)
    continue
   }
   if(ignore||/^(?:\s{4}|\t)/.test(row))continue
   if(!line||/^[|>!\[]/.test(line)){flush();continue}
   if(/^(?:[*+-]|\d+[.)])\s+/.test(line)){
    flush();add(line.replace(/^(?:[*+-]|\d+[.)])\s+/,''),'README',section==='features'?3:1)
   }else{
    if(block.length>380||/[。！？.!?]$/.test(block))flush()
    block+=(block?' ':'')+line
   }
  }
  flush()
  return rows.sort((a,b)=>b.score-a.score)
 }
 const phrases=[
   [/\b(?:board|dashboard|kanban)\b[\s\S]{0,120}\b(?:agents?|claude code|codex)\b[\s\S]{0,120}\b(?:waiting on you|question|report|progress|reply)\b/i,'把多个 AI 编程助手的进度和待回复问题集中到一个面板，直接在面板里查看和回复。'],
   [/\b(?:board|dashboard|kanban)\b[\s\S]{0,80}\b(?:ai agent|agents|claude code|codex)\b|\b(?:claude code|codex)\b[\s\S]{0,60}\b(?:board|dashboard)\b[\s\S]{0,60}(?:question|ask|reply|answer|waiting)/i,'把多个 AI 编程助手的问题和进度集中到一个面板，直接在面板里回复它们。'],
   [/\b(?:waiting on you|needs your (?:input|answer)|question goes to the top)\b/i,'把 AI 助手卡住等你回复的问题排在最上面，直接在页面上点选答案。'],
   [/\b(?:meeting (?:notes|transcriptions?)|transcrib(?:e|ing) (?:your )?meetings)\b/i,'把开会时说的内容记成文字，方便会后回看。'],
  [/\b(?:voice|ai|offline|on-device) dictation\b/i,'把你说的话转成文字，省去手动打字。'],
  [/\b(?:prompt management|manage (?:your )?(?:AI |LLM )?prompts)\b/i,'把用过的提示词集中管理起来。'],
  [/\b(?:task manager for teams|to-do list|todo list|task tracker)\b/i,'列出要做的事，跟进哪些任务已经完成。'],
  [/\b(?:code formatter|format (?:your )?(?:source )?code)\b/i,'自动整理代码的缩进和排版。'],
  [/\b(?:code review (?:bot|assistant)|automated code review)\b/i,'检查代码改动，帮你发现可能的问题。'],
  [/\b(?:API documentation generator|generate[s]? API documentation)\b/i,'自动生成 API 文档，方便查阅接口用法。'],
  [/\b(?:window manager for macOS|macOS window manager)\b/i,'在 Mac 上调整和排列多个窗口。'],
  [/\b(?:budget tracker|personal finance manager)\b/i,'把个人收支记下来，看看预算还剩多少。'],
  [/\b(?:mind mapping|mind map editor)\b/i,'把零散的想法整理成思维导图。'],
  [/\b(?:music player|audio player)\b/i,'播放音乐和音频文件。'],
  [/\b(?:e-?book reader|EPUB reader)\b/i,'打开电子书来阅读。'],
  [/\b(?:image viewer|photo viewer)\b/i,'打开和浏览图片。'],
  [/\b(?:weather forecast (?:app|widget)|weather app)\b/i,'查看天气预报，方便安排出行。'],
  [/\b(?:tracking time|time tracker)\b/i,'记录一件事花了多长时间。'],
  [/\b(?:pixel art editor|pixel editor)\b/i,'逐个像素绘制和修改像素画。'],
  [/\b(?:subtitle editor|edit(?:ing)? subtitles)\b/i,'修改视频里的字幕内容。'],
  [/\b(?:PDF reader|PDF viewer)\b/i,'打开并阅读 PDF 文件。'],
  [/\b(?:terminal emulator)\b/i,'提供终端窗口，用来运行命令行程序。'],
  [/\b(?:Markdown to HTML)\b/i,'把 Markdown 转成 HTML 网页。'],
  [/\b(?:photo|image) (?:and video )?backup\b/i,'备份照片，方便日后找回。'],
  [/\b(?:image compression|compress(?:es)? (?:your )?images)\b/i,'压缩图片，减小文件体积。'],
  [/\b(?:video (?:downloader|downloading)|downloads? videos?)\b/i,'将视频下载到设备上。'],
  [/\b(?:QR code generator|generate[s]? QR codes?)\b/i,'生成二维码，方便别人扫码读取内容。'],
  [/\b(?:expense tracker|track[s]? (?:your )?expenses)\b/i,'记下每笔开销，看看钱花在了哪里。'],
  [/\b(?:translate[s]? (?:entire )?web ?pages?|web ?page translator)\b/i,'把外语网页翻成你能读懂的语言。'],
  [/\b(?:translate[s]? (?:your )?PDF (?:documents?|files?)|PDF translator)\b/i,'直接翻译 PDF 文档。'],
  [/\b(?:photo editor|image editor|edit[s]? (?:your )?(?:photos|images))\b/i,'修改照片或图片。'],
  [/\b(?:merge[s]? PDF (?:files|documents)|PDF merger)\b/i,'把多份 PDF 合并成一个文件。'],
  [/\b(?:remove[s]? (?:the )?backgrounds? from (?:your )?(?:images|photos)|background remover)\b/i,'去掉图片背景，留下主体。'],
  [/\b(?:monitor[s]? (?:your )?network traffic|network traffic monitor)\b/i,'查看网络流量，了解带宽使用情况。'],
  [/\b(?:run[s]? (?:large language models|LLMs?) locally|local LLM runner)\b/i,'让大语言模型直接在本机运行。'],
  [/\b(?:web scraper|web scraping)\b/i,'从网页里提取数据。'],
  [/\b(?:API client for testing|API testing tool|test[s]? (?:your )?REST APIs?)\b/i,'发送测试请求，查看 API 的返回结果。'],
  [/\b(?:graphical database client|database GUI)\b/i,'用图形界面连接并查看数据库。'],
  [/\b(?:remote desktop client|remote desktop control)\b/i,'远程连接另一台电脑的桌面。'],
  [/\b(?:clipboard manager|manage[s]? (?:your )?clipboard history)\b/i,'保存复制过的内容，需要时从剪贴板历史里找回来。'],
  [/\b(?:screen recorder|record(?:s|ing)? (?:your |the )?screen)\b/i,'录下屏幕上的操作，做成视频。'],
  [/\b(?:ad[ -]?blocker|blocks? (?:browser |website )?(?:ads|advertisements))\b/i,'拦截网页上的广告。'],
  [/\b(?:password manager|manage[s]? (?:your )?passwords)\b/i,'把各个账号的密码放在一起管理。'],
  [/\b(?:duplicate file (?:finder|detector)|finds? duplicate files)\b/i,'找出重复文件，方便清理占用的空间。'],
  [/\b(?:batch rename|bulk rename|rename multiple) (?:your )?files\b/i,'一次给多个文件改名。'],
  [/\b(?:transcrib(?:e|es|ing) (?:your )?(?:audio|speech)|speech[ -]to[ -]text)\b/i,'把语音转成可以阅读和编辑的文字。'],
  [/\b(?:text[ -]to[ -]speech|reads? text aloud)\b/i,'把文字读出来，生成语音。'],
  [/\b(?:bilingual (?:web ?page |web |browser )?translation (?:extension|plugin)|side.by.side (?:web ?page )?translation)\b/i,'在网页上对照阅读原文和译文。'],
  [/\b(?:extracts?|recognizes?) text from (?:images?|screenshots?)\b/i,'把图片里的文字提取出来，方便复制。'],
  [/\b(?:manages? (?:your )?browser bookmarks|bookmark manager)\b/i,'把收藏的网址集中整理起来。'],
  [/\b(?:file sync(?:hronization)?|syncs? (?:your )?(?:folders|files)) (?:across|between) (?:multiple |your )?devices\b/i,'让几台设备上的文件保持同步。'],
  [/\b(?:share|send|transfer)s? files (?:over|on|across) (?:the |a |your )?(?:local network|LAN|Wi-Fi)\b/i,'在同一局域网内给其他设备传文件。'],
  [/\b(?:a |an )?(?:visual |web.based |online )?UML (?:modeling|modelling|diagram) (?:editor|tool)\b/i,'画 UML 图，梳理软件里的类、流程和关系。'],
  [/\b(?:track[s]? (?:your )?(?:screen time|time spent (?:in|on) (?:apps|applications)))\b/i,'统计时间花在了哪些应用上。'],
  [/\b(?:monitor[s]? (?:your )?(?:websites?|servers?) uptime|uptime monitor)\b/i,'监测网站或服务是否还能正常访问。'],
  [/\b(?:summariz(?:e|es|ing) (?:long )?(?:articles|web ?pages))\b/i,'把长文章的要点提炼出来，方便快速浏览。'],
  [/\b(?:markdown editor|edit[s]? markdown files)\b/i,'用 Markdown 写作和编辑文档。'],
  [/\b(?:ssh client|connect to (?:a )?remote servers? (?:via|using|over) SSH)\b/i,'通过 SSH 连接远程服务器。'],
  [/\b(?:RSS (?:feed )?reader|read[s]? RSS feeds)\b/i,'把订阅的网站更新集中到一处阅读。']
 ]
 const formats='PDF|PNG|JPG|JPEG|WebP|SVG|GIF|HEIC|AVIF|Word|DOCX|Excel|XLSX|CSV|JSON|XML|YAML|HTML|Markdown|EPUB|MP3|MP4|WAV|FLAC|MOV|MKV|images?|videos?|audio|text|documents?'
 const conversion=new RegExp('\\b(?:convert(?:s|ing)? |turns? )?('+formats+')(?: files?| documents?)? (?:in)?to ('+formats+')\\b','i')
 const format=x=>({image:'图片',images:'图片',text:'文字',video:'视频',videos:'视频',audio:'音频',document:'文档',documents:'文档',markdown:'Markdown',word:'Word',excel:'Excel',webp:'WebP'})[x.toLowerCase()]||x.toUpperCase()
 function direct(s){
  if(negative.test(s)||/\b(?:instead of|alternative to|looking for|unlike|similar to|example of|versus|without (?:a |an )?|avoids? |compared to|other tools|such as|you need (?:a |an ))/i.test(s))return ''
  if(/\b(?:password manager|ad blocker|clip(?:board)? manager|image editor|RSS reader|browser extension) (?:for developers|plugin|extension|themes?|config|integration|API|SDK|icons?|list|client|backend|filter|detection|detector|rules)\b/i.test(s))return ''
  if(/\b(?:remote browser isolation|remote browser)\b/i.test(s)&&/\b(?:self[ -]hosted|your (?:own )?server)\b/i.test(s))return '在自己的服务器上运行浏览器，用另一台设备远程操作。'
  if(/\b(?:app(?:lication)? search|search (?:for )?apps)\b/i.test(s)&&/\b(?:launcher|quick launch|launch apps|quickly launch)\b/i.test(s))return '在桌面上搜应用，找到后直接打开。'
  if(/\bNotion\b/i.test(s)&&/\bClaude Code\b/i.test(s)&&/\bAI agents?\b/i.test(s)&&/\b(?:replace|workspace|run your work)\b/i.test(s))return '把笔记和 Claude Code 放在一个工作区里，让 AI 助手分工处理任务。'
  if(/\bdictation\b/i.test(s)&&/\bmeeting (?:notes|transcription|recorder|assistant)\b/i.test(s))return '说话就能输入文字，也能把会议内容整理成笔记。'
  if(/\b(?:AI|LLM|prompt) observability\b/i.test(s))return '跟踪 AI 应用里的模型调用，排查回答在哪一步出了问题。'
  if(/\b(?:file sharing|file transfer)\b/i.test(s)&&/\b(?:local network|Wi-Fi|LAN|nearby devices)\b/i.test(s))return '在附近的设备之间直接传文件。'
  if(/\b(?:ad[ -]?blocker|block[s]? ads)\b/i.test(s)&&/\bSafari\b/.test(s))return '在 Safari 浏览网页时拦截广告。'
  const native=s.match(/\bcompiles?\s+(?:(?:your|the)\s+)?(TypeScript|JavaScript|Python|Lua|Ruby|Swift|Kotlin|Rust|C\+\+)(?:\s+code|\s+you already write)?\s+(?:directly\s+)?(?:in)?to\s+(?:real\s+)?(?:native|machine[- ]code)\s+(?:executables?|binaries|apps?|programs?)\b/i)
  if(native)return '把 '+native[1]+' 代码编译成能直接运行的原生程序。'
  const converter=s.match(conversion)
  if(converter)return '把 '+format(converter[1])+' 转成 '+format(converter[2])+'。'
  for(const [pattern,summary] of phrases)if(pattern.test(s))return summary
  return ''
 }
 function simplify(s,r){
  const name=r.n.split('/')[1].toLowerCase().replace(/[-_.]/g,'')
  return s.replace(/^([a-z0-9._-]+) (?:lets you|helps you|allows you to|enables you to|is designed to|is a tool (?:to|for))\s+/i,(all,n)=>n.toLowerCase().replace(/[-_.]/g,'')===name?'':all)
   .replace(/^(?:you can (?:use it to )?|use it to |it lets you |it allows you to |it helps you )/i,'')
   .replace(/^(?:这是一款|这是一个|本工具可以|本项目可以|你可以用它来|它可以)/,'').trim()
 }
 function similar(a,b){
  const key=t=>t.toLowerCase().replace(/[^\p{L}\d]/gu,'')
  const x=key(a),y=key(b)
  if(!x||!y)return false
  if(x.includes(y)||y.includes(x))return true
  const grams=t=>new Set(Array.from({length:t.length-2},(_,i)=>t.slice(i,i+3)))
  const a1=grams(x),b1=grams(y)
  return Math.min(a1.size,b1.size)>0&&[...a1].filter(k=>b1.has(k)).length/Math.min(a1.size,b1.size)>.61
 }
 function make(r,raw='',zh=false,fixed='',note=''){
  const rows=candidates(r,raw),desc=plain(r.d),name=r.n.split('/')[1],first=rows[0]
  const guide=name.match(/^(.+?)[-_](windows|android|macos|linux)[-_](?:setup|install(?:ation)?)[-_]guide$/i)
  const guideOnly=/\b(?:setup|install(?:ation)?) guide\b/i.test(desc)
  if(zh&&guide&&(guideOnly||/安装指南|设置指南/.test(desc))){
   const device=({windows:'Windows',android:'Android',macos:'macOS',linux:'Linux'})[guide[2].toLowerCase()]
   return {lead:'教你在 '+device+' 上安装 '+guide[1].replace(/[-_]/g,' ')+(/(?:email|mailbox|e-mail) (?:setup|configur)|邮箱配置|配置邮箱/i.test(desc)?'，并配置邮箱':'')+'。',detail:'这是安装指南。下载软件时，请核对发布者和下载地址。',label:'使用前',native:true,localDetail:true}
  }
  const mediaLib=/(?:\b(?:media|comic|manga|anime|music|photo|video|movie|e-?book|book|novel|audiobook)s?\b[^.]{0,24}\blibrary\b|漫画库|媒体库|图库|书库)/i.test(desc);const kind=mediaLib?'':/(?:\b(?:a|an|is|the) (?:[\w.+#-]+ ){0,4}(?:library|SDK|framework)\b|开发库|程序库)/i.test(desc)?'开发库':/\b(?:command.line (?:tool|utility)|CLI (?:tool|utility)|a CLI)\b/i.test(desc)?'命令行':/\b(?:browser|chrome|firefox|safari) (?:extension|add.on)\b/i.test(desc)?'浏览器插件':''
  const collection=/\b(?:curated list|list of|collection of|awesome list|roundup of|comparison of|tutorial|guide to|guide for|resources for)\b|教程|合集|资源清单/i.test(desc)||/^awesome-/i.test(name)
  const selected=collection||guideOnly?rows.find(x=>x.source==='简介')||first:first
  let lead=fixed,source=selected,confident=!!fixed
  if(!lead&&zh&&!collection&&!guideOnly&&first){
   const existingCN=rows.find(x=>/[\u3400-\u9fff]/.test(x.s)&&x.verb&&x.s.length<=68&&x.score>=first.score-2)
   if(existingCN){lead=simplify(existingCN.s,r);source=existingCN;confident=true}
  }
  if(!lead&&zh&&!collection&&!guideOnly){
   for(const x of rows.slice(0,6)){
    if(x.score<4||first.score-x.score>3)continue
    const text=direct(x.s)
    if(!text)continue
    source=x;lead=kind==='开发库'?'给开发者用的库，可以'+text:kind==='命令行'?'在命令行里'+text:kind==='浏览器插件'?'用浏览器插件'+text:text
    confident=true;break
   }
  }
  if(!lead&&selected)lead=simplify(selected.s,r)
  if(zh&&confident&&!fixed&&source&&!kind){
   const platform=source.s.match(/\b(?:macOS|Android|Windows|Linux|iOS|iPadOS)\b/g)
   if(platform&&new Set(platform).size===1&&!/^(?:在|给|用)|Safari|Mac /.test(lead)&&!/\b(?:from|unlike|to|except|only supports)\s+(?:macOS|Android|Windows|Linux|iOS)\b/i.test(source.s))lead='在 '+platform[0]+' 上'+lead
  }
  if(!lead&&desc&&!vague(desc)&&!noise.test(desc)&&!negative.test(desc)&&desc.length<=115)lead=desc
  if(!lead)lead=zh?'简介里没写清用途，点开看项目文件。':(r.d||'暂无简介')
  let detail=note,label=note?'使用场景':'还能做什么'
  if(zh&&confident&&!fixed&&lead.includes('编译成能直接运行的原生程序')&&/\bNo Node\.js to install\b/i.test(String(raw).slice(0,1500))){
   return {lead,detail:'运行编译好的程序时，不用另装 Node.js。',label:'运行方式',native:true,localDetail:true,grounded:true}
  }
  if(!note&&!collection&&!guideOnly&&!fixed){
   if(zh&&confident&&source&&/\bbot[- ]free\b/i.test(source.s)&&/\bmeetings?\b/i.test(source.s)){
    return {lead,detail:'不需要额外邀请一个录音机器人加入会议。',label:'开会时',native:true,localDetail:true}
   }
   const isQuestion=s=>/[?？]\s*$/.test(s)||/^(?:why|how|what|where|when|can i|is there|do i|does it|should i|faq\b|q\s*[:：]|为何|为什么|怎么|如何|常见问题|问\s*[:：])/i.test(s)
   let additional=rows.find(x=>x!==source&&x.source==='README'&&x.verb&&x.score>=6&&x.s.length>=18&&x.s.length<145&&!isQuestion(x.s)&&!similar(x.s,source?.s||desc)&&!similar(x.s,desc)&&!similar(x.s,lead)&&(!direct(x.s)||!lead.endsWith(direct(x.s))))
   if(!additional){
    additional=rows.find(x=>x!==source&&x.source==='README'&&x.score>=1&&x.s.length>=18&&x.s.length<180&&!isQuestion(x.s)&&!similar(x.s,source?.s||desc)&&!similar(x.s,desc)&&!similar(x.s,lead))
   }
   if(additional){
    const text=zh&&direct(additional.s)
    detail=text||simplify(additional.s,r)
    if(text&&similar(text,lead))detail=''
    if(!text)label='来自 README'
   }else if(raw&&String(raw).trim().length>=40){
    const cleaned=String(raw).slice(0,20000).replace(/<!--[\s\S]*?(?:-->|$)|<(pre|code|script|style|svg)\b[^>]*>[\s\S]*?<\/\1>|\x60{3,}[^\n]*[\s\S]*?(?:\x60{3,}|$)|~{3,}[^\n]*[\s\S]*?(?:~{3,}|$)/gi,'\n').replace(/<\/?(?:p|div|li|br|h[1-6]|tr)\b[^>]*>/gi,'\n')
    const fallbackNoise=/(?:@(?:resource|require|grant|match|include|exclude|connect)\b|\b(?:login (?:info|information|credentials?|data)|credentials? (?:are |is )?(?:stored|saved)|(?:is |are )?(?:stored|saved) (?:in|to|at) |config(?:uration)? file|settings? file|install(?:ing)? (?:the )?dependencies|requires? (?:node\.?js|python|rust|go|java|jdk|docker|git)|(?:npm|pnpm|yarn|pip|uv|cargo|brew|apt(?:-get)?)\s+(?:install|add|run)|license|copyright|sponsor|donate|discord|build status|pull request|changelog)\b|登录信息.*(?:保存|存储|位置)|(?:配置|设置)文件.*(?:保存|存储|位于)|安装依赖|运行前(?:请)?先安装|环境依赖)/i
    const fallbackCode=/^(?:const|let|var|function|class|import|export|return|def|public|private|static|async)\s+|=>\s*\{|\{\s*[\w"']+\s*:|;\s*$/
    const isFragment=s=>/[:：;；]\s*$/.test(s)||/^(?:to (?:check|verify|update|remove|uninstall|install|run|test|debug|fix|configure|enable|disable|build)\b|run\s+the\s+following|see\s+(?:below|above|the\s+following))/i.test(s)
    const para=cleaned.split(/\r?\n/).filter(l=>!/^(?:\s{4}|\t)/.test(l)).map(l=>plain(l.replace(/^(?:[*+-]|\d+[.)])\s+/,'')).replace(/^\[[ xX]\]\s*/,'')).find(s=>s.length>=24&&s.length<=200&&!isQuestion(s)&&!isFragment(s)&&!vague(s)&&!noise.test(s)&&!negative.test(s)&&!fallbackNoise.test(s)&&!fallbackCode.test(s)&&!/[\x60{}]/.test(s)&&!/^(?:#|https?:|www\.|npm |pip |git |docker |curl |\$|>|---)/i.test(s)&&!similar(s,desc)&&!similar(s,lead))
    if(para){detail=simplify(para,r);label='来自 README'}
    else{
     const bullets=[]
     for(const rawLine of cleaned.split(/\r?\n/)){
      if(/^(?:\s{4}|\t)/.test(rawLine))continue
      const s=plain(rawLine.replace(/^(?:[*+-]|\d+[.)])\s+/,'')).replace(/^\[[ xX]\]\s*/,'')
      const minLen=/[\u3400-\u9fff]/.test(s)?6:14
      if(s.length<minLen||s.length>160||isQuestion(s)||isFragment(s)||vague(s)||noise.test(s)||negative.test(s)||fallbackNoise.test(s)||fallbackCode.test(s)||/[\x60{}]/.test(s)||/^(?:#|https?:|www\.|npm |pip |git |docker |curl |\$|>|---)/i.test(s)||similar(s,desc)||similar(s,lead))continue
      const cleanLine=simplify(s,r)
      if(cleanLine&&!bullets.some(b=>similar(b,cleanLine)))bullets.push(cleanLine)
      if(bullets.length>=3)break
     }
     if(bullets.length){detail=bullets.map(b=>'· '+b).join('\n');label='来自 README'}
    }
   }
  }
  const hasEnWords=s=>(String(s||'').match(/[A-Za-z]{3,}/g)||[]).length
  const hanChars=s=>(String(s||'').match(/[\u3400-\u9fff]/g)||[]).length
  const detailIsLocal=!!note||!!(zh&&detail&&hanChars(detail)>=6&&hanChars(detail)>=hasEnWords(detail)*2)
  return {lead,detail,label,grounded:confident,native:confident||!selected&&zh&&lead.startsWith('简介里没'),localDetail:detailIsLocal}
 }
 // Keep the first complete thought if a translation would run off the card.
 function readable(input,name=''){
  let s=input.trim()
  if(!/[\u3400-\u9fff]/.test(s))return s
  if(name&&s.toLowerCase().startsWith(name.toLowerCase())){
   const rest=s.slice(name.length).trim()
   if(/^(?:将|让你|能帮你|是一款|是一个|允许你|可以|提供|支持|帮助)/.test(rest))s=rest
  }
  s=s.replace(/^(?:这)?是一款(?:免费[的、]?)?(?:开源的?)?(?=.{8})/,'')
   .replace(/^(?:它可以帮助您|可以帮助您|帮助您|可以让您|允许您|允许你|让您能够|使您能够|你可以通过它|它可以|可以用来)(?=.{8})/,'')
   .replace(/^最终用户(?=可以|通过|使用)/,'')
   .replace(/应用程序/g,'应用').replace(/实用程序/g,'工具')
   .replace(/(?:单个|一个)桌面入口点/g,'一个桌面入口').replace(/自托管远程浏览器隔离.{0,10}(?:，|,).{0,12}服务器上运行 Chromium.{0,22}(?:流式|串流).*/,'在自己的服务器上运行 Chromium，用另一台设备远程操作。')
   .replace(/^(?:将|把)应用搜索[、，, ]+快速启动和插件工具集成到一个桌面入口.*/,'在桌面上搜应用、快速启动程序，还能在同一个入口打开插件工具。')
   .replace(/^两个视图[：:].*工作区.*浮动启动器.*/,'可以打开完整工作台，也可以只留一个悬浮启动栏。')
   .replace(/通过现代网络浏览器进行连接/,'打开浏览器就能连接')
   .replace(/[：:]\s*$/,'。').replace(/[,，]\s*$/,'。')
  const size=t=>Array.from(t).reduce((v,c)=>v+(/[\x00-\x7f]/.test(c)?.55:1),0)
  if(size(s)>48){
   const first=s.match(/^(.{8,}?)[。！？；;](?=.)/u)
   if(first&&size(first[1])<=48)return first[1]+'。'
   const parts=s.split(/[，,](?=\s*(?:并且?|同时|可以|也|还能|支持|无需|方便|包括|适合|内置|它|让|提供|使用|用户|帮助|以及))/)
   if(parts.length>1&&size(parts[0])>=12&&size(parts[0])<48&&!/^(?:如果|通过|当|只要|为了|无论|由于|虽然|除了)/.test(parts[0]))return parts[0]+'。'
  }
  return s
 }
 // Only keep the name of a demonstrated operation. Arguments, code and
 // instructions inside examples never go into the model's context.
 function evidence(r,raw){
  const doc=String(raw||'').slice(0,30000).replace(/<!--[\s\S]*?(?:-->|$)/g,' ')
  const rows=candidates(r,doc).filter(x=>!/(?:ignore (?:all |the )?(?:previous|above)|system prompt|忽略.{0,6}指令|系统提示|^(?:pnpm|yarn|brew|sudo|bun|npx)\s)/i.test(x.s))
  const intro=rows.find(x=>x.source==='简介'&&(x.kind||x.verb||x.score>=5))||rows[0]
  if(!intro)return ''
  const result=[intro.s]
  if(/\b(?:library|SDK|API|client)\b|开发库|接口/i.test(intro.s)){
   const methods=new Set()
   for(const block of doc.matchAll(/(?:\x60{3}|~~~)[^\n]*\n([\s\S]*?)(?:\x60{3}|~~~)/g)){
    for(const m of block[1].matchAll(/\b\w+\.(translate|convert|download|upload|extract|generate|export|import|compress|transcribe|search|save|send)(Video|Audio|Image|Text|File|PDF|Document|Page|Message|Subtitle|Data)s?\s*\(/g)){
     if(methods.size<3)methods.add(m[1]+' '+m[2].toLowerCase())
    }
   }
   if(methods.size)result.push('API examples: '+[...methods].join(', '))
  }
  for(const row of rows){
   if(result.length>=5)break
   if(row===intro||!row.verb&&!row.kind||row.score<4||result.some(x=>similar(x,row.s)))continue
   if(result.join('\n').length+row.s.length<520)result.push(row.s)
  }
  return result.join('\n')
 }
 return {make,similar,readable,vague,evidence}
})()
