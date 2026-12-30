import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,FOREST_LEVEL,legalActions,applyCore,discover,viewFor,neighbors} from '../rules.js';
import {executeBot} from '../ai.js';
import {DIRECTIONS,edge,rotateMask} from '../public/hex.js';
import {receive,removeItem,equipSpareWeapon} from '../inventory.js';
import {botTrialAction} from '../forest-trials.js';
const game=(seed=88,role='mage')=>createGame({seed,roster:[{id:'Ken',name:'Ken',role}]});
test('forest is first and contains magical domains exclusively; dungeon guards and prisoners retained',()=>{
 for(let i=1;i<=25;i++){const s=game(i),p=s.players[0];assert.equal(p.level,FOREST_LEVEL);assert.equal(s.boards.length,7);assert.ok(s.monsters.filter(n=>['fairy','gnome','imp'].includes(n.species)).every(n=>n.level===FOREST_LEVEL));assert.ok(s.guards.filter(n=>n.level<3).length);assert.ok(s.prisoners.some(n=>n.level<3));assert.ok(s.merchants.some(n=>n.level===FOREST_LEVEL));assert.equal(viewFor(s,p.id).forest.quest,false);}
});
test('forest bridges/trails agree with actual local mask, and a turn changes legal terrain',()=>{
 const s=game(),p=s.players[0],t=s.boards[FOREST_LEVEL][p.pos],before=t.rotation;
 for(const tile of s.boards[FOREST_LEVEL])for(const [i,d] of DIRECTIONS.entries())assert.equal(!!(tile.mask&d.bit),['trail','bridge'].includes(tile.forestEdges[i]));
 const a=legalActions(s,p.id).find(a=>a.kind==='rotate'&&a.to===p.pos);assert.ok(a);applyCore(s,p.id,a);assert.equal(s.ap,0);assert.equal(t.rotation,(before+1)%6);
});
test('queen quest is persistent, dungeon gate rejects unblessed player, and actual passage enters level one',()=>{
 const s=game(),p=s.players[0];p.pos=s.forest.gate;discover(s,p);assert.ok(!legalActions(s,p.id).some(a=>a.kind==='stairs'));assert.throws(()=>applyCore(s,p.id,{kind:'stairs'}));
 p.pos=s.forest.queen;discover(s,p);const q=legalActions(s,p.id).find(a=>a.kind==='talk-queen');assert.ok(q);applyCore(s,p.id,q);assert.equal(p.ankh,false);assert.match(s.log.at(-1),/Complete all three/);s.ap=1;
 for(const t of s.forest.trials){p.pos=t.pos;discover(s,p);let steps=0;while(!p.forestTrials[t.id].done&&steps++<10){let a=botTrialAction(s,p,legalActions(s,p.id));assert.ok(a);applyCore(s,p.id,a);assert.equal(s.ap,0);s.ap=1;}assert.ok(p.forestTrials[t.id].done);}
 p.pos=s.forest.queen;discover(s,p);applyCore(s,p.id,q);assert.ok(p.forestQuest&&p.ankh);assert.match(s.log.at(-1),/Fairy Queen.*Ankh/);assert.equal(removeItem(p,'ankh'),null);s.ap=1;
 p.pos=s.forest.gate;discover(s,p);assert.ok(legalActions(s,p.id).some(a=>a.kind==='stairs'));applyCore(s,p.id,{kind:'stairs'});assert.equal(p.level,0);
});
test('ordinary forest mushroom nourishes, gem is separate from sacred jewel, unknown vial stays hidden',()=>{
 const s=game(),p=s.players[0];p.hp=3;p.healthMeter=10;p.energy=2;
 assert.ok(receive(p,{kind:'mushroom',contents:'common',known:true}));assert.equal(p.mushrooms[0].known,true);
 applyCore(s,p.id,{kind:'eat-mushroom'});assert.ok(p.hp>3&&p.energy>2&&p.healthMeter>10);assert.equal(p.mushrooms.length,0);
 assert.ok(receive(p,{kind:'gem'}));assert.equal(p.gems,1);assert.equal(removeItem(p,'gem').kind,'gem');assert.equal(p.gems,0);assert.equal(!!p.jewel,false);
 p.flasks=[];assert.ok(receive(p,{kind:'flask',contents:'poison'}));const publicP=viewFor(s,p.id).players[0];assert.equal(publicP.flasks,1);assert.ok(!publicP.identifiedSupplies.includes('poison'));
});
test('all four classes complete forest and six main floors on deterministic seeded campaigns',()=>{
 for(const [role,seed] of [['warrior',11],['rogue',37],['mage',88],['healer',103]]){
  let s=game(seed,role);s.players[0].bot=true;const floors=new Set();let i=0;
  for(;i<1500&&s.phase==='playing';i++){floors.add(s.players[0].level);s.clock=i*800;s=executeBot(s);}
  const summary={role,seed,turns:i,floors:floors.size,queen:s.players[0].forestQuest,ankh:s.players[0].ankh,ankhDeposited:s.castleAnkhOpened,dragon:s.monsters.find(n=>n.appearance==='dragon').hp,winner:s.winner};console.log(JSON.stringify(summary));assert.equal(summary.winner,'Ken');assert.equal(summary.floors,7);assert.equal(summary.dragon,0);assert.equal(summary.queen,true);assert.equal(summary.ankh,false);assert.equal(summary.ankhDeposited,true);
 }
});
test('domain trial blocks onward traversal but permits retreat until solved',()=>{
 let found=false;
 for(let seed=1;seed<=80&&!found;seed++){const s=game(seed),p=s.players[0],t=s.forest.trials[0],exits=neighbors(s,FOREST_LEVEL,t.pos);if(exits.length<2)continue;
  p.pos=t.pos;p.forestEntry=exits[0];s.monsters=s.monsters.filter(n=>n.id===t.host||n.appearance==='dragon'||n.id==='boss');discover(s,p);
  const before=legalActions(s,p.id).filter(a=>a.kind==='move');assert.ok(before.every(a=>a.to===p.forestEntry));assert.ok(before.length);
  for(let j=0;j<2;j++){const a=botTrialAction(s,p,legalActions(s,p.id));assert.ok(a);applyCore(s,p.id,a);s.ap=1;}
  assert.ok(p.forestTrials.imp.done);assert.ok(legalActions(s,p.id).filter(a=>a.kind==='move').some(a=>a.to!==p.forestEntry));found=true;
 }
 assert.ok(found);
});
test('forest merchant pays in common mushrooms, not relics, and sacred Ankh never enters inventory',()=>{
 const s=game(),p=s.players[0],m=s.merchants.find(n=>n.level===FOREST_LEVEL);p.pos=m.pos;s.monsters=s.monsters.filter(n=>n.level!==FOREST_LEVEL||n.id==='fairy-queen');discover(s,p);
 p.gold=100;p.mushrooms=[];assert.ok(!legalActions(s,p.id).some(a=>a.kind==='buy-spell'&&a.target===m.id));
 assert.ok(receive(p,{kind:'mushroom',contents:'common',known:true}));assert.ok(receive(p,{kind:'mushroom',contents:'common',known:true}));
 const a=legalActions(s,p.id).find(a=>a.kind==='buy-spell'&&a.target===m.id);assert.ok(a);applyCore(s,p.id,a);assert.equal(p.gold,100);assert.equal(p.mushrooms.length,0);assert.ok(p.spell>0);assert.equal(removeItem(p,'ankh'),null);
});
test('river toll is charged exactly once per voyage; free river entry rejected and landing clears paid status',()=>{
 const s=game(),p=s.players[0],route=s.forest.riverRoute;
 assert.equal(route.length,3);p.pos=route[0];p.mushrooms=[];s.monsters=s.monsters.filter(n=>n.level!==FOREST_LEVEL||n.id==='fairy-queen');discover(s,p);
 assert.ok(!legalActions(s,p.id).some(a=>['move','embark-river'].includes(a.kind)&&a.to===route[1]));assert.throws(()=>applyCore(s,p.id,{kind:'move',to:route[1]}));
 assert.ok(receive(p,{kind:'mushroom',contents:'common',known:true}));const a=legalActions(s,p.id).find(a=>a.kind==='embark-river'&&a.to===route[1]);assert.ok(a);
 applyCore(s,p.id,a);assert.equal(p.mushrooms.length,0);assert.equal(p.pos,route[1]);assert.equal(p.riverVoyage,true);assert.equal(p.riverVoyages,1);s.ap=1;
 const cross=legalActions(s,p.id).find(a=>a.kind==='move'&&a.to===route[2]);assert.ok(cross);applyCore(s,p.id,cross);assert.equal(p.riverVoyages,1);s.ap=1;
 applyCore(s,p.id,{kind:'move',to:route[1]});s.ap=1;
 applyCore(s,p.id,{kind:'move',to:route[0]});assert.equal(p.riverVoyage,false);s.ap=1;
 assert.ok(!legalActions(s,p.id).some(a=>a.kind==='embark-river'));assert.ok(receive(p,{kind:'mushroom',contents:'common',known:true}));applyCore(s,p.id,{kind:'embark-river',to:route[1]});assert.equal(p.riverVoyages,2);assert.equal(p.mushrooms.length,0);
});
test('ordinary mushroom and generic gem respect capacity, and a dropped gem persists in the specific room',()=>{
 const s=game(),p=s.players[0];p.bags=[6];p.food=6;assert.equal(receive(p,{kind:'mushroom',contents:'common',known:true}),false);assert.equal(receive(p,{kind:'gem'}),false);
 p.food=0;assert.ok(receive(p,{kind:'gem'}));const location=p.pos;applyCore(s,p.id,{kind:'drop-gem'});assert.equal(p.gems,0);assert.ok(s.boards[p.level][location].stash.some(i=>i.kind==='gem'));assert.ok(!s.boards[p.level].filter(t=>t.id!==location).some(t=>t.stash.some(i=>i.kind==='gem'&&i.groundStash)));
});
import {applyMonster,monsterActions,attemptStashTheft,trustOf} from '../rules.js';
test('autonomous wandering thief entering a dropped-stash hex takes at most one ordinary item and never quest gear',()=>{
 const s=game(),p=s.players[0];
 const n=s.monsters.find(n=>n.level===FOREST_LEVEL&&n.id==='forest-creature-0');assert.ok(n);
 n.species='thief';n.stationed=false;n.cunning=.97;n.aggression=.85;n.disposition='active';n.awake=true;n.inventory={wallet:0,bags:[{capacity:6,contents:[]}]};
 let move=monsterActions(s,n).find(a=>a.kind==='move');if(!move){for(const t of s.boards[FOREST_LEVEL]){if(t.sigilSeal&&!t.sigilSeal.open)continue;n.pos=t.id;move=monsterActions(s,n).find(a=>a.kind==='move');if(move)break;}}assert.ok(move);
 const t=s.boards[n.level][move.to];t.stash=[{kind:'gem',groundStash:true,stashOwner:p.id},{kind:'food',groundStash:true,stashOwner:p.id},{kind:'mushroom',contents:'common',known:true},{kind:'ankh',groundStash:true,stashOwner:p.id}];
 applyMonster(s,n.id,move);assert.equal(n.pos,t.id);assert.equal(n.inventory.bags[0].contents.length,1);assert.equal(n.inventory.bags[0].contents[0].kind,'gem');assert.ok(t.stash.some(i=>i.kind==='food'));assert.ok(t.stash.some(i=>i.kind==='ankh'));assert.ok(t.stash.some(i=>i.kind==='mushroom'));assert.equal(attemptStashTheft(s,n),false);assert.match(s.log.at(-1),/abandoned ground stash/);
 const courier=structuredClone(n);courier.id='courier';courier.courierFor=p.id;courier.lastStashAttempt=-1;assert.equal(attemptStashTheft(s,courier),false);
});
test('captive can receive food and gain personal trust, but cannot be released without the key',()=>{
 const s=createGame({startInForest:false,seed:88,roster:[{id:'Ken',name:'Ken',role:'warrior'}]}),p=s.players[0],n=s.prisoners.find(n=>!n.jailCell&&n.status==='captive');assert.ok(n);p.level=n.level;p.pos=n.pos;p.keys=0;p.food=1;
 s.guards=[];for(const m of s.monsters)if(m.level===n.level)m.disposition='friendly';discover(s,p);
 const before=trustOf(s,n.id,p.id);assert.ok(!legalActions(s,p.id).some(a=>a.kind==='free-prisoner'));
 const a=legalActions(s,p.id).find(a=>a.kind==='feed-prisoner');assert.ok(a);applyCore(s,p.id,a);assert.equal(p.food,0);assert.equal(n.status,'captive');assert.ok(trustOf(s,n.id,p.id)>before);s.ap=1;
 assert.ok(!legalActions(s,p.id).some(a=>a.kind==='free-prisoner'));p.keys=1;const free=legalActions(s,p.id).find(a=>a.kind==='free-prisoner');assert.ok(free);applyCore(s,p.id,free);assert.equal(p.keys,0);assert.equal(n.status,'free');
});

