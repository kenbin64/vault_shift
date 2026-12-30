import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,legalActions,applyCore,viewFor,discover} from '../rules.js';
import {marketPrices,marketAccepts,marketPublic,marketFunds} from '../merchant-market.js';
import {FOREST_LEVEL} from '../forest.js';
import {receive} from '../inventory.js';
import {groupMerchantStock} from '../../portal/vault-shift/merchant-ui.js';
const choose=(forest=false)=>{const s=createGame({seed:14,startInForest:forest,roster:[{id:'Ada',name:'Ada',role:'warrior',race:'Human'},{id:'Bea',name:'Bea',role:'warrior',race:'Human'}]});const p=s.players[0],n=s.merchants.find(x=>forest?x.level===FOREST_LEVEL:x.level===1&&!x.maskSeller);p.level=n.level;p.pos=n.pos;discover(s,p);s.guards=s.guards.filter(x=>x.level!==n.level||x.a!==n.pos&&x.b!==n.pos);s.monsters=s.monsters.filter(x=>x.level!==n.level||x.pos!==n.pos);n.marketGreed=.5;return{s,p,n};};
function act(s,p,n,kind,give,expectedAP=0){s.turn=s.players.indexOf(p);if(s.ap===0)s.ap=1;const a=legalActions(s,p.id).find(a=>a.kind===kind&&a.target===n.id&&(give===undefined||a.give===give));assert.ok(a,kind+' missing');applyCore(s,p.id,a);assert.equal(s.ap,expectedAP);}
test('personality, trust, need and stock alter price; public stock protects unknown contents',()=>{
 const n={id:'x',name:'Trader',hp:10,maxHp:10,energy:12,marketGreed:0,inventory:{wallet:5,bags:[{contents:[{kind:'flask',contents:'poison'}]}]}};
 const item={kind:'food'},x=marketPrices(n,item,3,'buy'),y=marketPrices({...n,marketGreed:1},item,3,'buy');assert.ok(y.price>x.price);
 assert.ok(marketPrices({...n,energy:0},item,3,'buy').limit>=x.limit);assert.ok(!marketAccepts(n,1,{item,side:'buy'},x.price));
 assert.equal(marketPublic(n,false,4).stock[0].item.contents,undefined);assert.equal(marketPublic(n,false,4).funds,5);
});
test('actual visible far/near stock, initial ask, accepted counter atomically concludes the held negotiation',()=>{
 const {s,p,n}=choose();p.gold=20;n.inventory={wallet:5,bags:[{capacity:8,contents:[{kind:'food'}]}]};
 assert.equal(viewFor(s,p.id).merchantMarket.merchants[0].stock.length,1);assert.equal(viewFor(s,'Bea').merchantMarket.merchants.length,0);
 act(s,p,n,'market-ask','0:0',1);const ask=p.marketQuote.price;assert.equal(n.inventory.bags[0].contents.length,1);assert.equal(p.gold,20);
 const food=p.food;act(s,p,n,'market-counter',ask-1);
 assert.equal(p.food,food+1);assert.equal(p.gold,20-(ask-1));assert.equal(n.inventory.wallet,5+ask-1);assert.equal(n.inventory.bags[0].contents.length,0);assert.equal(p.marketQuote,undefined);
 s.ap=1;assert.ok(!legalActions(s,p.id).some(a=>a.kind==='market-commit'&&a.target===n.id));
});
test('lowball refused, no transfers before acceptance; offer cancelled at the end of the held negotiation',()=>{
 const {s,p,n}=choose();const originalGems=p.gems;p.gold=25;n.marketGreed=1;n.inventory={wallet:5,bags:[{capacity:8,contents:[{kind:'gem'}]}]};act(s,p,n,'market-ask','0:0',1);const price=p.marketQuote.price;
 act(s,p,n,'market-counter',1,1);assert.equal(p.marketQuote.price,price);assert.match(p.marketQuote.status,/declined/);assert.equal(p.gold,25);assert.equal(p.gems,originalGems);
 act(s,p,n,'market-cancel');assert.equal(p.marketQuote,undefined);assert.equal(n.inventory.bags[0].contents.length,1);
});
test('forest counter and purchase use mushrooms, not relics; sell offer returns finite mushrooms',()=>{
 const {s,p,n}=choose(true);p.gold=77;p.mushrooms=Array.from({length:8},()=>({contents:'common',known:true}));n.inventory={wallet:0,bags:[{capacity:12,contents:[{kind:'food'},...Array.from({length:5},()=>({kind:'mushroom',contents:'common',known:true}))]}]};
 act(s,p,n,'market-ask','0:0',1);const ask=p.marketQuote.price,pre=marketFunds(n,true);act(s,p,n,'market-commit');assert.equal(p.gold,77);assert.equal(p.mushrooms.length,8-ask);assert.equal(marketFunds(n,true),pre+ask);
 assert.ok(receive(p,{kind:'gem'}));act(s,p,n,'market-sell','gem',1);const sale=p.marketQuote.price;act(s,p,n,'market-commit');assert.equal(p.gems,0);assert.equal(p.gold,77);assert.equal(p.mushrooms.length,8-ask+sale);assert.equal(marketFunds(n,true),pre+ask-sale);assert.ok(n.inventory.bags[0].contents.some(x=>x.kind==='gem'));
});
test('stale quoted stock and full inventory cannot transfer money or duplicate stock',()=>{
 const {s,p,n}=choose();p.gold=20;n.inventory={wallet:5,bags:[{capacity:8,contents:[{kind:'food'}]}]};act(s,p,n,'market-ask','0:0',1);p.food=12;s.ap=1;assert.ok(!legalActions(s,p.id).some(a=>a.kind==='market-commit'&&a.target===n.id));assert.equal(p.gold,20);p.food=0;n.inventory.bags[0].contents=[];s.ap=1;assert.equal(viewFor(s,p.id).merchantMarket.quote,null);assert.throws(()=>applyCore(s,p.id,{kind:'market-commit',target:n.id}));assert.equal(p.gold,20);
});


