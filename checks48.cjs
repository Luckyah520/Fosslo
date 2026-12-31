const assert=require('node:assert/strict'),html=require('fs').readFileSync('assets/index.html','utf8')
const code=html.slice(html.indexOf('function syncDislikedUI()'),html.indexOf('function refreshLikes('))
const nodes={},$=id=>nodes[id]??={hidden:true,classList:{toggle(){},remove(){}}},ls={}
const simulate=new Function('$','ls','assert',`
let tab="喜欢",votes=[{n:'Example/Skip',vote:-1},{n:'Example/Like',vote:1}]
const esc=String,keyOf=r=>r.n.toLowerCase(),say=()=>{}
${code}
syncDislikedUI()
assert.equal($('dislikedBtn').hidden,false)
$('dislikedBtn').onclick()
assert.equal($('dislikedMini').hidden,false)
assert.match($('dislikedList').innerHTML,/Example\\/Skip/)
$('dislikedList').onclick({target:{closest:()=>({dataset:{undo:'Example/Skip'}})}})
assert.deepEqual(JSON.parse(ls.swipeVotes),[{n:'Example/Like',vote:1}])
assert.equal($('dislikedTotal').textContent,'0 项')
tab='推荐';syncDislikedUI()
assert($('dislikedMini').hidden&&$('dislikedBtn').hidden)
`)
simulate($,ls,assert)
console.log('PASS skipped-list undo, other votes retained, closes on navigation')