test('ale is capacity-limited, restores bounded energy, and can pay an accepting guard; loyal refusal retains supplies',()=>{
 const s=createGame({startInForest:false,seed:88,roster:[{id:'Ken',name:'Ken',role:'warrior'}]}),p=s.players[0],g=s.guards.find(n=>n.level===3);
 p.level=g.level;p.pos=g.a;p.food=12;assert.equal(receive(p,{kind:'ale'}),false);p.food=0;assert.ok(receive(p,{kind:'ale'}));s.monsters=s.monsters.filter(n=>n.level!==g.level);discover(s,p);
 p.energy=10;applyCore(s,p.id,{kind:'drink-ale'});assert.ok(p.energy<=12);assert.equal(p.ale,0);s.ap=1;
 assert.ok(receive(p,{kind:'ale'}));g.loyal=true;g.refused=false;
 let a=legalActions(s,p.id).find(a=>a.kind==='guard-supply'&&a.give==='ale'&&a.target===g.id);assert.ok(a);applyCore(s,p.id,a);assert.equal(p.ale,1);assert.equal(g.disposition,'active');s.ap=1;
 applyCore(s,p.id,a);assert.equal(p.arrestGuard,g.id);assert.equal(p.ale,1);
});
test('nonloyal guards may independently accept ale or known elixir, or refuse and prefer coins; unidentified flask is never advertised as elixir',()=>{
 for(const [kind,accept] of [['ale',true],['elixir',true],['ale',false]]){
 const s=createGame({startInForest:false,seed:88,roster:[{id:'Ken',name:'Ken',role:'warrior'}]}),p=s.players[0],g=s.guards.find(n=>n.level===3);
 p.level=g.level;p.pos=g.a;p.food=0;p.gold=3;s.monsters=s.monsters.filter(n=>n.level!==g.level);discover(s,p);
 g.loyal=false;g.refused=false;g.social=accept?1:0;g.aggression=accept?0:1;g.courage=accept?0:1;g.energy=accept?2:12;g.hp=accept?1:g.maxHp;
 if(kind==='ale')assert.ok(receive(p,{kind:'ale'}));else {p.flasks=['healing-potion'];assert.ok(!legalActions(s,p.id).some(a=>a.kind==='guard-supply'&&a.give==='elixir'));p.flasks=[{contents:'healing-potion',known:true}];}
 const a=legalActions(s,p.id).find(a=>a.kind==='guard-supply'&&a.give===kind&&a.target===g.id);assert.ok(a);assert.ok(legalActions(s,p.id).some(a=>a.kind==='guard-offer'));applyCore(s,p.id,a);
 assert.equal(p.gold,3);assert.equal(g.disposition==='bribed',accept);assert.equal(kind==='ale'?p.ale:p.flasks.length,accept?0:1);
 }
});

