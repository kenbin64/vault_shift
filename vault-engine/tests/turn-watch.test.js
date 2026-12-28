import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,viewFor,legalActions,applyCore,endTurn,allianceAction,FOREST_LEVEL,discover} from '../rules.js';
import {watchAction} from '../turn-watch.js';
const game=()=>createGame({seed:110,roster:[{id:'A',name:'Ada',role:'mage'},{id:'B',name:'Bea',role:'warrior'}]});
test('remote non-allies see the active figure only; allies see common scene details',()=>{
 const s=game(),[a,b]=s.players;b.pos=2;b.explored[FOREST_LEVEL]=[12,2];a.explored[FOREST_LEVEL]=[12];s.turn=1;
 const v=viewFor(s,'A');assert.equal(v.turnWatch.current.hero.name,'Bea');assert.equal(v.boards[FOREST_LEVEL][2].discovered,true);assert.equal(v.boards[FOREST_LEVEL][2].activeFocus,true);assert.equal(v.players[1].pos,2);assert.equal(v.players[1].level,FOREST_LEVEL);assert.ok(!('pos' in v.turnWatch.current));assert.ok(!('level' in v.turnWatch.current));assert.ok(!('gold' in v.turnWatch.current.hero));assert.ok(!('explored' in v.turnWatch.current.hero));assert.ok(!('rotation' in v.turnWatch.current));
 assert.deepEqual(v.turnWatch.current.hero,viewFor(s,'B').turnWatch.current.hero);assert.equal(v.turnWatch.current.zone,'private');assert.deepEqual(v.turnWatch.current.otherActors,[]);assert.deepEqual(v.turnWatch.current.commonLoot,[]);assert.equal(v.turnWatch.current.visual,undefined);
 b.pos=a.pos;allianceAction(s,'A',{kind:'offer',target:'B'});allianceAction(s,'B',{kind:'accept',target:'A'});assert.equal(viewFor(s,'A').boards[FOREST_LEVEL][2].discovered,true);b.pos=2;assert.equal(viewFor(s,'A').boards[FOREST_LEVEL][2].discovered,true);assert.notEqual(viewFor(s,'A').turnWatch.current.zone,'private');b.pos=a.pos;allianceAction(s,'A',{kind:'leave',target:'B'});s.turn=0;assert.equal(viewFor(s,'A').players[1].pos,null);assert.equal(viewFor(s,'A').boards[FOREST_LEVEL][2].discovered,false);
});
test('only the active non-ally hex is temporarily shown, then replaced on the next turn',()=>{
 const s=createGame({seed:110,roster:[{id:'A',name:'Ada',role:'mage'},{id:'B',name:'Bea',role:'warrior'},{id:'C',name:'Cy',role:'rogue'}]}),[a,b,c]=s.players;
 a.level=b.level=c.level=FOREST_LEVEL;a.pos=12;b.pos=2;c.pos=6;
 a.explored[FOREST_LEVEL]=[12];b.explored[FOREST_LEVEL]=[2];c.explored[FOREST_LEVEL]=[6];s.turn=0;
 const first=viewFor(s,'C');assert.equal(first.players[0].pos,12);assert.equal(first.players[1].pos,null);assert.equal(first.boards[FOREST_LEVEL][12].activeFocus,true);assert.equal(first.boards[FOREST_LEVEL][2].discovered,false);
 endTurn(s);
 const second=viewFor(s,'C');assert.equal(second.players[0].pos,null);assert.equal(second.players[1].pos,2);assert.equal(second.boards[FOREST_LEVEL][12].discovered,false);assert.equal(second.boards[FOREST_LEVEL][2].activeFocus,true);
});
test('turn focus moves to the next active player for all viewers at the same time',()=>{
 const s=game();
 const initialA=viewFor(s,'A').turnWatch,initialB=viewFor(s,'B').turnWatch;
 assert.equal(initialA.current.hero.name,'Ada');assert.deepEqual(initialA,initialB);
 endTurn(s);
 const nextA=viewFor(s,'A').turnWatch,nextB=viewFor(s,'B').turnWatch;
 assert.equal(nextA.current.hero.name,'Bea');assert.deepEqual(nextA,nextB);
 assert.notDeepEqual(nextA.current,initialA.current);
});
test('every player sees the active action label without its target, options or coordinates',()=>{
 const s=game(),p=s.players[0];s.ap=1;const a=legalActions(s,p.id).find(x=>x.kind==='rotate')||legalActions(s,p.id).find(x=>x.kind==='move')||legalActions(s,p.id)[0];assert.ok(a);applyCore(s,p.id,a);
 const seenByA=viewFor(s,'A').turnWatch,seenByB=viewFor(s,'B').turnWatch,watch=seenByB.last;
 assert.equal(watch.scene.hero.name,'Ada');assert.equal(watch.action,watchAction(a.kind));assert.equal(watch.serial,1);assert.deepEqual(seenByA,seenByB);
 assert.ok(!('target' in watch));assert.ok(!('to' in watch));assert.ok(!('pos' in watch.scene));
 for(const key of ['gold','food','flasks','mushrooms','bags','keys','gems','sigils','inventory','explored'])assert.ok(!(key in watch.scene.hero),key+' must stay private');
});

