
const suit=c=>Math.floor(c/13), rank=c=>c%13+1, red=c=>[1,2].includes(suit(c)), top=a=>a[a.length-1];
const CARD_MARKS=['♠','♥','♦','♣'], CARD_FACES={1:'A',11:'J',12:'Q',13:'K'};
const cardLabel=c=>CARD_MARKS[suit(c)]+(CARD_FACES[rank(c)]||rank(c));
const DIFF_LABELS={easy:'やさしい',normal:'ふつう',hard:'むずかしい'};

// 1枚／3枚 × 3段階難易度：前向きソルバー＋厳密リプレイ検証済みの標準シャッフルシード群（各50件＝計300件）
const VERIFIED_SEEDS={
 1:{
  easy:[100007,100026,100029,100037,100048,100049,100067,100072,100087,100099,100103,100107,100120,100121,100122,100125,100140,100145,100183,100199,100211,100215,100219,100222,100229,100252,100256,100298,100309,100313,100320,100322,100345,100358,100362,100364,100366,100367,100373,100375,100383,100384,100395,100401,100410,100436,100437,100451,100468,100470],
  normal:[100002,100005,100006,100017,100018,100022,100023,100025,100032,100038,100052,100056,100061,100063,100065,100078,100082,100083,100085,100096,100097,100102,100104,100105,100106,100111,100112,100114,100126,100129,100134,100143,100147,100148,100152,100159,100168,100172,100173,100175,100185,100189,100195,100212,100216,100228,100230,100233,100237,100243],
  hard:[100020,100046,100051,100059,100068,100076,100086,100093,100098,100100,100101,100123,100150,100158,100160,100163,100176,100178,100213,100218,100220,100227,100241,100245,100246,100260,100262,100275,100282,100299,100311,100314,100334,100335,100350,100388,100392,100393,100399,100412,100415,100429,100463,100465,100479,100490,100508,100509,100511,100530]
 },
 3:{
  easy:[500016,500027,500061,500087,500088,500090,500172,500177,500218,500245,500246,500254,500276,500277,500299,500307,500331,500334,500338,500342,500361,500362,500368,500374,500386,500389,500449,500481,500490,500503,500552,500565,500569,500570,500608,500639,500654,500655,500684,500691,500692,500814,500819,500822,500854,500886,500913,500922,500938,500949],
  normal:[500004,500009,500013,500023,500043,500058,500076,500083,500106,500107,500113,500122,500134,500154,500167,500181,500182,500186,500188,500191,500193,500208,500217,500234,500243,500250,500257,500279,500282,500283,500284,500291,500293,500317,500318,500330,500366,500373,500375,500380,500383,500391,500392,500394,500399,500402,500414,500419,500423,500429],
  hard:[500011,500036,500039,500044,500067,500074,500089,500091,500097,500128,500133,500136,500152,500199,500203,500211,500212,500213,500216,500219,500229,500235,500248,500252,500256,500294,500298,500304,500323,500326,500328,500349,500356,500397,500403,500411,500415,500417,500424,500460,500465,500469,500478,500479,500526,500529,500534,500558,500568,500576]
 }
};

const DIFF_THRESHOLDS={
 1:{easyMaxScore:125,easyMaxNodes:145,easyMaxRecycles:2,easyMaxBuried:28,normalMinScore:140,normalMaxScore:178,normalMinTableau:18,normalMaxNodes:320,hardMinScore:198,hardMinNodes:350,hardMinRecycles:3,hardMinBuried:24},
 3:{easyMaxScore:155,easyMaxNodes:155,easyMaxRecycles:3,easyMaxBuried:28,normalMinScore:172,normalMaxScore:212,normalMinTableau:18,normalMaxNodes:380,hardMinScore:228,hardMinNodes:350,hardMinRecycles:5,hardMinBuried:24}
};

