// Local ranking and optional public catalogs. Preference data stays on this device.
const Discovery=(()=>{
 const day=86400000
 const browsers={chrome:'Chrome',firefox:'Firefox',safari:'Safari',edge:'Edge'}
 const stores=new Map(), apks=new Map(), recentScreens=new Map()
 let android=[], update, indexAt=0, lastGen=-1, furthest=0
 function labels(r){
  const key=keyOf(r)
  return [...(apks.get(key)>Date.now()-day?['有 APK']:[]),...(stores.get(key)||[])]
 }
 function repaintTags(name){
  for(const el of deck.querySelectorAll('article')){
   const r=items[+el.dataset.i]
   if(!r||keyOf(r)!==name)continue
   const tags=el.querySelector('.topics')
   if(tags){tags.innerHTML=tagMarkup(r)}
  }
 }
 function recordInstallers(r,releases){
  const key=keyOf(r)
  const confirmed=releases.some(x=>!x.draft&&x.assets?.some(file=>{
   if(!/\.apk$/i.test(file.name)||!file.browser_download_url)return false
   try{
    const url=new URL(file.browser_download_url)
    return url.origin==='https://github.com'&&url.pathname.toLowerCase().startsWith('/'+key+'/releases/download/')&&/\.apk$/i.test(url.pathname)
   }catch{return false}
  }))
  apks.delete(key)
  if(confirmed)apks.set(key,Date.now())
  persistList('confirmedApks37',[...apks].slice(-120))
  repaintTags(key)
 }
 function storeName(link){
  try{
   const url=new URL(link)
   if(url.protocol!=='https:')return ''
   switch(url.hostname){
    case 'chromewebstore.google.com': return url.pathname.includes('/detail/')?'Chrome':''
    case 'chrome.google.com': return url.pathname.includes('/webstore/detail/')?'Chrome':''
    case 'addons.mozilla.org': return url.pathname.includes('/firefox/addon/')?'Firefox':''
    case 'microsoftedge.microsoft.com': return url.pathname.includes('/addons/detail/')?'Edge':''
    case 'apps.apple.com': return url.pathname.includes('/app/')?'Safari':''
   }
  }catch{}
  return ''
 }
 // Parse only the source and known store links from the CC0 extension registry.
 // No YAML execution and no links or HTML from the registry are rendered.
 function parseStores(raw){
  let key='',inStores=false
  const result=new Map()
  for(const line of raw.split(/\r?\n/)){
   if(/^\s*-\s+(name|category):/.test(line)){key='';inStores=false;continue}
   const src=line.match(/^\s+source:\s+https:\/\/github\.com\/([a-z0-9-]+\/[a-z0-9_.-]+)\/?\s*$/i)
   if(src){key=src[1].replace(/\.git$/i,'').toLowerCase();inStores=false;continue}
   if(/^\s+stores:\s*$/.test(line)){inStores=true;continue}
   if(!inStores||!key||!validKey(key))continue
   const hit=line.match(/^\s+(chrome|firefox|edge|safari):\s+(https:\S+)/)
   if(!hit||storeName(hit[2])!==browsers[hit[1]])continue
   result.set(key,[...new Set([...(result.get(key)||[]),browsers[hit[1]]])])
  }
  return [...result].slice(0,500)
 }
 function readStores(a,r,raw){
  if(!raw||!a.isConnected||!(r.c==='插件'||(r.t||[]).some(t=>/extension|addon|webext/.test(t))||manualInfo[keyOf(r)]?.[0]?.includes('浏览器插件')))return
  const key=keyOf(r), found=new Set(stores.get(key)||[])
  // A registry match takes priority. Ignore unrelated links to other add-ons.
  if(found.size)return
  const repoName=key.split('/')[1].replace(/[^a-z0-9]/g,'')
  for(const hit of raw.slice(0,35000).matchAll(/https:\/\/[a-z0-9.-]+\/[^\s<>"')\]]+/gi)){
   const browser=storeName(hit[0])
   if(!browser||repoName.length<4)continue
   const path=new URL(hit[0]).pathname.toLowerCase().replace(/[^a-z0-9]/g,'')
   if(path.includes(repoName))found.add(browser)
  }
  if(found.size){stores.set(key,[...found]);repaintTags(key)}
 }
 function parseAndroid(data){
  if(data.platform!=='android'||!Array.isArray(data.repositories))return []
  const out=new Map()
  for(const r of data.repositories.slice(0,80)){
   const when=Date.parse(r?.platformReleases?.android?.publishedAt)
   if(!validKey(r?.fullName)||r.archived||!r.hasInstallersAndroid||!Number.isFinite(when))continue
   if(when>Date.now()+day||when<Date.now()-45*day)continue
   const row={n:r.fullName,c:'安卓',l:typeof r.language==='string'?r.language.slice(0,40):'',
    d:typeof r.description==='string'&&r.description?r.description.slice(0,440):'暂无简介，点开阅读 README',
    s:Number.isSafeInteger(r.stargazersCount)&&r.stargazersCount>=0?r.stargazersCount:null,
    t:Array.isArray(r.topics)?r.topics.filter(t=>typeof t==='string'&&/^[a-z0-9-]{1,70}$/.test(t)).slice(0,16):[],published:when}
   out.set(keyOf(row),row)
  }
  return [...out.values()].sort((a,b)=>b.published-a.published)
 }
 function cachedRows(key){
  const [time,rows]=readList(key)
  if(!Number.isFinite(time)||Date.now()-time>7*day||!Array.isArray(rows))return [0,[]]
  return [time,rows]
 }
 async function refresh(){
  if(update)return update
  if(Date.now()-indexAt<day)return
  update=(async()=>{
   const rows=parseAndroid(await json('/catalog/android'))
   if(!rows.length)return
   android=rows;indexAt=Date.now();persistList('androidNew37',[indexAt,rows])
  })().catch(()=>{}).finally(()=>{update=null})
  return update
 }
 async function showAndroid(){
  const seq=++searchSeq
  $('searchPage').scrollTop=0;$('term').blur();$('term').value=''
  $('discovery').hidden=true;$('searchList').hidden=false;$('results').replaceChildren()
  $('resultTitle').textContent='安卓新版本';$('nextPage').hidden=true
  $('searchStatus').textContent='正在读取最近发布的安卓应用…'
  await refresh()
  if(seq!==searchSeq||$('searchList').hidden)return
  for(const r of android){
   const row=resultRow(r),meta=document.createElement('small')
   meta.className='catalogMeta'
   meta.textContent=new Date(r.published).toLocaleDateString('zh-CN')+' 发布 · 发行版里查看附件'
   ;(row.querySelector('.resultMain')||row).append(meta);$('results').append(row)
  }
  $('searchStatus').textContent=android.length?(Date.now()-indexAt>day?'上次的记录 · ':'')+'来源 GitHub 上的 Komi Store 公开目录':'暂时没读到更新，稍后可以再试。'
 }
 function candidates(category){
  if(category==='安卓')return android
  if(category!=='推荐')return []
  return shuffle(android).slice(0,4)
 }
 function rememberPosition(){
  if(lastGen!==gen){lastGen=gen;furthest=0}
  if(deck.clientHeight)furthest=Math.max(furthest,Math.round(deck.scrollTop/deck.clientHeight))
 }
 function init(){
  deck.addEventListener('scroll',rememberPosition,{passive:true})
  if($('androidNew'))$('androidNew').onclick=showAndroid
  for(const row of readList('confirmedApks37')){
   if(Array.isArray(row)&&validKey(row[0])&&Number.isFinite(row[1])&&row[1]>Date.now()-day)apks.set(...row.slice(0,2))
  }
  const [time,old]=cachedRows('androidNew37')
  android=old.filter(r=>validKey(r?.n)&&Array.isArray(r.t)&&r.t.every(t=>typeof t==='string')&&typeof r.d==='string'&&r.c==='安卓'&&Number.isFinite(r.published)).slice(0,80)
  indexAt=android.length?time:0
  const [stamp,rows]=cachedRows('storeNames37')
  for(const pair of rows){
   if(Array.isArray(pair)&&validKey(pair[0])&&Array.isArray(pair[1]))stores.set(pair[0],pair[1].filter(x=>Object.values(browsers).includes(x)))
  }
  setTimeout(()=>{
   refresh()
   if(Date.now()-stamp>day)get('/catalog/extensions').then(parseStores).then(list=>{
    if(!list.length)return
    for(const [name,browsers] of list){stores.set(name,browsers);repaintTags(name)}
    persistList('storeNames37',[Date.now(),list])
   }).catch(()=>{})
  },1600)
 }
 function mobileLanguages(){
  const lang=String(target||'en-US')
  const tags=({zh:'zh-CN','zh-Hans':'zh-CN','zh-Hant':'zh-TW',fr:'fr-FR',ja:'ja-JP',ko:'ko-KR',de:'de-DE',es:'es-ES',it:'it-IT',pt:'pt-BR',ru:'ru-RU',en:'en-US'})
  return [...new Set([tags[lang]||lang,'en-US'])].filter(x=>/^[a-z]{2,3}(?:-[A-Za-z]{2,4})?$/.test(x))
 }
 async function androidPreview(a,r,attempt){
  if(!a.isConnected||!validKey(r.n)||!repoTags(r).includes('Android')||a.dataset.androidChecked)return
  a.dataset.androidChecked='1'
  const langs=mobileLanguages(),key=keyOf(r)
  const title=a.querySelector('[id^=desc]')
  if(title&&!localIntro(r)&&(!r.d||r.d.startsWith('暂无简介'))){
   ;(async()=>{
    for(const lang of langs){
     if(!a.isConnected)return
     try{
      const line=(await get('/android-info/'+r.n+'/'+lang)).trim()
      if(!line||line.length>180||line.includes('<')||!title.isConnected)continue
      title.textContent=line;delete title.dataset.translated
      if(ls.auto==='1'&&needs(line))observer?.observe(title)
      return
     }catch{}
    }
   })()
  }
  // Try Fastlane metadata in parallel per language (featureGraphic + phoneScreenshots).
  if(recentScreens.has(key)){const url=recentScreens.get(key);if(url)await attempt([url]);return}
  recentScreens.set(key,null)
  if(recentScreens.size>100)recentScreens.delete(recentScreens.keys().next().value)
  for(const lang of langs){
   if(!a.isConnected){recentScreens.delete(key);return}
   const imgRoot='https://raw.githubusercontent.com/'+r.n+'/HEAD/fastlane/metadata/android/'+lang+'/images/'
   const batch=[imgRoot+'featureGraphic.png',imgRoot+'phoneScreenshots/1.png',imgRoot+'phoneScreenshots/1.jpg',imgRoot+'phoneScreenshots/01.png',imgRoot+'featureGraphic.jpg']
   if(await attempt(batch)){
    const found=a.querySelector('.stage img')?.src
    if(a.isConnected&&found)recentScreens.set(key,found);else recentScreens.delete(key)
    return
   }
  }
 }
 // Keep visible cards in place. Only rewrite the next, unviewed part of the queue.
 function reranked(rows,source,vote,previous){
  const signalsOfSource=new Set(signals(source).filter(t=>!t.startsWith('lang:')))
  const srcOwner=keyOf(source).split('/')[0]
  const w=weights(),out=[]
  const candidates=rows.map((r,idx)=>{
   const keys=signals(r),owner=keyOf(r).split('/')[0]
   let overlap=0
   for(const t of keys)if(signalsOfSource.has(t))overlap++
   const cosSim=overlap&&signalsOfSource.size?overlap/Math.sqrt(keys.length*signalsOfSource.size):0
   const ownerDelta=(owner===srcOwner&&vote<0)?-2.5:(w.get('owner:'+owner)||0)*.4
   const strongNeg=keys.some(t=>(w.get(t)||0)<=-1.6)||(w.get('owner:'+owner)||0)<=-1.6?-1.6:0
   const score=(overlap?1+Math.min(2,cosSim*2.2):0)*vote+ownerDelta+strongNeg+
    Math.tanh(keys.reduce((n,t)=>n+(w.get(t)||0),0)*.5)+(typeof qualityBoost==='function'?qualityBoost(r)*.45:0)-idx*.085
   return {r,score,overlap,owner}
  })
  let last=previous,streak=0
  while(candidates.length){
   let best=0,top=-Infinity
   for(let i=0;i<candidates.length;i++){
    const item=candidates[i]
    let score=item.score
    if(last&&item.owner===keyOf(last).split('/')[0])score-=6
    if(item.overlap&&streak>=2)score-=5
    if(score>top){top=score;best=i}
   }
   const hit=candidates.splice(best,1)[0]
   out.push(hit.r);streak=hit.overlap?streak+1:0;last=hit.r
  }
  return out
 }
 function reorder(i,r,v){
  rememberPosition()
  const start=Math.max(i+2,furthest+1),original=items.slice(start,start+10)
  if(original.length<2)return null
  const order=reranked(original,r,v,items[start-1])
  if(order.every((x,j)=>x===original[j]))return null
  const group=gen
  function apply(rows){
   if(group!==gen||deck.dataset.group!==String(group))return
   const top=deck.scrollTop
   const cards=rows.map((_,j)=>deck.querySelector('article[data-i="'+(start+j)+'"]'))
   if(cards.some(a=>!a))return
   for(let j=0;j<rows.length;j++){
    const index=start+j
    if(items[index]===rows[j])continue
    const old=cards[j]
    old.querySelectorAll('p').forEach(n=>observer?.unobserve(n))
    if(typeof draftObserver!=='undefined'&&draftObserver)old.querySelectorAll('p').forEach(n=>draftObserver.unobserve(n))
    if(typeof previews!=='undefined'&&previews)previews.unobserve(old)
    items[index]=rows[j]
    old.outerHTML=slide(rows[j],index)
    const updated=deck.querySelector('article[data-i="'+index+'"]')
    if(updated&&updated.querySelectorAll){
     if(ls.auto==='1')updated.querySelectorAll('p').forEach(el=>observer?.observe(el))
     if(typeof previews!=='undefined'&&previews)previews.observe(updated)
    }
   }
   deck.scrollTop=top;preview()
  }
  apply(order)
  return ()=>apply(original)
 }
 const generic=new Set(['open-source','opensource','awesome','awesome-list','github','app','apps','software','tool','tools','utility','utilities','web','webapp','library','framework','sdk','api','plugin','bot','server','client','android','ios','linux','windows','macos','mac','android-app','desktop','mobile','cross-platform','gui','cli','terminal','javascript','typescript','python','rust','go','golang','java','kotlin','swift','cpp','c','csharp','dart','flutter','react','vue','nextjs','nodejs','docker','self-hosted','selfhosted','free','ai','llm','machine-learning','deep-learning','demo','example','project','application','material','material-you','jetpack-compose','privacy','foss','opensource-app'])
 const hints={
  'localsend/localsend':['file-sharing','lan'], 'gorhill/ublock':['ad-blocker','browser-extension'],
  'kde/krita':['digital-painting','drawing'], 'syncthing/syncthing':['file-synchronization','file-sharing'],
  'darkreader/darkreader':['dark-mode','browser-extension'],'teamnewpipe/newpipe':['video-player','youtube-client'],
  'immich-app/immich':['photo-gallery','photo-management'],'fossifyorg/gallery':['photo-gallery','image-viewer']
 }
 const domainClusters=[
  {id:'tts',zh:'语音合成 / TTS',en:'TTS / Voice',q:'text-to-speech',re:/\b(tts|text-to-speech|voice-cloning|speech-synthesis|voice-studio|voicestudio|whisper|asr|speech-to-text|kokoro|cosyvoice|gpt-sovits|fish-speech|chattts|f5-tts|bark|piper|sherpa)\b|语音合成|声音克隆|语音转文字/i},
  {id:'video',zh:'视频播放 / 流媒体',en:'Video / Streaming',q:'video-player',re:/\b(video-player|youtube|newpipe|mpv|vlc|jellyfin|plex|iptv|streaming|media-player|revanced|grayjay|libretube|freetube|bilibili|danmaku)\b|视频播放|弹幕|流媒体/i},
  {id:'music',zh:'音乐播放 / 音频',en:'Music / Audio',q:'music-player',re:/\b(music-player|spotify|audio-player|podcast|flac|mp3|innertube|spotube|metrolist|harmonoid|navidrome|subsonic|lyrics|equalizer)\b|音乐播放|播客|音频/i},
  {id:'manga',zh:'漫画 / 电子书阅读',en:'Manga / E-Book',q:'manga-reader',re:/\b(manga|comic|tachiyomi|mihon|kotatsu|ebook|epub|kindle|koreader|calibre|novel-reader|book-reader|legado|manhua)\b|漫画|电子书|小说阅读/i},
  {id:'transfer',zh:'文件传输 / 同步',en:'File Transfer / Sync',q:'file-sharing',re:/\b(file-sharing|file-transfer|file-synchronization|localsend|syncthing|airdrop|lan-transfer|ftp|webdav|smb|nextcloud|rclone|copyparty)\b|文件传输|局域网互传|文件同步/i},
  {id:'notes',zh:'笔记 / 知识库',en:'Notes / PKM',q:'note-taking',re:/\b(note-taking|notes|markdown|obsidian|logseq|joplin|notion|pkm|knowledge-base|wiki|todo|journal|diary|siyuan|appflowy|anytype)\b|笔记|知识库|待办/i},
  {id:'proxy',zh:'网络代理 / VPN',en:'Proxy / VPN',q:'proxy',re:/\b(proxy|vpn|v2ray|xray|sing-box|clash|mihomo|wireguard|tailscale|shadowsocks|trojan|hysteria|nekobox|v2rayng|dns-over-https)\b|代理|科学上网|分流/i},
  {id:'downloader',zh:'下载器 / 资源抓取',en:'Downloader',q:'downloader',re:/\b(downloader|yt-dlp|youtube-dl|aria2|seal|ytdlnis|cobalt|download-manager|idman|motrix|gopeed|torrent|bittorrent|qbittorrent)\b|下载器|视频下载|磁力/i},
  {id:'ai_chat',zh:'本地大模型 / AI 对话',en:'Local LLM / AI Chat',q:'llm',re:/\b(ollama|llama\.cpp|open-webui|chatgpt|lmstudio|vllm|jan|anything-llm|dify|rag|chatbot|local-llm|gguf|mlx)\b|大模型|本地部署|AI 对话/i},
  {id:'ai_image',zh:'AI 绘画 / 图像生成',en:'AI Image Gen',q:'stable-diffusion',re:/\b(stable-diffusion|comfyui|flux|sdxl|controlnet|lora|text-to-image|image-generation|inpainting|upscaler|upscayl|diffusion)\b|AI 绘画|文生图|超分/i},
  {id:'ai_agent',zh:'AI 编程 / 智能体',en:'AI Coding / Agent',q:'ai-agent',re:/\b(ai-agent|agentic|coding-agent|claude-code|opencode|aider|cline|cursor|copilot|mcp-server|mcp|autogpt|crewai|langgraph|workflow-automation)\b|智能体|AI 编程/i},
  {id:'photo',zh:'相册 / 图片管理与编辑',en:'Photo / Gallery',q:'photo-gallery',re:/\b(photo-gallery|image-viewer|photo-management|immich|ente|photoprism|krita|gimp|image-editor|drawing|digital-painting|raw-editor|exif)\b|相册|图片编辑|绘画/i},
  {id:'security',zh:'密码管理 / 隐私安全',en:'Password / Security',q:'password-manager',re:/\b(password-manager|bitwarden|keepass|vaultwarden|2fa|totp|authenticator|encryption|pgp|gpg|aegis|passkey)\b|密码管理|二步验证|加密/i},
  {id:'adblock',zh:'广告拦截 / 浏览器增强',en:'Adblock / Extension',q:'ad-blocker',re:/\b(ad-blocker|adblock|ublock|adguard|pihole|dns-blocker|dark-mode|userscript|browser-extension|tampermonkey|violentmonkey)\b|广告拦截|去广告|浏览器插件/i},
  {id:'launcher',zh:'桌面启动器 / 系统美化',en:'Launcher / UI',q:'launcher',re:/\b(launcher|homescreen|icon-pack|wallpaper|widget|powertoys|raycast|dock|tiling-window-manager|customization)\b|启动器|桌面美化|壁纸/i},
  {id:'browser',zh:'浏览器',en:'Web Browser',q:'web-browser',re:/\b(web-browser|browser|chromium|firefox|gecko|ungoogled|cromite|zen-browser|floorp|brave|vivaldi)\b|浏览器/i},
  {id:'terminal',zh:'终端 / SSH / 服务器管理',en:'Terminal / SSH',q:'ssh-client',re:/\b(ssh|terminal-emulator|termux|serverbox|tmux|shell|zsh|fish|sysadmin|monitoring|grafana|prometheus|docker-ui)\b|终端|服务器监控/i},
  {id:'capture',zh:'截图 / 录屏 / 剪贴板',en:'Screenshot / Capture',q:'screenshot',re:/\b(screenshot|screen-recorder|screencast|sharex|flameshot|obs|clipboard-manager|ocr)\b|截图|录屏|剪贴板/i},
  {id:'rss',zh:'RSS / 资讯阅读',en:'RSS Reader',q:'rss-reader',re:/\b(rss|rss-reader|atom-feed|feed-reader|freshrss|miniflux|read-you|news-aggregator|read-it-later|wallabag)\b|RSS|订阅阅读/i},
  {id:'remote',zh:'远程桌面 / 投屏控制',en:'Remote Desktop',q:'remote-desktop',re:/\b(remote-desktop|scrcpy|rustdesk|sunshine|moonlight|vnc|rdp|kvm|screen-mirroring|remote-control)\b|远程桌面|投屏/i},
  {id:'pdf',zh:'PDF / 文档办公',en:'PDF / Docs',q:'pdf-editor',re:/\b(pdf|stirling-pdf|libreoffice|latex|typst|document-converter|pandoc|ocr-pdf|spreadsheet)\b|PDF|文档转换|办公/i},
  {id:'game',zh:'游戏 / 模拟器',en:'Games / Emulator',q:'emulator',re:/\b(emulator|roguelike|dungeon|minecraft|retroarch|ppsspp|dolphin|yuzu|ryujinx|godot|game-engine|rpg)\b|模拟器|游戏/i}
 ]
 function clusterLabel(c){return /^zh/i.test(String(typeof target==='string'?target:'zh'))?c.zh:c.en}
 function clustersOf(r){
  const hay=((r.n||'')+' '+(r.d||'')+' '+(r.t||[]).join(' ')).toLowerCase()
  const hits=[]
  for(const c of domainClusters)if(c.re.test(hay))hits.push(c)
  return hits
 }
 const descStop=new Set(['that','from','this','with','your','have','free','open','source','which','into','more','android','used','github','readme','based','using','application','project','tool','tools','support','simple','like','uses','fast','modern','lightweight','cross','platform','windows','linux','macos','written','built','powered','easy','clean','best','powerful','minimal','native','desktop','mobile','client','server','self','hosted','local','offline','online','data','code','file','files','make','work','help','user','users','just','also','very','only','other','some','over','most','well','need','want','custom','feature','features','design','interface','manager','viewer','player','editor','system','service','control','smart','multi','super','ultra','great','better','beautiful','privacy','friendly','alternative'])
 function topicsOf(r){
  const topics=[...(hints[keyOf(r)]||[]),...signals(r)]
  return [...new Set(topics.filter(t=>/^[a-z0-9][a-z0-9-]{0,49}$/.test(t)))]
 }
 function descTokens(r){
  const desc=((r.n||'').split('/')[1]+' '+(r.d||'')).toLowerCase().slice(0,480).replace(/https?:\/\/\S+/g,' ')
  const out=new Set()
  for(const t of desc.match(/[a-z][a-z0-9-]{2,}/g)||[]){
   if(t.length>=3&&!descStop.has(t)&&!generic.has(t))out.add(t)
  }
  return [...out]
 }
 function features(r){
  const map=new Map()
  for(const t of topicsOf(r))map.set('#'+t,generic.has(t)?.12:2.6)
  for(const t of repoTags(r))if(t.length>=2&&!['有 APK','开发工具','GitHub'].includes(t))map.set(':'+t,nativePlatforms.has(t)?.12:1.15)
  for(const t of descTokens(r))map.set('w:'+t,.9)
  return map
 }
 function similar(r,rows){
  const pool=new Map()
  for(const x of rows){
   if(!validKey(x?.n)||keyOf(x)===keyOf(r)||choice(x)===-1)continue
   pool.set(keyOf(x),x)
  }
  const main=features(r),mainClusters=clustersOf(r),mainCIds=new Set(mainClusters.map(c=>c.id))
  const freq=new Map(),mapped=[]
  for(const x of pool.values()){
   const f=features(x)
   for(const t of f.keys())if(main.has(t))freq.set(t,1+(freq.get(t)||0))
   mapped.push([x,f,clustersOf(x)])
  }
  const rawScored=[]
  for(const [x,f,xClusters] of mapped){
   let total=0,best=0,why='',specificTopics=0,specificWords=0
   const sharedClusters=xClusters.filter(c=>mainCIds.has(c.id))
   if(sharedClusters.length){
    total+=sharedClusters.length*4.2
    best=4.2;why='@'+clusterLabel(sharedClusters[0])
   }
   for(const [t,v] of main){
    if(!f.has(t))continue
    const isSpecTopic=t[0]==='#'&&!generic.has(t.slice(1))
    const isSpecTag=t[0]===':'&&!nativePlatforms.has(t.slice(1))
    const isSpecWord=t.startsWith('w:')
    if(isSpecTopic||isSpecTag)specificTopics++
    if(isSpecWord)specificWords++
    const points=v*f.get(t)*(1+Math.log((pool.size+1)/((freq.get(t)||0)+1)))
    total+=points
    if((isSpecTopic||isSpecTag||isSpecWord)&&points>best){best=points;why=t}
   }
   // Require strong domain overlap: shared functional cluster, OR specific topic + corroboration, OR >=3 specific words.
   if(!sharedClusters.length&&!(specificTopics>=1&&(specificTopics+specificWords>=2))&&specificWords<3)continue
   // Penalize candidates that clearly belong to a different functional domain.
   if(mainClusters.length&&xClusters.length&&!sharedClusters.length)total*=.32
   if(r.c&&x.c&&r.c===x.c)total*=1.12
   const score=total/Math.sqrt(Math.max(4,f.size))
   if(score<.82||!why)continue
   const cleanWhy=why[0]==='@'?why.slice(1):why[0]==='#'?(labelForTopic(why.slice(1))||why.slice(1)):why.replace(/^[:w]:?/,'')
   rawScored.push({item:x,label:cleanWhy,score,shared:sharedClusters.length})
  }
  rawScored.sort((a,b)=>b.score-a.score||(b.item.s||0)-(a.item.s||0)||a.item.n.localeCompare(b.item.n))
  const strict=rawScored.filter(x=>x.score>=1.08||x.shared>0)
  return (strict.length>=2?strict:rawScored).slice(0,14)
 }
 const relatedCache=new Map()
 async function showSimilar(r,area,alive,translate,backTo){
  const local=[...seed,...android,...readList('publicPool24').filter(validCandidate),...publicPool,...items]
  const specTopics=topicsOf(r).filter(t=>!generic.has(t))
  const specClusters=clustersOf(r)
  const specWords=descTokens(r).slice(0,2)
  const queryParts=specTopics.length>=2?['topic:'+specTopics[0],'topic:'+specTopics[1]]:specTopics.length===1?['topic:'+specTopics[0],...(specClusters[0]?.q&&specClusters[0].q!==specTopics[0]?[specClusters[0].q]:specWords[0]?[specWords[0]]:[])]:specClusters.length?[specClusters[0].q,...(specWords[0]?[specWords[0]]:[])]:specWords
  const searchSpec=queryParts.join(' ').trim()
  const cacheKey=searchSpec||keyOf(r)
  const box=document.createElement('div'),info=document.createElement('p')
  box.className='similarList';info.className='similarStatus'
  area.replaceChildren(box,info)
  const isZh=()=>/^zh/i.test(String(typeof target==='string'?target:'zh'))
  function paint(more=[]){
   const matches=similar(r,[...local,...more])
   box.replaceChildren()
   for(const {item,label} of matches){
    const b=resultRow(item,false),main=b.querySelector('.resultMain')||b
    const description=b.querySelector('p')
    description.textContent=cardIntro(item)
    if(needs(description.textContent))description.className='translateText'
    const _at=typeof askT==='function'?askT():null
    const why=document.createElement('span')
    why.className='reason';why.textContent=(_at?.similarReason||'核心相似点 · ')+label;main.append(why)
    main.onclick=()=>{
     const offset=$('sheet').scrollTop
     detail(item,0,()=>{
      detail(r,4,backTo)
      requestAnimationFrame(()=>{$('sheet').scrollTop=offset})
     })
    }
    box.append(b)
   }
   const _atS=typeof askT==='function'?askT():null
   info.textContent=matches.length?(_atS?.similarMatched||'已按核心功能与细分领域精准匹配'):(_atS?.similarEmpty||'本机暂无高度同类项目，可点下方按钮去 GitHub 查找')
   translate()
   return matches.length
  }
  const cached=relatedCache.get(cacheKey)
  if(cached&&Date.now()-cached.time<600000){paint(cached.rows);return}
  const localCount=paint()
  if(!searchSpec)return
  if(restrictedSearch){info.textContent=isZh()?'GitHub 搜索受限，只显示本机匹配':'GitHub search limited — showing local matches';return}
  const moreLabel=()=>isZh()?'在 GitHub 上找更多同类':'Find more on GitHub'
  const runRemote=async(btn)=>{
   if(!alive())return
   if(btn){btn.disabled=true;btn.textContent=isZh()?'正在查找…':'Searching…'}
   else info.textContent=isZh()?'正在 GitHub 精准匹配同类项目…':'Matching similar projects on GitHub…'
   try{
    const data=await json('/search?q='+encodeURIComponent(searchSpec+' archived:false stars:>30')+'&sort=stars&per_page=24&page=1')
    if(!alive())return
    if(!Array.isArray(data.items)){info.textContent=searchFailure(data);if(btn)btn.remove();return}
    const rows=data.items.filter(x=>validKey(x.full_name)&&!x.private&&!x.archived).map(x=>shape(x,'同类'))
    if(relatedCache.size>=24)relatedCache.delete(relatedCache.keys().next().value)
    relatedCache.set(cacheKey,{time:Date.now(),rows})
    if(btn)btn.remove()
    paint(rows)
   }catch{
    if(btn){btn.disabled=false;btn.textContent=isZh()?'重新查找':'Retry'}
    else{
     const retry=document.createElement('button')
     retry.className='similarMore';retry.textContent=moreLabel()
     retry.onclick=()=>runRemote(retry)
     area.append(retry)
    }
   }
  }
  if(localCount<5){runRemote(null);return}
  const more=document.createElement('button')
  more.className='similarMore'
  more.textContent=moreLabel()
  area.append(more)
  more.onclick=()=>runRemote(more)
 }
 return {init,recordInstallers,labels,candidates,androidPreview,readStores,reorder,showSimilar}
})()