// Choose a courier route with a usable exit after the paid rotation.
function hasExitAfterTurn(s,level,t){
 const original=t.rotation;
 try{t.rotation=(original+1)%6;return neighbors(s,level,t.id).length>0;}
 finally{t.rotation=original;}
}
function courierFixture(level=1){
 const s=createGame({startInForest:level===FOREST_LEVEL,seed:88,roster:[{id:'Ken',name:'Ken',role:'warrior'}]}),p=s.players[0];
 p.level=level;const room=s.boards[level].find(t=>hasExitAfterTurn(s,level,t)&&t.id!==0&&t.id!==24&&t.id!==12&&!t.forestTrial&&!t.forestGate&&!t.queenFountain&&t.terrain!=='river'&&neighbors(s,level,t.id).some(i=>s.boards[level][i].terrain!=='river'&&!s.boards[level][i].forestTrial));p.pos=room.id; p.gold=10;
 if(level===FOREST_LEVEL)p.mushrooms=Array.from({length:4},()=>({kind:'mushroom',contents:'common',known:true}));
 s.guards=[];s.monsters=s.monsters.filter(n=>n.level!==level||n.id==='boss');for(const t of s.boards[level])delete t.trap;
 const n=s.prisoners.filter(x=>!x.jailCell).slice(0,2);assert.equal(n.length,2);
 for(const x of n){Object.assign(x,{level,pos:p.pos,status:'free',loyalty:p.id,role:'wanderer',aggression:0,courage:0,social:1,hp:4,maxHp:4,energy:12,strength:2,inventory:{wallet:0,bags:[{capacity:12,contents:[{kind:'food'}]}]},cargo:[]});}
 discover(s,p);return {s,p,n};
}
function action(s,p,kind,target,give,to){s.ap=1;const a=legalActions(s,p.id).find(a=>a.kind===kind&&(target===undefined||a.target===target)&&(give===undefined||a.give===give)&&(to===undefined||a.to===to));assert.ok(a,kind+' must be available');applyCore(s,p.id,a);return a;}
test('prepaid courier credit charges one relic per three actual moves, not rotation; unpaid courier leaves overflow on public ground in its own hex',()=>{
 const {s,p,n:[n]}=courierFixture();const before=p.gold;action(s,p,'hire-courier',n.id);assert.equal(p.gold,before-1);assert.equal(n.courierCredit,3);assert.ok(n.courierFor===p.id);
 p.food=1;action(s,p,'cargo-food',n.id);assert.equal(p.food,0);assert.equal(n.cargo.length,1);assert.equal(p.gold,before-1);
 s.ap=1;const rot=legalActions(s,p.id).find(a=>a.kind==='rotate');assert.ok(rot);applyCore(s,p.id,rot);assert.equal(n.courierCredit,3);
 for(let i=0;i<3;i++){s.ap=1;const m=legalActions(s,p.id).find(a=>a.kind==='move');assert.ok(m);applyCore(s,p.id,m);assert.equal(n.pos,p.pos);assert.equal(n.courierCredit,2-i);}
 const last=n.pos;s.ap=1;const m=legalActions(s,p.id).find(a=>a.kind==='move');assert.ok(m);applyCore(s,p.id,m);assert.equal(n.pos,last);assert.equal(n.courierFor,null);assert.equal(n.cargoOwner,null);assert.equal(n.cargo.length,0);assert.ok(s.boards[p.level][last].stash.some(i=>i.kind==='food'&&i.groundStash));
 s.ap=1;assert.ok(!legalActions(s,p.id).some(a=>a.kind==='cargo-request'&&a.target===n.id));p.pos=last;discover(s,p);const loot=viewFor(s,p.id).lootChoices.find(i=>i.kind==='food');assert.ok(loot);action(s,p,'grab-item',loot.key);assert.equal(p.food,1);
});
test('forest contracts pay with a common mushroom, renew three hexes, and replacement recovers carried goods if there is room and keeps only one active hire',()=>{
 const {s,p,n:[n,second]}=courierFixture(FOREST_LEVEL);const coins=p.gold;action(s,p,'hire-courier',n.id);assert.equal(p.gold,coins);assert.equal(p.mushrooms.length,3);action(s,p,'renew-courier',n.id);assert.equal(n.courierCredit,6);assert.equal(p.mushrooms.length,2);
 p.food=1;action(s,p,'cargo-food',n.id);assert.equal(n.cargo.length,1);
 action(s,p,'hire-courier',second.id);assert.equal(n.courierFor,null);assert.equal(n.cargo.length,0);assert.equal(n.cargoOwner,null);assert.equal(p.food,1);assert.equal(second.courierFor,p.id);assert.equal(second.courierCredit,3);assert.equal(p.mushrooms.length,1);
 assert.equal(viewFor(s,p.id).ownedCargo.filter(c=>c.active).length,1);s.ap=1;assert.ok(!legalActions(s,p.id).some(a=>a.kind==='cargo-request'&&a.target===n.id));assert.equal(p.food,1);assert.equal(n.cargo.length,0);
});
test('guards and ordinary monsters cannot become couriers; ordinary monsters cannot become allies; player trading requires same room',()=>{
 const {s,p}=courierFixture();const g=createGame({seed:88,startInForest:false,roster:[{id:'Ken',name:'Ken',role:'warrior'}]}).guards[0];Object.assign(g,{level:p.level,a:p.pos,b:p.pos,disposition:'allied',allyTo:p.id,loyalty:p.id,aggression:0,courage:0,social:1});s.guards.push(g);
 const m=createGame({seed:88,startInForest:false,roster:[{id:'Ken',name:'Ken',role:'warrior'}]}).monsters.find(n=>n.type==='goblin'&&n.species==='goblin');Object.assign(m,{level:p.level,pos:p.pos,hp:0,disposition:'subdued',subduedBy:p.id,mercyConsidered:true,mercyLoyal:true});s.monsters.push(m);
 s.ap=1;assert.ok(!legalActions(s,p.id).some(a=>['request-loyalty','hire-courier'].includes(a.kind)&&a.target===m.id));action(s,p,'spare',m.id);assert.equal(m.disposition,'spared');
 s.ap=1;assert.ok(!legalActions(s,p.id).some(a=>a.kind==='hire-courier'&&a.target===g.id));assert.throws(()=>applyCore(s,p.id,{kind:'hire-courier',target:g.id}));assert.ok(!g.courierFor);
 const multi=createGame({seed:88,startInForest:false,roster:[{id:'Ken',name:'Ken',role:'warrior'},{id:'Jo',name:'Jo',role:'warrior'}]});const [a,b]=multi.players;a.level=b.level=1;a.pos=b.pos=7;a.food=1;b.gold=1;multi.guards=[];for(const n of multi.monsters.filter(n=>n.level===1)){n.pos=24;n.disposition='friendly';}discover(multi,a);discover(multi,b);multi.ap=1;
 const t=legalActions(multi,a.id).find(x=>x.kind==='player-trade-offer'&&x.target===b.id&&x.give==='food'&&x.want==='relic');assert.ok(t);applyCore(multi,a.id,t);b.pos=8;multi.turn=1;multi.ap=1;assert.ok(!legalActions(multi,b.id).some(x=>x.kind==='player-trade-accept'));assert.equal(a.food,1);assert.equal(b.gold,1);
});

