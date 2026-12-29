import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,legalActions,applyCore,viewFor,discover} from '../rules.js';
import {marketPrices,marketAccepts,marketPublic,marketFunds} from '../merchant-market.js';
import {FOREST_LEVEL} from '../forest.js';
import {receive} from '../inventory.js';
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

