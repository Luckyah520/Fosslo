const fs=require('node:fs'),assert=require('node:assert/strict')
const s=fs.readFileSync('assets/index.html','utf8')
const body=s.slice(s.indexOf('const topicLocales='),s.indexOf('const profileDomains='))+s.slice(s.indexOf('const platformMap='),s.indexOf('const manualInfo='))
const locales=['zh-CN','zh-TW','en','ja','ko','fr','de','es','ru','pt','it','pt-PT']
const checkCode=()=>{
 const brands={'epic-game':'Epic Games','epic-games':'Epic Games','nodejs':'Node.js',cpp:'C++','csharp':'C#','oddbrand-kit':'oddbrand-kit'}
 for(const lang of locales){
  for(const [k,v] of Object.entries(brands))assert.equal(labelForTopic(k,lang),v)
  for(const alias of ['add-free','no-ads','ads-free','adfree','ad_free'])assert.equal(labelForTopic(alias,lang),labelForTopic('ad-free',lang),lang+' '+alias)
  for(const slug of ['file-sync','game-development','file-backup','anime-player','content-filtering','android-app','gamepad','ad-blocking','system-prompts-leaks','ai-tools','screen-recording'])assert.notEqual(labelForTopic(slug,lang),slug,lang+' '+slug)
  assert.notEqual(labelForTopic('animal',lang),labelForTopic('anime',lang))
 }
 assert.equal(labelForTopic('anime','zh-CN'),'动漫')
 assert.equal(labelForTopic('ad-free','zh-CN'),'无广告')
 assert.equal(labelForTopic('ai','fr'),'IA')
 assert.equal(labelForTopic('mouse','pt-PT'),'Rato')
 assert.equal(labelForTopic('robotics','en'),'Robotics')
 assert.notEqual(labelForTopic('bot','ja'),labelForTopic('robotics','ja'))
 const slugs=new Set()
 for(const [aliases,...labels] of topicRows){
  assert.equal(labels.length,locales.length,aliases)
  for(const slug of aliases.split(' ')){
   assert(!slugs.has(slug)&&slug,slug)
   slugs.add(slug)
   for(const [index,lang] of locales.entries()){
    const label=labelForTopic(slug,lang)
    assert.equal(labels[index],label,lang+' '+slug)
    assert(label&&label.trim()===label,lang+' '+slug)
    if(!['ja','zh-CN','zh-TW'].includes(lang))assert(!/[一-鿿]/.test(label),lang+' '+slug)
   }
  }
 }
 assert(slugs.size>800)
 console.log('PASS',slugs.size,'topic slugs ×',locales.length,'locales + brands and aliases')
}
new Function('assert','locales',body+'\n('+checkCode.toString()+')()')(assert,locales)
