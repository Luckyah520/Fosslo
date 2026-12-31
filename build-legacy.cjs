// Compile just the WebView entry page and its allowlisted classic scripts.
// Keep the modern assets intact. Never copy the source tree into build-web.
const fs = require('node:fs')
const assert = require('node:assert/strict')
const esbuild = require('esbuild')
const acorn = require('acorn')
const out='build-web/legacy/'
fs.mkdirSync(out,{recursive:true})
function compile(src,name){
  // This Unicode property was introduced after the target regex grammar.
  // Here it is used only for trimming decorative emoji in summaries.
  src=src.replaceAll('\\p{Extended_Pictographic}', '\\p{Emoji_Presentation}\\u2600-\\u27bf')
  const result=esbuild.transformSync(src,{target:'es2018',charset:'utf8',legalComments:'inline',sourcefile:name})
  assert.equal(result.warnings.length,0,JSON.stringify(result.warnings))
  acorn.parse(result.code,{ecmaVersion:2018})
  return result.code
}
let page=fs.readFileSync('assets/index.html','utf8')
const files=Array.from(page.matchAll(/<script src="\/([\w.-]+\.js)"><\/script>/g),m=>m[1])
assert.deepEqual(files.sort(),['briefing.js','community.js','discovery.js','marked.js','offline.js','purify.js'])
for(const file of files){
  const raw=fs.readFileSync('assets/'+file,'utf8')
  fs.writeFileSync(out+file,compile(raw,file))
}
const shim=compile(fs.readFileSync('legacy-shims.js','utf8'),'legacy-shims.js')
let count=0
page=page.replace(/<script>([\s\S]*?)<\/script>/g,(_,src)=>{
  count++
  const code=compile(src,'index.html')
  assert.doesNotMatch(code,/<\/script/i)
  return '<script>'+code+'</script>'
})
assert.equal(count,1)
page=page.replace('</style>',String.raw`@supports not (width:min(1px,2px)){
#legalGate{width:92vw;max-width:440px}
}
</style><script>`+shim+'</script>')
// Expand the zero inset shorthand on engines which predate it.
page=page.replace(/([;{])inset:0(?=[;}])/g,'$1top:0;right:0;bottom:0;left:0')
fs.writeFileSync(out+'index.html',page)
console.log('ES2018 OK: index.html + shims + '+files.length+' classic scripts')
