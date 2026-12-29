import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,legalActions,applyCore,viewFor,merchantActions,monsterActions,neighbors,FOREST_LEVEL} from '../rules.js';
import {inventoryStats,receive} from '../inventory.js';
import {executeBot} from '../ai.js';
import {DIRECTIONS,edge} from '../public/hex.js';
import {restoreSafeOpening} from '../guided-opening.js';
const make=(seed=31,role='warrior',count=1)=>createGame({seed,guidedOpening:true,roster:Array.from({length:count},(_,i)=>({id:'P'+i,name:'Player '+i,role}))});
const act=(s,kind,fields={})=>{const p=s.players[s.turn];const a=legalActions(s,p.id).find(x=>x.kind===kind&&Object.entries(fields).every(([k,v])=>x[k]===v));assert.ok(a,kind+' not legal at '+p.pos);applyCore(s,p.id,a);s.ap=1;s.shifted=false;return a;};
test('guided new forests reserve a two-hex safe opening and no starter inventory across 36 seeds',()=>{
 for(let seed=1;seed<=36;seed++){const s=make(seed,'warrior',4),p=s.players[0],o=s.opening,[start,merchant,forage]=[o.start,o.merchant,o.forage].map(i=>s.boards[FOREST_LEVEL][i]);assert.equal(p.pos,12);assert.equal(start.mask,2);assert.equal(start.rotation,5);assert.equal(merchant.mask,47);assert.equal(merchant.rotation,0);assert.equal(start.stash.length,0);assert.equal(start.food,false);assert.equal(start.gold,0);assert.equal(start.bags.length,0);assert.equal(start.flask,null);assert.equal(merchant.stash.length,0);assert.equal(s.merchants.find(m=>m.id===o.merchantId).pos,13);assert.ok(s.monsters.every(m=>m.level!==FOREST_LEVEL||!s.opening.safe.includes(m.pos)));for(const q of s.players){assert.equal(q.pos,12);assert.equal(q.gold,0);assert.equal(q.weapon,0);assert.equal(q.armor,0);assert.deepEqual(q.bags,[]);assert.equal(inventoryStats(q).slotLimit,2);}
 assert.ok(s.forest.riverRoute.every(i=>!s.opening.safe.includes(i)));assert.ok(!s.forest.trials.some(t=>s.opening.safe.includes(t.pos)));assert.ok(!s.opening.safe.includes(s.forest.sigilVault?.pos));assert.ok(!s.activities.some(t=>t.level===6&&s.opening.safe.includes(t.pos)));assert.ok(!s.fishing.sites.some(t=>s.opening.safe.includes(t.pos)));assert.ok(forage.stash.length>=2);
 // The safe path and wilds are deliberately separate; the portal joins them.
 const board=s.boards[6],seen=new Set([12]);for(const at of seen)for(const d of DIRECTIONS){const to=edge(at,d);if(to!==null&&(board[at].mask&d.bit)&&(board[to].mask&d.back))seen.add(to);}assert.equal(seen.size,6);
 }
});
test('ordinary opening loot is exposed on entry, starter bag only once, and hidden caches stay secret',()=>{
 const s=make(),p=s.players[0];
 assert.equal(viewFor(s,p.id).boards[6][7].gold,0);
 act(s,'skip-intro');act(s,'move',{to:13});act(s,'move',{to:14});
 let t=viewFor(s,p.id).boards[6][14];
 assert.equal(t.starterBagAvailable,true);assert.equal(t.food,true);
 assert.ok(t.stash.some(item=>item.kind==='mushroom'));
 act(s,'forage-bag');
 assert.equal(viewFor(s,p.id).boards[6][14].starterBagAvailable,false);
 act(s,'move',{to:13});act(s,'move',{to:7});
 t=viewFor(s,p.id).boards[6][7];
 assert.equal(t.gold,2);assert.ok(viewFor(s,p.id).lootChoices.some(x=>x.key==='field-gold'&&x.quantity===2));
 s.boards[6][7].hiddenGold=4;
 assert.equal(viewFor(s,p.id).boards[6][7].hiddenGold,undefined);
});
test('ordinary intro requires rotation and merchant conversation before the next hex opens',()=>{const s=make(),p=s.players[0];assert.ok(!legalActions(s,p.id).some(a=>a.kind==='move'));act(s,'rotate',{to:12});act(s,'move',{to:13});assert.ok(!legalActions(s,p.id).some(a=>a.kind==='move'&&a.to===14));assert.throws(()=>applyCore(s,p.id,{kind:'move',to:14}));assert.ok(merchantActions(s,s.merchants.find(m=>m.introMerchant)).every(a=>a.kind==='wait'));act(s,'talk-merchant',{target:'forest-merchant'});assert.ok(p.openingDone);assert.match(s.log.at(-1),/Merchants' Guild/);act(s,'move',{to:14});assert.ok(!p.bags.length);act(s,'forage-bag');assert.deepEqual(p.bags,[6]);assert.ok(!legalActions(s,p.id).some(a=>a.kind==='forage-bag'));});
test('skip starts in the same clearing, opens one route, never awards objects and does not unlock another player',()=>{const s=make(9,'warrior',2),[p,q]=s.players;act(s,'skip-intro');assert.equal(p.pos,12);assert.equal(q.openingDone,false);assert.equal(s.boards[6][12].rotation,0);assert.equal(p.gold,0);assert.deepEqual(p.bags,[]);assert.deepEqual(legalActions(s,p.id).filter(a=>a.kind==='move').map(a=>a.to),[13]);act(s,'move',{to:13});act(s,'move',{to:14});assert.equal(q.pos,12);assert.equal(q.openingDone,false);});
test('the initial merchant sells real finite bags and hand capacity cannot exceed two before acquiring a bag',()=>{const s=make(),p=s.players[0],merchant=s.merchants.find(m=>m.introMerchant);assert.equal(p.bags.length,0);assert.ok(receive(p,{kind:'mushroom',contents:'common',known:true}));assert.ok(receive(p,{kind:'mushroom',contents:'common',known:true}));assert.equal(receive(p,{kind:'mushroom',contents:'common',known:true}),false);act(s,'skip-intro');act(s,'move',{to:13});const stock=viewFor(s,p.id).merchantMarket.merchants.find(n=>n.id===merchant.id).stock.find(row=>row.item.kind==='bag');assert.ok(stock);assert.equal(stock.price,2);act(s,'market-ask',{target:merchant.id,give:stock.key});act(s,'market-commit',{target:merchant.id});assert.deepEqual(p.bags,[6]);assert.equal(p.mushrooms.length,0);assert.ok(!merchant.inventory.bags.flatMap(b=>b.contents).some(x=>x.kind==='bag'));});
test('guided bots independently complete the merchant and bag introduction',()=>{for(const [role,seed] of [['warrior',11],['rogue',37],['mage',88],['healer',103]]){let s=make(seed,role);s.players[0].bot=true;for(let i=0;i<25&&!s.players[0].forageBagFound;i++)s=executeBot(s);assert.equal(s.players[0].openingDone,true);assert.equal(s.players[0].forageBagFound,true);assert.ok(s.players[0].bags.length);}});
test('merchant portal requires equipment and actual payment, guards all wilds borders, and returns to safe zone',()=>{
 const s=make(),p=s.players[0],m=s.merchants.find(x=>x.introMerchant);
 act(s,'skip-intro');act(s,'move',{to:13});assert.ok(!legalActions(s,p.id).some(x=>x.kind==='pay-wilds'));assert.throws(()=>applyCore(s,p.id,{kind:'enter-wilds',to:13}));act(s,'move',{to:14});act(s,'forage-bag');act(s,'collect');assert.equal(p.weapon,0);assert.deepEqual(p.spareWeapons,[1]);act(s,'equip-spare-weapon');assert.equal(p.weapon,1);assert.ok(p.bags.length);assert.ok(!legalActions(s,p.id).some(x=>x.kind==='move'&&!s.opening.safe.includes(x.to)));act(s,'move',{to:13});
 const before=p.mushrooms.length;assert.ok(before>0);act(s,'pay-wilds',{target:m.id,give:'mushroom'});assert.equal(p.mushrooms.length,before-1);assert.equal(p.wildsUnlocked,true);assert.ok(viewFor(s,p.id).boards[6][13].openingPortal);act(s,'enter-wilds',{to:17});assert.equal(p.pos,s.opening.wilds);act(s,'return-safe',{to:s.opening.wilds});assert.equal(p.pos,13);assert.ok(!legalActions(s,p.id).some(x=>x.kind==='pay-wilds'));
});
test('all four classes follow the guided preparation and actually pay for the wilds portal',()=>{
 for(const [role,seed] of [['warrior',11],['rogue',37],['mage',88],['healer',103]]){let s=make(seed,role);s.players[0].bot=true;for(let i=0;i<80&&!s.players[0].wildsUnlocked;i++)s=executeBot(s);assert.equal(s.players[0].wildsUnlocked,true,role);assert.ok(s.players[0].bags.length);s=executeBot(s);assert.equal(s.players[0].pos,s.opening.wilds,role);}
});
test('the player selects one of multiple spare weapons and changing it consumes exactly one action',()=>{const s=make(),p=s.players[0];p.pos=14;p.openingDone=true;p.bags=[6];p.maxStrength=14;p.weapon=1;p.spareWeapons=[1,2];const choices=legalActions(s,p.id).filter(x=>x.kind==='equip-spare-weapon');assert.deepEqual(choices.map(x=>x.to),[0,1]);applyCore(s,p.id,choices[1]);assert.equal(s.ap,0);assert.equal(p.weapon,2);assert.ok(p.spareWeapons.includes(1));assert.throws(()=>applyCore(s,p.id,{kind:'equip-spare-weapon',to:0}));});
test('safe foraging trail remains reversible with multiple players and cannot be rotated closed',()=>{
 const s=make(31,'warrior',2),p=s.players[0],q=s.players[1];
 act(s,'skip-intro');act(s,'move',{to:13});act(s,'move',{to:14});act(s,'move',{to:13});act(s,'move',{to:18});
 for(const [from,to] of [[18,13],[13,7],[7,13],[13,8],[8,13],[13,12]]){assert.equal(p.pos,from);assert.ok(!legalActions(s,p.id).some(a=>a.kind==='rotate'));act(s,'move',{to});}
 assert.equal(p.pos,12);q.pos=17;q.openingDone=true;s.turn=1;s.ap=1;assert.ok(!legalActions(s,q.id).some(a=>a.kind==='rotate'&&s.opening.safe.includes(a.to)));assert.ok(!legalActions(s,q.id).some(a=>['move','embark-river','sneak-guard'].includes(a.kind)&&s.opening.safe.includes(a.to)));
});
test('legacy saved players stranded by rotated village tile can resume without inventory reset',()=>{
 const s=make(),p=s.players[0];delete s.opening.layout;s.opening.safe=[12,13,14,19,18];p.openingDone=true;p.pos=19;p.gold=7;p.bags=[6];for(const id of s.opening.safe)s.boards[6][id].rotation=3;delete s.opening.fixedSafeRoutes;
 assert.equal(restoreSafeOpening(s),true);assert.equal(restoreSafeOpening(s),false);assert.equal(p.gold,7);assert.deepEqual(p.bags,[6]);assert.equal(p.pos,19);assert.ok(legalActions(s,p.id).some(a=>a.kind==='move'&&a.to===14));
 act(s,'move',{to:14});act(s,'move',{to:13});assert.equal(p.pos,13);
});
test('starter currency is shared finite forage, coins and mushrooms, scaled to roster size',()=>{for(let count=1;count<=4;count++){const s=make(31,'warrior',count),p=s.players[0];assert.equal(p.gold,0);assert.equal(s.boards[6][7].gold,count*2);assert.equal(s.boards[6][18].gold,count);assert.equal(s.boards[6][18].stash.filter(i=>i.kind==='mushroom').length,count*2);p.pos=7;p.openingDone=true;p.bags=[6];act(s,'collect');assert.ok(p.gold>0);assert.equal(s.boards[6][7].gold,0);}});
test('merchant hub has five safe spokes and the sixth bottom passage is personal and paid',()=>{
 const s=make(31,'warrior',2),p=s.players[0],q=s.players[1];act(s,'skip-intro');act(s,'move',{to:13});assert.deepEqual(legalActions(s,p.id).filter(a=>a.kind==='move').map(a=>a.to).sort((a,b)=>a-b),[7,8,12,14,18]);assert.equal(viewFor(s,p.id).boards[6][17].frontier,false);act(s,'move',{to:14});act(s,'forage-bag');act(s,'collect');assert.equal(p.weapon,0);act(s,'equip-spare-weapon');act(s,'move',{to:13});act(s,'pay-wilds',{target:'forest-merchant',give:'mushroom'});assert.ok(viewFor(s,p.id).boards[6][17].frontier);assert.ok(legalActions(s,p.id).some(a=>a.kind==='enter-wilds'&&a.to===17));assert.equal(q.wildsUnlocked,false);act(s,'enter-wilds',{to:17});assert.equal(p.pos,17);
});