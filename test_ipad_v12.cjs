// 第12版 iPadのダブルタップ回帰試験（Chromiumのタッチ操作で確かめる。iPadの実機・Safariではない）
// タップで盤面を描き直すため、touchendの時点で触った札はページから外れている。
// それでも毎回 touchend の既定動作（ダブルタップ拡大）が止まり、ダブルタップでAが組札へ移ることを確かめる。
// 使い方：node test_ipad_v12.cjs [chromeのパス]
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.join(__dirname,'dist');
const types={'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json'};
const deck=Array.from({length:52},(_,i)=>i);
const g={mode:1,kind:'random',id:'v12-ipad',elapsed:0,moves:0,stock:deck.slice(28),w:[],t:Array.from({length:7},(_,i)=>deck.slice(i*4,i*4+1)),hidden:[0,0,0,0,0,0,0],f:[[],[],[],[]]};
const srv=http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith(path.sep))f+='index.html';
 fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});r.end(b)})});
srv.listen(0,async()=>{
 const b=await chromium.launch(process.argv[2]?{executablePath:process.argv[2]}:{});
 try{
  for(const vp of [{width:820,height:1180},{width:1024,height:1366},{width:390,height:844}]){
   const ctx=await b.newContext({viewport:vp,hasTouch:true,isMobile:true});const p=await ctx.newPage();
   await p.addInitScript(s=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('neko023.v1',s);sessionStorage.setItem('seeded','1')}
    // 記録係は window の伝播の最後に付ける（ゲームの受け手より後に動き、止めた結果を読む）
    window.__ends=[];window.addEventListener('touchstart',e=>{const t=e.target;t.addEventListener('touchend',ev=>window.__ends.push({connected:t.isConnected,prevented:ev.defaultPrevented}),{once:true})})},JSON.stringify({g,history:[],record:{},auto:false}));
   await p.goto(`http://localhost:${srv.address().port}/index.html`);await p.waitForTimeout(300);
   const cdp=await ctx.newCDPSession(p);
   const tapAt=async(x,y)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})};
   const ace=await (await p.$('#board .pile[data-k="t"][data-i="0"] .card')).boundingBox();
   const x=ace.x+ace.width/2,y=ace.y+ace.height/2;
   // 1) ダブルタップ（間隔120ms）で♠Aが組札へ。2回とも拡大が止まる
   await tapAt(x,y);await p.waitForTimeout(120);await tapAt(x,y);await p.waitForTimeout(400);
   const st=await p.evaluate(()=>JSON.parse(localStorage.getItem('neko023.v1')).g);
   assert.deepEqual(st.f[0],[0],`${vp.width}px: ダブルタップでAが組札へ移る`);
   assert.deepEqual(st.t[0],[],`${vp.width}px: 元の列は空になる`);
   const ends=await p.evaluate(()=>window.__ends);
   assert.equal(ends.length,2,'touchendは2回');
   assert.ok(ends.some(e=>!e.connected),'触った札が描き直しで外れる状況を再現している');
   assert.ok(ends.every(e=>e.prevented),`${vp.width}px: 外れた札でもtouchendの既定動作（拡大）を止める`);
   // 2) 拡大されていない（表示倍率が1のまま）
   assert.equal(await p.evaluate(()=>window.visualViewport?window.visualViewport.scale:1),1,'画面倍率は1のまま');
   // 3) 1回だけのタップは選択になる（ダブルタップ扱いにしない）
   const two=await (await p.$('#board .pile[data-k="t"][data-i="1"] .card')).boundingBox();
   await p.waitForTimeout(400);await tapAt(two.x+two.width/2,two.y+two.height/2);await p.waitForTimeout(400);
   assert.match(await p.textContent('#note'),/置き先を選んでください/,'1回タップで選択');
   await ctx.close();
  }
  console.log('PASS v12 iPad double-tap: A to foundation, touchend default prevented on detached card (820/1024/390px), single tap selects');
 }finally{await b.close();srv.close()}
});
