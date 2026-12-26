import test from 'node:test';import assert from 'node:assert/strict';import {mitigateDamage,attackRoll,defenseRating} from '../combat.js';
test('a strong unarmored person takes the same blow as a weak unarmored person',()=>{
 const weak={strength:8,energy:12,armor:0,shield:0},strong={strength:20,energy:12,armor:0,shield:0};
 assert.equal(mitigateDamage(weak,7,{apply:false}).lost,7);assert.equal(mitigateDamage(strong,7,{apply:false}).lost,7);
 assert.equal(mitigateDamage(strong,7,{apply:false}).strength,0);
 const target={strength:10,armor:0,energy:12},attacker={role:'warrior',weapon:1,strength:20,energy:12,rank:1};
 assert.ok(attackRoll({preview:true},attacker,target).damage>attackRoll({preview:true},{...attacker,strength:10},target).damage);
});
test('armor or a usable shield can deflect the entire blow; only penetration hurts',()=>{
 assert.deepEqual(mitigateDamage({strength:20,armor:3,energy:12},3,{apply:false}).lost,0);
 const p={strength:10,armor:1,shield:2,shieldIntegrity:13,energy:12};
 const first=mitigateDamage(p,4);assert.equal(first.lost,0);assert.equal(first.deflected,true);assert.equal(p.shieldIntegrity,10);
 const second=mitigateDamage(p,7);assert.equal(second.lost,3);assert.equal(second.deflected,false);
});
test('stamina affects both attack, active shield use and defense but never replaces armor',()=>{
 const full={strength:16,armor:1,shield:2,shieldIntegrity:13,energy:12},tired={...full,energy:0};
 assert.ok(defenseRating(tired)<defenseRating(full));assert.ok(mitigateDamage(tired,4,{apply:false}).lost>mitigateDamage(full,4,{apply:false}).lost);
 assert.equal(mitigateDamage({strength:20,armor:0,shield:0,energy:12},4,{apply:false}).lost,4);
});