import {allianceAction,sharedMap,knownTo} from '../rules.js';
test('alliance members share visited rooms on reunion, never remotely, and lose access when the alliance ends',()=>{
 const s=createGame({seed:88,roster:[{id:'Ken',name:'Ken',role:'warrior'},{id:'Jo',name:'Jo',role:'warrior'}]}),[p,q]=s.players;
 p.explored[FOREST_LEVEL]=[12,1];q.explored[FOREST_LEVEL]=[12,2];allianceAction(s,p.id,{kind:'offer',target:q.id});allianceAction(s,q.id,{kind:'accept',target:p.id});
 assert.ok(knownTo(s,p,FOREST_LEVEL,2));assert.ok(sharedMap(s,q)[FOREST_LEVEL].includes(1));assert.equal(viewFor(s,p.id).boards[FOREST_LEVEL][2].discovered,true);
 q.pos=2;assert.equal(knownTo(s,p,FOREST_LEVEL,2),false);assert.equal(viewFor(s,p.id).boards[FOREST_LEVEL][2].discovered,false);assert.ok(sharedMap(s,p)[FOREST_LEVEL].includes(1));assert.ok(!sharedMap(s,p)[FOREST_LEVEL].includes(2));assert.equal(s.alliances.length,1);
 assert.equal(viewFor(s,q.id).boards[FOREST_LEVEL][1].discovered,false);assert.ok(!legalActions(s,p.id).some(a=>a.target===q.id&&a.kind.includes('attack')));
 q.pos=12;assert.ok(knownTo(s,p,FOREST_LEVEL,2));assert.equal(viewFor(s,p.id).boards[FOREST_LEVEL][2].discovered,true);allianceAction(s,p.id,{kind:'leave',target:q.id});assert.equal(knownTo(s,p,FOREST_LEVEL,2),false);
 assert.equal(viewFor(s,p.id).boards[FOREST_LEVEL][2].discovered,false);
});
test('every rotated forest edge requires openings on both sides; closed tree or river never passable',()=>{
 for(let seed=1;seed<=40;seed++){const s=game(seed),board=s.boards[FOREST_LEVEL];
 for(const a of board)for(let i=0;i<6;i++){const d=DIRECTIONS[i],b=edge(a.id,d);if(b===null)continue;const q=board[b];
 const source=a.forestEdges[(i-a.rotation+6)%6],target=q.forestEdges[(i+3-q.rotation+12)%6];
 const expected=['trail','bridge'].includes(source)&&['trail','bridge'].includes(target);
 assert.equal(neighbors(s,FOREST_LEVEL,a.id).includes(b),expected,JSON.stringify({seed,source,target,a:a.id,b}));}
 }
});

import {lockedSigil,SIGILS,speciesSigil} from '../sigil.js';
import {recordDeed} from '../magical.js';
function sigilFixture(){
 const s=game(88),p=s.players[0],v=s.forest.sigilVault,board=s.boards[FOREST_LEVEL];assert.ok(v);
 const to=v.pos,approach=DIRECTIONS.map(d=>edge(to,d)).find(i=>i!==null&&!board[i].forestTrial&&!board[i].queenFountain&&!board[i].forestGate&&board[i].terrain!=='river');assert.ok(Number.isInteger(approach));p.pos=approach;
 const dir=DIRECTIONS.find(d=>edge(approach,d)===to);
 for(let i=0;i<6;i++){board[approach].rotation=i;if(rotateMask(board[approach].mask,i)&dir.bit)break;}
 for(let i=0;i<6;i++){board[to].rotation=i;if(rotateMask(board[to].mask,i)&dir.back)break;}
 for(const n of s.monsters.filter(n=>n.level===FOREST_LEVEL&&n.pos===approach))n.disposition='friendly';
 discover(s,p);return {s,p,v,board,approach};
}
test('optional sigil vault rejects missing and mismatched tokens, consumes exact match, then admits and awards actual loot',()=>{
 const {s,p,v,board,approach}=sigilFixture();const visible=viewFor(s,p.id);assert.equal(visible.boards[FOREST_LEVEL][v.pos].discovered,false);assert.equal(visible.boards[FOREST_LEVEL][v.pos].sigilSeal.symbol,v.symbol);assert.equal(visible.boards[FOREST_LEVEL][v.pos].stash.length,0);
 assert.ok(lockedSigil(s,p.level,v.pos));assert.ok(!legalActions(s,p.id).some(a=>a.to===v.pos&&['move','unlock-sigil'].includes(a.kind)));
 const wrong=SIGILS.find(x=>x!==v.symbol);assert.ok(receive(p,{kind:'sigil',symbol:wrong}));assert.ok(!legalActions(s,p.id).some(a=>a.kind==='unlock-sigil'));assert.throws(()=>applyCore(s,p.id,{kind:'unlock-sigil',to:v.pos,give:wrong}));
 assert.ok(receive(p,{kind:'sigil',symbol:v.symbol}));action(s,p,'unlock-sigil',undefined,v.symbol,v.pos);assert.deepEqual(p.sigils,[wrong]);assert.equal(board[v.pos].sigilSeal.open,true);assert.equal(p.pos,approach);assert.equal(s.ap,0);
 action(s,p,'move',undefined,undefined,v.pos);assert.equal(p.pos,v.pos);assert.ok(viewFor(s,p.id).boards[FOREST_LEVEL][v.pos].discovered);s.ap=1;const loot=legalActions(s,p.id).find(a=>a.kind==='grab-item'&&viewFor(s,p.id).lootChoices.some(x=>x.key===a.target&&x.kind==='gem'));assert.ok(loot);applyCore(s,p.id,loot);assert.equal(p.gems,1);
});
test('domain challenge gives one sigil token, no duplicate on repeat; sigils respect inventory capacity',()=>{
 const s=game(),p=s.players[0],t=s.forest.trials.find(t=>t.id==='imp');p.pos=t.pos;discover(s,p);s.monsters=s.monsters.filter(n=>n.level!==FOREST_LEVEL||n.id===t.host||n.id==='fairy-queen');
 p.food=12;assert.equal(receive(p,{kind:'sigil',symbol:'Sun'}),false);p.food=0;
 for(let i=0;i<2;i++){const a=botTrialAction(s,p,legalActions(s,p.id));assert.ok(a);applyCore(s,p.id,a);s.ap=1;}
 const tokens=s.boards[p.level][p.pos].stash.filter(i=>i.kind==='sigil');assert.deepEqual(tokens,[{kind:'sigil',symbol:speciesSigil('imp'),rewardOwners:[p.id]}]);assert.ok(!legalActions(s,p.id).some(a=>a.kind==='trial-dart'));
});
test('magical ANPC independently accepts valuable sigil gifts, a verified deed can earn a separate sigil once',()=>{
 const s=game(),p=s.players[0],n=s.monsters.find(n=>n.level===FOREST_LEVEL&&n.species==='gnome');p.pos=n.pos;discover(s,p);n.social=1;n.intelligence=1;n.aggression=0;n.inventory={wallet:0,bags:[{capacity:6,contents:[]}]};
 s.monsters=s.monsters.filter(m=>m.level!==FOREST_LEVEL||m.id===n.id||m.id==='fairy-queen');
 recordDeed(p,'clever','verified-test');action(s,p,'ask-magic-reward',n.id);assert.ok(p.sigils.includes('Leaf'));assert.ok(p.sigilDeedAwards.includes('Leaf'));s.ap=1;
 assert.ok(receive(p,{kind:'sigil',symbol:'Moon'}));const before=p.sigils.length;action(s,p,'magic-gift',n.id,'sigil:Moon');assert.equal(p.sigils.length,before-1);assert.ok(n.inventory.bags.some(b=>b.contents.some(i=>i.kind==='sigil'&&i.symbol==='Moon')));
 recordDeed(p,'clever','second-test');s.ap=1;const beforeCount=p.sigils.length;const reward=legalActions(s,p.id).find(a=>a.kind==='ask-magic-reward'&&a.target===n.id);assert.ok(reward);applyCore(s,p.id,reward);assert.equal(p.sigils.length,beforeCount);
});

