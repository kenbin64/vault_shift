import test from 'node:test';
import assert from 'node:assert/strict';
import {createTotem,totemChoices,applyTotem,publicTotem,totemSolved} from '../totem-puzzle.js';
import {createGame,viewFor,applyCore,legalActions,discover} from '../rules.js';
function solve(read,act){
 for(let t=0;t<3;t++){
  for(let i=0;i<read().totems[t].design.length;i++){
   let column=read().totems[t],target=column.design[i],at=column.rings.findIndex(r=>r.faces.includes(target));
   for(let k=at;k>i;k--)act({kind:'side-totem-swap',to:t,give:k-1});
   for(let k=0;k<4&&read().totems[t].rings[i].faces[0]!==target;k++)act({kind:'side-totem-turn',to:t,give:i});
   assert.equal(read().totems[t].rings[i].faces[0],target);
  }
 }
}
test('128 seed designs vary, every totem starts scrambled and all can be solved using visible faces',()=>{
 const designs=new Set();for(let seed=0;seed<128;seed++){
  const q=createTotem(seed,{level:4,pos:15});assert.deepEqual(q,createTotem(seed,{level:4,pos:15}));designs.add(JSON.stringify(q.totems.map(t=>t.design)));
  assert.ok(q.totems.every(t=>!totemSolved(t)));assert.equal(totemChoices(q).length,21);assert.equal(publicTotem(q,false).reward,undefined);
  solve(()=>publicTotem(q,false),a=>applyTotem(q,a));assert.equal(q.solved,true);assert.equal(totemChoices(q).length,0);
 }assert.equal(designs.size,128);
});
test('invalid rotation and swap leave state unchanged',()=>{
 const q=createTotem(18,{level:4,pos:15}),before=JSON.stringify(q);
 for(const a of [{kind:'side-totem-turn',to:3,give:1},{kind:'side-totem-turn',to:0,give:4},{kind:'side-totem-swap',to:0,give:3},{kind:'bogus',to:1,give:1}])assert.throws(()=>applyTotem(q,a));
 assert.equal(JSON.stringify(q),before);
});
test('actual game legal turn, persistence, participant-only treasure, one claim with reward sound',()=>{
 const s=createGame({seed:13,startInForest:false,roster:['Ada','Bea'].map(id=>({id,name:id,role:'warrior',race:'Human'}))}),q=s.sideChallenges.find(x=>x.kind==='totem');
 for(const p of s.players){p.level=q.level;p.pos=q.pos;discover(s,p);}
 s.guards=s.guards.filter(x=>x.level!==q.level||x.a!==q.pos&&x.b!==q.pos);s.turn=0;s.ap=1;
 function play(a){s.turn=0;s.ap=1;const legal=legalActions(s,'Ada').find(x=>x.kind===a.kind&&x.to===a.to&&x.give===a.give);assert.ok(legal);applyCore(s,'Ada',legal);assert.equal(s.ap,0);}
 const before=JSON.stringify(q);play({kind:'side-totem-turn',to:0,give:0});assert.notEqual(JSON.stringify(q),before);
 const saved=JSON.parse(JSON.stringify(s));assert.deepEqual(saved.sideChallenges.find(x=>x.kind==='totem'),q);
 solve(()=>viewFor(s,'Ada').sideChallenge,play);assert.ok(q.solved);assert.deepEqual(q.contributors,['Ada']);
 s.turn=1;s.ap=1;assert.ok(!legalActions(s,'Bea').some(a=>a.kind==='side-claim'));
 s.turn=0;s.ap=1;assert.ok(legalActions(s,'Ada').some(a=>a.kind==='side-claim'));const gold=s.players[0].gold;play({kind:'side-claim'});assert.equal(s.players[0].gold,gold+6);assert.ok(q.claimed);
 s.ap=1;assert.ok(!legalActions(s,'Ada').some(a=>a.kind==='side-claim'));
});
