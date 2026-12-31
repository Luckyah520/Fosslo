const assert=require('node:assert/strict'),html=require('fs').readFileSync('assets/index.html','utf8')
const api=new Function('common',html.slice(html.indexOf('const inlinePlans='),html.indexOf('function markdown('))+';return {translatedParts,polishChinese}')({})
const p=api.polishChinese
assert.equal(p('Do not delete the file','删除文件。'),'')
assert.equal(p('Choose port 8080','选择端口 80。'),'')
assert.equal(p('Do not delete the file','请勿删除文件。'),'请勿删除文件。')
assert.equal(p('ImageSharp is a library','一款图形库。'),'ImageSharp 是一款图形库。')
const slot={cloneNode(){return '链接'}}
assert.deepEqual(api.translatedParts('详情见【1】。',[slot]),['详情见','链接','。'])
for(const s of ['详情见【2】','【1】【1】','详情见'])assert.equal(api.translatedParts(s,[slot]),null)
assert.equal(p('Our samples demonstrate common activities','演示常见的活动。'),'演示常用操作。')
assert.equal(p('A library with low-level building blocks','带有低级构建块的库'),'带有底层组件的库')
assert.equal(p('ImageSharp is a library','ImageSharp 这是一个库。'),'ImageSharp 是一个库。')
console.log('PASS inline slots, product name, technical wording, numbers and negation')