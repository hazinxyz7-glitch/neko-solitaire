// 実ブラウザー（Chrome headless + タッチ入力エミュレーション）での山札回帰試験
// 使い方: node test_browser_stock.cjs [chromeのパス]   （CHROME 環境変数でも可）
const {spawn}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const chrome=process.argv[2]||process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'neko-v3-'));fs.cpSync(path.join(__dirname,'dist'),path.join(tmp,'site'),{recursive:true});
const deck=Array.from({length:52},(_,i)=>i);
const seed=mode=>JSON.stringify({g:{mode,kind:'random',id:'b'+mode,elapsed:0,moves:0,stock:deck.slice(28),w:[],t:Array.from({length:7},(_,i)=>deck.slice(i*4,i*4+(i<3?1:2))),hidden:[0,0,0,1,1,1,1],f:[[],[],[],[]]},history:[],record:{},auto:false});
const idx=path.join(tmp,'site','index.html');
fs.writeFileSync(idx,fs.readFileSync(idx,'utf8').replace('<script type="module" src="./game.js"></script>','<script>const m=+(new URLSearchParams(location.search).get("mode")||3);localStorage.setItem("neko023.v1",'+JSON.stringify('__SEED__')+'.replace("__SEED__",m===1?'+JSON.stringify(seed(1))+':'+JSON.stringify(seed(3))+'))</script><script type="module" src="./game.js"></script>'));
const proc=spawn(chrome,['--headless=new','--disable-gpu','--remote-debugging-port=0','--user-data-dir='+path.join(tmp,'prof'),'--allow-file-access-from-files','about:blank'],{stdio:['ignore','ignore','pipe']});
const wsUrl=new Promise((res,rej)=>{let buf='';proc.stderr.on('data',d=>{buf+=d;const m=buf.match(/ws:\/\/[^\s]+/);if(m)res(m[0])});setTimeout(()=>rej(Error('Chrome起動待ちタイムアウト')),20000)});
let ws,seq=0;const pend=new Map();
const send=(method,params={},sessionId)=>new Promise((res,rej)=>{const id=++seq;pend.set(id,{res,rej});ws.send(JSON.stringify({id,method,params,sessionId}))});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
  ws=new WebSocket(await wsUrl);await new Promise(r=>ws.onopen=r);
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){const p=pend.get(m.id);pend.delete(m.id);m.error?p.rej(Error(JSON.stringify(m.error))):p.res(m.result)}};
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});
  const {sessionId:s}=await send('Target.attachToTarget',{targetId,flatten:true});
  const S=(m,p)=>send(m,p,s);
  const ev=async x=>(await S('Runtime.evaluate',{expression:x,returnByValue:true})).result.value;
  const results=[];
  async function open(width,mode){
    await S('Emulation.setDeviceMetricsOverride',{width,height:800,deviceScaleFactor:2,mobile:true});
    await S('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
    await S('Page.navigate',{url:require('node:url').pathToFileURL(idx).href+'?mode='+mode});await sleep(700);
  }
  const st=()=>ev('(()=>{const g=JSON.parse(localStorage.getItem("neko023.v1")).g;return {stock:g.stock.length,w:g.w.length,moves:g.moves}})()');
  const rect=k=>ev(`(()=>{const r=document.querySelector('.pile[data-k=${k}]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
  const touch=(type,pts)=>S('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y])=>({x,y,id:1}))});
  async function gesture(path){await touch('touchStart',[path[0]]);for(const p of path.slice(1)){await sleep(16);await touch('touchMove',[p])}await sleep(16);await S('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(80)}
  const line=(a,dx,dy,n=6)=>Array.from({length:n+1},(_,i)=>[a.x+dx*i/n,a.y+dy*i/n]);
  async function check(name,width,mode,act,expectDraws){
    await open(width,mode);const s0=await st(),a=await rect('stock'),w=await rect('w');await act(a,w);const s1=await st();
    const per=mode===1?1:3,want=Math.min(24,expectDraws*per);
    const ok=s0.stock-s1.stock===want&&s1.moves-s0.moves===expectDraws;
    results.push(`${ok?'PASS':'FAIL'} ${width}px ${mode}枚 ${name}: 山札 ${s0.stock}→${s1.stock}・手数 +${s1.moves-s0.moves}（期待 めくり${expectDraws}回）`);
  }
  for(const mode of [3,1]){
    await check('山札→捨札へ右に32pxドラッグ',375,mode,a=>gesture(line(a,32,0)),0);
    await check('縦に40pxスワイプ',390,mode,a=>gesture(line(a,0,40)),0);
    await check('山札→捨札へ右に31pxドラッグ',320,mode,a=>gesture(line(a,31,0)),0);
    await check('捨札の上で指を離す',390,mode,(a,w)=>gesture(line(a,w.x-a.x,w.y-a.y)),0);
    await check('大きく動かして元の位置へ戻す',390,mode,a=>gesture([...line(a,60,30),...line({x:a.x+60,y:a.y+30},-60,-30)]),0);
    await check('指が12pxずれたタップ',375,mode,a=>gesture(line(a,9,8,3)),1);
    await check('ずれのないタップ',320,mode,a=>gesture([[a.x,a.y]]),1);
    await check('素早い4連打',390,mode,async a=>{for(let i=0;i<4;i++)await gesture([[a.x+(i%2),a.y]])},4);
  }
  console.log(results.join('\n'));assert.ok(results.every(r=>r.startsWith('PASS')),'実ブラウザー山札試験に失敗あり');
  console.log('PASS browser stock regression ('+results.length+' cases)');
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{try{ws&&ws.close()}catch{}proc.kill();setTimeout(()=>{try{fs.rmSync(tmp,{recursive:true,force:true})}catch{}},500)});