function deal(mode){
 const deck=Array.from({length:52},(_,i)=>i);
 for(let i=51;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 const t=Array.from({length:7},()=>[]);
 for(let row=0;row<7;row++)for(let col=row;col<7;col++)t[col].push(deck.pop());
 return {mode,t,hidden:[0,1,2,3,4,5,6],f:[[],[],[],[]],stock:deck,w:[],moves:0}
}
function dealFromSeed(mode,seed){
 let s=seed>>>0;
 const rand=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
 const deck=Array.from({length:52},(_,i)=>i);
 for(let i=51;i>0;i--){const j=Math.floor(rand()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 const t=Array.from({length:7},()=>[]);
 for(let row=0;row<7;row++)for(let col=row;col<7;col++)t[col].push(deck.pop());
 return {mode,t,hidden:[0,1,2,3,4,5,6],f:[[],[],[],[]],stock:deck,w:[],moves:0}
}
function draw(g){
 if(g.stock.length){for(let i=0;i<g.mode&&g.stock.length;i++)g.w.push(g.stock.pop())}
 else if(g.w.length){g.stock=g.w.reverse();g.w=[]}else return false;
 g.moves++;return true
}
const stacks=(g,p)=>p.k==='w'?g.w:g[p.k][p.i];
const fits=(a,b)=>rank(a)===rank(b)-1&&red(a)!==red(b);
function movable(g,p){
 if(!p||!['t','w','f'].includes(p.k))return false;
 const a=stacks(g,p);if(!a||p.j<0||p.j>=a.length)return false;
 if(p.k!=='t')return p.j===a.length-1;
 return p.j>=g.hidden[p.i]&&a.slice(p.j+1).every((v,i)=>fits(v,a[p.j+i]))
}
function move(g,p,d){
 if(!movable(g,p)||!d||!['t','f'].includes(d.k)||(p.k===d.k&&p.i===d.i))return false;
 const a=stacks(g,p),b=stacks(g,d),v=a[p.j];
 if(d.k==='t'?(b.length?!fits(v,top(b)):rank(v)!==13):(p.j!==a.length-1||suit(v)!==d.i||rank(v)!==b.length+1))return false;
 b.push(...a.splice(p.j));if(p.k==='t')g.hidden[p.i]=Math.min(g.hidden[p.i],Math.max(0,a.length-1));
 g.moves++;return true
}
const won=g=>g.f.every(a=>a.length===13);
function verified(mode,seed){
 let rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const g={mode,t:Array.from({length:7},()=>[]),hidden:[0,1,2,3,4,5,6],f:[[],[],[],[]],stock:[],w:[],moves:0};
 const counts=[0,0,0,0],steps=[];
 function next(){const suits=[0,1,2,3].filter(s=>counts[s]<13),s=suits[Math.floor(rand()*suits.length)];return s*13+counts[s]++}
 for(let n=0;n<28;n++){const cols=g.t.map((a,i)=>a.length<=i?i:-1).filter(i=>i>=0),i=cols[Math.floor(rand()*cols.length)],c=next();g.t[i].unshift(c);steps.push(['t',i,suit(c)])}
 const draws=[];for(let n=0;n<24;n+=mode){let batch=[];steps.push(['draw']);for(let j=0;j<mode;j++){const c=next();batch.unshift(c);steps.push(['w',0,suit(c)])}draws.push(...batch)}g.stock=draws.reverse();
 const copy=JSON.parse(JSON.stringify(g));for(const [k,i,s] of steps){if(k==='draw'){draw(copy);continue}const a=stacks(copy,{k,i});if(!move(copy,{k,i,j:a.length-1},{k:'f',i:s}))throw Error('配りの検証失敗')}if(!won(copy))throw Error('勝利未確認');return g
}
function suggested(g,safeOnly){
 const src=[{k:'w',i:0,j:g.w.length-1},...g.t.flatMap((a,i)=>a.map((_,j)=>({k:'t',i,j})).slice(g.hidden[i]))];
 for(const p of src){if(!movable(g,p))continue;const v=stacks(g,p)[p.j],s=suit(v),r=rank(v);
 for(const d of [{k:'f',i:s},...(safeOnly?[]:g.t.map((_,i)=>({k:'t',i})))]){if(d.k==='t'&&p.k==='t'&&p.j===0&&!g.t[d.i].length)continue;
 if(safeOnly&&r>2&&!g.f.every((a,i)=>i===s||a.length>=(red(i*13)===red(v)?r-2:r-1)))continue;
 const test=JSON.parse(JSON.stringify(g));if(move(test,p,d)){if(!safeOnly&&history.slice(-12).some(snapshot=>{const old=JSON.parse(snapshot);return ['t','hidden','f','stock','w'].every(k=>JSON.stringify(old[k])===JSON.stringify(test[k]))}))continue;return [p,d]}}}return null
}
function cardAt(g,p){
 if(!g||!p||!['t','w','f'].includes(p.k))return null;
 const a=stacks(g,p);
 if(!a||p.j<0||p.j>=a.length)return null;
 if(p.k==='t'&&p.j<g.hidden[p.i])return null;
 return a[p.j]
}
function foundationDestForDoubleTap(g,p){
 if(!g||!p||(p.k!=='t'&&p.k!=='w'))return null;
 const a=stacks(g,p);
 if(!a||p.j!==a.length-1)return null;
 if(p.k==='t'&&p.j<g.hidden[p.i])return null;
 const v=a[p.j],s=suit(v);
 if(rank(v)!==g.f[s].length+1)return null;
 return {k:'f',i:s}
}

// --- 第5版 純粋探索エンジン（解けるランダム配り・難易度分類・進行ヒント・確定詰み／未判定分離） ---
function cloneState(g){
 return {mode:g.mode,t:g.t.map(a=>a.slice()),hidden:g.hidden.slice(),f:g.f.map(a=>a.slice()),stock:g.stock.slice(),w:g.w.slice(),moves:g.moves||0}
}
function stateKey(g){
 return g.f.map(a=>a.length).join(',')+'|'+g.stock.join(',')+'|'+g.w.join(',')+'|'+g.hidden.join(',')+'|'+g.t.map(a=>a.join(',')).join(';')
}
function isSafeFoundation(g,c){
 const s=suit(c),r=rank(c);
 if(r<=2)return true;
 return g.f.every((a,i)=>i===s||a.length>=(red(i*13)===red(c)?r-2:r-1))
}
function enumerateLegalMoves(g,{includeFoundationPullback=true,pruneObviousJunk=false}={}){
 const out=[];
 for(let i=0;i<7;i++){const col=g.t[i];if(!col.length)continue;const j=col.length-1,v=col[j],s=suit(v);if(rank(v)===g.f[s].length+1)out.push({type:'move',p:{k:'t',i,j},d:{k:'f',i:s},card:v})}
 if(g.w.length){const j=g.w.length-1,v=g.w[j],s=suit(v);if(rank(v)===g.f[s].length+1)out.push({type:'move',p:{k:'w',i:0,j},d:{k:'f',i:s},card:v})}
 let firstEmpty=-1;for(let i=0;i<7;i++)if(!g.t[i].length){firstEmpty=i;break}
 for(let i=0;i<7;i++){
  const col=g.t[i];
  for(let j=g.hidden[i];j<col.length;j++){
   const v=col[j],r=rank(v),isKingBottom=j===0&&r===13,exposesHidden=j>0&&j===g.hidden[i],splitsRun=j>g.hidden[i];
   for(let di=0;di<7;di++){
    if(di===i)continue;const dst=g.t[di];
    if(!dst.length){
     if(r!==13)continue;
     if(pruneObviousJunk&&(isKingBottom||di!==firstEmpty))continue;
     out.push({type:'move',p:{k:'t',i,j},d:{k:'t',i:di},card:v,exposesHidden,splitsRun});
    }else{
     if(!fits(v,top(dst)))continue;
     if(pruneObviousJunk&&splitsRun){const under=col[j-1];if(rank(under)!==g.f[suit(under)].length+1)continue}
     out.push({type:'move',p:{k:'t',i,j},d:{k:'t',i:di},card:v,exposesHidden,splitsRun});
    }
   }
  }
 }
 if(g.w.length){
  const j=g.w.length-1,v=g.w[j],r=rank(v);
  for(let di=0;di<7;di++){
   const dst=g.t[di];
   if(!dst.length){if(r!==13)continue;if(pruneObviousJunk&&di!==firstEmpty)continue;out.push({type:'move',p:{k:'w',i:0,j},d:{k:'t',i:di},card:v})}
   else if(fits(v,top(dst)))out.push({type:'move',p:{k:'w',i:0,j},d:{k:'t',i:di},card:v})
  }
 }
 if(includeFoundationPullback){
  for(let s=0;s<4;s++){
   const fp=g.f[s];if(!fp.length)continue;
   const j=fp.length-1,v=fp[j];if(pruneObviousJunk&&rank(v)<=2)continue;
   for(let di=0;di<7;di++){
    const dst=g.t[di];
    if(!dst.length){if(rank(v)!==13)continue;if(pruneObviousJunk&&di!==firstEmpty)continue;out.push({type:'move',p:{k:'f',i:s,j},d:{k:'t',i:di},card:v,isPullback:true})}
    else if(fits(v,top(dst)))out.push({type:'move',p:{k:'f',i:s,j},d:{k:'t',i:di},card:v,isPullback:true})
   }
  }
 }
 if(g.stock.length>0||g.w.length>0)out.push({type:'draw',recycle:g.stock.length===0});
 return out
}
function applyStep(g,st){return st.type==='draw'?draw(g):move(g,st.p,st.d)}
function replayVerify(initialDeal,steps){
 const sim=cloneState(initialDeal);
 for(const st of steps)if(!applyStep(sim,st))return false;
 return won(sim)
}
function scoreStateForSolver(g){
 const fCount=g.f[0].length+g.f[1].length+g.f[2].length+g.f[3].length;
 let hid=0,emp=0;for(let i=0;i<7;i++){hid+=g.hidden[i];if(!g.t[i].length)emp++}
 return fCount*22-hid*15+emp*5-(g.stock.length+g.w.length)*1.5
}
function priorityOfMove(g,m){
 if(m.type==='move'){
  if(m.d.k==='f')return isSafeFoundation(g,m.card)?100:72;
  if(m.p.k==='t'&&m.exposesHidden)return 90;
  if(m.p.k==='t'&&m.p.j===0&&g.t[m.d.i].length>0)return 68;
  if(m.p.k==='w'&&m.d.k==='t')return 62;
  if(m.p.k==='t'&&m.d.k==='t'&&!g.t[m.d.i].length)return 58;
  if(m.isPullback)return 18;
  return 40
 }
 return m.recycle?25:35
}
function solveKlondike(initialDeal,{maxNodes=3500,maxTimeMs=50,allowPullback=true}={}){
 const start=Date.now(),root=cloneState(initialDeal);
 if(won(root))return {solved:true,steps:[],nodes:1,backtracks:0};
 const visited=new Set([stateKey(root)]);
 const open=[{g:root,score:scoreStateForSolver(root),parent:null,step:null,depth:0}];
 let nodes=0,backtracks=0,bestScore=open[0].score;
 while(open.length>0){
  if(nodes>=maxNodes||(nodes%64===0&&Date.now()-start>=maxTimeMs))return {solved:false,steps:null,nodes,backtracks};
  let bestIdx=open.length-1,maxS=open[bestIdx].score;
  for(let i=open.length-2;i>=Math.max(0,open.length-96);i--){if(open[i].score>maxS){maxS=open[i].score;bestIdx=i}}
  const cur=open[bestIdx];open[bestIdx]=open[open.length-1];open.pop();
  nodes++;if(cur.score<bestScore)backtracks++;else bestScore=cur.score;
  const moves=enumerateLegalMoves(cur.g,{includeFoundationPullback:allowPullback,pruneObviousJunk:true});
  const safeF=moves.find(m=>m.type==='move'&&m.d.k==='f'&&isSafeFoundation(cur.g,m.card));
  const cands=safeF?[safeF]:moves.sort((a,b)=>priorityOfMove(cur.g,b)-priorityOfMove(cur.g,a));
  for(const m of cands){
   const next=cloneState(cur.g);if(!applyStep(next,m))continue;
   if(won(next)){
    const path=[];let ptr={parent:cur,step:m};while(ptr&&ptr.step){path.push(ptr.step);ptr=ptr.parent}path.reverse();
    return {solved:true,steps:path,nodes,backtracks}
   }
   const k=stateKey(next);if(visited.has(k))continue;visited.add(k);
   open.push({g:next,score:scoreStateForSolver(next)+priorityOfMove(cur.g,m)*.12-cur.depth*.05,parent:cur,step:m,depth:cur.depth+1});
  }
  if(open.length>600){open.sort((a,b)=>a.score-b.score);open.splice(0,open.length-300)}
 }
 return {solved:false,steps:null,nodes,backtracks}
}
function analyzeDealDifficulty(initialDeal,steps,solverStats){
 let buriedLowDepth=0;
 for(let col=0;col<7;col++)for(let j=0;j<initialDeal.hidden[col];j++){const r=rank(initialDeal.t[col][j]);if(r<=3)buriedLowDepth+=(4-r)*(initialDeal.hidden[col]-j)}
 const initialMoves=enumerateLegalMoves(initialDeal,{includeFoundationPullback:false,pruneObviousJunk:true}).filter(m=>m.type==='move').length;
 let tableauMoves=0,emptyColMoves=0,stockDraws=0,stockRecycles=0,pullbacks=0;
 const sim=cloneState(initialDeal);
 for(const st of steps){
  if(st.type==='draw'){if(sim.stock.length===0)stockRecycles++;else stockDraws++}
  else{if(st.p.k==='t'&&st.d.k==='t'){tableauMoves++;if(sim.t[st.d.i].length===0)emptyColMoves++}else if(st.p.k==='f'&&st.d.k==='t')pullbacks++}
  applyStep(sim,st);
 }
 const score=tableauMoves*2.5+stockRecycles*10+emptyColMoves*6+pullbacks*14+buriedLowDepth*1.4+Math.min(40,Math.log2(Math.max(1,solverStats.nodes/60))*9)+Math.min(25,solverStats.backtracks*.8)-initialMoves*3;
 return {score:Math.round(score*10)/10,totalSteps:steps.length,tableauMoves,emptyColMoves,stockDraws,stockRecycles,pullbacks,buriedLowDepth,initialMoves,solverNodes:solverStats.nodes,solverBacktracks:solverStats.backtracks}
}
function classifyDifficulty(mode,m){
 const th=DIFF_THRESHOLDS[mode];if(!th)return null;
 if(m.score<=th.easyMaxScore&&m.solverNodes<=th.easyMaxNodes&&m.stockRecycles<=th.easyMaxRecycles&&m.buriedLowDepth<=th.easyMaxBuried)return 'easy';
 if(m.score>=th.hardMinScore&&m.buriedLowDepth>=th.hardMinBuried&&(m.solverNodes>=th.hardMinNodes||m.stockRecycles>=th.hardMinRecycles||m.pullbacks>=1))return 'hard';
 if(m.score>=th.normalMinScore&&m.score<=th.normalMaxScore&&m.tableauMoves>=th.normalMinTableau&&m.solverNodes<=th.normalMaxNodes)return 'normal';
 return null
}
function dealVerifiedForDifficulty(mode,difficulty='normal',recentSeeds=new Set(),{liveBudgetMs=35}={}){
 const diff=DIFF_LABELS[difficulty]?difficulty:'normal';
 // 1) 新規ランダムシードを短時間だけライブ探索し、厳密リプレイ検証＋難易度基準一致なら即採用
 const t0=Date.now();
 for(let tries=0;tries<10&&Date.now()-t0<liveBudgetMs;tries++){
  const seed=(Math.floor(Math.random()*0x7fffffff)+1000000)>>>0;
  if(recentSeeds.has(seed))continue;
  const cand=dealFromSeed(mode,seed);
  const res=solveKlondike(cand,{maxNodes:1600,maxTimeMs:16,allowPullback:true});
  if(res.solved&&res.steps&&replayVerify(cand,res.steps)){
   const metrics=analyzeDealDifficulty(cand,res.steps,res);
   if(classifyDifficulty(mode,metrics)===diff){
    cand.kind='verified';cand.diff=diff;cand.seed=seed;return cand
   }
  }
 }
 // 2) ライブ上限到達時は、同(mode,diff)の検証済み50シード群から直近未使用をランダム選択
 const pool=VERIFIED_SEEDS[mode]?.[diff]||VERIFIED_SEEDS[1].normal;
 const fresh=pool.filter(s=>!recentSeeds.has(s));
 const list=fresh.length?fresh:pool;
 const seed=list[Math.floor(Math.random()*list.length)];
 const out=dealFromSeed(mode,seed);
 out.kind='verified';out.diff=diff;out.seed=seed;
 return out
}

// 厳密到達可能探索（枝刈りゼロ・組札戻し＆山札周回込み）＋高速勝ち筋探索の並走分割アナライザー
// ・'deadlock' は枝刈りゼロの全到達可能状態を探索し尽くして勝利状態0件が確定したときのみ返す
// ・探索打切り（maxNodes / maxTimeMs）や単なる山札一周では絶対に詰み扱いにせず 'unknown' を返す
function createBoardAnalyzer(initialBoard,{maxNodes=3600,maxTimeMs=420,chunkMs=6}={}){
 const root=cloneState(initialBoard);
 if(won(root)){const r={done:true,status:'won',nodes:0,exhausted:true,solution:[]};return {stepChunk:()=>r,runSync:()=>r}}
 const visitedExact=new Set([stateKey(root)]),queueExact=[{g:root,parent:null,step:null}];let exactIdx=0;
 const visitedFast=new Set([stateKey(root)]),openFast=[{g:root,score:scoreStateForSolver(root),parent:null,step:null,depth:0}];
 let nodes=0,elapsedTotal=0,fastDone=false,done=false,result=null;
 const buildPath=node=>{const p=[];let cur=node;while(cur&&cur.step){p.push(cur.step);cur=cur.parent}return p.reverse()};
 function stepChunk(){
  if(done)return result;
  const cs=Date.now();
  do{
   if(nodes>=maxNodes||elapsedTotal+(Date.now()-cs)>=maxTimeMs){done=true;result={done:true,status:'unknown',nodes,exhausted:false,solution:null};return result}
   if(exactIdx>=queueExact.length){done=true;result={done:true,status:'deadlock',nodes,exhausted:true,solution:null};return result}
   const curE=queueExact[exactIdx++];nodes++;
   for(const m of enumerateLegalMoves(curE.g,{includeFoundationPullback:true,pruneObviousJunk:false})){
    const next=cloneState(curE.g);if(!applyStep(next,m))continue;
    if(won(next)){done=true;result={done:true,status:'solvable',nodes,exhausted:false,solution:buildPath({parent:curE,step:m})};return result}
    const k=stateKey(next);if(!visitedExact.has(k)){visitedExact.add(k);queueExact.push({g:next,parent:curE,step:m})}
   }
   if(!fastDone&&openFast.length>0){
    let bi=openFast.length-1,ms=openFast[bi].score;
    for(let i=openFast.length-2;i>=Math.max(0,openFast.length-64);i--){if(openFast[i].score>ms){ms=openFast[i].score;bi=i}}
    const curF=openFast[bi];openFast[bi]=openFast[openFast.length-1];openFast.pop();nodes++;
    const moves=enumerateLegalMoves(curF.g,{includeFoundationPullback:true,pruneObviousJunk:true});
    const safeF=moves.find(m=>m.type==='move'&&m.d.k==='f'&&isSafeFoundation(curF.g,m.card));
    const cands=safeF?[safeF]:moves.sort((a,b)=>priorityOfMove(curF.g,b)-priorityOfMove(curF.g,a));
    for(const m of cands){
     const next=cloneState(curF.g);if(!applyStep(next,m))continue;
     if(won(next)){done=true;result={done:true,status:'solvable',nodes,exhausted:false,solution:buildPath({parent:curF,step:m})};return result}
     const k=stateKey(next);if(!visitedFast.has(k)){visitedFast.add(k);openFast.push({g:next,score:scoreStateForSolver(next)+priorityOfMove(curF.g,m)*.12-curF.depth*.05,parent:curF,step:m,depth:curF.depth+1})}
    }
    if(openFast.length>450){openFast.sort((a,b)=>a.score-b.score);openFast.splice(0,openFast.length-220)}
   }else fastDone=true;
  }while(Date.now()-cs<chunkMs);
  elapsedTotal+=Date.now()-cs;
  return {done:false,status:'running',nodes,exhausted:false,solution:null}
 }
 function runSync(){let r;do{r=stepChunk()}while(!r.done);return r}
 return {stepChunk,runSync}
}
function describeStepReason(g,st,{fromWinningPath=false}={}){
 const pre=fromWinningPath?'勝ち筋につながる手：':'';
 if(st.type==='draw'){
  if(g.stock.length===0)return pre+'山札を戻して次の周回で選択肢を増やしましょう。';
  return pre+'山札をめくって選択肢を増やしましょう。'
 }
 const a=stacks(g,st.p),v=a[st.p.j],cn=cardLabel(v);
 if(st.d.k==='f')return pre+cn+' を右上の '+CARD_MARKS[st.d.i]+' 組札へ進めます。';
 if(st.p.k==='f')return pre+'組札の '+cn+' を'+(st.d.i+1)+'列目へ戻して、別の札をつなげます。';
 if(st.p.k==='t'&&st.p.j>0&&st.p.j===g.hidden[st.p.i]){const dst=g.t[st.d.i].length?(st.d.i+1)+'列目':'空いている'+(st.d.i+1)+'列目';return pre+(st.p.i+1)+'列目の裏札を開くため、'+cn+' を'+dst+'へ移しましょう。'}
 if(st.p.k==='t'&&st.p.j===0&&g.t[st.d.i].length>0)return pre+(st.p.i+1)+'列目を空列にしてKを活かせるよう、'+cn+' を'+(st.d.i+1)+'列目へ移しましょう。';
 if(g.t[st.d.i].length===0)return pre+'空列を活かすため、'+cn+' を'+(st.d.i+1)+'列目へ移しましょう。';
 if(st.p.k==='w')return pre+'捨札の '+cn+' を'+(st.d.i+1)+'列目へ出して場札を進めましょう。';
 return pre+'次の手を開くため、'+cn+' を'+(st.d.i+1)+'列目へ移しましょう。'
}
function computeSmartHint(g,recentHistoryKeys=new Set(),analysisResult=null){
 const analysis=analysisResult||createBoardAnalyzer(g,{maxNodes:2200,maxTimeMs:160}).runSync();
 if(analysis.status==='won')return {status:'won',step:null,message:'すべてそろいました！'};
 if(analysis.status==='deadlock')return {status:'deadlock',step:null,message:'詰み：これ以上勝てる手がありません。取り消すか、新しいゲームをお試しください。'};
 if(analysis.status==='solvable'&&analysis.solution&&analysis.solution.length>0){
  const first=analysis.solution[0];
  return {status:'solvable',step:first,message:describeStepReason(g,first,{fromWinningPath:true})}
 }
 const moves=enumerateLegalMoves(g,{includeFoundationPullback:false,pruneObviousJunk:true});
 const scored=[];
 for(const m of moves){
  if(m.type==='draw')continue;
  const next=cloneState(g);if(!applyStep(next,m))continue;
  if(recentHistoryKeys.has(stateKey(next)))continue;
  const nextMoves=enumerateLegalMoves(next,{includeFoundationPullback:true,pruneObviousJunk:true});
  if(nextMoves.length===0&&!won(next))continue;
  scored.push({m,prio:priorityOfMove(g,m)});
 }
 scored.sort((a,b)=>b.prio-a.prio);
 if(scored.length>0&&scored[0].prio>=58){
  return {status:'heuristic',step:scored[0].m,message:describeStepReason(g,scored[0].m,{fromWinningPath:false})+'（勝ち筋全体は探索上限のため未確定）'}
 }
 if(g.stock.length>0||g.w.length>0){
  const sim=cloneState(g),seen=new Set([stateKey(sim)]),firstStep={type:'draw',recycle:sim.stock.length===0};let hasPlayable=false;
  for(let stepIdx=0;stepIdx<56;stepIdx++){
   if(!draw(sim))break;
   if(sim.w.length){
    const wm=enumerateLegalMoves(sim,{includeFoundationPullback:false,pruneObviousJunk:true}).filter(m=>m.type==='move'&&m.p.k==='w');
    if(wm.length>0){hasPlayable=true;break}
   }
   const k=stateKey(sim);if(seen.has(k))break;seen.add(k);
  }
  if(hasPlayable)return {status:'heuristic',step:firstStep,message:describeStepReason(g,firstStep,{fromWinningPath:false})+'（勝ち筋全体は探索上限のため未確定）'}
 }
 return {status:'unknown',step:null,message:'探索上限のため、有効な手を確認できません（詰みとは確定していません）。'}
}

let activeSince=document.hidden?null:Date.now();function tick(){const now=Date.now();if(activeSince!==null&&g&&!won(g))g.elapsed=(g.elapsed||0)+Math.max(0,now-activeSince);activeSince=document.hidden?null:now}
function finish(){if(won(g)&&g.id){record[g.mode]||={};record[g.mode][g.id]??=Math.max(1,Math.round(g.elapsed/1000))}}
function clock(n){return Math.floor(n/60)+'分'+n%60+'秒'}
const $=s=>document.querySelector(s),board=$('#board'),dialog=$('#choice'),bgmBtn=$('#bgm'),sfxInput=$('#sfx'),dlBar=$('#deadlock-bar'),dlUndo=$('#deadlock-undo'),dlFresh=$('#deadlock-fresh'),fxLayer=$('#fx-layer'),winOverlay=$('#win-overlay'),winSummary=$('#win-summary'),winClose=$('#win-close'),winFresh=$('#win-fresh'),key='neko023.v1',marks=['♠','♥','♦','♣'],names=['スペード','ハート','ダイヤ','クラブ'];
let record={},auto=false,sfxEnabled=true;let g,history=[],selected=null,down=null,saveIssue=false;
const DOUBLE_TAP_MS=260,TAP_DIST_PX=28,DRAG_PX=10,DOUBLE_TAP_COOLDOWN_MS=140,STOCK_SLOP_PX=24;
const MOTION_MS=170,DRAG_SETTLE_MS=130,GHOST_MS=120,SFX_MIN_GAP_MS=55;
let pendingTap=null,lastTap=null,doubleTapCooldownUntil=0;
let recentSeeds=new Set(),selectedDiff='normal',analysisJob=0,cachedAnalysisKey='',cachedAnalysis=null;
let celebratedWinId='',motionEpoch=0;
try{const saved=JSON.parse(localStorage.getItem(key));if(saved&&[1,3].includes(saved.g.mode)){g=saved.g;record=saved.record||{};auto=!!saved.auto;if(typeof saved.sfx==='boolean')sfxEnabled=saved.sfx;history=saved.history||[];if(g.diff&&DIFF_LABELS[g.diff])selectedDiff=g.diff;if(g.seed)recentSeeds.add(g.seed);if(won(g)&&g.id)celebratedWinId=g.id}}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify({g,history,record,auto,sfx:sfxEnabled}));saveIssue=false}catch{saveIssue=true}}

