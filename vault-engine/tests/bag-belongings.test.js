import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,viewFor,legalActions,discover} from '../rules.js';
import {inventoryStats,belongingsView} from '../inventory.js';
import {executeTurn} from '../ai.js';
import {matchingBagActions,itemKey,groupBagItems,matchingGroupedBagActions} from '../../portal/vault-shift/bag-actions.js';
const make=()=>createGame({seed:88,startInForest:false,roster:[{id:'A',name:'Ada',role:'warrior'},{id:'B',name:'Bea',role:'warrior'}]});
const allItems=b=>[...b.bags.flatMap(b=>b.items),...(b.hands?.items??[]),...(b.tackle?.items??[]),...b.overflow];
test('each physical bag has up to its actual slot capacity, and no duplicated or lost carried item',()=>{
 const s=make(),p=s.players[0];Object.assign(p,{starterBag:6,bags:[12,6],spareWeapons:[1,2],spareArmor:[1],food:3,gold:17,flasks:[{contents:'poison'},{known:true,contents:'fairy-water'}],mushrooms:[{contents:'poison'}],tackleBag:true,fishingCatch:2});
 const before=JSON.stringify(s),load=inventoryStats(p),v=viewFor(s,'A').players[0].belongings;
 assert.deepEqual(v.bags.map(x=>[x.id,x.capacity,x.slots]),[['starter',6,6],['bag-1',12,4],['bag-2',6,0]]);
 assert.equal(v.bags.flatMap(x=>x.items).length,load.slots);assert.equal(v.tackle.items.length,2);assert.equal(v.overflow.length,0);
 assert.equal(v.bags.flatMap(x=>x.items).find(x=>x.kind==='relic').qty,17);assert.equal(v.bags.flatMap(x=>x.items).find(x=>x.kind==='flask'&&x.index===0).contents,undefined);
 assert.doesNotMatch(JSON.stringify(v),/poison/);assert.equal(viewFor(s,'B').players[0].belongings,undefined);assert.equal(JSON.stringify(s),before);
 assert.equal(new Set(allItems(v).map(itemKey)).size,allItems(v).length);
});
test('no-bag training hands and old over-capacity saves remain inspectable without changing slots or capacity',()=>{
 const s=make(),p=s.players[0];Object.assign(p,{starterBag:0,bags:[],handCarry:2,food:4,gold:2});
 let v=belongingsView(p),stats=inventoryStats(p);assert.equal(v.bags.length,0);assert.equal(v.hands.items.length,2);assert.equal(v.overflow.length,3);assert.equal(stats.slots,5);assert.equal(stats.slotLimit,2);
 p.bags=[12,12,12];p.food=30;v=belongingsView(p);stats=inventoryStats(p);assert.deepEqual(v.bags.map(b=>b.usable),[12,12,0]);assert.equal(v.overflow.length,7);assert.equal(stats.slotLimit,24);
});
test('selected bag equipment maps to the exact legal index and one authoritative action, never another rank',()=>{
 const s=make(),p=s.players[0];p.level=1;p.pos=12;p.blade=true;p.bags=[12,6];p.maxStrength=20;p.strength=20;p.spareWeapons=[1,3];p.spareArmor=[1,2];p.spareShields=[{rank:1,condition:5},{rank:2,condition:10}];s.guards=[];s.monsters=s.monsters.filter(m=>m.level!==1||m.pos!==12);discover(s,p);
 const v=viewFor(s,'A').players[0].belongings,items=allItems(v),selected=items.find(x=>x.kind==='weapon'&&x.index===1),actions=matchingBagActions(selected,items,legalActions(s,'A'));
 assert.deepEqual(actions,[{kind:'equip-spare-weapon',to:1}]);assert.deepEqual(matchingBagActions(selected,items,legalActions(s,'B')),[]);
 const next=executeTurn(s,'A',actions[0]);assert.equal(next.players[0].weapon,3);assert.deepEqual(next.players[0].spareWeapons,[1]);assert.equal(next.committedActions,1);assert.equal(next.turn,1);assert.equal(s.players[0].weapon,0);
});
test('known potion, unidentified flask and fairy water cannot be mistaken for each other; aggregate use selects only engine target',()=>{
 const s=make(),p=s.players[0];Object.assign(p,{flasks:[{known:true,contents:'fairy-water'},'poison',{known:true,contents:'healing-potion'},{known:true,contents:'healing-potion'}],mushrooms:[{contents:'poison'},{known:true,contents:'revival'}]});
 const items=allItems(belongingsView(p));const actions=[{kind:'drink'},{kind:'combat-recover',give:'potion'},{kind:'combat-recover',give:'mushroom'},{kind:'eat-mushroom'}];
 const get=(kind,index)=>matchingBagActions(items.find(x=>x.kind===kind&&x.index===index),items,actions);
 assert.deepEqual(get('flask',0),[]);assert.deepEqual(get('flask',1),[{kind:'drink'}]);assert.deepEqual(get('flask',2),[{kind:'combat-recover',give:'potion'}]);assert.deepEqual(get('flask',3),[]);
 assert.deepEqual(get('mushroom',0),[{kind:'eat-mushroom'}]);assert.deepEqual(get('mushroom',1),[{kind:'combat-recover',give:'mushroom'}]);
});

test('identical food stacks within each bag, while separate bag and item variants retain their actual legal identities',()=>{
 const s=make(),p=s.players[0];Object.assign(p,{starterBag:0,bags:[6,12,6],food:7,foodQuality:[],gold:3,flasks:[{known:true,contents:'healing-potion'}]});
 const v=belongingsView(p),bags=v.bags.map(b=>groupBagItems(b.items));
 assert.equal(bags[0].length,1);assert.equal(bags[0][0].quantity,6);
 assert.equal(bags[1].length,3);assert.equal(bags[1].find(g=>g.item.kind==='food').quantity,1);
 assert.equal(bags[1].find(g=>g.item.kind==='relic').quantity,3);assert.equal(bags[2].length,0);
 const items=allItems(v),actions=[{kind:'eat'}];
 assert.deepEqual(matchingGroupedBagActions(bags[0][0],items,actions),actions);
 assert.deepEqual(matchingGroupedBagActions(bags[1][0],items,actions),[]);
 const variants=groupBagItems([{kind:'weapon',rank:1,condition:10,index:0},{kind:'weapon',rank:1,condition:20,index:1},{kind:'weapon',rank:1,condition:20,index:2}]);
 assert.deepEqual(variants.map(g=>g.quantity),[1,2]);
 assert.deepEqual(matchingGroupedBagActions(variants[1],variants.flatMap(g=>g.units),[{kind:'equip-spare-weapon',to:0},{kind:'equip-spare-weapon',to:1},{kind:'equip-spare-weapon',to:2}]),[{kind:'equip-spare-weapon',to:1}]);
});