test('players can advance independently while spectators see the active action, not carried inventory',()=>{
 const s=game(),[a,b]=s.players,level=1;
 a.level=level;a.pos=0;a.gold=13;a.food=4;a.mushrooms=[{kind:'mushroom',contents:'common',known:true}];a.bags=[6];
 b.level=2;b.pos=10;b.gold=7;b.food=2;
 s.guards=s.guards.filter(n=>n.level!==level);s.monsters=s.monsters.filter(n=>n.level!==level);
 s.turn=0;s.ap=1;
 const action=legalActions(s,a.id).find(x=>x.kind==='move');assert.ok(action);
 const before={level:b.level,pos:b.pos,gold:b.gold,food:b.food};
 applyCore(s,a.id,action);
 assert.equal(a.level,level);assert.equal(a.pos,action.to);assert.deepEqual({level:b.level,pos:b.pos,gold:b.gold,food:b.food},before);
 const event=viewFor(s,b.id).turnWatch.last;
 assert.equal(event.action,watchAction(action.kind));assert.equal(event.scene.hero.name,a.name);
 for(const key of ['gold','food','flasks','mushrooms','bags','keys','gems','sigils','inventory','explored'])assert.ok(!(key in event.scene.hero),key+' must stay private');
});

test('spectators see common inventory in active hex, never privately earned rewards or hidden contents',()=>{
 const s=game(),[a,b]=s.players,t=s.boards[a.level][a.pos];s.turn=0;Object.assign(t,{gold:0,weapon:0,spell:0,armor:0,key:false,food:false,flask:null,bags:[],stash:[{kind:'food'},{kind:'flask',contents:'poison'},{kind:'gem',rewardOwners:[a.id]},{kind:'sigil',symbol:'Sun',rewardOwners:[a.id]}]});
 const frame=viewFor(s,b.id).turnWatch.current;assert.deepEqual(frame.commonLoot,[{kind:'food',qty:1},{kind:'flask',qty:1}]);assert.equal(frame.visual.chest,false);assert.ok(!JSON.stringify(frame).includes('poison'));assert.ok(!JSON.stringify(frame).includes('rewardOwners'));
 t.stash=t.stash.filter(i=>i.rewardOwners);const after=viewFor(s,b.id).turnWatch.current;assert.deepEqual(after.commonLoot,[]);assert.equal(after.visual.chest,false);
});