// --- 第5版 多展開ローカル合成BGM（32小節 A-A'-B-Coda 構成・約118秒・静かなフェルトピアノ＋和音＋変奏と休符） ---
// 外部音源・外部通信・課金なし／初期OFF／小音量／iPhone自動再生制約＆バックグラウンド停止準拠
const BGM_VOLUME=0.12,BGM_BEAT_SEC=0.92,BGM_LOOP_BEATS=128,BGM_STEP_MS=220,BGM_AHEAD_SEC=0.45;
// [beat, freq, dur, vel, voice(0=piano主旋律/アルペジオ, 1=低音持続和音, 2=柔らかな中音伴奏)]
const BGM_NOTES=[
 // === Section A (Bars 1-8): Fmaj9 -> Dm9 -> Bbmaj7 -> C6/9（落ち着いた主題・休符あり） ===
 [0,174.61,7.4,.30,1],[0,261.63,4.2,.20,2],[1.0,392.00,2.6,.24,0],[2.5,440.00,3.2,.25,0],[5.0,329.63,2.5,.21,0],
 [8,146.83,7.4,.30,1],[8,220.00,4.2,.19,2],[9.5,329.63,2.8,.23,0],[11.0,349.23,3.0,.24,0],[13.5,440.00,2.4,.20,0],
 [16,116.54,7.4,.31,1],[16,233.08,4.0,.19,2],[17.0,349.23,2.8,.23,0],[19.0,440.00,2.8,.23,0],[21.5,392.00,2.2,.19,0],
 [24,130.81,7.2,.30,1],[24,261.63,3.8,.19,2],[25.5,392.00,2.6,.22,0],[27.0,329.63,3.4,.21,0],

 // === Section A' (Bars 9-16): 主旋律の変奏（高音域へ穏やかに広がり、間を置いて着地） ===
 [32,174.61,7.4,.30,1],[32,261.63,4.0,.20,2],[33.0,440.00,2.4,.24,0],[34.5,523.25,3.0,.25,0],[36.5,587.33,2.6,.22,0],[38.5,523.25,2.2,.19,0],
 [40,146.83,7.4,.30,1],[40,220.00,4.0,.19,2],[41.0,440.00,2.8,.23,0],[43.0,392.00,2.6,.22,0],[45.0,349.23,3.0,.21,0],
 [48,116.54,7.4,.30,1],[48,293.66,4.0,.19,2],[49.5,440.00,2.6,.23,0],[51.0,523.25,2.8,.24,0],[53.5,440.00,2.4,.20,0],
 [56,130.81,7.2,.29,1],[56,261.63,3.8,.18,2],[57.5,392.00,2.6,.22,0],[59.5,349.23,2.6,.20,0],[61.5,329.63,2.4,.18,0],

 // === Section B (Bars 17-24): 思索的な展開部 Gm9 -> Am7 -> Bbmaj7 -> Dm9 -> Eb(add9) -> C7sus4 ===
 [64,196.00,7.4,.28,1],[64,293.66,4.0,.18,2],[65.5,349.23,2.6,.22,0],[67.5,440.00,3.2,.23,0],[70.0,392.00,2.4,.19,0],
 [72,110.00,7.4,.30,1],[72,220.00,4.0,.18,2],[73.0,329.63,2.6,.22,0],[75.0,392.00,3.0,.23,0],[77.5,523.25,2.6,.21,0],
 [80,116.54,7.4,.30,1],[80,233.08,4.0,.18,2],[81.5,392.00,2.6,.22,0],[83.5,440.00,2.8,.23,0],[86.0,587.33,2.4,.20,0],
 [88,155.56,3.8,.27,1],[88,233.08,3.2,.17,2],[89.5,392.00,2.6,.21,0],[92,130.81,4.0,.28,1],[93.0,349.23,2.8,.21,0],[94.5,329.63,2.2,.18,0],

 // === Section C / Turnaround (Bars 25-32): 余白を活かした静かな帰還 Fmaj7/A -> Bbmaj7 -> Gm7 -> C9sus4 ===
 [96,110.00,7.4,.29,1],[96,261.63,4.2,.18,2],[97.5,349.23,2.8,.22,0],[100.0,440.00,3.2,.22,0],[102.5,392.00,2.2,.18,0],
 [104,116.54,7.4,.29,1],[104,233.08,4.0,.18,2],[105.5,349.23,2.8,.22,0],[108.0,329.63,2.6,.20,0],[110.0,293.66,2.8,.19,0],
 [112,196.00,7.2,.27,1],[112,293.66,3.8,.17,2],[113.5,349.23,2.8,.21,0],[116.0,440.00,2.8,.20,0],
 [120,130.81,7.4,.28,1],[120,261.63,4.0,.17,2],[121.5,392.00,2.8,.20,0],[124.0,329.63,3.2,.18,0]
];
const bgm={
 ctx:null,master:null,filter:null,timer:null,nodes:new Set(),
 userEnabled:false,playing:false,pausedByBg:false,session:0,
 originTime:0,lastBeat:-0.001,cycle:0,
 updateUi(){
  if(!bgmBtn)return;
  const on=this.playing;
  bgmBtn.textContent=on?'BGM オン':'BGM オフ';
  bgmBtn.setAttribute('aria-pressed',on?'true':'false');
  bgmBtn.setAttribute('aria-label',on?'BGMを停止':'BGMを再生');
 },
 ensure(){
  if(this.ctx)return true;
  const Ctor=window.AudioContext||window.webkitAudioContext;
  if(!Ctor)return false;
  const c=new Ctor(),m=c.createGain(),f=c.createBiquadFilter(),d=c.createDelay(1),fb=c.createGain(),wet=c.createGain();
  m.gain.setValueAtTime(0,c.currentTime);
  f.type='lowpass';f.frequency.setValueAtTime(1350,c.currentTime);f.Q.setValueAtTime(.55,c.currentTime);
  d.delayTime.setValueAtTime(.42,c.currentTime);fb.gain.setValueAtTime(.25,c.currentTime);wet.gain.setValueAtTime(.24,c.currentTime);
  f.connect(m);f.connect(d);d.connect(fb);fb.connect(d);d.connect(wet);wet.connect(m);m.connect(c.destination);
  this.ctx=c;this.master=m;this.filter=f;return true
 },
 scheduleNote(ev,t){
  const c=this.ctx;if(!c||!this.filter)return;
  const [,freq,dur,vel,voice]=ev,o1=c.createOscillator(),o2=c.createOscillator(),env=c.createGain(),hg=c.createGain();
  const isPad=voice===1;
  o1.type=isPad?'sine':'triangle';o2.type=voice===2?'sine':isPad?'triangle':'sine';
  o1.frequency.setValueAtTime(freq,t);o2.frequency.setValueAtTime(freq*2,t);
  hg.gain.setValueAtTime(isPad?.10:voice===2?.14:.20,t);
  env.gain.setValueAtTime(.0001,t);
  if(isPad){
   env.gain.linearRampToValueAtTime(vel*.46,t+1.2);
   env.gain.linearRampToValueAtTime(vel*.32,t+dur*.68);
   env.gain.exponentialRampToValueAtTime(.0001,t+dur);
  }else if(voice===2){
   env.gain.linearRampToValueAtTime(vel*.56,t+.08);
   env.gain.exponentialRampToValueAtTime(vel*.22,t+Math.min(.9,dur*.4));
   env.gain.exponentialRampToValueAtTime(.0001,t+dur);
  }else{
   env.gain.linearRampToValueAtTime(vel*.72,t+.038);
   env.gain.exponentialRampToValueAtTime(vel*.26,t+Math.min(.62,dur*.34));
   env.gain.exponentialRampToValueAtTime(.0001,t+dur);
  }
  o1.connect(env);o2.connect(hg);hg.connect(env);env.connect(this.filter);
  const end=t+dur+.06;o1.start(t);o2.start(t);o1.stop(end);o2.stop(end);
  this.nodes.add(o1);this.nodes.add(o2);
  o1.onended=()=>{this.nodes.delete(o1);this.nodes.delete(o2);try{o1.disconnect();o2.disconnect();hg.disconnect();env.disconnect()}catch{}}
 },
 tick(){
  if(!this.playing||!this.ctx||this.ctx.state!=='running')return;
  const now=this.ctx.currentTime,horizon=now+BGM_AHEAD_SEC,elapsed=(horizon-this.originTime)/BGM_BEAT_SEC;
  while(true){
   const base=this.cycle*BGM_LOOP_BEATS;let progressed=false;
   for(const ev of BGM_NOTES){
    const abs=base+ev[0];if(abs<=this.lastBeat)continue;if(abs>elapsed)return;
    this.scheduleNote(ev,Math.max(now+.01,this.originTime+abs*BGM_BEAT_SEC));
    this.lastBeat=abs;progressed=true;
   }
   if(elapsed>=(this.cycle+1)*BGM_LOOP_BEATS){this.cycle++;if(!progressed&&this.cycle>100000)return}else return
  }
 },
 silence(fadeSec=.16){
  if(this.timer!==null){clearInterval(this.timer);this.timer=null}
  if(this.ctx&&this.master){
   const now=this.ctx.currentTime;
   try{this.master.gain.cancelScheduledValues(now);this.master.gain.setValueAtTime(this.master.gain.value,now);this.master.gain.linearRampToValueAtTime(0,now+fadeSec)}catch{}
  }
  for(const o of this.nodes){try{o.stop((this.ctx?this.ctx.currentTime:0)+fadeSec+.02)}catch{}}
  this.nodes.clear()
 },
 async start(){
  const sid=++this.session;
  if(!this.ensure()){this.userEnabled=false;this.playing=false;this.updateUi();return false}
  this.userEnabled=true;this.pausedByBg=false;
  if(document.hidden){this.playing=false;this.pausedByBg=true;this.updateUi();return false}
  try{if(this.ctx.state==='suspended'||this.ctx.state==='interrupted')await this.ctx.resume()}catch{if(sid===this.session){this.playing=false;this.updateUi()}return false}
  if(sid!==this.session||document.hidden||!this.userEnabled||this.ctx.state!=='running'){
   if(sid===this.session){this.playing=false;this.updateUi()}return false
  }
  this.silence(0);
  this.playing=true;
  const now=this.ctx.currentTime;
  this.originTime=now+.03;this.lastBeat=-.001;this.cycle=0;
  this.master.gain.cancelScheduledValues(now);this.master.gain.setValueAtTime(0,now);this.master.gain.linearRampToValueAtTime(BGM_VOLUME,now+.4);
  this.tick();
  this.timer=setInterval(()=>this.tick(),BGM_STEP_MS);
  this.updateUi();return true
 },
 async stop(){
  this.session++;this.userEnabled=false;this.pausedByBg=false;this.playing=false;
  this.silence(.16);
  if(this.ctx&&this.ctx.state==='running'&&this.ctx.suspend){try{await this.ctx.suspend()}catch{}}
  this.updateUi();return true
 },
 async toggle(){return (this.userEnabled&&(this.playing||this.pausedByBg))?this.stop():this.start()},
 pauseForBackground(){
  this.session++;
  if(!this.playing&&!this.pausedByBg)return;
  this.pausedByBg=this.userEnabled;this.playing=false;
  this.silence(.12);
  if(this.ctx&&this.ctx.state==='running'&&this.ctx.suspend){this.ctx.suspend().catch(()=>{})}
  this.updateUi()
 },
 resumeFromBackground(){
  if(document.hidden||!this.userEnabled||!this.pausedByBg)return;
  this.start()
 }
};

