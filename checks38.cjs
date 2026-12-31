// Exercise the real search UI and cache with a stub transport. No network or account access.
const fs=require('node:fs'),assert=require('node:assert/strict')
const src=fs.readFileSync('assets/index.html','utf8')
function region(a,b){
 const i=src.indexOf(a),j=src.indexOf(b,i+1)
 assert(i>=0&&j>i,a)
 return src.slice(i,j)
}
const code=[
 "const target='zh-CN';",region('function projectText(', 'function measureExcerpt('),
 region('const get=async path','function say('),
 region('function shape(', '\n'),
 region('const validKey=n=>','const canRemix='),
 region('function resultRow(', "$('nextPage').onclick="),
 src.includes('function skipEnglishModel(')?region('function skipEnglishModel(','async function tr('):''
].join('\n')
async function test(){
 const els={},$=id=>els[id]??=( {rows:[],get childElementCount(){return this.rows.length},replaceChildren(...r){this.rows=r},append(...rows){this.rows.push(...rows)}} )
 const seed=[{n:'owner/ext',c:'插件',d:'拦截广告'},{n:'localsend/localsend',c:'安卓',d:'传文件'}]
 const channels={'推荐':'','安卓':'android-app','插件':'browser-extension'},names=Object.keys(channels)
 const ls={},repoMark='',esc=String,count=()=>'',needs=()=>false,server={status:422,searchRestricted:true}
 const document={createElement:()=>({})},Discovery={candidates:()=>[]},repoTags=r=>[r.c]
 const readList=()=>[],offline={},items=[],votes=[],keyOf=r=>r.n.toLowerCase(),quotaMessage=()=> '额度已用完'
 let quotaCheck=null,searchQuery='topic:browser-extension',searchSeq=0,searchPageNo=1,calls=0
 const fetch=async(path,opts)=>{assert.equal(opts.headers['X-Star-Slot'],undefined);calls++;return {text:async()=>JSON.stringify(server)}}
 const q=$('resultTitle'),out=$('results'),msg=$('searchStatus')
 await moreResults()
 assert.match(q.textContent||'',/本机/,'422 flagged should show local results')
 assert.equal(out.rows.length,1)
 assert.match(out.rows[0].innerHTML,/ext/)
 assert.doesNotMatch(out.rows[0].innerHTML,/localsend/)
 assert.equal(calls,1)
 searchQuery='LOCALSEND';out.replaceChildren()
 await moreResults()
 assert.equal(calls,1,'No request while restricted')
 assert.equal(out.rows.length,1)
 assert.match(out.rows[0].innerHTML,/localsend/)
 delete server.status;delete server.searchRestricted
 server.items=[{full_name:'abc/hello',visibility:'public',stargazers_count:81},{full_name:'abc/secret',private:true}]
 await moreResults(true)
 assert.equal(calls,2);assert.match(q.textContent,/搜索结果/);assert.equal(out.rows.length,1)
 searchPageNo=1;out.replaceChildren();await moreResults()
 assert.equal(calls,2,'warm search')
 assert.equal(out.rows.length,1)
 searchPageNo=1;out.replaceChildren();searchQuery='different'
 delete server.items;Object.assign(server,{status:429})
 await moreResults()
 assert.match($('searchNotice').rows[0].textContent,/额度已用完/)
 assert.equal(calls,3)
 await moreResults()
 assert.equal(calls,4,'429 is not cached as success')
 server.status=408;await moreResults()
 assert.match($('searchNotice').rows[0].textContent,/超时/)
 server.status=422;await moreResults()
 assert.match(msg.textContent,/搜索条件/)
 assert.equal(calls,6)
 assert.equal(skipEnglishModel('Android y web no crean enlace'),true)
 assert.equal(skipEnglishModel('Desde el cel con android intento conectar a las web'),true)
 assert.equal(skipEnglishModel('Para enviar del móvil a Debian sin instalar nada'),true)
 assert.equal(skipEnglishModel('Use Android and the web to connect to your laptop.'),false)
 assert.equal(skipEnglishModel('No changes are needed for this version.'),false)
 console.log('0.38 search UI, request count, errors, cache, offline translation guards passed')
}
const run=new Function('assert',test.toString().replace('async function test(){','async function test(){\n'+code+'\n')+'\nreturn test()')
run(assert).catch(e=>{console.error(e);process.exitCode=1})
