const fs=require('fs'),assert=require('node:assert/strict')
const h=fs.readFileSync('assets/index.html','utf8')
const {pictureList,mediaUrl}=new Function(h.slice(h.indexOf('const siteImages='),h.indexOf('function loadPicture('))+';return {pictureList,mediaUrl}')()
const r={n:'plainhub/plain-app'},hero='https://plainapp.app/screenshots/home-hero/en/web-2-768.webp'
const urls=s=>pictureList(s,r).urls
const sample=fs.existsSync('plain50.md')?fs.readFileSync('plain50.md','utf8'):'[<img src="assets/get-it-on-github.png" alt="Get it on GitHub" height="80">](https://github.com/plainhub/plain-app/releases/latest)\n![Photo gallery]('+hero+')'
assert.deepEqual(urls(sample),[hero])
for(const line of [
 '![Get it on GitHub](a.png)','![Download on the App Store](x.png)','![下载按钮](app.png)',
 '<img src="foo.png" alt="Get it on F-Droid">','<img height="72" src="a.png">',
 '![CI status](img.png)','![Build Status](img.png)','![](a/get_it_on_github.png)',
 '<img src="https://camo.githubusercontent.com/abc" data-canonical-src="https://example.org/donate-wechat.jpg">',
 '[![Get it on Google Play][dl]](https://play.google.com/store)\n[dl]: play.png',
 '[![Download](assets/green.png)](https://github.com/a/b/releases/latest)',
 '![Buy me a coffee](support.png)','![a](assets/qr-code.png)','![](download-apk.png)'
]) assert.deepEqual(urls(line),[],line)
assert.equal(urls('![Download manager screenshot](screenshots/download.png)').length,1)
assert.equal(urls('<img width="100%" src="demo.webp" alt="home">').length,1)
assert.equal(urls('![pic](a.jpg)\n<img alt="Screenshot" src="z.jpg">')[0].split('/').pop(),'z.jpg')
assert.equal(mediaUrl(hero+'?other',r),null)
assert(mediaUrl('assets/get-it-on-github.png',r))
assert.deepEqual(urls('![Screen](https://unknown.invalid/hero.png)'),[])
console.log('PASS PlainApp cover, badges, store links, image order and host limits')
const fake=document=>new Function('Discovery','loadPicture',h.slice(h.indexOf('const siteImages='),h.indexOf('function loadPicture('))+h.slice(h.indexOf('async function cover('),h.indexOf("ls.removeItem('layout6')"))+';return cover')({readStores(){},androidPreview:async()=>{}},async(url)=>{document.calls.push(url);return url===hero?{url}:null})
async function exercise(){
 const box={isConnected:true,dataset:{},querySelector(){return null},prepend(img){this.image=img},calls:[]}
 const card={isConnected:true,querySelector:()=>box}
 await fake(box)(card,r,sample)
 assert.deepEqual(box.calls,[hero]);assert.equal(box.image.url,hero)
 box.calls=[];box.image=null
 await fake(box)(card,r,'[![Get it on GitHub](button.png)](https://github.com/a/b/releases)')
 assert.equal(box.image,null);assert.equal(box.calls.length,0)
 console.log('PASS card render path and badge-only fallback')
}
exercise().catch(e=>{console.error(e);process.exitCode=1})