// --- 効果音（選択・合法移動の2種／BGMとは独立／外部素材ゼロ／初期有効・明示操作まで無音／バックグラウンド無音） ---
// 組札に置いたときの子猫の鳴き声（10種類）。音声ファイルを使わず合成する
// 各声は1〜3音（seg）からなる。f：[時間の割合, 高さHz]、f1/f2：口の形（声の響き）、vib：[揺れの速さ, 幅Hz]、trill：ころころ鳴らす速さ
const MEOWS=[
 {name:'甘えるみゅ〜ん',v:0.69,segs:[{at:0,d:.68,f:[[0,455],[.24,560],[.47,625],[.68,590],[1,420]],f1:[[0,480],[.38,950],[.68,850],[1,560]],f2:[[0,1300],[.38,1900],[1,1450]],vib:[5.5,9],att:.22}]},
 {name:'短いみっ',v:0.60,segs:[{at:0,d:.15,f:[[0,640],[.6,880],[1,820]],f1:[[0,700],[.5,1300],[1,1100]],f2:[[0,1900],[1,2700]],vib:[0,0],att:.03}]},
 {name:'細いぴぃ',v:1.03,segs:[{at:0,d:.34,f:[[0,740],[.3,850],[1,720]],f1:[[0,1000],[.4,1350],[1,1100]],f2:[[0,2400],[1,2700]],vib:[9,10],att:.09,q:5}]},
 {name:'低いなぁ〜ん',v:0.59,segs:[{at:0,d:.82,f:[[0,320],[.3,410],[.6,400],[1,295]],f1:[[0,450],[.35,800],[1,500]],f2:[[0,1100],[.35,1500],[1,1150]],vib:[4.5,6],att:.16,lp:2000}]},
 {name:'にゃ〜にゃ',v:0.62,segs:[{at:0,d:.24,f:[[0,430],[.5,560],[1,500]],f1:[[0,520],[.5,1000],[1,760]],f2:[[0,1400],[1,1900]],vib:[0,0],att:.04},{at:.33,d:.3,f:[[0,470],[.4,580],[1,410]],f1:[[0,540],[.45,1050],[1,640]],f2:[[0,1450],[1,1700]],vib:[5,6],att:.05}]},
 {name:'問いかけみゃ？',v:0.60,segs:[{at:0,d:.42,f:[[0,480],[.55,560],[1,820]],f1:[[0,520],[.6,1000],[1,1250]],f2:[[0,1400],[1,2300]],vib:[0,0],att:.08}]},
 {name:'ころころるるっ',v:0.41,segs:[{at:0,d:.5,f:[[0,500],[.5,560],[1,470]],f1:[[0,450],[1,650]],f2:[[0,1200],[1,1500]],vib:[0,0],trill:24,att:.05,lp:2400}]},
 {name:'眠たいふみゃ…',v:0.62,segs:[{at:0,d:.95,f:[[0,380],[.45,470],[1,340]],f1:[[0,400],[.5,720],[1,450]],f2:[[0,1050],[.5,1350],[1,1000]],vib:[3.5,5],att:.38,lp:1800}]},
 {name:'元気なにゃっ',v:0.66,segs:[{at:0,d:.24,f:[[0,540],[.35,740],[1,500]],f1:[[0,700],[.35,1350],[1,850]],f2:[[0,1900],[.35,2600],[1,2000]],vib:[0,0],att:.015}]},
 {name:'みゅみゅみゅ',v:0.45,segs:[{at:0,d:.09,f:[[0,780],[1,840]],f1:[[0,760],[1,1200]],f2:[[0,2200],[1,2600]],vib:[0,0],att:.035},{at:.13,d:.09,f:[[0,790],[1,860]],f1:[[0,780],[1,1250]],f2:[[0,2250],[1,2650]],vib:[0,0],att:.035},{at:.26,d:.13,f:[[0,800],[.5,870],[1,740]],f1:[[0,800],[.5,1400],[1,1000]],f2:[[0,2300],[1,2500]],vib:[0,0],att:.035}]}
];
function meowRamp(p,pts,t,d,exp){p.setValueAtTime(pts[0][1],t);for(const [k,v] of pts.slice(1)){(exp&&p.exponentialRampToValueAtTime?p.exponentialRampToValueAtTime(v,t+k*d):p.linearRampToValueAtTime(v,t+k*d))}}
function meowSeg(c,out,t,s,vol){
 const d=s.d,o=c.createOscillator(),f1=c.createBiquadFilter(),f2=c.createBiquadFilter(),g1=c.createGain(),g2=c.createGain(),lp=c.createBiquadFilter(),env=c.createGain(),nodes=[o,f1,f2,g1,g2,lp,env];
 o.type='sawtooth';meowRamp(o.frequency,s.f,t,d,true);
 if(s.vib[1]){const l=c.createOscillator(),lg=c.createGain();l.type='sine';l.frequency.setValueAtTime(s.vib[0],t);lg.gain.setValueAtTime(s.vib[1],t);l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(t+d+.03);nodes.push(l,lg)}
 f1.type='bandpass';f1.Q.setValueAtTime(s.q||2.8,t);meowRamp(f1.frequency,s.f1,t,d,false);
 f2.type='bandpass';f2.Q.setValueAtTime((s.q||2.8)+1,t);meowRamp(f2.frequency,s.f2,t,d,false);
 g1.gain.setValueAtTime(1,t);g2.gain.setValueAtTime(.35,t);
 lp.type='lowpass';lp.frequency.setValueAtTime(s.lp||3000,t);
 env.gain.setValueAtTime(.0001,t);
 env.gain.linearRampToValueAtTime(vol*.3,t+s.att*.35);
 env.gain.linearRampToValueAtTime(vol,t+s.att);
 env.gain.linearRampToValueAtTime(vol*.8,t+Math.max(s.att+.01,d*.7));
 env.gain.exponentialRampToValueAtTime(.0001,t+d);
 let last=env;
 if(s.trill){const am=c.createGain(),l=c.createOscillator(),lg=c.createGain();am.gain.setValueAtTime(.55,t);l.type='sine';l.frequency.setValueAtTime(s.trill,t);lg.gain.setValueAtTime(.45,t);l.connect(lg);lg.connect(am.gain);env.connect(am);l.start(t);l.stop(t+d+.03);nodes.push(am,l,lg);last=am}
 o.connect(f1);o.connect(f2);f1.connect(g1);f2.connect(g2);g1.connect(lp);g2.connect(lp);lp.connect(env);last.connect(out);
 o.start(t);o.stop(t+d+.03);
 o.onended=()=>{try{nodes.forEach(n=>n.disconnect())}catch{}};
}
function meowVoice(c,out,t,vol,i){const m=MEOWS[i]||MEOWS[0];for(const s of m.segs)meowSeg(c,out,t+s.at,s,vol*m.v)}
const sfx={
 ctx:null,filter:null,lastMoveAt:0,lastSelectAt:0,lastMeow:-1,
 // 鳴き声はランダム。ただし直前と同じ声は選ばない
 nextMeow(){const n=MEOWS.length;if(n<2)return 0;let i=Math.floor(Math.random()*(this.lastMeow<0?n:n-1));if(this.lastMeow>=0&&i>=this.lastMeow)i++;this.lastMeow=i;return i},
 counts:{select:0,move:0,meow:0},
 ensure(){
  if(this.ctx)return true;
  const Ctor=window.AudioContext||window.webkitAudioContext;
  if(!Ctor)return false;
  const c=new Ctor(),f=c.createBiquadFilter();
  f.type='lowpass';f.frequency.setValueAtTime(1900,c.currentTime);f.Q.setValueAtTime(.5,c.currentTime);
  f.connect(c.destination);
  this.ctx=c;this.filter=f;return true
 },
 emit(kind){
  const c=this.ctx;if(!c||!this.filter||c.state!=='running'||document.hidden||!sfxEnabled)return false;
  const t=c.currentTime+0.004;
  if(kind==='meow'){meowVoice(c,c.destination,t,.3,this.nextMeow());return true}
  if(kind==='select'){
   // 軽やかで短い指先タッチ音（約48ms・小音量）
   const o=c.createOscillator(),env=c.createGain();
   o.type='sine';
   o.frequency.setValueAtTime(740,t);
   if(o.frequency.exponentialRampToValueAtTime)o.frequency.exponentialRampToValueAtTime(920,t+.038);
   env.gain.setValueAtTime(.0001,t);
   env.gain.linearRampToValueAtTime(.065,t+.006);
   env.gain.exponentialRampToValueAtTime(.0001,t+.048);
   o.connect(env);env.connect(this.filter);
   o.start(t);o.stop(t+.055);
   o.onended=()=>{try{o.disconnect();env.disconnect()}catch{}};
   return true
  }
  // 合法移動の成立音：選択音と明確に違う温かみのある短い2音着地音（約100ms・小音量）
  const o1=c.createOscillator(),o2=c.createOscillator(),e1=c.createGain(),e2=c.createGain();
  o1.type='triangle';o2.type='triangle';
  o1.frequency.setValueAtTime(392.0,t);
  o2.frequency.setValueAtTime(523.25,t+.036);
  e1.gain.setValueAtTime(.0001,t);
  e1.gain.linearRampToValueAtTime(.085,t+.01);
  e1.gain.exponentialRampToValueAtTime(.0001,t+.062);
  e2.gain.setValueAtTime(.0001,t+.036);
  e2.gain.linearRampToValueAtTime(.075,t+.046);
  e2.gain.exponentialRampToValueAtTime(.0001,t+.105);
  o1.connect(e1);e1.connect(this.filter);
  o2.connect(e2);e2.connect(this.filter);
  o1.start(t);o1.stop(t+.07);
  o2.start(t+.036);o2.stop(t+.115);
  o2.onended=()=>{try{o1.disconnect();o2.disconnect();e1.disconnect();e2.disconnect()}catch{}};
  return true
 },
 play(kind){
  if(!sfxEnabled||document.hidden)return false;
  const now=Date.now();
  if(kind==='move'||kind==='meow'){
   if(now-this.lastMoveAt<SFX_MIN_GAP_MS)return false;
   this.lastMoveAt=now;
  }else{
   if(now-this.lastSelectAt<SFX_MIN_GAP_MS)return false;
   this.lastSelectAt=now;
  }
  if(!this.ensure())return false;
  this.counts[kind]=(this.counts[kind]||0)+1;
  if(this.ctx.state==='running'){this.emit(kind);return true}
  if((this.ctx.state==='suspended'||this.ctx.state==='interrupted')&&this.ctx.resume){
   this.ctx.resume().then(()=>{this.emit(kind)}).catch(()=>{});
  }
  return true
 },
 pauseForBackground(){
  if(this.ctx&&this.ctx.state==='running'&&this.ctx.suspend){this.ctx.suspend().catch(()=>{})}
 }
};

