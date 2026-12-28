import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,legalActions,applyCore,neighbors,pathDistance,FOREST_LEVEL,STAIRS,EXIT} from '../rules.js';
import {occupiedRoutesConnected,restoreOccupiedRoutes} from '../rotation-navigation.js';
import {contextActions} from '../../portal/vault-shift/context-actions.js';
import {DIRECTIONS,edge} from '../public/hex.js';
import {introWords} from '../guided-opening.js';
import {queenWords} from '../forest.js';
const make=(seed=31)=>createGame({seed,guidedOpening:true,roster:[{id:'P',name:'Player',role:'warrior'}]});
test('generated routes reach every progression landmark across 128 maps, including dry forest routes',()=>{
 for(let seed=1;seed<=128;seed++){
  const s=make(seed);
  for(let level=0;level<s.boards.length;level++){
   const board=s.boards[level],entry=level===FOREST_LEVEL?s.players[0].pos:STAIRS;
   assert.ok(occupiedRoutesConnected(s,level),seed+':'+level+' route connectivity');
   const targets=level===FOREST_LEVEL
    ?[s.forest.gate,s.forest.queen,...s.forest.trials.map(t=>t.pos)]
    :level>=3?[EXIT]
    :[s.monsters.find(n=>n.level===level&&n.type==='boss')?.pos].filter(Number.isInteger);
   for(const target of targets){
    assert.ok(board[target]&&!board[target].void,seed+':'+level+':'+target+' progression landmark exists');
    assert.notEqual(pathDistance(s,{level,pos:entry},{level,pos:target}),Infinity,seed+':'+level+':'+target+' progression landmark reachable');
   }
  }
  for(const pos of s.opening.safe)assert.ok(neighbors(s,FOREST_LEVEL,pos).every(n=>s.opening.safe.includes(n)));
 }
});
test('only the occupied tile rotates by exactly sixty degrees and consumes a turn',()=>{
 const s=make(),p=s.players[0];p.openingDone=true;p.wildsUnlocked=true;p.level=0;
 let action;
 for(const t of s.boards[0]){p.pos=t.id;action=legalActions(s,p.id).find(a=>a.kind==='rotate');if(action)break;}
 assert.ok(action);
 const adjacent=DIRECTIONS.map(d=>edge(p.pos,d)).find(n=>n!==null&&!s.boards[0][n].void);
 const prior=s.boards[0].map(t=>t.rotation);
 assert.throws(()=>applyCore(s,p.id,{kind:'rotate',to:adjacent,dir:1}));
 assert.deepEqual(s.boards[0].map(t=>t.rotation),prior);
 assert.ok(legalActions(s,p.id).filter(a=>a.kind==='rotate').every(a=>a.to===p.pos));
 applyCore(s,p.id,action);
 assert.equal(s.ap,0);assert.equal(s.boards[0][p.pos].rotation,(prior[p.pos]+1)%6);
 assert.ok(s.boards[0].every(t=>t.id===p.pos||t.rotation===prior[t.id]));
 assert.ok(occupiedRoutesConnected(s,0));
});
test('adjacent context enters aligned tiles or rotates only the current tile; remote tile is not rotatable',()=>{
 const board=Array.from({length:25},(_,id)=>({id})),position=12,env={position,board,currentFloor:true};
 const a={kind:'rotate',to:position,dir:1},move={kind:'move',to:13};
 assert.deepEqual(contextActions([a,move],{tile:13},env),[move]);
 assert.deepEqual(contextActions([a,move],{tile:11},env),[a]);
 assert.deepEqual(contextActions([a,move],{tile:0},env),[]);
 assert.deepEqual(contextActions([a,move],{tile:12},env),[a]);
});
test('migration repairs routes without resetting the saved position or inventory',()=>{
 const s=make(),p=s.players[0];p.pos=s.opening.wilds;p.gold=7;p.bags=[6];p.ankh=true;
 delete s.occupiedRotation;
 for(const t of s.boards[FOREST_LEVEL])if(!s.opening.safe.includes(t.id))t.rotation=(t.rotation+2)%6;
 assert.equal(restoreOccupiedRoutes(s),true);assert.equal(restoreOccupiedRoutes(s),false);
 assert.equal(p.pos,s.opening.wilds);assert.equal(p.gold,7);assert.deepEqual(p.bags,[6]);assert.equal(p.ankh,true);
 assert.ok(occupiedRoutesConnected(s,FOREST_LEVEL));
});
test('intro and queen dialogue remain concise and retain critical instructions',()=>{
 assert.ok(introWords.split(/\s+/).length<=65);
 assert.ok(queenWords.split(/\s+/).length<=50);
 assert.match(introWords,/Merchants' Guild/);assert.match(introWords,/Turn thy own hex/);
 assert.match(queenWords,/Ankh.*dungeon.*Red Fire Death.*castle.*crown/);
});
