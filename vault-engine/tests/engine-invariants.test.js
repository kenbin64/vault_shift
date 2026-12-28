import test from 'node:test';
import assert from 'node:assert/strict';
import {annotatedLegalActions,applyCore,createGame,legalActions,neighbors,pathDistance,viewFor,EXIT} from '../rules.js';
import {occupiedRoutesConnected} from '../rotation-navigation.js';

const game=(seed=1)=>createGame({seed,guidedOpening:true,roster:[{id:'P',name:'Player',role:'warrior'}]});

test('six legal rotations restore the occupied dungeon tile and its original routes',()=>{
 const s=game(),p=s.players[0],level=0,pos=8,tile=s.boards[level][pos];
 p.openingDone=true;p.wildsUnlocked=true;p.level=level;p.pos=pos;
 const rotation=tile.rotation,routes=neighbors(s,level,pos),otherRotations=s.boards[level].map(t=>t.rotation);
 for(let i=0;i<6;i++){
  s.ap=1;s.shifted=false;
  const action=legalActions(s,p.id).find(a=>a.kind==='rotate'&&a.to===pos);
  assert.ok(action,'rotation '+(i+1)+' must be legal');
  applyCore(s,p.id,action);
 }
 assert.equal(tile.rotation,rotation);
 assert.deepEqual(neighbors(s,level,pos),routes);
 assert.deepEqual(s.boards[level].map(t=>t.rotation),otherRotations);
 assert.ok(occupiedRoutesConnected(s,level));
});

test('different legal directions produce different states while preserving a route to the exit',()=>{
 const s=createGame({seed:1,startInForest:false,roster:[{id:'P',name:'Player',role:'warrior'}]}),p=s.players[0],level=1;
 p.level=level;p.pos=0;
 s.guards=s.guards.filter(n=>n.level!==level);
 s.monsters=s.monsters.filter(n=>n.level!==level);
 const choices=legalActions(s,p.id).filter(a=>a.kind==='move');
 assert.ok(choices.length>=2,'junction must offer more than one direction');
 const outcomes=choices.slice(0,2).map(action=>{
  const branch=structuredClone(s);
  applyCore(branch,p.id,action);
  const moved=branch.players[0];
  assert.equal(moved.pos,action.to);
  assert.notEqual(pathDistance(branch,{level,pos:moved.pos},{level,pos:EXIT}),Infinity);
  return moved.pos;
 });
 assert.notEqual(outcomes[0],outcomes[1]);
});

test('same seed recreates its map while independent seeds generate varied layouts',()=>{
 const signature=s=>JSON.stringify(s.boards.map(board=>board.filter(t=>!t.void).map(t=>[t.id,t.mask,t.rotation,t.terrain])));
 const first=game(1);
 assert.deepEqual(game(1).boards,first.boards);
 const layouts=new Set();
 for(let seed=1;seed<=128;seed++)layouts.add(signature(game(seed)));
 assert.ok(layouts.size>=96,'expected at least 96 distinct layouts, observed '+layouts.size);
});

test('repeated game inspections are deterministic and do not mutate state',()=>{
 const s=game(31),p=s.players[0],before=structuredClone(s);
 const actions=legalActions(s,p.id),annotated=annotatedLegalActions(s,p.id),view=viewFor(s,p.id);
 for(let i=0;i<3;i++){
  assert.deepEqual(legalActions(s,p.id),actions);
  assert.deepEqual(annotatedLegalActions(s,p.id),annotated);
  assert.deepEqual(viewFor(s,p.id),view);
 }
 assert.deepEqual(s,before);
});

test('rejecting a forged move leaves the complete game state unchanged',()=>{
 const s=game(88),p=s.players[0];
 s.diceState=7123;
 const before=structuredClone(s);
 assert.throws(()=>applyCore(s,p.id,{kind:'move',to:-1}),/Illegal action/);
 assert.deepEqual(s,before);
});
