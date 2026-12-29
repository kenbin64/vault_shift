import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,legalActions,applyCore,FOREST_LEVEL} from '../rules.js';
import {eventualRoutesConnected,repairUnreachableRoutes} from '../rotation-navigation.js';
const make=(seed,n=2)=>createGame({seed,guidedOpening:'rotating-hub',freeRotation:true,roster:Array.from({length:n},(_,i)=>({id:String(i),name:String(i),role:'warrior'}))});
const fixture=(seed,n=2)=>{const s=make(seed,n);s.guards=[];for(const m of s.monsters)if(m.level===1){m.hp=0;m.defeated=true;m.disposition='killed';}for(const t of s.boards[1]){delete t.trap;delete t.sealWarden;}for(const p of s.players){p.level=1;p.pos=5;p.blade=true;p.openingDone=true;p.wildsUnlocked=true;}return s;};
function turn(s,i){s.turn=i;s.ap=1;s.shifted=false;return legalActions(s,s.players[i].id);}
test('all generated partitions have eventual access in 128 new maps, without bypassing the tutorial or dry routes',()=>{for(let seed=1;seed<=128;seed++){const s=make(seed);for(let l=0;l<s.boards.length;l++)assert.ok(eventualRoutesConnected(s,l),seed+':'+l);}});
test('legal departures keep all chambers reachable through 100 multiplayer sequences',()=>{for(let seed=1;seed<=100;seed++){
 const s=fixture(seed);let rng=seed,moves=0;for(let k=0;k<130;k++){const i=k%2,p=s.players[i],actions=turn(s,i).filter(a=>['move','rotate'].includes(a.kind));if(!actions.length)continue;rng=(Math.imul(rng,1664525)+1013904223)>>>0;const a=actions[(rng>>>16)%actions.length];applyCore(s,p.id,a);if(a.kind==='move')moves++;assert.ok(eventualRoutesConnected(s,1),seed+':'+k);}
 assert.ok(moves>0,'players can still travel '+seed);
}});
test('repair an older cut board without changing players, rotations, or the paid tutorial boundary',()=>{
 const s=make(16),board=s.boards[1];for(const p of s.players){p.level=1;p.pos=5;p.gold=7;p.bags=[6];}
 for(let i=0;i<board.length;i++)if(i!==5)board[i].mask=1;assert.equal(eventualRoutesConnected(s,1),false);const before=structuredClone(s.players),rot=board.map(t=>t.rotation),safe=structuredClone(s.boards[FOREST_LEVEL].filter(t=>s.opening.safe.includes(t.id)));
 assert.equal(repairUnreachableRoutes(s),true);assert.equal(repairUnreachableRoutes(s),false);assert.ok(eventualRoutesConnected(s,1));assert.deepEqual(s.players,before);assert.deepEqual(board.map(t=>t.rotation),rot);assert.deepEqual(s.boards[FOREST_LEVEL].filter(t=>s.opening.safe.includes(t.id)),safe);
});