// --- 札の移動アニメーション（FLIP約170ms／ドラッグは着地中心約130ms／薄い短い残像・入力非遮断／reduce-motion省略） ---
function prefersReducedMotion(){
 return Boolean(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)
}
function clearMotionFx(){
 motionEpoch++;
 if(fxLayer&&fxLayer.replaceChildren)fxLayer.replaceChildren();
}
function captureCardRects(){
 if(prefersReducedMotion()||!board||typeof board.querySelectorAll!=='function')return null;
 const map=new Map();
 const els=board.querySelectorAll('.card[data-c]');
 for(const el of els){
  if(typeof el.getBoundingClientRect!=='function')continue;
  const r=el.getBoundingClientRect();
  if(r&&r.width>0&&r.height>0&&el.dataset&&el.dataset.c!==undefined){
   map.set(String(el.dataset.c),{left:r.left,top:r.top,width:r.width,height:r.height});
  }
 }
 return map
}
function animateMovedCards(beforeRects,{fromDrag=false,dropPoint=null}={}){
 if(!beforeRects||!beforeRects.size||prefersReducedMotion()||typeof window.requestAnimationFrame!=='function')return 0;
 if(!board||typeof board.querySelectorAll!=='function')return 0;
 const epoch=motionEpoch;
 const dur=fromDrag?DRAG_SETTLE_MS:MOTION_MS;
 const movedEls=[];
 for(const el of board.querySelectorAll('.card[data-c]')){
  const keyC=el.dataset&&el.dataset.c!==undefined?String(el.dataset.c):'';
  const prev=beforeRects.get(keyC);
  if(!prev||typeof el.getBoundingClientRect!=='function')continue;
  const cur=el.getBoundingClientRect();
  let dx=prev.left-cur.left,dy=prev.top-cur.top;
  if(Math.hypot(dx,dy)<6)continue;
  if(fromDrag){
   // ドラッグ時は出発点から飛ばさず着地付近から短くスッと収める
   if(dropPoint){
    const rawX=dropPoint.x-(cur.left+cur.width/2),rawY=dropPoint.y-(cur.top+cur.height/2);
    const dist=Math.hypot(rawX,rawY),cap=36;
    const scale=dist>cap?cap/dist:1;
    dx=rawX*scale;dy=rawY*scale;
   }else{
    const dist=Math.hypot(dx,dy),cap=28;
    const scale=dist>cap?cap/dist:1;
    dx*=scale;dy*=scale;
   }
  }
  movedEls.push({el,prev,cur,dx,dy});
 }
 if(!movedEls.length)return 0;
 for(const item of movedEls){
  const {el,prev,dx,dy}=item;
  el.classList.add('moving');
  el.style.transition='none';
  el.style.transform=`translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0)`;
  const clean=()=>{
   if(el.classList&&el.classList.remove)el.classList.remove('moving');
   el.style.transition='';el.style.transform='';
  };
  if(el.addEventListener)el.addEventListener('transitionend',clean,{once:true});
  // 薄い短い残像（通常移動のみ・演出専用レイヤー・札本体の絵や数字は透かさず入力を奪わない）
  if(!fromDrag&&fxLayer&&movedEls.length<=6){
   const ghost=document.createElement('div');
   ghost.className='fx-ghost';
   ghost.style.left=prev.left.toFixed(1)+'px';
   ghost.style.top=prev.top.toFixed(1)+'px';
   ghost.style.width=prev.width.toFixed(1)+'px';
   ghost.style.height=prev.height.toFixed(1)+'px';
   ghost.style.opacity='0.28';
   ghost.style.transform='translate3d(0,0,0)';
   fxLayer.append(ghost);
   const removeGhost=()=>{if(ghost.remove)ghost.remove()};
   if(ghost.addEventListener)ghost.addEventListener('transitionend',removeGhost,{once:true});
   window.requestAnimationFrame(()=>{
    if(epoch!==motionEpoch){removeGhost();return}
    ghost.style.transition=`transform ${GHOST_MS}ms ease-out,opacity ${GHOST_MS}ms ease-out`;
    ghost.style.transform=`translate3d(${(-dx*.42).toFixed(1)}px,${(-dy*.42).toFixed(1)}px,0)`;
    ghost.style.opacity='0';
   });
  }
 }
 window.requestAnimationFrame(()=>{
  if(epoch!==motionEpoch)return;
  for(const {el} of movedEls){
   el.style.transition=`transform ${dur}ms cubic-bezier(.22,1,.36,1)`;
   el.style.transform='translate3d(0,0,0)';
  }
 });
 return movedEls.length
}

// --- クリア演出オーバーレイ（二重計上・二重演出防止＋タッチ勝利直後の合成click誤閉鎖防止） ---
let winOpenCount=0,winShownAt=0;
function hideWinOverlay(){
 if(winOverlay)winOverlay.hidden=true;
}
function showWinOverlay(){
 if(!winOverlay||!g)return;
 winOpenCount++;
 winShownAt=Date.now();
 const sec=Math.max(1,Math.round((g.elapsed||0)/1000));
 const diffText=g.diff&&DIFF_LABELS[g.diff]?'・'+DIFF_LABELS[g.diff]:'';
 if(winSummary)winSummary.textContent=g.mode+'枚めくり'+diffText+'　·　'+g.moves+' 手　·　'+clock(sec);
 winOverlay.hidden=false;
 if(winClose&&typeof winClose.focus==='function')winClose.focus();
}