import {endTurn} from '../rules.js';
import {incomingRoll} from '../combat.js';
import {reputationRecruitment,standing} from '../reputation.js';
test('a penetrating snake bite causes persistent venom; ordinary water cannot cure it but healing potion does',()=>{
 const s=game(88,'warrior'),p=s.players[0],snake=s.monsters.find(n=>n.species==='snake');p.pos=snake.pos;p.hp=p.maxHp=25;p.energy=12;snake.awake=true;discover(s,p);s.preview=true;
 const a=monsterActions(s,snake).find(a=>a.kind==='attack'&&a.target===p.id);assert.ok(a);applyMonster(s,snake.id,a);assert.equal(p.venom,true);const before=p.hp;endTurn(s);assert.equal(p.hp,before-1);assert.equal(p.venom,true);
 s.monsters=s.monsters.filter(n=>n.id!==snake.id);p.monsterThreats=[];p.flasks=['water','healing-potion'];action(s,p,'drink');assert.equal(p.venom,true);action(s,p,'drink');assert.equal(p.venom,false);assert.equal(p.flasks.length,0);
});
test('crocodile bite is much stronger than an ordinary goblin attack; victory grants renown once and loot only on finishing',()=>{
 const s=game(88,'warrior'),p=s.players[0],c=s.monsters.find(n=>n.species==='crocodile');s.preview=true;
 const a=incomingRoll(s,c,p),b=incomingRoll(s,{...c,species:'goblin'},p);assert.equal(a.sides,12);assert.ok(a.damage>b.damage+3);
 p.pos=c.pos;discover(s,p);c.hp=1;p.strength=14;p.maxStrength=14;p.weapon=3;p.weaponIntegrity=80;const stash=s.boards[p.level][p.pos].stash.length;
 action(s,p,'attack',c.id);assert.equal(c.hp,0);assert.equal(p.reputation.renown,2);assert.equal(p.reputation.standings.crocodile,-1);assert.equal(s.boards[p.level][p.pos].stash.length,stash);
 action(s,p,'finish',c.id);assert.ok(s.boards[p.level][p.pos].stash.length>stash);assert.equal(p.reputation.renown,2);
});
test('magical beings do not initiate attacks; only actual aggressor can be repelled, victory grants a small spell, species standing falls',()=>{
 const s=game(88,'warrior'),p=s.players[0],m=s.monsters.find(n=>n.species==='gnome');p.pos=m.pos;discover(s,p);s.preview=true;
 assert.ok(!monsterActions(s,m).some(a=>a.kind==='attack'||a.kind==='defend-magic'));m.hp=m.maxHp=20;assert.ok(receive(p,{kind:'weapon',rank:1}));assert.ok(!legalActions(s,p.id).some(a=>a.kind==='attack-magic'));action(s,p,'equip-spare-weapon');
 action(s,p,'attack-magic',m.id);assert.equal(p.reputation.standings.gnome,-2);assert.ok(monsterActions(s,m).some(a=>a.kind==='defend-magic'&&a.target===p.id));
 m.hp=1;action(s,p,'attack-magic',m.id);assert.equal(m.disposition,'subdued');assert.equal(p.reputation.renown,1);assert.equal(p.reputation.standings.gnome,-4);assert.ok(s.boards[p.level][p.pos].stash.some(i=>i.kind==='spell'&&i.rank===1));s.ap=1;assert.ok(!legalActions(s,p.id).some(a=>a.kind==='finish'&&a.target===m.id));
});
test('guards value defeating dungeon monsters but dislike freeing prisoners; prisoner standing improves',()=>{
 const s=createGame({startInForest:false,seed:88,roster:[{id:'Ken',name:'Ken',role:'warrior'}]}),p=s.players[0],m=s.monsters.find(n=>n.level===1&&n.type==='goblin');p.level=1;p.pos=m.pos;p.weapon=3;p.weaponIntegrity=80;p.strength=p.maxStrength=14;s.preview=true;m.hp=1;s.guards=[];discover(s,p);
 action(s,p,'attack',m.id);assert.equal(p.reputation.standings.guard,1);assert.equal(p.reputation.renown,1);
 const n=s.prisoners.find(n=>n.status==='captive'&&!n.jailCell);p.level=n.level;p.pos=n.pos;p.keys=1;for(const m of s.monsters.filter(x=>x.level===n.level))m.disposition='friendly';discover(s,p);action(s,p,'free-prisoner',n.id);
 assert.equal(p.reputation.standings.guard,-1);assert.equal(p.reputation.standings.prisoner,2);
});
test('renown improves the chance to recruit yet personal trust and faction values still matter',()=>{
 const {s,p,n:[n]}=courierFixture();n.race='Human';n.social=.2;n.aggression=.55;n.courage=.75;n.strength=3;n.hp=n.maxHp=4;
 const baseline=reputationRecruitment(p,n);assert.equal(baseline,0);action(s,p,'hire-courier',n.id);assert.equal(n.courierFor,undefined);p.reputation.renown=10;assert.ok(reputationRecruitment(p,n)>baseline);action(s,p,'hire-courier',n.id);assert.equal(n.courierFor,p.id);
});

