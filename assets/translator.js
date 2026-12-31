async function makeEngine(bytes,target){
 const m=await new Promise((resolve,reject)=>{
  let module=loadBergamot({wasmBinary:bytes.wasm,print:()=>{},printErr:()=>{},onAbort:reject,onRuntimeInitialized(){queueMicrotask(()=>resolve(module))}})
 })
 const alloc=(src,n=64)=>{const x=new m.AlignedMemory(src.byteLength,n);x.getByteArrayView().set(new Uint8Array(src));return x}
 const model=alloc(bytes.model,256),lex=alloc(bytes.lex),voc=new m.AlignedMemoryList()
 if(bytes.vocab)voc.push_back(alloc(bytes.vocab))
 else{voc.push_back(alloc(bytes.srcvocab));voc.push_back(alloc(bytes.trgvocab))}
 const config=`beam-size: 1
normalize: 1.0
word-penalty: 0
cpu-threads: 0
gemm-precision: int8shiftAlphaAll
skip-cost: true
alignment: soft
quiet: true
quiet-translation: true
max-length-break: 100
mini-batch-words: 256
workspace: 64
max-length-factor: 2.0
`
 const service=new m.BlockingService({cacheSize:0})
 const lang=new m.TranslationModel('en',target==='zh-CN'?'zh-Hans':target,config,model,lex,voc,null)
 return function translate(text){
  let input=new m.VectorString(),opt=new m.VectorResponseOptions(),results,res
  try{
   input.push_back(text)
   opt.push_back({alignment:false,html:false,qualityScores:false})
   results=service.translate(lang,input,opt)
   res=results.get(0)
   return res.getTranslatedText()
  }finally{res?.delete?.();results?.delete();opt.delete();input.delete()}
 }
}



let translateLocal
// Keep opaque spans out of the English model. On suspicious output retain the source.
function safeTranslation(source,translate){
 const bad=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffd\uE000-\uF8FF]|\p{Cs}|(?:Ã.|Â.|â€|ðŸ){2}|(\S)\1{5,}|(.{2,18}?)\2{4,}/u
 function sentence(raw){
   const input=raw.trim()
   if(!/[a-z]{2,}/i.test(input)||bad.test(input))return raw
   if(!/\s/.test(input)&&(/^[A-Z\d-]{2,6}$/.test(input)||/[\/_:@]/.test(input)||/[a-z][A-Z]/.test(input)))return raw
   if(input.length>320){
     const head=input.slice(0,320)
     const cut=Math.max(head.lastIndexOf('. '),head.lastIndexOf('! '),head.lastIndexOf('? '),head.lastIndexOf('; '))
     const end=cut>90?cut+1:head.lastIndexOf(' ')
     if(end<1)return raw
     return raw.replace(input,()=>sentence(input.slice(0,end))+sentence(input.slice(end)))
   }
   const out=translate(/^[A-Z ]{7,}$/.test(input)?input.toLowerCase():input).trim()
   if(!out||bad.test(out)||out.length>input.length*3+12||out.length<input.length*.08)return raw
   const numbers=x=>x.match(/\d+/g)?.sort().join('|')||''
   const calendar=input.replace(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/g,m=>String(1+'January February March April May June July August September October November December'.split(' ').indexOf(m)))
   if(numbers(input)!==numbers(out)&&numbers(calendar)!==numbers(out)){
    const pieces=input.split(/(?<=[.?!;])\s+(?=[A-Z])/)
    if(pieces.length>1)return raw.replace(input,()=>pieces.map(sentence).join(' '))
    if(!/\d/.test(input))return raw
    return raw.split(/(\d+(?:[.,:/-]\d+)*)/).map((part,i)=>i%2?part:sentence(part)).join('')
   }
   return raw.replace(input,()=>out)
 }
 const protectedParts=/(\x60[^\x60\n]*\x60|https?:\/\/[^\s]+|[\w.+-]+@[\w.-]+|[\w.-]+(?:[\/_][\w.-]+)+|(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}\b|(?:\p{Script=Han}|[\u3000-\u303f\uff00-\uffef]|[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Cyrillic}])+|[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D]+|\r?\n)/gu
 const parts=source.replace(/\b(additions|updates|features)\/(changes|fixes|updates)\b/gi,'$1 / $2').split(protectedParts)
 return parts.map((part,i)=>{
   if(i%2)return part
   const out=sentence(part),t=out.trim()
   if(t.length>=2&&/^[\p{Script=Han}]+$/u.test(t)&&(parts[i+1]?.startsWith(t)||parts[i-1]?.endsWith(t)))return ''
   return out
 }).join('')
}
self.onmessage=async({data})=>{
 try{
   if(data.bytes){
     translateLocal=await makeEngine(data.bytes,data.target)
     self.postMessage({id:0,ready:true})
   }else self.postMessage({id:data.id,out:safeTranslation(data.text,translateLocal)})
 }catch(e){self.postMessage({id:data.id,error:String(e).slice(0,120)})}
}