test('accepted counter unable to fit inventory or funds leaves original quote without any transfer',()=>{const {s,p,n}=choose();p.gold=20;n.inventory={wallet:5,bags:[{capacity:8,contents:[{kind:'food'}]}]};act(s,p,n,'market-ask','0:0',1);const ask=p.marketQuote.price;p.food=12;act(s,p,n,'market-counter',ask-1,1);assert.equal(p.gold,20);assert.equal(n.inventory.wallet,5);assert.equal(n.inventory.bags[0].contents.length,1);assert.equal(p.marketQuote.price,ask);assert.match(p.marketQuote.status,/could not be completed/);});

test('a gold shortfall is spoken with the exact current offer and additional amount, without spending or exposing a private quote',()=>{
 const {s,p,n}=choose();p.gold=1;n.inventory={wallet:5,bags:[{capacity:8,contents:[{kind:'gem'}]}]};
 act(s,p,n,'market-ask','0:0',1);const q=viewFor(s,p.id).merchantMarket.quote;
 assert.ok(q.price>p.gold);assert.match(q.speech,new RegExp('My offer is thus: gem for '+q.price+' gold pieces'));
 assert.match(q.speech,new RegExp('gather '+(q.price-1)+' more|gather '+(q.price-1)+' gold pieces? more'));
 assert.ok(s.log.at(-1).includes(q.speech));assert.equal(viewFor(s,'Bea').merchantMarket.quote,null);
 assert.ok(!legalActions(s,p.id).some(a=>a.kind==='market-commit'));assert.equal(p.gold,1);assert.equal(n.inventory.wallet,5);
 act(s,p,n,'market-cancel');assert.match(s.log.at(-1),/As thou wilt/);
});
test('forest merchant states the true mushroom shortfall and never counts a gold purse as mushrooms',()=>{
 const {s,p,n}=choose(true);p.gold=99;p.mushrooms=[];n.inventory={wallet:5,bags:[{capacity:12,contents:[{kind:'food'}]}]};
 act(s,p,n,'market-ask','0:0',1);const q=viewFor(s,p.id).merchantMarket.quote;
 assert.equal(q.currency,'mushrooms');assert.match(q.speech,new RegExp('gather '+q.price+' mushrooms? more'));
 assert.ok(!legalActions(s,p.id).some(a=>a.kind==='market-commit'));assert.equal(p.gold,99);
});
test('declined counter repeats the original public price with old-English speech and no extra turn or payment',()=>{
 const {s,p,n}=choose();p.gold=1;n.marketGreed=1;n.inventory={wallet:5,bags:[{capacity:8,contents:[{kind:'gem'}]}]};
 act(s,p,n,'market-ask','0:0',1);const price=p.marketQuote.price;
 act(s,p,n,'market-counter',1,1);const q=viewFor(s,p.id).merchantMarket.quote;
 assert.match(q.status,/declined/);assert.match(q.speech,/Nay, good traveler, that will not do/);
 assert.match(q.speech,new RegExp('gem for '+price+' gold pieces'));assert.match(q.speech,new RegExp('gather '+(price-1)+' gold pieces? more'));
 assert.equal(q.price,price);assert.equal(p.gold,1);assert.equal(n.inventory.wallet,5);
});
test('unavailable trade explains impediment without inventing a price or charging the player',()=>{
 const {s,p,n}=choose();p.gold=20;n.temperament='hostile';n.inventory={wallet:5,bags:[{capacity:8,contents:[{kind:'food'}]}]};
 act(s,p,n,'market-ask','0:0');assert.match(s.log.at(-1),/Nay, good traveler. No bargain shall be struck/);
 assert.equal(p.marketQuote,undefined);assert.equal(p.gold,20);assert.equal(n.inventory.wallet,5);
});