function setDeadlockUi(show){
 if(!dlBar)return;
 dlBar.hidden=!show;
 if(dlUndo)dlUndo.disabled=!history.length;
}
function cancelAnalysis(){analysisJob++}
function scheduleBackgroundAnalysis(){
 cancelAnalysis();
 if(!g||won(g)){setDeadlockUi(false);return}
 const k=stateKey(g);
 if(cachedAnalysisKey===k&&cachedAnalysis){
  setDeadlockUi(cachedAnalysis.status==='deadlock');
  return
 }
 setDeadlockUi(false);
 // requestAnimationFrame を使い、描画・タップ・札めくりを一切止めず、かつタイマー試験とも競合させない
 if(typeof window.requestAnimationFrame!=='function')return;
 const job=++analysisJob;
 const analyzer=createBoardAnalyzer(g,{maxNodes:3200,maxTimeMs:380,chunkMs:6});
 const step=()=>{
  if(job!==analysisJob||!g||stateKey(g)!==k)return;
  const r=analyzer.stepChunk();
  if(!r.done){window.requestAnimationFrame(step);return}
  if(job!==analysisJob||!g||stateKey(g)!==k)return;
  cachedAnalysisKey=k;cachedAnalysis=r;
  setDeadlockUi(r.status==='deadlock');
 };
 window.requestAnimationFrame(step);
}
function recentHistoryKeySet(){
 const s=new Set();
 for(const snap of history.slice(-16)){try{s.add(stateKey(JSON.parse(snap)))}catch{}}
 return s
}

function clearPendingTap(){if(pendingTap){clearTimeout(pendingTap.timer);pendingTap=null}}
function flushPendingTap(){if(!pendingTap)return;const pt=pendingTap;clearPendingTap();tap(pt.p)}
function change(action,opts={}){
 cancelAnalysis();clearPendingTap();tick();
 const wasWon=won(g);
 const alreadyRecorded=Boolean(g&&g.id&&record[g.mode]&&Object.prototype.hasOwnProperty.call(record[g.mode],g.id));
 const beforeRects=captureCardRects();
 const before=JSON.stringify(g);
 const fBefore=g.f.reduce((n,p)=>n+p.length,0);
 if(!action())return false;
 if(auto){for(let n=0;n<52;n++){const pair=suggested(g,true);if(!pair)break;move(g,...pair)}}
 finish();
 history.push(before);if(history.length>100)history.shift();
 selected=null;cachedAnalysisKey='';cachedAnalysis=null;
 save();render();
 // 右上の組札に札が増えたときは子猫の鳴き声、それ以外はいつもの移動音
 sfx.play(g.f.reduce((n,p)=>n+p.length,0)>fBefore?'meow':'move');
 animateMovedCards(beforeRects,opts);
 if(!wasWon&&won(g)&&!alreadyRecorded&&(!g.id||celebratedWinId!==g.id)){
  celebratedWinId=g.id||'__win__';
  showWinOverlay();
 }
 return true
}
const face=r=>({1:'A',11:'J',12:'Q',13:'K'}[r]||r);

const SUIT_GLYPHS=[
 'M0-6.8C-3-3-6.2-.2-6.2 2c0 2 1.7 3.2 3.3 2.8 1.1-.2 1.9-.9 2.3-1.7L-2 6.8h4L.6 3.1c.4.8 1.2 1.5 2.3 1.7 1.6.4 3.3-.8 3.3-2.8 0-2.2-3.2-5-6.2-8.8Z',
 'M0-3.8C-2.3-6.6-6.4-4.9-6.4-1.6c0 3.3 4.3 6.1 6.4 8.1 2.1-2 6.4-4.8 6.4-8.1 0-3.3-4.1-5-6.4-2.2Z',
 'M0-6.6 5.4 0 0 6.6-5.4 0Z',
 'M0-6.6a2.9 2.9 0 1 1-.01 0m-3.4 5.3a2.8 2.8 0 1 1-.01 0m6.8 0a2.8 2.8 0 1 1-.01 0M-1.8 6.6h3.6L.6 1.3H-.6Z'
];
// --- ポーズつきのネコ絵札。毛柄はマークごと（♠灰色・♥三毛・♦黒ぶち・♣キジトラ）、ポーズは役ごと（K腕組み・Q扇・J剣） ---
const CAT_COATS=[
 {id:'gray',base:'#a9b1bb',ear:['#a9b1bb','#a9b1bb'],earIn:'#f2c6c6',muzzle:'#eef1f4',stripe:'#78828d',arm:'#a9b1bb',toe:'#5f6872',pattern:'tabby-light'},
 {id:'calico',base:'#fffdf8',ear:['#e68a35','#332e32'],earIn:'#fad0c9',muzzle:null,stripe:null,arm:'#fffdf8',toe:'#2b2320',pattern:'calico'},
 {id:'black-white',base:'#fffdf8',ear:['#2e2f38','#2e2f38'],earIn:'#f4b9b9',muzzle:null,stripe:null,arm:'#fffdf8',toe:'#2b2320',pattern:'patches'},
 {id:'brown-tabby',base:'#a07a52',ear:['#a07a52','#a07a52'],earIn:'#eab8a4',muzzle:'#f1e3cc',stripe:'#4d3727',arm:'#a07a52',toe:'#4d3727',pattern:'tabby'}
];
// 腕は「縁取りの太線＋毛色の細線」の2本重ねで描く
function arm(d,coat,line,w=10){return '<path d="'+d+'" fill="none" stroke="'+line+'" stroke-width="'+(w+3.6)+'"/><path d="'+d+'" fill="none" stroke="'+coat+'" stroke-width="'+w+'"/>'}
// 頭（耳・顔の地色・柄・口元）。柄は顔の輪郭の内側だけに描く
function catHead(cv,cy,clipId){
 const dy=cy-61,st=cv.stripe;let pat='';
 if(cv.pattern==='calico')pat='<path d="M29 53c5-16 20-19 27-15-4 10-13 18-25 20Z" fill="#e68a35"/><path d="M91 53c-4-15-17-18-24-14 5 9 14 16 24 18Z" fill="#332e32"/>';
 else if(cv.pattern==='patches')pat='<path d="M20 18H100V51Q87 46 75 52L60 41 45 52Q33 46 20 51Z" fill="#2e2f38"/><ellipse cx="85" cy="72" rx="6.5" ry="4.6" fill="#2e2f38"/>';
 else if(st){const w=cv.pattern==='tabby'?3.2:2.5;pat='<g fill="none" stroke="'+st+'" stroke-width="'+w+'"><path d="M51 37l4 9 5-7 5 7 4-9"/><path d="M27 57l10 2m-11 6h10m55-8-10 2m11 6H83"/>'+(cv.pattern==='tabby'?'<path d="M35 43l6 5m44-5-6 5M44 34l3 5m29-5-3 5"/>':'')+'</g>'}
 return '<g transform="translate(0 '+dy+')"><clipPath id="'+clipId+'"><ellipse cx="60" cy="61" rx="33" ry="28"/></clipPath>'
  +'<path d="M27 48 23 23l24 14Z" fill="'+cv.ear[0]+'"/><path d="M93 48 97 23 73 37Z" fill="'+cv.ear[1]+'"/><path d="M31 43 29 31l12 7Zm58 0 2-12-12 7Z" fill="'+cv.earIn+'" stroke-width="1.5"/>'
  +'<ellipse cx="60" cy="61" rx="33" ry="28" fill="'+cv.base+'"/><g clip-path="url(#'+clipId+')" stroke="none">'+pat+(cv.muzzle?'<ellipse cx="60" cy="72" rx="17" ry="11" fill="'+cv.muzzle+'"/>':'')+'</g>'
  +'<ellipse cx="60" cy="61" rx="33" ry="28" fill="none"/></g>'
}
function cat(r,s=0){
 const isRed=s===1||s===2,accent=isRed?'#b82542':'#27415c',gem=isRed?'#c62828':'#1f2937',glyph=SUIT_GLYPHS[s]||SUIT_GLYPHS[0];
 const cv=CAT_COATS[s]||CAT_COATS[0],clip='neko-head-'+r+'-'+s,L='#2b2320';
 const head=cy=>catHead(cv,cy,clip),open=(role,pose)=>'<svg aria-hidden="true" viewBox="0 0 120 120" data-cat-role="'+role+'" data-cat-coat="'+cv.id+'" data-cat-pose="'+pose+'"><g stroke="'+L+'" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">';
 const armStripes=cv.stripe?'<path d="M48 99l2-5m8 5 1-5m8 5 1-5" stroke="'+cv.stripe+'" stroke-width="2"/>':'';
 if(r===13){
  // 王様：あごを上げ、まぶたを半分閉じて見下ろす。腕を組み、王笏を肩に立てかける
  return open('king','arms-crossed')
  +'<path d="M96 116 104 40" stroke-width="7"/><path d="M96 116 104 40" stroke="#f5c644" stroke-width="3.2"/><circle cx="104.6" cy="35" r="5.6" fill="#f5c644"/><path d="M104.8 29.4v-5m-2.6 2.4h5.2" stroke-width="2"/>'
  +'<path d="M18 118c3-27 16-34 42-34s39 7 42 34Z" fill="'+accent+'"/>'
  +'<path d="M30 88q30 13 60 0l3 9q-33 14-66 0Z" fill="#fffaf0"/><g stroke="none" fill="'+L+'"><ellipse cx="38" cy="94" rx="1.3" ry="2"/><ellipse cx="50" cy="98.5" rx="1.3" ry="2"/><ellipse cx="70" cy="98.5" rx="1.3" ry="2"/><ellipse cx="82" cy="94" rx="1.3" ry="2"/></g>'
  +arm('M27 102q24-14 57-10',cv.arm,L,9)+'<circle cx="85" cy="92" r="6.2" fill="'+cv.arm+'"/>'
  +arm('M93 102q-24-14-57-10',cv.arm,L,9)+'<circle cx="35" cy="92" r="6.2" fill="'+cv.arm+'"/><path d="M33 90.5v3m4-3v3" stroke="'+cv.toe+'" stroke-width="1.5"/>'+armStripes
  +head(57)
  +'<g transform="rotate(-9 60 22)"><path d="M36 30l5-21 10 10 9-15 9 15 10-10 5 21Z" fill="#f5c644"/><path d="M36 30h48" stroke-width="2.4"/><circle cx="60" cy="22" r="3.6" fill="'+gem+'" stroke-width="1.8"/></g>'
  +'<path d="M39 46q7-5 14-2m15-2q7-3 14 2" fill="none" stroke-width="2.4"/>'
  +'<path d="M41 55.5h12" stroke-width="3"/><path d="M42.5 56a4.5 3.6 0 0 0 9 0Z" fill="'+L+'" stroke-width="1.4"/><path d="M67 55.5h12" stroke-width="3"/><path d="M68.5 56a4.5 3.6 0 0 0 9 0Z" fill="'+L+'" stroke-width="1.4"/>'
  +'<circle cx="38" cy="65" r="3.2" fill="#f4a39b" stroke="none"/><circle cx="82" cy="65" r="3.2" fill="#f4a39b" stroke="none"/>'
  +'<path d="M56.5 61.5h7L60 65.5Z" fill="#d97268" stroke-width="1.8"/><path d="M60 65.5q-3 3.5-6.5 2.2m6.5-2.2q5 5.5 11-.5" fill="none" stroke-width="2.2"/>'
  +'<path d="M21 63l14 2m-15 5 15-1m64-6-14 2m15 5-15-1" fill="none" stroke-width="1.9"/>'
  +'<g transform="translate(60 113.5) scale(.68)" stroke="none"><path d="'+glyph+'" fill="'+gem+'"/></g></g></svg>'
 }
 if(r===12){
  // 女王：首を少しかしげて目を細め、扇で口元を隠す。真珠の首飾り
  return open('queen','fan')
  +'<path d="M24 118c3-26 15-33 36-33s33 7 36 33Z" fill="'+accent+'"/><path d="M38 88q7 11 14 4 8 9 16 0 7 7 14-4l-4 15H42Z" fill="#fffdf8"/>'
  +'<g fill="#fffdf8" stroke-width="1.1"><circle cx="45" cy="95" r="1.9"/><circle cx="51" cy="98" r="1.9"/><circle cx="57" cy="99.3" r="1.9"/><circle cx="63" cy="99.3" r="1.9"/><circle cx="69" cy="98" r="1.9"/><circle cx="75" cy="95" r="1.9"/></g>'
  +'<g transform="rotate(-9 60 62)">'+head(61)
  +'<path d="M43 31c5-9 11-12 17-19 6 7 12 10 17 19Z" fill="#f7ce52"/><circle cx="60" cy="11" r="2.8" fill="#fffdf8" stroke-width="1.8"/><circle cx="60" cy="23" r="3.2" fill="'+gem+'" stroke-width="1.7"/>'
  +'<path d="M41 59q6 5 12 0m14 0q6 5 12 0" fill="none" stroke-width="2.6"/><path d="M41 59l-3-2.5m41 2.5 3-2.5" stroke-width="2"/>'
  +'<circle cx="82" cy="67" r="3.6" fill="#f6aeb0" stroke="none"/><path d="M98 67l-13 2m14 4H85" fill="none" stroke-width="1.8"/>'
  +'<path d="M57 66h6l-3 3.5Z" fill="#e57b84" stroke-width="1.7"/></g>'
  +arm('M36 110q-12-10-7-26',cv.arm,L,9)
  +'<path d="M36 90 13 72A29 29 0 0 1 54 63Z" fill="#f4b6c2"/><path d="M36 90 20 66m16 24 4-28m-4 28-12-26m12 26 10-25" fill="none" stroke="#c56a7c" stroke-width="1.4"/><path d="M13 72A29 29 0 0 1 54 63" fill="none" stroke="#e7b84a" stroke-width="2.4"/>'
  +'<circle cx="32" cy="86" r="6" fill="'+cv.arm+'"/><path d="M29.5 84.5v3m4.5-3.4v3" stroke="'+cv.toe+'" stroke-width="1.4"/>'
  +'<g transform="translate(60 109)" stroke="none"><path d="'+glyph+'" fill="#fffdf8"/></g></g></svg>'
 }
 // 王子：帽子を斜めにかぶり、目を輝かせて笑い、片手で剣を高く掲げる。もう片方の手は腰に
 return open('knight','sword-raised')
  +'<path d="M22 118c3-26 15-33 38-33s35 7 38 33Z" fill="'+accent+'"/><path d="M44 86 60 101 76 86l-5 32H49Z" fill="#e2e8f0"/><path d="M52 86q8 10 16 0l-4 8h-8Z" fill="#fffdf9" stroke-width="1.8"/><path d="M33 99 87 115" stroke="#f7c948" stroke-width="4"/>'
  +arm('M33 96q-9 6-5 15',cv.arm,L,9)
  +head(62)
  +'<g transform="rotate(12 60 32)"><path d="M37 36c4-14 40-15 46 0Z" fill="'+accent+'"/><path d="M34 37h52" stroke-width="3"/><path d="M44 27c-10-10-23-9-25-1 7 1 14 4 20 8Z" fill="#f7c948"/></g>'
  +'<path d="M41 50q6-5 12-2m14 0q6-3 12 2" fill="none" stroke-width="2.2"/>'
  +'<ellipse cx="47" cy="60" rx="6.2" ry="6.6" fill="#f4b832" stroke-width="1.8"/><ellipse cx="73" cy="60" rx="6.2" ry="6.6" fill="#f4b832" stroke-width="1.8"/><ellipse cx="47.6" cy="61" rx="3.2" ry="4.2" fill="'+L+'" stroke="none"/><ellipse cx="72.4" cy="61" rx="3.2" ry="4.2" fill="'+L+'" stroke="none"/><circle cx="49.5" cy="58.3" r="1.8" fill="#fff" stroke="none"/><circle cx="74.3" cy="58.3" r="1.8" fill="#fff" stroke="none"/><circle cx="46" cy="63" r=".9" fill="#fff" stroke="none"/><circle cx="71" cy="63" r=".9" fill="#fff" stroke="none"/>'
  +'<circle cx="38" cy="69" r="3.2" fill="#f4a39b" stroke="none"/><circle cx="82" cy="69" r="3.2" fill="#f4a39b" stroke="none"/>'
  +'<path d="M57 67.5h6l-3 3Z" fill="#e57b84" stroke-width="1.6"/><path d="M53 72.5q7 9 14 0Z" fill="#f1989b" stroke-width="2"/>'
  +'<path d="M22 67l13 2m-13 5 13-1m63-6-13 2m13 5-13-1" fill="none" stroke-width="1.8"/>'
  +'<path d="M101 77 107 27" stroke-width="7"/><path d="M101 77 107 27" stroke="#e2e8f0" stroke-width="3.6"/><path d="M106.6 27l.6-5" stroke-width="3"/>'
  +arm('M84 100q14-6 16-20',cv.arm,L,9)
  +'<path d="M93 74.5 109 77" stroke-width="6"/><path d="M93 74.5 109 77" stroke="#f7c948" stroke-width="3"/>'
  +'<circle cx="100.5" cy="81" r="6" fill="'+cv.arm+'"/><path d="M97.5 79.5h6m-6 3h6" stroke="'+cv.toe+'" stroke-width="1.3"/>'
  +'<g transform="translate(60 108)" stroke="none"><path d="'+glyph+'" fill="'+gem+'"/></g></g></svg>'
}

