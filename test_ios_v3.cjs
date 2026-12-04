// 第3版 iPhone操作改善の回帰試験（山札1タップ=1めくり、指ずれ、連打、即時選択、マルチタッチ）
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('test_features.cjs','utf8');
const head=src.slice(0,src.indexOf('async function run()'));
const bootApp=new Function('require','__dirname',head+';return bootApp;')(require,__dirname);
function stockApp(mode,extra={}){
  const deck=Array.from({length:52},(_,i)=>i);
  const g={mode,kind:'random',id:'v3-'+mode,elapsed:0,moves:0,stock:deck.slice(28),w:[],t:Array.from({length:7},(_,i)=>deck.slice(i*4,i*4+1)),hidden:[0,0,0,0,0,0,0],f:[[],[],[],[]],...extra};
  return bootApp({initialDisk:JSON.stringify({g,history:[],record:{},auto:false})});
}
function down(app,el,x,y,id=1,extra={}){app.controls.get('#board').onpointerdown({target:el,clientX:x,clientY:y,pointerId:id,...extra})}
function up(app,x,y,id=1){app.ctx.window.onpointerup({clientX:x,clientY:y,pointerId:id})}
for(const mode of [1,3]){
  // 1) 素早い連打：30ms間隔で6回 → ちょうど6回めくる
  {const app=stockApp(mode);const s=app.makeCardTarget('stock',0,0);
   for(let n=0;n<6;n++){app.pointerTap(s,20,20);app.advance(30)}
   const st=app.state().g;assert.equal(st.moves,6,`mode ${mode}: 6連打で6手`);assert.equal(st.w.length,Math.min(24,6*mode));}
  // 2) 指の小さなズレ（20px）でも1回だけめくる／ドラッグ扱いの「置けません」にならない
  {const app=stockApp(mode);const s=app.makeCardTarget('stock',0,0);
   down(app,s,20,20);up(app,38,29);
   assert.equal(app.state().g.moves,1,`mode ${mode}: 20pxずれても1回めくる`);
   assert.doesNotMatch(app.controls.get('#note').textContent,/置けません/);}
  // 3) 山札から大きく指を離した（60px）ときはめくらない
  {const app=stockApp(mode);const s=app.makeCardTarget('stock',0,0);
   down(app,s,20,20);up(app,80,20);assert.equal(app.state().g.moves,0);}
  // 4) 札のダブルタップ直後（50ms）でも山札タップは無視されない
  {const app=stockApp(mode);const ace=app.makeCardTarget('t',0,0);const s=app.makeCardTarget('stock',0,0);
   app.pointerTap(ace,40,120);app.advance(100);app.pointerTap(ace,40,120);
   assert.deepEqual(app.state().g.f[0],[0]);app.advance(50);app.pointerTap(s,20,20);
   assert.equal(app.state().g.moves,2,`mode ${mode}: ダブルタップ直後の山札も1回めくる`);}
  // 5) 選択していない札のタップは待たずに即時選択（保留タイマーなし）
  {const app=stockApp(mode);const c=app.makeCardTarget('t',1,0);
   app.pointerTap(c,90,120);
   assert.match(app.controls.get('#note').textContent,/置き先を選んでください/);assert.equal(app.timeouts.size,0,'保留タイマーを使わない');}
  // 6) 選択中に組札へ送れない札をタップ → 待たずに即時移動（♠K(12)を空列へ移す代わりに：♥Q(24)選択→♠K(12)）
  {const app=stockApp(mode,{t:[[12],[24],[],[],[],[],[]],stock:[]});
   const q=app.makeCardTarget('t',1,0),k=app.makeCardTarget('t',0,0);
   app.pointerTap(q,90,120);app.advance(400);app.pointerTap(k,40,120);
   assert.deepEqual(app.state().g.t[0],[12,24],`mode ${mode}: 即時に移動`);assert.equal(app.timeouts.size,0);}
  // 7) 2本目の指（isPrimary=false）は1本目の操作を乗っ取らない
  {const app=stockApp(mode);const s=app.makeCardTarget('stock',0,0),c=app.makeCardTarget('t',2,0);
   down(app,s,20,20,1);down(app,c,200,200,2,{isPrimary:false});up(app,20,20,1);up(app,200,200,2);
   assert.equal(app.state().g.moves,1);}
}
console.log('PASS v3 iPhone input: stock 1 tap = 1 draw (rapid x6, 20px slip, swipe-off ignored, after double-tap), immediate select/move, multi-touch guard (mode 1/3)');