test('actual barter counter takes only the offered carried item and the selected ware in a single action',()=>{
 const {s,p,n}=choose();p.gold=0;p.gems=1;n.marketGreed=.5;n.inventory={wallet:5,bags:[{capacity:8,contents:[{kind:'food'}]}]};
 const food=p.food;act(s,p,n,'market-ask','0:0',1);
 const q=viewFor(s,p.id).merchantMarket.quote;assert.ok(q.payable.some(x=>x.give==='gem'));
 assert.equal(viewFor(s,'Bea').merchantMarket.quote,null);
 act(s,p,n,'market-barter-counter','gem');assert.equal(p.gems,0);assert.equal(p.food,food+1);assert.equal(p.gold,0);assert.equal(n.inventory.wallet,5);assert.ok(n.inventory.bags[0].contents.some(x=>x.kind==='gem'));assert.equal(p.marketQuote,undefined);
});
test('merchant intermediate counter requires player acceptance, no silent charge, one customer counter only',()=>{
 const {s,p,n}=choose();p.gold=20;n.marketGreed=.5;n.inventory={wallet:5,bags:[{capacity:8,contents:[{kind:'gem'}]}]};
 act(s,p,n,'market-ask','0:0',1);const original=p.marketQuote.price;
 const limit=marketPrices(n,{kind:'gem'},3,'buy').limit-1;
 // Trust in this fixture is below the discount threshold, so the limit is stable.
 assert.ok(limit>1&&limit<original);act(s,p,n,'market-counter',limit-1,1);const q=p.marketQuote;
 assert.equal(q.status,'Merchant counteroffer');assert.equal(q.price,limit);assert.equal(p.gold,20);assert.equal(n.inventory.wallet,5);
 assert.ok(!legalActions(s,p.id).some(a=>a.kind==='market-counter'||a.kind==='market-barter-counter'));
 assert.match(viewFor(s,p.id).merchantMarket.quote.speech,/meet thee partway/);act(s,p,n,'market-commit');assert.equal(p.gold,20-limit);assert.equal(n.inventory.wallet,5+limit);
});
test('capacity-blocked offer suggests only a real eligible larger bag and its actual price',()=>{
 const {s,p,n}=choose();p.gold=20;p.food=6;p.bags=[6];p.starterBag=0;p.strength=30;
 n.inventory={wallet:5,bags:[{capacity:8,contents:[{kind:'food'},{kind:'bag',capacity:12}]}]};
 act(s,p,n,'market-ask','0:0',1);let view=viewFor(s,p.id).merchantMarket,bag=view.merchants[0].stock.find(x=>x.item.kind==='bag');
 assert.match(view.quote.speech,/Large bag \(12 slots\)/);assert.match(view.quote.speech,new RegExp(bag.price+' gold pieces'));
 n.inventory.bags[0].contents.pop();view=viewFor(s,p.id).merchantMarket;assert.doesNotMatch(view.quote.speech,/Large bag/);
});

