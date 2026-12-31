// Only included in the compatibility build. Fill APIs used by the UI.
;(function(){
 function install(obj,key,fn){
  if(!(key in obj))Object.defineProperty(obj,key,{configurable:true,writable:true,value:fn})
 }
 install(window,'globalThis',window)
 install(window,'queueMicrotask',fn=>Promise.resolve().then(fn).catch(e=>setTimeout(()=>{throw e},0)))
 install(String.prototype,'trimStart',String.prototype.trimLeft)
 install(String.prototype,'trimEnd',String.prototype.trimRight)
 install(String.prototype,'matchAll',function*(pattern){
  const str=String(this)
  const re=pattern instanceof RegExp?new RegExp(pattern.source,pattern.flags):new RegExp(pattern,'g')
  if(!re.global)throw new TypeError('matchAll requires a global regex')
  re.lastIndex=pattern instanceof RegExp?pattern.lastIndex:0
  let m
  while((m=re.exec(str))!==null){
   yield m
   if(!m[0])re.lastIndex+=re.unicode&&str.codePointAt(re.lastIndex)>0xffff?2:1
  }
 })
 install(Array.prototype,'flat',function(depth=1){
  const out=[]
  this.forEach(v=>{if(depth>0&&Array.isArray(v))out.push(...v.flat(depth-1));else out.push(v)})
  return out
 })
 install(Array.prototype,'flatMap',function(fn,ctx){return this.map(fn,ctx).flat()})
 install(Object,'fromEntries',pairs=>{
  const out={}
  for(const [k,v] of pairs)Object.defineProperty(out,k,{value:v,enumerable:true,configurable:true,writable:true})
  return out
 })
 install(Element.prototype,'toggleAttribute',function(name,force){
  const enable=arguments.length<2?!this.hasAttribute(name):!!force
  if(enable){if(!this.hasAttribute(name))this.setAttribute(name,'')}
  else this.removeAttribute(name)
  return enable
 })
 for(const prototype of [Element.prototype,DocumentFragment.prototype]){
  install(prototype,'replaceChildren',function(...nodes){
   const fragment=document.createDocumentFragment()
   fragment.append(...nodes)
   this.textContent=''
   this.appendChild(fragment)
  })
 }
})()