import {executeTurn,dismissDialogueTurn} from '../ai.js';
test('one committed action consumes one point, invalid action and dialogue dismissal never add a turn',()=>{
 const s=createGame({seed:88,roster:[{id:'Ken',name:'Ken',role:'warrior'},{id:'Jo',name:'Jo',role:'mage'}]}),p=s.players[0];p.pos=s.forest.queen;discover(s,p);
 assert.throws(()=>executeTurn(s,p.id,{kind:'invalid'}));assert.equal(s.committedActions,0);
 const q=executeTurn(s,p.id,{kind:'talk-queen',target:'fairy-queen'},{holdTurn:true});assert.equal(q.ap,0);assert.equal(q.committedActions,1);assert.equal(q.players[0].actionsTaken,1);assert.equal(q.turn,0);assert.deepEqual(legalActions(q,p.id),[]);
 assert.throws(()=>executeTurn(q,p.id,{kind:'end'}));assert.throws(()=>dismissDialogueTurn(q,'Jo'));
 const after=dismissDialogueTurn(q,p.id);assert.equal(after.turn,1);assert.equal(after.committedActions,1);assert.equal(after.players[0].actionsTaken,1);
 const used={...after,ap:0};assert.deepEqual(legalActions(used,'Jo'),[]);assert.throws(()=>applyCore(used,'Jo',{kind:'end'}));
});
test('turn token is carried, arms on one committed action, permits a single extra action, no chaining, both actions tick upkeep',()=>{
 const s=createGame({seed:88,roster:[{id:'Ken',name:'Ken',role:'warrior'},{id:'Jo',name:'Jo',role:'mage'}]}),p=s.players[0];p.food=12;assert.equal(receive(p,{kind:'turn-token'}),false);p.food=0;assert.ok(receive(p,{kind:'turn-token'}));assert.ok(receive(p,{kind:'turn-token'}));const first=legalActions(s,p.id).find(a=>a.kind==='rotate'&&a.to===p.pos);
 assert.throws(()=>executeTurn(s,p.id,{kind:'bogus',useTurnToken:true}));assert.equal(p.turnTokens,2);const before=p.healthMeter;
 const n=executeTurn(s,p.id,{...first,useTurnToken:true});assert.equal(n.turn,0);assert.equal(n.bonusTurn,p.id);assert.equal(n.players[0].turnTokens,1);assert.equal(n.committedActions,1);assert.equal(n.players[0].healthMeter,before-1);assert.deepEqual(legalActions(n,'Jo'),[]);
 const move=legalActions(n,p.id).find(a=>a.kind==='rotate'&&a.to===p.pos);assert.throws(()=>executeTurn(n,p.id,{...move,useTurnToken:true}));assert.equal(n.players[0].turnTokens,1);
 const end=executeTurn(n,p.id,move);assert.equal(end.turn,1);assert.equal(end.committedActions,2);assert.equal(end.players[0].actionsTaken,2);assert.equal(end.players[0].healthMeter,before-2);assert.equal(end.players[0].turnTokens,1);assert.notEqual(end.bonusTurn,p.id);
});
test('armed strike includes the guard response, and every bonus attack receives its own response',()=>{
 const s=createGame({startInForest:false,seed:88,roster:[{id:'Ken',name:'Ken',role:'warrior'},{id:'Jo',name:'Jo',role:'mage'}]}),p=s.players[0],g=s.guards.find(n=>n.level===3);p.level=g.level;p.pos=g.a;p.hp=p.maxHp=30;p.strength=p.maxStrength=14;p.weapon=3;p.weaponIntegrity=80;p.turnTokens=1;g.hp=g.maxHp=50;s.preview=true;discover(s,p);
 const a=legalActions(s,p.id).find(a=>a.kind==='guard-attack'&&a.target===g.id);assert.ok(a);const first=executeTurn(s,p.id,{...a,useTurnToken:true});assert.ok(first.players[0].hp<=30);assert.equal(first.players[0].pendingGuardCounter,undefined);assert.ok(first.players[0].lastIncoming);assert.equal(first.log.filter(l=>l.includes('guard struck back')).length,1);assert.equal(first.players[0].turnTokens,0);assert.equal(first.turn,0);assert.equal(first.committedActions,1);const hp=first.guards.find(x=>x.id===g.id).hp;assert.ok(hp<50);
 const secondAction=legalActions(first,p.id).find(a=>a.kind==='guard-attack'&&a.target===g.id);assert.ok(secondAction);const second=executeTurn(first,p.id,secondAction);assert.equal(second.turn,1);assert.equal(second.committedActions,2);assert.ok(second.players[0].hp<=first.players[0].hp);assert.ok(second.players[0].lastIncoming);assert.equal(second.players[0].pendingGuardCounter,undefined);assert.ok(second.guards.find(x=>x.id===g.id).hp<hp);assert.equal(second.log.filter(l=>l.includes('guard struck back')).length,2);
});
test('armed speech uses one token only after a valid action, then dismisses into the bonus action without added counts',()=>{
 const s=createGame({seed:88,roster:[{id:'Ken',name:'Ken',role:'warrior'},{id:'Jo',name:'Jo',role:'mage'}]}),p=s.players[0];p.pos=s.forest.queen;p.turnTokens=1;discover(s,p);
 const n=executeTurn(s,p.id,{kind:'talk-queen',target:'fairy-queen',useTurnToken:true},{holdTurn:true});assert.equal(n.committedActions,1);assert.equal(n.players[0].turnTokens,0);assert.equal(n.pendingBonus,p.id);assert.equal(n.ap,0);
 const bonus=dismissDialogueTurn(n,p.id);assert.equal(bonus.committedActions,1);assert.equal(bonus.bonusTurn,p.id);assert.equal(bonus.turn,0);assert.equal(bonus.ap,1);
});

