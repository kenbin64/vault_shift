import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,legalActions,applyCore,discover,neighbors,viewFor,FOREST_LEVEL,monsterActions} from '../rules.js';
import {receive,inventoryStats} from '../inventory.js';
import {DIRECTIONS,chamberNeighbor} from '../public/hex.js';
import {monsterDecision,executeTurn} from '../ai.js';
import {hasFairyWater,consumeFairyWater} from '../magic-items.js';
function game(role='warrior'){
 const s=createGame({seed:14,roster:[{id:'A',name:'Ada',role,race:role==='rogue'?'Halfling':'Human'},{id:'B',name:'Ben',role:'warrior',race:'Human'}]});
 const p=s.players[0];s.guards=[];s.monsters=s.monsters.filter(n=>n.level!==FOREST_LEVEL||n.id==='fairy-queen');p.flasks=[];p.mushrooms=[];p.bags=[12];return {s,p};
}
test('mushrooms restore magic users fully, other classes by half maximum, and poison stays harmful',()=>{
 for(const role of ['mage','healer','warrior','rogue']){
  const {s,p}=game(role);p.hp=2;receive(p,{kind:'mushroom',contents:'power',known:true});
  applyCore(s,p.id,{kind:'eat-mushroom'});
  assert.equal(p.hp,['mage','healer'].includes(role)?p.maxHp:Math.min(p.maxHp,2+Math.floor(p.maxHp/2)));
  assert.equal(p.mushroomBuff.kind,'power');assert.equal(s.ap,0);
  assert.equal(viewFor(s,p.id).visualCues[0].cue,'mushroom-heal');
  s.ap=1;const before=p.hp;receive(p,{kind:'mushroom',contents:'poison'});
  applyCore(s,p.id,{kind:'eat-mushroom'});assert.equal(p.hp,before-1);assert.equal(s.visualCues.length,0);
 }
});
test('only Queen fountain provides known fairy water and ordinary drinking preserves it',()=>{
 const {s,p}=game();p.pos=s.forest.queen;discover(s,p);
 applyCore(s,p.id,{kind:'draw-water'});assert.equal(hasFairyWater(p),true);
 assert.equal(p.flasks[0].known,true);s.ap=1;
 assert.equal(legalActions(s,p.id).some(a=>a.kind==='drink'),false);
 receive(p,{kind:'flask',contents:'water'});applyCore(s,p.id,{kind:'drink'});
 assert.equal(hasFairyWater(p),true);assert.equal(p.flasks.length,1);
 assert.equal(consumeFairyWater(p),true);assert.equal(consumeFairyWater(p),false);
});
test('pixie dust costs one bag slot, flight is adjacent, consumes one charge and keeps hex rotations',()=>{
 const {s,p}=game();p.pos=s.forest.queen;discover(s,p);
 const load=inventoryStats(p);assert.ok(receive(p,{kind:'pixie-dust'}));
 assert.equal(inventoryStats(p).slots,load.slots+1);
 const candidate=legalActions(s,p.id).find(a=>a.kind==='pixie-flight'&&!neighbors(s,p.level,p.pos).includes(a.to));
 assert.ok(candidate);const rotations=s.boards[p.level].map(t=>t.rotation);
 assert.throws(()=>applyCore(s,p.id,{kind:'pixie-flight',to:999}));assert.equal(p.pixieDust,1);
 applyCore(s,p.id,candidate);assert.equal(p.pos,candidate.to);assert.equal(p.pixieDust,0);assert.equal(s.ap,0);
 assert.deepEqual(s.boards[p.level].map(t=>t.rotation),rotations);
 assert.equal(viewFor(s,p.id).visualCues[0].cue,'pixie-flight');
});
test('fairy water only on aligned adjacent traversal; one flask, no public invisibility cue',()=>{
 const {s,p}=game();p.pos=s.forest.queen;discover(s,p);
 receive(p,{kind:'flask',contents:'fairy-water',known:true});
 const candidate=legalActions(s,p.id).find(a=>a.kind==='fairy-invisibility');
 assert.ok(candidate);assert.ok(neighbors(s,p.level,p.pos).includes(candidate.to));
 assert.throws(()=>applyCore(s,p.id,{kind:'fairy-invisibility',to:999}));assert.ok(hasFairyWater(p));
 applyCore(s,p.id,candidate);
 assert.equal(p.pos,candidate.to);assert.equal(hasFairyWater(p),false);assert.equal(s.ap,0);
 assert.equal(viewFor(s,p.id).visualCues[0].private,true);
 assert.equal(viewFor(s,'B').visualCues.length,0);
});
test('fairy water hides the traveller from nearby hostile monsters during the traversal',()=>{
 const {s,p}=game();const source=createGame({seed:14,roster:[{id:'A',name:'Ada',role:'warrior'}]});
 p.pos=s.forest.queen;discover(s,p);receive(p,{kind:'flask',contents:'fairy-water',known:true});
 const a=legalActions(s,p.id).find(a=>a.kind==='fairy-invisibility');assert.ok(a);
 applyCore(s,p.id,a);
 const monster=source.monsters.find(n=>n.species==='goblin');assert.ok(monster);
 Object.assign(monster,{level:p.level,pos:p.pos,awake:true,disposition:'active'});
 s.monsters.push(monster);
 assert.equal(monsterActions(s,monster).some(a=>a.target===p.id),false);
});



test('a veiled traveller neither awakens a hostile target nor invites pursuit, and the veil expires after NPC response',()=>{
 const {s,p}=game();p.pos=s.forest.queen;discover(s,p);
 s.players[1].level=0;s.players[1].pos=0;
 s.prisoners=s.prisoners.filter(n=>n.level!==FOREST_LEVEL);
 receive(p,{kind:'flask',contents:'fairy-water',known:true});
 const a=legalActions(s,p.id).find(a=>a.kind==='fairy-invisibility');assert.ok(a);
 const source=createGame({seed:14,roster:[{id:'Z',name:'Z',role:'warrior'}]});
 const m=source.monsters.find(n=>n.species==='goblin');assert.ok(m);
 Object.assign(m,{id:'stealth-goblin-test',level:p.level,pos:a.to,awake:false,aggression:1,courage:1,disposition:'active',engagedAdventurers:[]});
 s.monsters.push(m);
 let next=executeTurn(s,p.id,a);
 let traveller=next.players[0],hunter=next.monsters.find(n=>n.id===m.id);
 assert.ok(traveller.fairyVeil);
 assert.equal(hunter.awake,false);
 assert.deepEqual(hunter.engagedAdventurers,[]);
 assert.equal(monsterDecision(next,hunter).kind,'wait');
 // The ordinary world response runs at the end of the round, consuming the veil.
 const before=hunter.pos;
 next=executeTurn(next,next.players[1].id,{kind:'end'});
 traveller=next.players[0];hunter=next.monsters.find(n=>n.id===m.id);
 assert.equal(hunter.pos,before);assert.equal(traveller.fairyVeil,undefined);
 assert.ok(monsterActions(next,hunter).some(a=>a.kind==='attack'&&a.target===traveller.id));
 assert.equal(monsterDecision(next,hunter).kind,'attack');
});