test('ground barter quotes loose item without carrying it, then atomically transfers requested ware and only the exact ground item',()=>{
 const {s,p,n}=choose();p.gold=0;p.strength=3;p.maxStrength=3;p.bags=[6];p.starterBag=0;p.food=0;p.weapon=0;p.armor=0;p.shield=0;p.helmet=0;p.spareWeapons=[];p.spareArmor=[];p.flasks=[];p.mushrooms=[];p.gems=0;
 const t=s.boards[p.level][p.pos];t.stash=[{kind:'weapon',rank:5,groundStash:true,stashOwner:p.id},{kind:'gem',stashOwner:'Bea',groundStash:true}];
 n.inventory={wallet:5,bags:[{capacity:8,contents:[{kind:'food'}]}]};
 const chosen=viewFor(s,p.id).lootChoices.find(x=>x.key==='stash-0');assert.ok(chosen.blocked,'offered weapon should be beyond carrying strength');
 const ask=legalActions(s,p.id).find(a=>a.kind==='market-ground-ask'&&a.target===n.id&&a.give==='0:0'&&a.want==='stash-0');assert.ok(ask);
 assert.ok(!legalActions(s,p.id).some(a=>a.kind==='market-ground-ask'&&a.want==='stash-1'));
 applyCore(s,p.id,ask);assert.equal(s.ap,1);assert.equal(t.stash.length,2);assert.equal(p.weapon,0);assert.equal(p.food,0);
 const q=viewFor(s,p.id).merchantMarket.quote;assert.equal(q.side,'ground-swap');assert.equal(q.groundKey,'stash-0');assert.match(q.speech,/accept/);assert.equal(viewFor(s,'Bea').merchantMarket.quote,null);
 act(s,p,n,'market-commit');assert.equal(t.stash.length,1);assert.equal(t.stash[0].kind,'gem');assert.equal(p.food,1);assert.equal(p.weapon,0);assert.equal(p.gold,0);assert.equal(n.inventory.wallet,5);
 const sold=n.inventory.bags[0].contents.find(x=>x.kind==='weapon');assert.ok(sold);assert.equal(sold.rank,5);assert.equal(sold.stashOwner,undefined);assert.equal(sold.groundStash,undefined);
});
test('private, earned, sealed chest, foreign stash and disputed ground objects never generate barter offers',()=>{
 const {s,p,n}=choose(),t=s.boards[p.level][p.pos];n.inventory={wallet:5,bags:[{capacity:8,contents:[{kind:'food'}]}]};
 t.stash=[{kind:'gem',rewardOwners:['Bea']},{kind:'gem',rewardOwners:[p.id]},{kind:'gem',earned:true},{kind:'gem',groundStash:true,stashOwner:'Bea'},{kind:'gem'}];t.weapon=2;t.bags=[{capacity:8,contents:[{kind:'gem'}]}];
 const actions=()=>legalActions(s,p.id).filter(a=>a.kind==='market-ground-ask');
 assert.ok(actions().some(a=>a.want==='stash-4'));for(const key of ['stash-0','stash-1','stash-2','stash-3','field-weapon','bag-0'])assert.ok(!actions().some(a=>a.want===key),key);
 s.sharedLootClaims=true;const other=s.players[1];other.level=p.level;other.pos=p.pos;other.bags=[12];other.strength=20;discover(s,other);
 assert.ok(!actions().some(a=>a.want==='stash-4'));
});
test('stale ground or stock quote permits only cancellation and never transfers anything',()=>{
 const {s,p,n}=choose(),t=s.boards[p.level][p.pos];n.inventory={wallet:5,bags:[{capacity:8,contents:[{kind:'food'}]}]};t.stash=[{kind:'gem'}];
 const ask=legalActions(s,p.id).find(a=>a.kind==='market-ground-ask'&&a.give==='0:0'&&a.want==='stash-0');assert.ok(ask);const food=p.food;
 applyCore(s,p.id,ask);t.stash[0]={kind:'mushroom'};
 assert.deepEqual(legalActions(s,p.id),[{kind:'market-cancel',target:n.id}]);assert.throws(()=>applyCore(s,p.id,{kind:'market-commit',target:n.id}));assert.equal(p.food,food);assert.equal(t.stash[0].kind,'mushroom');assert.equal(n.inventory.bags[0].contents[0].kind,'food');
 act(s,p,n,'market-cancel');assert.equal(t.stash[0].kind,'mushroom');
});

test('full-bag merchant offer is proactive, accurately priced, and only real available stock',()=>{
 const {s,p,n}=choose();p.gold=0;p.food=6;p.bags=[6];p.starterBag=0;p.strength=30;
 n.inventory={wallet:5,bags:[{capacity:8,contents:[{kind:'food'},{kind:'bag',capacity:12}]}]};
 let shop=viewFor(s,p.id).merchantMarket.merchants[0];assert.equal(shop.bagOffer.key,'0:1');assert.match(shop.bagOffer.speech,new RegExp(shop.stock[1].price+' gold pieces'));
 act(s,p,n,'market-ask','0:0',1);let speech=viewFor(s,p.id).merchantMarket.quote.speech;assert.match(speech,/Thou must gather/);assert.match(speech,/Thy bags are full/);assert.match(speech,/Large bag/);
 n.inventory.bags[0].contents.pop();shop=viewFor(s,p.id).merchantMarket.merchants[0];assert.equal(shop.bagOffer,undefined);
});