import {attackRoll,profile,mitigateDamage,canRelicCast} from '../combat.js';
test('equal player and NPC stats produce equal d20 damage and identical armor and shield mitigation',()=>{
 const p={role:'warrior',weapon:2,strength:14,rank:3,energy:12,armor:2,shield:2,shieldIntegrity:13},n={id:'enemy-x',type:'goblin',naturalDamage:2,strength:14,rank:3,energy:12,armor:2,shield:2,shieldIntegrity:13},s={preview:true};
 const a=attackRoll(s,p,n),b=incomingRoll(s,n,p);assert.equal(a.bonus,b.bonus);assert.equal(a.defense,b.defense);assert.equal(a.damage,b.damage);assert.equal(a.sides,b.sides);
 assert.deepEqual(mitigateDamage(structuredClone(p),a.damage),mitigateDamage(structuredClone(n),b.damage));
 const weak={...p,energy:0};assert.ok(profile(weak,n).bonus<profile(p,n).bonus);assert.ok(attackRoll(s,weak,n).damage<a.damage);
 const armored={...n,armor:4};assert.ok(mitigateDamage(armored,12,{apply:false}).lost<mitigateDamage(n,12,{apply:false}).lost);
});
test('a mage with mana casts even without an equipped spell; depleted mana selects dagger not longsword, nonmagic requires relic',()=>{
 const s=game(88,'mage'),p=s.players[0],m=s.monsters.find(n=>n.species==='crocodile');p.pos=m.pos;discover(s,p);p.weapon=9;p.blade=true;p.mana=1;s.preview=true;m.hp=40;m.maxHp=40;
 assert.equal(profile(p,m).name,'Spell');action(s,p,'attack',m.id);assert.equal(p.mana,0);assert.equal(profile(p,m).name,'Dagger');assert.equal(profile(p,m).sides,4);
 const t=game(88,'warrior'),q=t.players[0],e=t.monsters.find(n=>n.species==='crocodile');q.pos=e.pos;discover(t,q);t.preview=true;
 assert.equal(canRelicCast(q),false);assert.ok(!legalActions(t,q.id).some(a=>a.kind==='cast-relic'));assert.ok(receive(q,{kind:'spell',rank:2}));assert.ok(canRelicCast(q));
 action(t,q,'cast-relic',e.id);assert.equal(q.spareSpells.length,0);assert.equal(q.lastRoll.name,'Relic spell');
 p.mushroomBuff=q.mushroomBuff={kind:'power',turns:4};p.mana=5;
 assert.equal(attackRoll({preview:true},p,m).power,4);assert.equal(attackRoll({preview:true},q,e).power,2);
});
test('Dragon HP falls by variable mitigated damage, all classes retain quest kit and different seeds yield different successful hit counts',()=>{
 const counts=new Set();
 for(let seed=1;seed<=32;seed++){
   const s=createGame({seed,startInForest:false,roster:[{id:'Ken',name:'Ken',role:seed%2?'mage':'warrior'}]}),p=s.players[0],d=s.monsters.find(n=>n.appearance==='dragon');p.level=d.level;p.pos=d.pos;p.lance=true;p.fireMail=true;p.shield=3;p.shieldIntegrity=17;p.strength=p.maxStrength=[10,14,18][seed%3];p.rank=[1,3,6][seed%3];p.hp=p.maxHp=40;discover(s,p);s.guards=[];
   const damages=new Set();for(let i=0;i<200&&!d.defeated;i++){p.energy=12;action(s,p,'attack',d.id);if(p.lastRoll.hit)damages.add(p.lastRoll.applied);}
   assert.equal(d.hp,0);assert.ok(d.lanceHits>0);counts.add(d.lanceHits);assert.ok(damages.size>0);
 }
 console.log('Variable dragon hit counts: '+[...counts].sort((a,b)=>a-b).join(','));assert.ok(counts.size>1);
});

import {raceAffinity,validRaceRole} from '../../portal/vault-shift/races.js';
import {allianceInterest} from '../ai.js';
import {inventoryStats} from '../inventory.js';
import {canStrike,portalPosition} from '../rules.js';
test('authoritative race and class restrictions, dwarf axe and armor, wizard innate magic, halfling armor and light weapon',()=>{
 assert.equal(validRaceRole('Dwarf','mage'),false);assert.throws(()=>createGame({seed:88,roster:[{id:'Ken',name:'Ken',race:'Dwarf',role:'mage'}]}));
 assert.throws(()=>createGame({seed:88,roster:[{id:'Ken',name:'Ken',race:'Wizard',role:'warrior'}]}));assert.throws(()=>createGame({seed:88,roster:[{id:'Ken',name:'Ken',race:'Halfling',role:'mage'}]}));
 const make=(race,role)=>createGame({seed:88,roster:[{id:'Ken',name:'Ken',race,role}]}),d=make('Dwarf','warrior'),dp=d.players[0];assert.equal(dp.armor,0);assert.equal(dp.weapon,0);assert.equal(profile(dp,d.monsters[0]).name,'Unarmed');assert.ok(receive(dp,{kind:'weapon',rank:1}));assert.equal(profile(dp,d.monsters[0]).name,'Unarmed');assert.ok(equipSpareWeapon(dp));assert.equal(profile(dp,d.monsters[0]).name,'Axe');
 const w=make('Wizard','mage'),wp=w.players[0];assert.equal(wp.maxMana,14);assert.equal(profile(wp,w.monsters[0]).name,'Spell');
 const h=make('Halfling','rogue'),hp=h.players[0];assert.equal(hp.armor,0);assert.equal(hp.weapon,0);assert.equal(profile(hp,h.monsters[0]).name,'Unarmed');assert.ok(receive(hp,{kind:'weapon',rank:1}));assert.equal(profile(hp,h.monsters[0]).name,'Unarmed');assert.ok(equipSpareWeapon(hp));assert.equal(profile(hp,h.monsters[0]).name,'Light blade');assert.ok(receive(hp,{kind:'armor',rank:4}));assert.equal(hp.armor,0);assert.ok(hp.spareArmor.includes(4));
 const dragon=h.monsters.find(n=>n.appearance==='dragon');hp.lance=true;hp.questWeapon='lance';hp.fireMail=true;hp.shield=3;hp.shieldIntegrity=17;assert.ok(canStrike(hp,dragon));hp.fireMail=false;assert.ok(!canStrike(hp,dragon));hp.fireMail=true;hp.shield=0;assert.ok(!canStrike(hp,dragon));
});
test('halfling stealth is an actual probabilistic attempt against guard awareness; success and discovery each spend a turn',()=>{
 const results=new Set();
 for(let i=1;i<=100&&results.size<2;i++){
 const s=createGame({seed:88,startInForest:false,roster:[{id:'Ken',name:'Ken',race:'Halfling',role:'rogue'},{id:'Jo',name:'Jo',race:'Human',role:'warrior'}]}),p=s.players[0],g=s.guards.find(n=>n.level===1);
 p.level=g.level;p.pos=g.a;const board=s.boards[p.level],d=DIRECTIONS.find(d=>edge(g.a,d)===g.b);if(!d)continue;
 for(let j=0;j<6;j++){board[g.a].rotation=j;if(rotateMask(board[g.a].mask,j)&d.bit)break;}for(let j=0;j<6;j++){board[g.b].rotation=j;if(rotateMask(board[g.b].mask,j)&d.back)break;}
 for(const n of s.monsters.filter(n=>n.level===g.level))n.disposition='friendly';discover(s,p);s.diceState=i*871991;const a=legalActions(s,p.id).find(a=>a.kind==='sneak-guard'&&a.target===g.id);if(!a)continue;
 const n=executeTurn(s,p.id,a),after=n.players[0];results.add(after.lastSneak.success);assert.equal(n.turn,1);assert.equal(n.committedActions,1);assert.equal(after.pos,after.lastSneak.success?g.b:g.a);assert.equal(n.guards.find(x=>x.id===g.id).hp,g.hp);
 }
 assert.deepEqual(results,new Set([true,false]));
});
test('race relations are soft priors and all races can form alliances; interests can overcome dislike',()=>{
 const s=createGame({seed:88,roster:[{id:'H',name:'Human',race:'Human',role:'warrior'},{id:'E',name:'Elf',race:'Elf',role:'warrior'},{id:'D',name:'Dwarf',race:'Dwarf',role:'warrior'}]});const [h,e,d]=s.players;
 assert.equal(trustOf(s,h.id,e.id),6);assert.equal(trustOf(s,h.id,d.id),4);assert.equal(trustOf(s,d.id,e.id),3);assert.equal(raceAffinity('Dwarf','Elf'),-2);
 const ordinary=allianceInterest(s,d,e);d.hp=1;e.strength=d.strength+6;e.rank=d.rank+3;assert.ok(allianceInterest(s,d,e)>ordinary);assert.ok(allianceInterest(s,d,e)>.5);
 allianceAction(s,d.id,{kind:'offer',target:e.id});allianceAction(s,e.id,{kind:'accept',target:d.id});assert.ok(s.alliances.some(pair=>pair.includes(d.id)&&pair.includes(e.id)));assert.ok(trustOf(s,d.id,e.id)>3);
});
test('dragon hoard is optional, stays in the room, and combined player/courier capacity limits what can be taken',()=>{
 const s=createGame({seed:88,startInForest:false,roster:[{id:'Ken',name:'Ken',race:'Halfling',role:'rogue'}]}),p=s.players[0],d=s.monsters.find(n=>n.appearance==='dragon');p.level=d.level;p.pos=d.pos;p.lance=true;p.fireMail=true;p.shield=3;p.shieldIntegrity=17;p.strength=p.maxStrength=16;p.rank=6;p.hp=p.maxHp=40;p.energy=12;d.hp=1;s.preview=true;s.guards=[];discover(s,p);
 const startingGold=p.gold;action(s,p,'attack',d.id);assert.equal(d.hp,0);const room=s.boards[p.level][p.pos];assert.ok(room.dragonHoard);assert.equal(p.gold,startingGold);assert.ok(room.stash.some(i=>i.kind==='relic'&&i.qty===18));assert.equal(portalPosition(s,p.level),d.pos);
 p.bags=[6,6,6,6];p.food=24;assert.equal(receive(p,{kind:'gem'}),false);s.ap=1;assert.ok(legalActions(s,p.id).some(a=>a.kind==='stairs'));assert.ok(room.stash.some(i=>i.kind==='gem'));
 const n=s.prisoners.find(n=>!n.jailCell);Object.assign(n,{status:'free',role:'courier',level:p.level,pos:p.pos,hp:4,loyalty:p.id,race:'Human',courierFor:p.id,courierCredit:3,cargo:[],carryLimit:8,inventory:{wallet:0,bags:[{capacity:6,contents:[]}]}});s.ap=1;
 const choice=viewFor(s,p.id).lootChoices.find(x=>x.kind==='gem');assert.ok(choice);const transfer=legalActions(s,p.id).find(a=>a.kind==='cargo-room-item'&&a.target===choice.key&&a.give===n.id);assert.ok(transfer);applyCore(s,p.id,transfer);assert.equal(n.cargo.length,1);assert.equal(n.cargo[0].kind,'gem');assert.equal(p.gems||0,0);assert.ok(room.stash.some(i=>i.kind==='gem'));
});

