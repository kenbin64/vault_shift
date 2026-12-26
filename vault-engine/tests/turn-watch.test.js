import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,viewFor,legalActions,applyCore,allianceAction,FOREST_LEVEL,discover} from '../rules.js';
const game=()=>createGame({seed:110,roster:[{id:'A',name:'Ada',role:'mage'},{id:'B',name:'Bea',role:'warrior'}]});
test('every viewer sees active isolated 3D scene data but cannot infer board position or inventory',()=>{
 const s=game(),[a,b]=s.players;b.pos=2;b.explored[FOREST_LEVEL]=[12,2];a.explored[FOREST_LEVEL]=[12];s.turn=1;
 const v=viewFor(s,'A');assert.equal(v.turnWatch.current.hero.name,'Bea');assert.equal(v.boards[FOREST_LEVEL][2].discovered,false);assert.equal(v.players[1].pos,null);assert.ok(!('pos' in v.turnWatch.current));assert.ok(!('level' in v.turnWatch.current));assert.ok(!('gold' in v.turnWatch.current.hero));assert.ok(!('explored' in v.turnWatch.current.hero));assert.ok(!('rotation' in v.turnWatch.current));
 assert.deepEqual(v.turnWatch,viewFor(s,'B').turnWatch);
 b.pos=a.pos;allianceAction(s,'A',{kind:'offer',target:'B'});allianceAction(s,'B',{kind:'accept',target:'A'});assert.equal(viewFor(s,'A').boards[FOREST_LEVEL][2].discovered,true);b.pos=2;assert.equal(viewFor(s,'A').boards[FOREST_LEVEL][2].discovered,false);b.pos=a.pos;allianceAction(s,'A',{kind:'leave',target:'B'});assert.equal(viewFor(s,'A').boards[FOREST_LEVEL][2].discovered,false);
});
test('actual legal turn creates isolated spectator event without recording secret targets, options or coordinates',()=>{
 const s=game(),p=s.players[0];s.ap=1;const a=legalActions(s,p.id).find(x=>x.kind==='rotate')||legalActions(s,p.id).find(x=>x.kind==='move')||legalActions(s,p.id)[0];assert.ok(a);applyCore(s,p.id,a);const watch=viewFor(s,'B').turnWatch;assert.equal(watch.last.scene.hero.name,'Ada');assert.equal(watch.serial,1);assert.ok(!('target' in watch.last));assert.ok(!('to' in watch.last));assert.ok(!('pos' in watch.last.scene));
});

test('spectators see common inventory in active hex, never privately earned rewards or hidden contents',()=>{
 const s=game(),[a,b]=s.players,t=s.boards[a.level][a.pos];s.turn=0;Object.assign(t,{gold:0,weapon:0,spell:0,armor:0,key:false,food:false,flask:null,bags:[],stash:[{kind:'food'},{kind:'flask',contents:'poison'},{kind:'gem',rewardOwners:[a.id]},{kind:'sigil',symbol:'Sun',rewardOwners:[a.id]}]});
 const frame=viewFor(s,b.id).turnWatch.current;assert.deepEqual(frame.commonLoot,[{kind:'food',qty:1},{kind:'flask',qty:1}]);assert.equal(frame.visual.chest,false);assert.ok(!JSON.stringify(frame).includes('poison'));assert.ok(!JSON.stringify(frame).includes('rewardOwners'));
 t.stash=t.stash.filter(i=>i.rewardOwners);const after=viewFor(s,b.id).turnWatch.current;assert.deepEqual(after.commonLoot,[]);assert.equal(after.visual.chest,false);
});