// 中央マークの形：実物のトランプの札に近い形（100×100の枠に描く）。J・Q・Kの絵札のマークは変えない
const PIP_GLYPHS=[
 'M50 4C60 22 92 40 92 62C92 76 82 85 70 85C62 85 56 81 53 75C54 85 58 92 67 96H33C42 92 46 85 47 75C44 81 38 85 30 85C18 85 8 76 8 62C8 40 40 22 50 4Z',
 'M50 93C40 80 7 58 7 33C7 17 19 7 32 7C41 7 47 13 50 20C53 13 59 7 68 7C81 7 93 17 93 33C93 58 60 80 50 93Z',
 'M50 4L83 50L50 96L17 50Z',
 'M50 7a20 20 0 1 1-.01 0ZM29 41a20 20 0 1 1-.01 0ZM71 41a20 20 0 1 1-.01 0ZM50 40a15 15 0 1 1-.01 0ZM46 64C46 80 42 90 32 96H68C58 90 54 80 54 64Z'
];
// 並べ方：実物の札と同じ位置関係。x:0=左列 .5=中央列 1=右列、y:0=一番上の段 1=一番下の段。下半分は上下反転
const T3=1/3,T6=1/6;
const PIP_LAYOUTS={
 1:[[.5,.5]],
 2:[[.5,0],[.5,1]],
 3:[[.5,0],[.5,.5],[.5,1]],
 4:[[0,0],[1,0],[0,1],[1,1]],
 5:[[0,0],[1,0],[.5,.5],[0,1],[1,1]],
 6:[[0,0],[1,0],[0,.5],[1,.5],[0,1],[1,1]],
 7:[[0,0],[1,0],[.5,.25],[0,.5],[1,.5],[0,1],[1,1]],
 8:[[0,0],[1,0],[.5,.25],[0,.5],[1,.5],[.5,.75],[0,1],[1,1]],
 9:[[0,0],[1,0],[0,T3],[1,T3],[.5,.5],[0,2*T3],[1,2*T3],[0,1],[1,1]],
 10:[[0,0],[1,0],[.5,T6],[0,T3],[1,T3],[0,2*T3],[1,2*T3],[.5,5*T6],[0,1],[1,1]]
};
// 実物の札の比率（ポーカーサイズ63×88mm）：左右の列の中心の間隔は札幅の40%、一番上と一番下の段の間隔は札の高さの60%、マークの幅は札幅の約17%
const REAL_COL_PER_ROW=.4/(.6/.69),REAL_PIP_PER_ROW=.17/(.6/.69);
function pips(r,s){
 const glyph=PIP_GLYPHS[s]||PIP_GLYPHS[0];
 return '<span class="pips'+(r===1?' ace':'')+'" aria-hidden="true" data-pips="'+r+'">'+PIP_LAYOUTS[r].map(([x,y])=>'<svg class="pp'+(y>.5?' flip':'')+'" viewBox="0 0 100 100" style="left:calc((100% - var(--s))*'+(+x.toFixed(4))+');top:calc((100% - var(--s))*'+(+y.toFixed(4))+')"><path d="'+glyph+'" fill="currentColor"/></svg>').join('')+'</span>'
}
// 重なったときに見える帯（奥の札の数字部分）より下に、実物と同じ縦横比のまま入る最大の大きさで並べる
function setPipMetrics(width){
 const band=Math.max(22,width*.36),inW=width-2,inH=width/.69-2;
 const areaTop=band+1,areaH=Math.max(8,inH-areaTop-Math.max(3,inH*.05)),areaW=Math.max(8,inW-6);
 const row=Math.min(areaH/(1+REAL_PIP_PER_ROW),areaW/(REAL_COL_PER_ROW+REAL_PIP_PER_ROW));
 const s=row*REAL_PIP_PER_ROW,fieldW=row*REAL_COL_PER_ROW+s,fieldH=row+s;
 const sa=Math.max(8,Math.min(areaW,areaH)*.62);
 const st=board.style,px=v=>v.toFixed(2)+'px';
 st.setProperty('--band',px(band));st.setProperty('--pip',px(s));st.setProperty('--pip-a',px(sa));
 st.setProperty('--pip-top',px(areaTop+(areaH-fieldH)/2));st.setProperty('--pip-h',px(fieldH));st.setProperty('--pip-px',px((inW-fieldW)/2));
 return band
}

// 左上の数字の横と組札の空き枠のマークも、文字ではなく同じ形の図で描く（端末の文字によって♥だけ大きくなるのを防ぐ）
function markSvg(s,cls){return '<svg class="'+cls+'" aria-hidden="true" viewBox="0 0 100 100"><path d="'+(PIP_GLYPHS[s]||PIP_GLYPHS[0])+'" fill="currentColor"/></svg>'}
function pile(k,i,label){const el=document.createElement('div');el.className='pile';Object.assign(el.dataset,{k,i});if(k==='f'){el.innerHTML=markSvg(i,'fm');el.setAttribute('aria-label','組札 '+names[i])}else el.textContent=label;board.append(el);return el}
function card(el,c,j,y,back){const b=document.createElement('button'),r=rank(c),s=suit(c);
 b.className='card '+(back?'back':red(c)?'red':'');b.style.top=y+'px';b.dataset.j=j;b.dataset.c=c;
 b.setAttribute('aria-label',back?(el.dataset.k==='stock'?'山札をめくる':'裏向きの札'):names[s]+face(r));
 if(!back)b.innerHTML='<span>'+face(r)+markSvg(s,'im')+'</span>'+(r>10?cat(r,s):pips(r,s));
 if(selected&&selected.k===el.dataset.k&&selected.i===+el.dataset.i&&selected.j===j)b.classList.add('sel');el.append(b)}