test('all five explicit race builds win full campaign using their permitted classes and quest kit',()=>{
 for(const [race,role,seed] of [['Human','warrior',11],['Dwarf','warrior',37],['Elf','mage',88],['Wizard','healer',103],['Halfling','rogue',37]]){
 let s=createGame({seed,roster:[{id:'Ken',name:'Ken',race,role,bot:true}]});let i=0;for(;i<1800&&s.phase==='playing';i++){s.clock=i*800;s=executeBot(s)}
 console.log(JSON.stringify({race,role,seed,turns:i,winner:s.winner,dragon:s.monsters.find(n=>n.appearance==='dragon').hp}));assert.equal(s.winner,'Ken');assert.equal(s.monsters.find(n=>n.appearance==='dragon').hp,0);
 }
});

test('dungeon goblins negotiate independently, accept or decline bribes, never ally or courier, and truce can expire',()=>{
 for(const accept of [true,false]){
 const s=createGame({seed:88,startInForest:false,roster:[{id:'Ken',name:'Ken',role:'warrior'}]}),p=s.players[0],n=s.monsters.find(m=>m.level===1&&m.species==='goblin');assert.ok(n);p.level=n.level;p.pos=n.pos;p.gold=5;discover(s,p);
 n.social=accept?1:0;n.courage=accept?0:1;n.aggression=accept?0:1;n.cunning=.95;n.hp=n.maxHp;n.energy=12;n.inventory={wallet:0,bags:[{capacity:6,contents:[]}]};p.monsterThreats=[n.id];
 assert.ok(legalActions(s,p.id).some(a=>a.kind==='talk-creature'&&a.target===n.id));action(s,p,'pacify-monster',n.id,'relic');assert.equal(n.disposition==='friendly',accept);assert.equal(p.gold,accept?4:5);assert.equal(n.inventory.wallet,accept?1:0);
 s.ap=1;assert.ok(!legalActions(s,p.id).some(a=>['request-loyalty','hire-courier'].includes(a.kind)&&a.target===n.id));
 if(accept){assert.ok(Number.isInteger(n.truceUntil));s.round=n.truceUntil;endTurn(s);assert.equal(n.disposition,'active');}
 }
});
test('goblins may reason and sell useful clues, but hostile individuals can refuse without charging',()=>{
 for(const accept of [true,false]){
 const s=createGame({seed:88,startInForest:false,roster:[{id:'Ken',name:'Ken',role:'warrior'}]}),p=s.players[0],n=s.monsters.find(m=>m.level===1&&m.species==='goblin');p.level=n.level;p.pos=n.pos;p.gold=5;discover(s,p);s.guards=[];n.social=accept?1:0;n.courage=accept?0:1;n.aggression=accept?0:1;n.cunning=.9;n.hp=n.maxHp;n.energy=12;
 action(s,p,'talk-creature',n.id);assert.equal(n.disposition==='friendly',accept);const before=p.gold;s.ap=1;const a=legalActions(s,p.id).find(x=>x.kind==='buy-information'&&x.target===n.id);assert.ok(a);applyCore(s,p.id,a);if(accept){assert.ok(p.gold<=before);assert.match(s.log.at(-1),/direction|Try|no useful/);}else assert.equal(p.gold,before);
 }
});
test('crocodile accepts or ignores actual offered food based on needs; snakes and crocs cannot negotiate, accept bribes or flasks',()=>{
 for(const hungry of [true,false]){
 const s=game(88,'warrior'),p=s.players[0],c=s.monsters.find(n=>n.species==='crocodile');p.pos=c.pos;p.food=1;p.gold=5;p.flasks=['water'];c.energy=hungry?2:12;c.aggression=hungry?.55:1;c.hp=c.maxHp;discover(s,p);p.monsterThreats=[c.id];
 assert.ok(!legalActions(s,p.id).some(a=>a.target===c.id&&['offer-flask','pacify-monster','talk-creature','hire-courier','buy-information'].includes(a.kind)));
 action(s,p,'feed-crocodile',c.id);assert.equal(p.food,0);assert.equal(c.disposition==='friendly',hungry);if(hungry){s.round=c.satedUntil;endTurn(s);assert.equal(c.disposition,'active');}
 const snake=s.monsters.find(n=>n.species==='snake');p.pos=snake.pos;p.food=1;p.monsterThreats=[snake.id];discover(s,p);s.ap=1;assert.ok(!legalActions(s,p.id).some(a=>a.target===snake.id&&['offer-flask','pacify-monster','talk-creature','hire-courier','buy-information','feed-crocodile'].includes(a.kind)));assert.throws(()=>applyCore(s,p.id,{kind:'feed-crocodile',target:snake.id}));assert.equal(p.food,1);assert.equal(s.ap,1);
 }
});

