import test from 'node:test';import assert from 'node:assert/strict';import {createGame,legalActions,applyCore,viewFor,discover,rollRequirement,annotatedLegalActions} from '../rules.js';
test('dice appear for actual uncertain attack, but not after a later deterministic action',()=>{
 const s=createGame({seed:91,startInForest:false,roster:[{id:'A',name:'Ada',role:'warrior'},{id:'B',name:'Bea',role:'warrior'}]});const p=s.players[0],enemy=s.monsters.find(x=>x.level===1&&x.type==='goblin');p.level=1;p.pos=enemy.pos;p.blade=true;p.weapon=1;p.strength=p.maxStrength=20;s.guards=[];discover(s,p);s.ap=1;s.turn=0;
 const attack=legalActions(s,p.id).find(x=>x.kind==='attack'&&x.target===enemy.id);assert.ok(attack);applyCore(s,p.id,attack);assert.equal(s.ap,0);assert.ok(Number.isInteger(p.lastRoll.roll));assert.equal(viewFor(s,'B').turnWatch.last.dice.d20,p.lastRoll.roll);
 enemy.hp=0;enemy.defeated=true;enemy.disposition='killed';p.monsterThreats=[];s.ap=1;const rotate=legalActions(s,p.id).find(x=>x.kind==='rotate');assert.ok(rotate);applyCore(s,p.id,rotate);assert.equal(s.ap,0);assert.equal(p.lastRoll,undefined);assert.equal(viewFor(s,'B').turnWatch.last.dice,null);
});

test('action choices mark actual stochastic requirements but never ordinary moves, trade or puzzle rotations',()=>{
 const s=createGame({seed:91,roster:[{id:'A',name:'Ada',role:'warrior'}]}),p=s.players[0];
 for(const kind of ['attack','guard-attack','cast-relic','subdue-enemy'])assert.match(rollRequirement(s,p.id,{kind}),/^d20/);
 assert.equal(rollRequirement(s,p.id,{kind:'activity-chance-roll'}),'d6');assert.equal(rollRequirement(s,p.id,{kind:'activity-chance-coin'}),'coin toss');
 for(const kind of ['rotate','move','side-totem-turn','player-trade-offer','entourage-consult','magic-gift'])assert.equal(rollRequirement(s,p.id,{kind}),null);
 const option=annotatedLegalActions(s,p.id).find(x=>x.kind==='rotate');if(option)assert.ok(!option.rollRequirement);
});