function render(msg=''){clearMotionFx();board.replaceChildren();if(!g)return;
 $('main').hidden=false;
 $('#draw-mode').textContent=g.mode;
 const diffBadge=$('#diff-badge');
 if(diffBadge){const dl=g.diff&&DIFF_LABELS[g.diff];diffBadge.textContent=dl||'';diffBadge.hidden=!dl}
 $('#win-count').textContent=[1,3].reduce((total,m)=>total+Object.keys(record[m]||{}).length,0);
 $('#move-count').textContent=g.moves;
 $('#auto-state').textContent=auto?'オン':'オフ';
 syncSfxUi();
 const kindText=g.diff&&DIFF_LABELS[g.diff]?'確認済み・'+DIFF_LABELS[g.diff]:(g.kind==='verified'?'確認済み':'ランダム');
 $('#stats').textContent=g.mode+'枚めくり・'+kindText+'　·　'+g.moves+' 手　·　山札 '+g.stock.length+' 枚';$('#auto').checked=auto;$('#records').textContent=[1,3].map(m=>{const a=Object.values(record[m]||{});return m+'枚：'+a.length+'勝'+(a.length?'（最短 '+clock(Math.min(...a))+'）':'')}).join('　');$('#undo').disabled=!history.length;bgm.updateUi();
 $('#note').textContent=(won(g)?'すべてそろいました！ クリアおめでとうございます。':msg||'札を選んでから、置き先を選んでください。')+(saveIssue?' この端末に保存できません。':'');
 const stock=pile('stock',0,'↻');if(g.stock.length)card(stock,top(g.stock),0,0,true);else stock.setAttribute('aria-label','山札を戻す');
 const w=pile('w',0,'捨札');if(g.w.length)card(w,top(g.w),g.w.length-1,0,false);
 board.append(document.createElement('div'));g.f.forEach((a,i)=>{const el=pile('f',i,marks[i]);if(a.length)card(el,top(a),a.length-1,0,false)});
 const width=stock.getBoundingClientRect().width,band=setPipMetrics(width);g.t.forEach((a,i)=>{const el=pile('t',i,'K');let y=0; a.forEach((c,j)=>{card(el,c,j,y,j<g.hidden[i]);if(j<a.length-1)y+=j<g.hidden[i]?Math.max(7,width*.11):band});el.style.marginBottom=y+'px'});
 scheduleBackgroundAnalysis()
}
function loc(el){const p=el?.closest('.pile');if(!p)return null;const b=el.closest('.card');return {k:p.dataset.k,i:+p.dataset.i,j:b?+b.dataset.j:-1}}
function sameLoc(a,b){return Boolean(a&&b&&a.k===b.k&&a.i===b.i&&a.j===b.j)}
function tap(p){
 if(!p)return;
 if(p.k==='stock'){change(()=>draw(g));return}
 if(selected&&change(()=>move(g,selected,p)))return;
 const prevSel=selected;
 selected=movable(g,p)&&!(selected?.k===p.k&&selected.i===p.i&&selected.j===p.j)?p:null;
 if(selected&&!sameLoc(prevSel,selected))sfx.play('select');
 render(selected?'置き先を選んでください。':'')
}
function pointerTap(d,x,y){
 if(!d)return;
 const now=Date.now();
 if((d.k!=='t'&&d.k!=='w')||d.j<0){flushPendingTap();lastTap=null;tap(d);return}
 if(now<doubleTapCooldownUntil)return;
 const liveCard=cardAt(g,d),near=t=>t&&sameLoc(t.p,d)&&t.v===liveCard&&now-t.t<=DOUBLE_TAP_MS&&Math.hypot(t.x-x,t.y-y)<=TAP_DIST_PX;
 if(pendingTap&&near(pendingTap)){clearPendingTap();lastTap=null;doubleTapCooldownUntil=now+DOUBLE_TAP_COOLDOWN_MS;const dest=foundationDestForDoubleTap(g,d);if(dest)change(()=>move(g,d,dest));return}
 if(!pendingTap&&near(lastTap)){lastTap=null;const dest=foundationDestForDoubleTap(g,d);if(dest){doubleTapCooldownUntil=now+DOUBLE_TAP_COOLDOWN_MS;change(()=>move(g,d,dest))}else tap(d);return}
 if(pendingTap)flushPendingTap();
 // 第12版：選んだ札をそこへ置ける（1回タップの意味がある）ときだけ、ダブルタップか見分けるために待つ。
 // 置けないときは待たずにすぐ選び直す（2回目が来ればダブルタップとして組札へ送る）。
 if(selected&&!sameLoc(selected,d)&&foundationDestForDoubleTap(g,d)&&move(JSON.parse(JSON.stringify(g)),selected,d)){pendingTap={p:d,v:liveCard,x,y,t:now,timer:setTimeout(()=>flushPendingTap(),DOUBLE_TAP_MS)};lastTap=null;return}
 tap(d);lastTap={p:d,v:liveCard,x,y,t:now}
}
board.onpointerdown=e=>{if(e.isPrimary===false)return;cancelAnalysis();const p=loc(e.target);if(p)down={p,x:e.clientX,y:e.clientY,id:e.pointerId,far:0}};
window.onpointermove=e=>{if(down&&down.id===e.pointerId)down.far=Math.max(down.far,Math.hypot(down.x-e.clientX,down.y-e.clientY))};
window.onpointerup=e=>{if(!down||down.id!==e.pointerId)return;const {p,x,y,far:down_far=0}=down;down=null;const moved=Math.hypot(x-e.clientX,y-e.clientY);
 const d=loc(document.elementFromPoint(e.clientX,e.clientY));
 if(p.k==='stock'){if(Math.max(moved,down_far)<=STOCK_SLOP_PX&&!(d&&d.k!=='stock'))pointerTap(p,e.clientX,e.clientY);return}
if(moved>DRAG_PX){clearPendingTap();lastTap=null;if(!change(()=>move(g,p,d),{fromDrag:true,dropPoint:{x:e.clientX,y:e.clientY}}))render('そこには置けません。')}else if(d)pointerTap(d,e.clientX,e.clientY)};
window.onpointercancel=()=>{down=null;clearPendingTap();lastTap=null};
board.onclick=e=>{if(e.detail===0){clearPendingTap();tap(loc(e.target))}};
if(board.addEventListener){
 board.addEventListener('dblclick',e=>e.preventDefault());
 // 第12版 iPadの画面拡大防止：タップで盤面を描き直すため、touchendが届く時点で触った札はページから外れていて
 // 盤面の受け手まで届かない（拡大を止められず、拡大の操作にダブルタップを取られていた）。
 // 触り始めた要素そのものにも受け手を付け、盤面上のtouchendは毎回既定の動作（ダブルタップ拡大）を止める。
 const stopZoom=e=>{if(e.cancelable!==false)e.preventDefault()};
 board.addEventListener('touchstart',e=>{const t=e.target;if(t&&t!==board&&t.addEventListener)t.addEventListener('touchend',stopZoom,{once:true,passive:false})},{passive:true});
 board.addEventListener('touchend',stopZoom,{passive:false})
}
if(bgmBtn)bgmBtn.onclick=()=>{bgm.toggle()};
// 効果音のオン／オフ：上の操作ボタンと「遊び方・設定」のチェックは同じ設定を切り替える
function syncSfxUi(){
 const sfxBtn=document.querySelector('#sfx-btn');
 if(sfxInput)sfxInput.checked=sfxEnabled;
 if(sfxBtn){sfxBtn.textContent=sfxEnabled?'効果音 オン':'効果音 オフ';sfxBtn.setAttribute('aria-pressed',sfxEnabled?'true':'false');sfxBtn.setAttribute('aria-label',sfxEnabled?'効果音を止める':'効果音を鳴らす')}
}
function setSfx(on){sfxEnabled=!!on;syncSfxUi();save()}
if(sfxInput)sfxInput.onchange=e=>setSfx(e.target.checked);
{const b=document.querySelector('#sfx-btn');if(b)b.onclick=()=>setSfx(!sfxEnabled)}
if(winClose)winClose.onclick=hideWinOverlay;
if(winFresh)winFresh.onclick=()=>{hideWinOverlay();choose()};
if(winOverlay&&winOverlay.addEventListener)winOverlay.addEventListener('click',e=>{if(e.target===winOverlay&&Date.now()-winShownAt>350)hideWinOverlay()});
if(window.addEventListener)window.addEventListener('keydown',e=>{if(e.key==='Escape'&&winOverlay&&!winOverlay.hidden)hideWinOverlay()});
function doUndo(){cancelAnalysis();clearPendingTap();lastTap=null;hideWinOverlay();if(history.length){tick();const elapsed=g.elapsed;g=JSON.parse(history.pop());g.elapsed=elapsed;selected=null;cachedAnalysisKey='';cachedAnalysis=null;save();render('一手戻しました。')}}
$('#undo').onclick=doUndo;
if(dlUndo)dlUndo.onclick=doUndo;
if(dlFresh)dlFresh.onclick=choose;
function choose(){
 cancelAnalysis();clearPendingTap();hideWinOverlay();
 $('#game-title').hidden=!!g;
 $('#cancel').hidden=!g;
 $('#replace').textContent=g?'選ぶと現在のゲームを終了します。':'お好きな難易度とめくり方を選んで始めてください。';
 dialog.querySelectorAll('input[name="diff"]').forEach(r=>{r.checked=r.value===selectedDiff});
 dialog.showModal()
}
$('#auto').onchange=e=>{auto=e.target.checked;save();render()};
$('#hint').onclick=()=>{
 clearPendingTap();
 if(!g)return;
 const k=stateKey(g);
 const useCached=cachedAnalysisKey===k?cachedAnalysis:null;
 const h=computeSmartHint(g,recentHistoryKeySet(),useCached);
 if(h.status==='deadlock'){
  cachedAnalysisKey=k;cachedAnalysis={done:true,status:'deadlock',exhausted:true,solution:null};
  selected=null;render(h.message);setDeadlockUi(true);return
 }
 if(h.step&&h.step.type==='move'){selected=h.step.p;render(h.message);return}
 selected=null;render(h.message)
};
$('#fresh').onclick=choose;$('#cancel').onclick=()=>dialog.close();dialog.oncancel=e=>{if(!g)e.preventDefault()};
dialog.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{
 cancelAnalysis();clearPendingTap();hideWinOverlay();
 const m=+b.dataset.mode;
 const checkedDiff=dialog.querySelector?.('input[name="diff"]:checked')?.value;
 selectedDiff=DIFF_LABELS[checkedDiff]?checkedDiff:selectedDiff;
 g=dealVerifiedForDifficulty(m,selectedDiff,recentSeeds);
 if(g.seed){recentSeeds.add(g.seed);if(recentSeeds.size>40)recentSeeds=new Set([...recentSeeds].slice(-25))}
 g.id=Date.now()+'-'+Math.random();g.elapsed=0;activeSince=Date.now();history=[];selected=null;cachedAnalysisKey='';cachedAnalysis=null;celebratedWinId='';
 save();dialog.close();render()
});
document.addEventListener('visibilitychange',()=>{tick();if(g)save();if(document.hidden){bgm.pauseForBackground();sfx.pauseForBackground()}else bgm.resumeFromBackground()});window.addEventListener('pagehide',()=>{tick();activeSince=null;if(g)save();bgm.pauseForBackground();sfx.pauseForBackground()});window.addEventListener('pageshow',()=>{activeSince=document.hidden?null:Date.now();if(!document.hidden)bgm.resumeFromBackground()});window.addEventListener('resize',()=>render());if(g)render();else choose();
if(location.protocol==='https:'||location.hostname==='localhost')navigator.serviceWorker?.register('./sw.js').catch(()=>{});
