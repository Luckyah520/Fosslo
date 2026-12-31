// Offline checks for the discovery and discussion logic. No credentials or live requests.
const fs=require('fs')
const load=n=>fs.readFileSync('assets/'+n,'utf8')
const source=load('index.html'),catalog=load('discovery.js'),forum=load('community.js')
function part(a,b){
 const start=source.indexOf(a),end=source.indexOf(b,start)
 if(start<0||end<0)throw Error('Missing source near '+a)
 return source.slice(start,end)
}
const blocks=[
 part('const channels=', 'const names='),
 part('const keyOf=r=>','function recommend('),
 part('const topicLocales=', 'const profileDomains='),
 part('const platformMap=', 'const manualInfo='),
 part('const manualInfo=', 'function tagMarkup('),
 part('const validKey=n=>','let recentFeed='),
 part('const topicPages=', 'function mixUnseen('),
 part('function protectProjectNames(', 'function planInline('),
 part('function markdown(raw,r,', 'function detail(i,'),
 catalog.replace('return {init,recordInstallers','return {similar,parseAndroid,parseStores,reranked,rememberPosition,init,recordInstallers'),
 forum.replace('return {load}', 'return {load,numberOf}')
]
const mocks=String.raw`
 const ls={},readList=k=>ls[k]||[],persistList=(k,a)=>ls[k]=a
 let gen=1,votes=[],stars=[],items=[],observer=null
 const deck={dataset:{group:'1'},scrollTop:0,clientHeight:100,querySelectorAll:()=>[],querySelector:()=>({querySelectorAll:()=>[]})}
 function watchTags(){} function preview(){} function slide(){return ''}
 const aiLangOk=()=>true,usePack=()=>false,useAI=()=>false,document={createElement:()=>({append(){}}),createTreeWalker:()=>({nextNode:()=>null})},NodeFilter={SHOW_TEXT:4}
 let sanitized='',markedCalled=false
 const DOMPurify={sanitize:html=>{sanitized=html;return {querySelectorAll:()=>[]}}}
 const marked={parse:s=>{markedCalled=true;return s}}
 const bound=(n,lo,hi)=>Math.min(hi,Math.max(lo,n))
`
function checks(){
 let count=0
 const verify=(ok,label)=>{if(!ok)throw Error(label);count++}
 const project=(n,t,c='')=>({n,t,c,d:'',l:''})
 const base=project('alpha/current',['photo-gallery'],'安卓')
 const next=project('beta/next',['games'])
 const match=project('gamma/viewer',['photo-gallery'],'安卓')
 const diff=project('delta/mixer',['music'])
 const diff2=project('extra/other',['network'])
 stars=[{...base,newStar:false}]
 verify(weights().size===0,'old stars ignored')
 votes=[{...base,vote:1}]
 verify(weights().get('photo-gallery')>0,'right swipe')
 items=[base,next,diff,diff2,match]
 const old=items.slice()
 const undo=Discovery.reorder(0,base,1)
 verify(items[0]===base&&items[1]===next&&items[2]===match,'next card stable, following item matched')
 undo()
 verify(items.every((r,i)=>old[i]===r),'undo restores order')
 votes[0].vote=-1
 verify(Discovery.reranked([match,diff],base,-1,next)[0]===diff,'left swipe')
 const w=JSON.stringify([...weights()])
 deck.scrollTop=300; Discovery.rememberPosition();deck.scrollTop=0
 verify(!Discovery.reorder(0,base,-1)&&items[2]===diff,'viewed items stable')
 verify(JSON.stringify([...weights()])===w,'scroll not a vote')
 votes=[]
 const duplicates=[base,match,{...match,n:match.n.toUpperCase()},diff,{n:'invalid'}]
 verify(Discovery.similar(base,duplicates).length===1,'same project, duplicate and unrelated filtered')
 votes=[{...match,vote:-1}]
 verify(!Discovery.similar(base,duplicates).length,'dislikes excluded from similar')
 const rows=Array(24).fill({})
 advanceTopic('one',1,{items:rows,total_count:48})
 advanceTopic('two',1,{items:[],total_count:0})
 verify(topicPages.get('one')===2&&topicPages.get('two')===1,'independent cursors')
 advanceTopic('one',2,{items:rows,total_count:48})
 verify(topicPages.get('one')===1,'wrap exact multiples')
 for(let i=0;i<110;i++)advanceTopic('tag'+i,1,{items:rows,total_count:1000})
 verify(topicPages.size===96&&ls.mixPages33.length===96,'bounded storage')
 const repos={fullName:'test/app',hasInstallersAndroid:true,platformReleases:{android:{publishedAt:new Date().toISOString()}}}
 const data={platform:'android',repositories:[repos,repos,{...repos,fullName:'../../invalid'},{...repos,archived:true,fullName:'bad/archive'},{...repos,hasInstallersAndroid:false,fullName:'bad/build'}]}
 const android=Discovery.parseAndroid(data)
 verify(android.length===1&&!Discovery.labels(android[0]).includes('有 APK'),'catalog entry is not proof of APK')
 const yaml=['    - name: addon','      source: https://github.com/mock/addon','      stores:','        firefox: https://addons.mozilla.org/firefox/addon/example/','        chrome: https://not-google.invalid/detail/example','    - name: other','      stores:','        edge: https://microsoftedge.microsoft.com/addons/detail/x'].join('\n')
 const stores=Discovery.parseStores(yaml)
 verify(JSON.stringify(stores)==='[["mock/addon",["Firefox"]]]','registry host and project scope')
 const testAsset=href=>Discovery.recordInstallers(android[0],[{assets:[{name:'file.apk',browser_download_url:href}]}])
 testAsset('https://github.com/other/repo/releases/download/v1/file.apk')
 verify(!Discovery.labels(android[0]).length,'wrong repository cannot assert APK')
 testAsset('https://github.com/test/app/releases/download/v1/file.apk')
 verify(Discovery.labels(android[0]).includes('有 APK'),'verified release APK')
 const html='    <p dir="auto">Message</p>\n<pre><code>some code</code></pre>'
 markdown(html,base,'',true)
 verify(!markedCalled&&sanitized===html,'already formatted replies skip Markdown and still reach DOMPurify')
 markdown('## heading',base)
 verify(markedCalled&&sanitized==='## heading','ordinary README still rendered via Markdown')
 verify(publicForum.numberOf('https://github.com/user/app/discussions/123','user/app')===123,'discussion link')
 verify(publicForum.numberOf('https://github.com/user/other/discussions/123','user/app')===0,'different repository')
 verify(publicForum.numberOf('https://example.com/user/app/discussions/123','user/app')===0,'different site')
 return count
}
console.log('Checks passed:',new Function([mocks,...blocks,'return ('+checks.toString()+')()'].join('\n'))())
