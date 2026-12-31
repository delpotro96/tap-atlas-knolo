import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {inspect} from './atlas.mjs';
const data=JSON.parse(readFileSync(new URL('../fixtures/traces.json',import.meta.url)));
const traces=data.cases.map(c=>({...data.base,...c}));
for (const t of traces) test(t.name,()=>{
 const result=inspect(t);assert.equal(result.decision,t.expected[0]);if(result.decision==='HIT')assert.deepEqual(result.tile,t.expected.slice(1));assert.equal(result.rule,t.expectedRule);
});
// Independent forward oracle: place each cell's four boundaries into CSS
// coordinates and ask which rectangle contains the probe, never unproject it.
function forward(t) {
 const [l,top,W,H]=t.rect,[w,h]=t.board,[nx,ny]=t.grid,[x,y]=t.pointer;
 let fullW=W,fullH=H;
 if(W*h>H*w) fullW=H*w/h; else fullH=W*h/w;
 const startX=l+(W-fullW)/2,startY=top+(H-fullH)/2;
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const left=startX+i*fullW/nx,right=startX+(i+1)*fullW/nx;
   const upper=startY+j*fullH/ny,lower=startY+(j+1)*fullH/ny;
   if(x>=left&&x<right&&y>=upper&&y<lower) return [i,j];
 }
 return null;
}
let checks=0;
test('independent forward oracle over three shape classes, integer and half-pixel probes',()=>{
 for(const [W,H] of [[128,72],[180,72],[128,98]])for(const o of [[0,0],[13,-11]])for(let x=-1;x<=W+1;x+=3)for(let y=-1;y<=H+1;y+=3)for(const half of [0,0.5]){
   const t={...data.base,rect:[o[0],o[1],W,H],pointer:[x+o[0]+half,y+o[1]+half]};
   const expected=forward(t),v=inspect(t); assert.deepEqual(v.decision==='HIT'?v.tile:v.decision==='MISS'?null:'unexpected abstention',expected);checks++;
 }console.log('Independent forward projection comparisons:',checks);
});
test('pixel density and backing-store changes cannot move the CSS target',()=>{
 for(const t of traces) for(const dpr of [0.8,1,1.25,2,3,4])assert.deepEqual(inspect({...t,dpr,backing:[1200*dpr,800*dpr]}),inspect(t));
});
test('invalid data abstains without silently converting to a hit',()=>{for(const patch of [{rect:[0,0,0,200]},{grid:[1.5,2]},{pointer:[NaN,0]},{eventEpoch:null},{fit:'cover'},{transform:'rotated'},{board:[Infinity,360]}])assert.equal(inspect({...data.base,pointer:[10,10],...patch}).decision,'ABSTAIN');});
