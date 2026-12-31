// Read public GitHub discussion feeds and show public posts without opening another app.
// Remote markup is parsed in an inert template. Only sanitized Markdown is rendered by the reader.
const publicForum=(()=>{
 const mem=new Map(), pending=new Map()
 const plain=node=>(node?.textContent||'').replace(/\s+/g,' ').trim()
 function inert(text){
  const t=document.createElement('template')
  t.innerHTML=text
  return t.content
 }
 function numberOf(link,name){
  try{
   const u=new URL(link,'https://github.com/')
   if(u.origin!=='https://github.com')return 0
   const prefix='/'+name.toLowerCase()+'/discussions/'
   const path=u.pathname.toLowerCase()
   if(!path.startsWith(prefix)||!/^[1-9][0-9]{0,8}$/.test(path.slice(prefix.length)))return 0
   return Number(path.slice(prefix.length))
  }catch{return 0}
 }
 function listFromAtom(raw,name){
  if(/<!DOCTYPE/i.test(raw))return []
  const xml=new DOMParser().parseFromString(raw,'application/xml')
  if(xml.documentElement.localName!=='feed')return []
  const records=new Map()
  for(const entry of xml.getElementsByTagNameNS('*','entry')){
   const elem=tag=>entry.getElementsByTagNameNS('*',tag)[0]
   const number=Array.from(entry.getElementsByTagNameNS('*','link')).map(el=>numberOf(el.getAttribute('href'),name)).find(Boolean)
   const title=plain(elem('title'))
   if(!number||!title)continue
   const author=plain(elem('name')),body=elem('content')?.textContent||''
   records.set(number,{number,title,author:{login:author},body:body.slice(0,75000),publicPost:true,html:elem('content')?.getAttribute('type')==='html'})
  }
  return [...records.values()]
 }
 function listFromPage(text,name){
  const page=inert(text),records=new Map()
  for(const a of page.querySelectorAll('a[href*="/discussions/"]')){
   const number=numberOf(a.getAttribute('href'),name),title=plain(a)
   if(!number||!title||/^(#?\d+|\d+ (comments?|replies))$/i.test(title)||records.has(number))continue
   const author=plain(a.closest('.Box-row,[id^=discussion-],article')?.querySelector('a.author'))
   records.set(number,{number,title,author:{login:author},publicPost:true})
  }
  return [...records.values()].slice(0,30)
 }
 function readPosts(text,issue){
  const page=inert(text),rows=[]
  const root=page.querySelector('main')||page
  const bodySelector='.js-comment-body,.comment-body,.markdown-body,[data-testid="markdown-body"]'
  for(const b of root.querySelectorAll(bodySelector)){
   if(b.parentElement?.closest(bodySelector)||!plain(b)&&!b.querySelector('img'))continue
   const post=b.closest('.timeline-comment,.discussion-comment,.js-comment,.js-comment-container,[id^="discussioncomment-"],[data-testid="comment"]')
   if(!post&&rows.length&&b.matches('.markdown-body')&&!b.matches('.comment-body,.js-comment-body'))continue
   const login=plain(post?.querySelector('a.author,[data-testid="author"],.author'))||(!rows.length?issue.author?.login:'')
   rows.push({body:b.innerHTML.trim().slice(0,120000),author:{login},publicPost:true,html:true,nested:!!b.closest('.discussion-comment-replies,.js-discussion-comment-replies')})
   if(rows.length>=100)break
  }
  return rows
 }
 let waitUntil=0
 async function request(path){
  if(Date.now()<waitUntil)throw Object.assign(Error('forum'),{code:429})
  const s=await get('/forum/'+path)
  if(s[0]==='{'){
   const {status:code,retry}=JSON.parse(s)
   if(code===429)waitUntil=Date.now()+Math.max(Number(retry)||0,60)*1000
   throw Object.assign(Error('forum'),{code})
  }
  return s
 }
 async function download(name,issue){
  const base=name+'/discussions'
  if(!issue){
   let rows=[]
   try{rows=listFromAtom(await request(base+'.atom'),name)}
   catch(e){if(e.code===429||e.code===403)throw e}
   if(!rows.length)rows=listFromPage(await request(base),name)
   return {rows}
  }
  let rows=[]
  try{rows=readPosts(await request(base+'/'+issue.number),issue)}
  catch(e){if(!issue.body)throw e}
  if(!rows.length&&issue.body)return {rows:[issue],partial:true}
  return {rows}
 }
 async function load(name,issue){
  if(!validKey(name)||issue&&!/^[1-9][0-9]{0,8}$/.test(issue.number))throw Error('invalid')
  const k=name+':'+(issue?.number||0)
  const prev=mem.get(k)
  if(prev&&Date.now()-prev.time<300000)return prev.data
  if(pending.has(k))return pending.get(k)
  const job=download(name,issue).then(data=>{
   if(data.rows.length&&!data.partial&&data.rows.reduce((n,r)=>n+(r.body?.length||0),0)<480000){
    if(mem.size>=16)mem.delete(mem.keys().next().value)
    mem.set(k,{time:Date.now(),data})
   }
   return data
  }).finally(()=>pending.delete(k))
  pending.set(k,job)
  return job
 }
 return {load}
})()
