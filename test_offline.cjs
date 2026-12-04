const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const origin='https://solitaire.test',events={},entries=new Map();
const cache={async addAll(paths){for(const path of paths){entries.set(new URL(path,origin).href,fs.readFileSync('dist/'+path,'utf8'))}},async match(req){return entries.get(new URL(req.url||req,origin).href)}};
const self={addEventListener(k,f){events[k]=f},skipWaiting(){},clients:{claim(){}}};
vm.runInNewContext(fs.readFileSync('dist/sw.js','utf8'),{self,caches:{open:async()=>cache},fetch:async()=>{throw Error('simulated disconnection')},location:{origin},URL,Response});
async function main(){let pending;const lifecycle={waitUntil(p){pending=p}};events.install(lifecycle);await pending;events.activate(lifecycle);await pending;
for(const [path,mode,file] of [['/','navigate','index.html'],['/game.js','cors','game.js'],['/app.webmanifest','cors','app.webmanifest']]){events.fetch({request:{method:'GET',url:origin+path,mode},respondWith(p){pending=p}});assert.equal(await pending,fs.readFileSync('dist/'+file,'utf8'))}console.log('PASS service worker install + activate + network failure: navigation, game and manifest match deployed bytes')}
main().catch(e=>{console.error(e);process.exitCode=1});
