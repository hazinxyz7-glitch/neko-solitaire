// 第12版 タップの反応の回帰試験：選んだ札を置けない札をタップしたときは待たずにすぐ選び直す（ダブルタップは今までどおり）
const assert=require('node:assert/strict'),fs=require('node:fs');
const src=fs.readFileSync('test_features.cjs','utf8');
const head=src.slice(0,src.indexOf('async function run()'));
const bootApp=new Function('require','__dirname',head+';return bootApp;')(require,__dirname);
function app(mode,t){
  const g={mode,kind:'random',id:'v12-tap-'+mode,elapsed:0,moves:0,stock:[],w:[],t,hidden:t.map(()=>0),f:[[],[],[],[]]};
  return bootApp({initialDisk:JSON.stringify({g,history:[],record:{},auto:false})});
}
for(const mode of [1,3]){
  // 1) ♥K(25)を選んだあと、組札へ送れる♠A(0)を1回タップ → 待たずに♠Aが選ばれる（保留タイマーなし）
  {const a=app(mode,[[0],[25],[],[],[],[],[]]);
   const ace=a.makeCardTarget('t',0,0),king=a.makeCardTarget('t',1,0);
   a.pointerTap(king,90,120);a.advance(400);a.pointerTap(ace,40,120);
   assert.equal(a.timeouts.size,0,`mode ${mode}: 置けないときは待たない`);
   assert.match(a.controls.get('#note').textContent,/置き先を選んでください/);
   // 続けて2回目（100ms後）→ ダブルタップとして♠Aが組札へ
   a.advance(100);a.pointerTap(ace,40,120);
   assert.deepEqual(a.state().g.f[0],[0],`mode ${mode}: 2回目でダブルタップとして組札へ`);
   assert.deepEqual(a.state().g.t[1],[25],'選んでいた♥Kは動かない');}
  // 2) ♠A(0)を選んで、組札へ送れない♥2(14)をタップ → 待たずにすぐ♥2の上に置く
  {const a=app(mode,[[0],[14],[],[],[],[],[]]);
   const two=a.makeCardTarget('t',1,0),ace=a.makeCardTarget('t',0,0);
   a.pointerTap(ace,40,120);a.advance(400);a.pointerTap(two,90,120);
   assert.deepEqual(a.state().g.t[1],[14,0],`mode ${mode}: 送れない札へはすぐ置く`);}
}
console.log('PASS v12 tap: no wait when the selected card cannot go there (instant reselect, double-tap still sends to foundation), mode 1/3');