test('traveling couriers are absent from shared scenes while the owner retains private cargo and credit',()=>{
 const s=game(),[a,b]=s.players,n=s.prisoners[0];n.level=a.level;n.pos=a.pos;n.status='free';n.jailCell=false;n.name='Hidden porter';n.role='courier';n.loyalty=a.id;n.courierFor=a.id;n.courierCredit=3;n.cargoOwner=a.id;n.cargo=[{kind:'gem'}];n.hp=8;s.turn=0;
 const own=viewFor(s,a.id),other=viewFor(s,b.id);
 assert.equal(own.prisoners.find(x=>x.id===n.id).travelingCourier,true);
 assert.equal(other.prisoners.find(x=>x.id===n.id).travelingCourier,true);
 assert.equal(own.ownedCargo.find(x=>x.id===n.id).travelCredit,3);
 assert.equal(own.ownedCargo.find(x=>x.id===n.id).cargoItems[0].kind,'gem');
 assert.ok(!other.ownedCargo.some(x=>x.id===n.id));
 assert.ok(!own.turnWatch.current.otherActors.some(x=>x.name===n.name));
 assert.ok(!other.turnWatch.current.otherActors.some(x=>x.name===n.name));
 n.courierFor=null;assert.ok(viewFor(s,a.id).turnWatch.current.otherActors.some(x=>x.name===n.name));
});
test('remote non-allies cannot read active-room contents through an already explored map or cached snapshot',()=>{
 const s=game(),[a,b]=s.players;
 a.pos=12;b.pos=2;b.explored[FOREST_LEVEL]=[12,2];s.turn=0;
 const room=s.boards[FOREST_LEVEL][12];
 room.gold=9;room.stash=[{kind:'food'},{kind:'gem',rewardOwners:[a.id]}];room.waterFeature='fountain';room.habitatTheme='secret-habitat';
 const npc=s.merchants[0];npc.level=FOREST_LEVEL;npc.pos=12;npc.name='Private merchant';
 const act=legalActions(s,a.id).find(x=>x.kind==='end');applyCore(s,a.id,act);
 const v=viewFor(s,b.id),tile=v.boards[FOREST_LEVEL][12];
 assert.equal(tile.activeFocus,true);assert.equal(tile.gold,0);assert.deepEqual(tile.stash,[]);assert.equal(tile.waterFeature,undefined);assert.equal(tile.habitatTheme,undefined);assert.equal(tile.mask,0);
 assert.ok(!v.merchants.some(m=>m.id===npc.id));
 for(const frame of [v.turnWatch.current,v.turnWatch.last.scene]){
  assert.equal(frame.hero.name,a.name);assert.equal(frame.zone,'private');assert.deepEqual(frame.commonLoot,[]);assert.deepEqual(frame.otherActors,[]);assert.equal(frame.visual,undefined);assert.equal(frame.activity,null);
 }
 assert.equal(v.turnWatch.last.action,watchAction(act.kind));
 assert.ok(!('audience' in v.turnWatch.last)&&!('actorId' in v.turnWatch.last));
 assert.ok(!JSON.stringify(v.turnWatch).includes(npc.name));
 assert.ok(!JSON.stringify(v.turnWatch).includes('rewardOwners'));
 // A later reunion does not replay a scene which was private when recorded.
 b.pos=a.pos;
 assert.notEqual(viewFor(s,b.id).turnWatch.current.zone,'private');
 assert.equal(viewFor(s,b.id).turnWatch.last.scene.zone,'private');
});
test('allied spectator sees common scene while separated, but no remote historical map or stale access after leaving',()=>{
 const s=game(),[a,b]=s.players;
 allianceAction(s,a.id,{kind:'offer',target:b.id});allianceAction(s,b.id,{kind:'accept',target:a.id});
 const room=s.boards[FOREST_LEVEL][12];room.gold=3;room.stash=[{kind:'food'},{kind:'gem',rewardOwners:[a.id]}];
 a.explored[FOREST_LEVEL]=[12,1];b.explored[FOREST_LEVEL]=[12,2];b.pos=2;s.turn=0;
 const act=legalActions(s,a.id).find(x=>x.kind==='end');applyCore(s,a.id,act);
 const v=viewFor(s,b.id);
 assert.ok(v.turnWatch.current.commonLoot.some(i=>i.kind==='relic'));
 assert.ok(v.turnWatch.last.scene.commonLoot.some(i=>i.kind==='food'));
 assert.ok(!v.turnWatch.current.commonLoot.some(i=>i.kind==='gem'));
 assert.equal(v.boards[FOREST_LEVEL][1].discovered,false);
 b.pos=a.pos;allianceAction(s,b.id,{kind:'leave',target:a.id});b.pos=2;
 assert.equal(viewFor(s,b.id).turnWatch.last.scene.zone,'private');
 // A legacy persisted snapshot has no audience or actor id and must also fail closed.
 delete s.lastTurnWatch.audience;delete s.lastTurnWatch.actorId;
 assert.equal(viewFor(s,b.id).turnWatch.last.scene.zone,'private');
});
