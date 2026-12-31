const fs=require('fs'),vm=require('vm'),assert=require('assert')
const src=fs.readFileSync('assets/index.html','utf8')
let writes=0,y=0,id=0,now=0,queue=new Map()
const deck={clientHeight:600,scrollHeight:3000,children:Array.from({length:5},()=>({style:{},querySelector:()=>({style:{}})})),dataset:{},classList:{contains:()=>true,remove(){}},get scrollTop(){return y},set scrollTop(v){writes++;y=v}}
const ctx={deck,reduced:()=>false,canRemix:()=>false,performance:{now:()=>now},requestAnimationFrame:f=>{queue.set(++id,f);return id},cancelAnimationFrame:i=>queue.delete(i),visibleDigest(){},afterPage(){}}
vm.runInNewContext(src.slice(src.indexOf('let settleFrame='),src.indexOf('function cancelPaging()')),ctx)
function frame(){now+=16;let q=[...queue.values()];queue.clear();q.forEach(f=>f(now))}
for(let dir of [1,-1]){
 let g={base:y,origin:y/600,y:350,lastY:350,lastAt:now,speed:0,h:600,max:2400}
 writes=0
 for(let i=1;i<=4;i++){now+=3;ctx.dragPage(g,{clientY:350-dir*i*42})}
 frame();assert.equal(writes,0,'drag must not scroll');assert(deck.children[g.origin].style.transform.includes((-dir*168)+'px'))
 ctx.dragPage(g,{clientY:350-dir*190});ctx.settlePage(g,false)
 for(let i=0;i<25;i++)frame()
 assert.equal(y,g.base+dir*600);assert.equal(queue.size,0);assert.equal(writes,1);assert(deck.children.every(c=>!c.style.transform))
}
console.log('PASS up/down frame coalescing and snap')

assert(ctx.pageDuration(360,600,3)<ctx.pageDuration(360,600,.5));assert(ctx.pageDuration(360,600,3)<170)