test('actual completed purchases and sales change stock quantity without adding a duplicate catalog row',()=>{
 const {s,p,n}=choose();p.gold=30;p.food=0;p.foodQuality=[];
 n.inventory={wallet:30,bags:[{capacity:16,contents:Array.from({length:8},()=>({kind:'food'}))}]};
 const stock=()=>groupMerchantStock(viewFor(s,p.id).merchantMarket.merchants.find(m=>m.id===n.id).stock);
 assert.equal(stock().length,1);assert.equal(stock()[0].quantity,8);
 act(s,p,n,'market-ask','0:0',1);assert.equal(stock()[0].quantity,8);
 const price=p.marketQuote.price;act(s,p,n,'market-commit');
 assert.equal(p.food,1);assert.equal(p.gold,30-price);assert.equal(stock().length,1);assert.equal(stock()[0].quantity,7);
 act(s,p,n,'market-sell','food',1);assert.equal(stock()[0].quantity,7);
 act(s,p,n,'market-commit');assert.equal(p.food,0);assert.equal(stock().length,1);assert.equal(stock()[0].quantity,8);
});
test('buying one bait from eight real units decreases the catalog count to seven and charges the exact gold price',()=>{
 const {s,p,n}=choose(true);p.gold=30;
 n.inventory={wallet:30,bags:[{capacity:16,contents:Array.from({length:8},()=>({kind:'fishing-bait'}))}]};
 const stock=()=>groupMerchantStock(viewFor(s,p.id).merchantMarket.merchants.find(m=>m.id===n.id).stock);
 assert.equal(stock().length,1);assert.equal(stock()[0].quantity,8);
 const before=p.fishingBait,price=stock()[0].goldPrice;
 act(s,p,n,'market-ask-gold','0:0',1);assert.equal(stock()[0].quantity,8);
 act(s,p,n,'market-commit');assert.equal(p.fishingBait,before+1);
 assert.equal(p.gold,30-price);assert.equal(stock().length,1);assert.equal(stock()[0].quantity,7);
});

test('multi-item counteroffer reserves nothing until submission and transfers every offered unit atomically',()=>{
 const {s,p,n}=choose();p.gold=0;p.food=2;p.foodQuality=[];p.gems=1;p.maxStrength=p.strength=30;
 n.inventory={wallet:10,bags:[{capacity:12,contents:[{kind:'weapon',rank:2}]}]};
 act(s,p,n,'market-ask','0:0',1);
 const q=viewFor(s,p.id).merchantMarket.quote;
 assert.equal(q.payable.find(x=>x.give==='food').quantity,2);
 assert.equal(q.payable.find(x=>x.give==='gem').quantity,1);
 assert.equal(p.food,2);assert.equal(p.gems,1);assert.equal(n.inventory.bags[0].contents.length,1);
 const a=legalActions(s,p.id).find(x=>x.kind==='market-barter-basket');assert.ok(a);
 applyCore(s,p.id,{...a,items:['food','food','gem']});
 assert.equal(p.marketQuote,undefined);assert.equal(s.ap,0);
 assert.equal(p.food,0);assert.equal(p.gems,0);assert.equal(p.gold,0);
 assert.deepEqual(p.spareWeapons,[2]);
 assert.equal(n.inventory.bags.flatMap(b=>b.contents).filter(x=>x.kind==='food').length,2);
 assert.equal(n.inventory.bags.flatMap(b=>b.contents).filter(x=>x.kind==='gem').length,1);
});
test('invalid or low-value basket never removes items; declined counter leaves original terms available',()=>{
 const {s,p,n}=choose();p.gold=30;p.food=1;p.foodQuality=[];p.gems=1;p.maxStrength=p.strength=30;
 n.inventory={wallet:10,bags:[{capacity:12,contents:[{kind:'weapon',rank:5}]}]};
 act(s,p,n,'market-ask','0:0',1);const price=p.marketQuote.price;
 const a=legalActions(s,p.id).find(x=>x.kind==='market-barter-basket');
 assert.throws(()=>applyCore(s,p.id,{...a,items:['food','food']}),/available/);
 assert.throws(()=>applyCore(s,p.id,{...a,items:['unknown','food']}),/available/);
 assert.equal(p.food,1);assert.equal(p.gems,1);assert.equal(p.marketQuote.countered,false);
 applyCore(s,p.id,{...a,items:['food']});assert.equal(s.ap,1);
 assert.equal(p.food,1);assert.equal(p.gems,1);assert.equal(p.gold,30);
 assert.equal(p.marketQuote.price,price);assert.equal(p.marketQuote.countered,true);
 assert.ok(!legalActions(s,p.id).some(x=>x.kind==='market-barter-basket'));
 assert.equal(n.inventory.bags[0].contents.length,1);
 act(s,p,n,'market-commit');assert.equal(p.gold,30-price);assert.equal(p.food,1);assert.equal(p.gems,1);
});
