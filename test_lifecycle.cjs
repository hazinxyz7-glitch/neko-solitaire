const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('dist/game.js','utf8');
let disk,now=10000;
function boot(){
 const controls=new Map(),events={};
 function el(){return {dataset:{},style:{setProperty(){},removeProperty(){}},classList:{add(){}},replaceChildren(){},append(){},setAttribute(){},getBoundingClientRect(){return {width:50}},querySelectorAll(){return []},showModal(){}}}
 const document={hidden:false,querySelector(k){if(!controls.has(k))controls.set(k,el());return controls.get(k)},createElement:el,addEventListener(k,f){events[k]=f}};
 const window={addEventListener(k,f){events[k]=f}};
 const ctx=vm.createContext({document,window,Date:{now:()=>now},location:{protocol:'file:'},localStorage:{getItem:()=>disk,setItem:(_,v)=>disk=v}});
 vm.runInContext(source,ctx);
 const stock={dataset:{k:'stock',i:'0'},closest:s=>s==='.pile'?stock:null};
 return {draw:()=>controls.get('#board').onclick({detail:0,target:stock}),undo:()=>controls.get('#undo').onclick(),visible(v){document.hidden=!v;events.visibilitychange()},hidePage:events.pagehide,showPage:events.pageshow};
}
const state=()=>JSON.parse(disk);
let record={};
for(const mode of [1,3]){
 const g={mode,id:'deal'+mode,elapsed:0,moves:0,stock:[38],w:[],t:[[11,51],[12],[25],[],[],[],[]],hidden:[1,0,0,0,0,0,0],f:Array.from({length:4},(_,i)=>Array.from({length:i===0?11:12},(_,j)=>13*i+j))};
 assert.deepEqual([...g.stock,...g.t.flat(),...g.f.flat()].sort((a,b)=>a-b),Array.from({length:52},(_,i)=>i));
 disk=JSON.stringify({g,history:[],auto:true,record});
 let app=boot();
 now+=2000;app.visible(false);app.hidePage();now+=600000;
 app=boot();app.showPage();now+=3000;app.draw();
 let s=state();assert.deepEqual(s.g.f.map(a=>a.length),[13,13,13,13]);assert.equal(s.g.moves,6);assert.equal(s.history.length,1);assert.equal(s.g.elapsed,5000);assert.deepEqual(s.record[mode],{[g.id]:5});
 record=s.record;app=boot();app.undo();assert.deepEqual(state().g,{...g,elapsed:5000});
 now+=8000;app.draw();assert.deepEqual(state().record,record);app=boot();app.visible(false);assert.deepEqual(state().record,record);
 console.log('PASS mode',mode,'draw + five automatic moves, reload/undo exact board, 600s excluded, best=5s, repeat win counts once');
 // Same-page background/foreground transition, without reinitializing the runtime.
 disk=JSON.stringify({g,history:[],record:{},auto:false});app=boot();now+=1000;app.visible(false);now+=900000;app.visible(true);now+=4000;app.draw();assert.equal(state().g.elapsed,5000);assert.deepEqual(state().g.f,g.f);
 console.log('PASS mode',mode,'same-page hidden 900s, active 5s, auto-off');
}
