import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,discover,monsterActions,applyMonster,viewFor} from '../rules.js';
test('actual dragon breath emits a same-revision source and target cue without remote disclosure',()=>{
 const s=createGame({seed:14,roster:[{id:'A',name:'Ada',role:'warrior'},{id:'B',name:'Ben',role:'warrior'}]});
 const dragon=s.monsters.find(m=>m.appearance==='dragon'),p=s.players[0],q=s.players[1];
 p.level=dragon.level;p.pos=dragon.pos;p.hp=p.maxHp;p.energy=12;discover(s,p);
 q.level=0;q.pos=0;dragon.awake=true;dragon.fireBreath=100;s.revision=42;
 const attack=monsterActions(s,dragon).find(a=>a.kind==='attack'&&a.target===p.id);assert.ok(attack);
 applyMonster(s,dragon.id,attack);
 const event=s.visualCues.find(e=>e.cue==='dragon-fire');assert.ok(event);
 assert.equal(event.revision,42);assert.match(event.id,/^42:\d+$/);assert.equal(event.actor,dragon.id);assert.equal(event.target,p.id);
 assert.equal(viewFor(s,q.id).visualCues.length,0);
});
