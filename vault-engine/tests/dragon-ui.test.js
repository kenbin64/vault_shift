import test from 'node:test';
import assert from 'node:assert/strict';
import {attackCaption,dragonProgress,dragonSummary} from '../../portal/vault-shift/dragon-ui.js';
import {canStrike,createGame} from '../rules.js';
test('all classes use the actual Lance attack against the Red Dragon',()=>{
 const dragon={appearance:'dragon',name:'Red Dragon'};
 for(const role of ['warrior','rogue','mage','healer'])assert.equal(attackCaption(dragon,role),['mage','healer'].includes(role)?'Channel Dragon Lance ritual':'Strike Red Dragon with Lance');
 assert.equal(attackCaption({name:'Goblin'},'mage'),'Cast spell on Goblin');
});
test('dragon readiness matches authoritative rules for each equipment combination',()=>{
 const dragon=createGame({startInForest:false,seed:88,roster:[{id:'K',name:'Ken',role:'mage'}]}).monsters.find(n=>n.appearance==='dragon');
 for(const lance of [false,true])for(const fireMail of [false,true])for(const shield of [0,2])for(const shieldIntegrity of [undefined,0,1]){
  const p={lance,fireMail,shield,shieldIntegrity};
  assert.equal(dragonProgress(p,{hp:32,maxHp:32,hits:0}).ready,canStrike(p,dragon));
 }
});
test('checklist identifies each missing item and reports HP-based completion independent of hit count',()=>{
 assert.match(dragonSummary({lance:false,fireMail:false,shield:0},{hp:22,maxHp:32,hits:1}),/22\/32 HP.*Need Dragon Lance, fire-resistant armor, usable shield/);
 assert.match(dragonSummary({lance:true,fireMail:true,shield:2,shieldIntegrity:4},{hp:8,maxHp:32,hits:2}),/8\/32 HP.*Ready.*Shield: 4/);
 assert.match(dragonSummary({},{hp:0,maxHp:32,hits:5}),/defeated: 0\/32 HP.*castle/);
});
