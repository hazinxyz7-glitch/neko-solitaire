// 鳴き声のランダム選択：10種類すべてが出ること、同じ声が続けて出ないこと、偏りが小さいこと
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync(__dirname+'/dist/game.js','utf8');
const meows=new Function(src.slice(src.indexOf('const MEOWS=['),src.indexOf('function meowRamp'))+';return MEOWS')();
assert.equal(meows.length,10,'鳴き声は10種類');
assert.equal(new Set(meows.map(m=>m.name)).size,10,'名前が重ならない');
const m=src.match(/nextMeow\(\)\{[^]*?return i\}/);assert.ok(m,'nextMeowがある');
const sfx={lastMeow:-1,nextMeow:new Function('MEOWS','return function '+m[0])(meows)};
const N=20000,seen=new Array(10).fill(0);let prev=-1,repeats=0;
for(let k=0;k<N;k++){const i=sfx.nextMeow();assert.ok(i>=0&&i<10);seen[i]++;if(i===prev)repeats++;prev=i}
assert.equal(repeats,0,'同じ声が連続しない');
for(const c of seen)assert.ok(Math.abs(c/N-.1)<.015,'どの声もほぼ同じ割合で出る: '+seen.join(','));
console.log('PASS meows: 10 voices, no consecutive repeat in '+N+' picks, counts '+seen.join(','));
