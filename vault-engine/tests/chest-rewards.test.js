import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,applyCore,legalActions,viewFor,discover,tile} from '../rules.js';
import {chestEquipment,sealChestProfile,projectChestGear} from '../chest-rewards.js';
function game(){
 const s=createGame({seed:109,startInForest:false,roster:[{id:'W',name:'Wizard',race:'Wizard',role:'mage'},{id:'D',name:'Dwarf',race:'Dwarf',role:'warrior'},{id:'H',name:'Halfling',race:'Halfling',role:'rogue'}]});
 s.guards=[];s.hexOpen=true;s.alliances=[['W','D','H']];
 const room=s.boards[1].find(t=>t.id!==12&&!t.grandChamber&&!t.sideChallenge&&!s.monsters.some(m=>m.level===1&&m.pos===t.id)); for(const p of s.players){p.level=1;p.pos=room.id;discover(s,p);p.maxStrength=20;p.strength=20;p.weapon=0;p.weaponIntegrity=0;p.spell=0;p.armor=0;p.gold=0;}
 const t=tile(s,s.players[0]);Object.assign(t,{gold:1,weapon:1,spell:1,armor:2,food:true,flask:'water',key:true,stash:[],bags:[]});return {s,t};
}
function action(s,index,kind,target){s.turn=index;s.ap=1;const p=s.players[index];const a=legalActions(s,p.id).find(x=>x.kind===kind&&(target===undefined||x.target===target));assert.ok(a,kind+' '+target+' must be legal for '+p.id);applyCore(s,p.id,a);}
test('ordinary chest first opening fixes equipment identity and creates no duplicate alliance chests',()=>{
 const {s,t}=game();assert.equal(projectChestGear(t,s.players[0]).spell,1);assert.equal(projectChestGear(t,s.players[1]).weapon,1);action(s,0,'grab-item','field-weapon');assert.equal(s.players[0].spell,1);assert.equal(t.weapon,0);assert.equal(t.spell,1);assert.equal(projectChestGear(t,s.players[1]).spell,1);
 action(s,1,'grab-item','field-spell');assert.equal(s.players[1].weapon,0);assert.deepEqual(s.players[1].spareSpells,[1]);assert.equal(t.spell,0);assert.equal(t.alliedChests,undefined);
 action(s,2,'grab-item','field-key');assert.equal(s.players[2].keys,1);s.turn=1;s.ap=1;assert.ok(!legalActions(s,'D').some(x=>x.target==='field-key'));assert.equal(t.key,false);
});
test('halfling first opener gets light armor and weapons; universal supplies stay identical',()=>{
 const {s,t}=game();action(s,2,'grab-item','field-armor');assert.equal(s.players[2].armor,0);assert.deepEqual(s.players[2].spareArmor,[1]);action(s,2,'equip-spare-armor');assert.equal(s.players[2].armor,1);action(s,2,'grab-item','field-spell');assert.equal(s.players[2].weapon,0);assert.deepEqual(s.players[2].spareWeapons,[1]);action(s,2,'equip-spare-weapon');assert.equal(s.players[2].weapon,1);assert.equal(s.players[2].spell,0);assert.equal(t.food,true);assert.equal(t.flask,'water');
 for(const item of [{kind:'food',quality:'fine'},{kind:'flask',contents:'poison'},{kind:'key'}])assert.deepEqual(chestEquipment(t,s.players[0],item),item);
});
test('bulk collect consumes a single shared chest and does not spawn duplicates for allies',()=>{
 const {s,t}=game();action(s,1,'collect');assert.equal(s.players[1].weapon,0);assert.deepEqual(s.players[1].spareWeapons,[1,1]);action(s,1,'equip-spare-weapon');assert.equal(s.players[1].weapon,1);assert.equal(t.weapon,0);assert.equal(t.spell,0);assert.equal(t.gold,0);assert.equal(t.alliedChests,undefined);assert.equal(s.players[0].gold,0);assert.equal(s.players[2].gold,0);
});
test('optional puzzle treasure and private token are reserved for contributors, not allied bystanders',()=>{
 const {s}=game();const q=s.sideChallenges.find(x=>x.kind==='memory');for(const p of s.players){p.level=q.level;p.pos=q.pos;discover(s,p);}q.solved=true;q.solver='W';q.contributors=['W','D'];s.turn=2;s.ap=1;assert.ok(!legalActions(s,'H').some(x=>x.kind==='side-claim'));action(s,1,'side-claim');assert.equal(s.players[1].turnTokens,1);assert.equal(s.players[2].turnTokens,0);assert.equal(s.players[1].shield,0);assert.equal(s.players[1].spareShields[0].rank,q.reward.rank);action(s,1,'equip-spare-shield');assert.equal(s.players[1].shield,q.reward.rank);assert.ok(!tile(s,s.players[1]).stash.some(i=>i.kind==='turn-token'));
});




test('earned supplies cannot be grabbed, bulk collected or consumed by nonparticipants',()=>{
 const {s,t}=game();Object.assign(t,{weapon:0,spell:0,gold:0,armor:0,food:false,flask:null,key:false,stash:[{kind:'food',rewardOwners:['W','D']},{kind:'flask',contents:'water',rewardOwners:['W']}]});
 s.turn=2;s.ap=1;assert.ok(!legalActions(s,'H').some(x=>['grab-item','collect','eat-here','drink-here','use-room-item','cargo-room-item','give-room-item'].includes(x.kind)));
 action(s,1,'eat-here');assert.equal(t.stash.length,1);s.turn=1;s.ap=1;assert.ok(!legalActions(s,'D').some(x=>x.kind==='drink-here'));action(s,0,'grab-item','stash-0');assert.equal(t.stash.length,0);assert.equal(s.players[0].flasks.length,1);
});
