import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,viewFor,legalActions,applyCore,discover,hostileGuard} from '../rules.js';
import {FOREST_LEVEL} from '../forest.js';
import {receive} from '../inventory.js';
import {magicalInventory,goodieKind,acceptsGoodie,considerDeed,recordDeed} from '../magical.js';
const known=(kind,contents)=>({kind,contents,known:true});
const make=(species,seed=17)=>{const s=createGame({seed,roster:[{id:'Ada',name:'Ada',role:'warrior',race:'Human'}]});const p=s.players[0],n=s.monsters.find(n=>n.level===FOREST_LEVEL&&n.species===species&&n.id!=='fairy-queen');p.level=n.level;p.pos=n.pos;discover(s,p);s.monsters=s.monsters.filter(m=>m.level!==FOREST_LEVEL||m.id===n.id||m.id==='fairy-queen');return {s,p,n};};
function act(s,p,kind,target,give){s.ap=1;const a=legalActions(s,p.id).find(a=>a.kind===kind&&a.target===target&&(give===undefined||a.give===give));assert.ok(a,kind+' '+give+' not legal');applyCore(s,p.id,a);assert.equal(s.ap,0);}
function friendly(n){n.social=1;n.intelligence=1;n.aggression=0;n.courage=1;n.mischief=1;}
test('species gifts and individual refusal respect known safe contents and trust; no hostility',()=>{
 const f={species:'fairy',social:1,aggression:0},g={species:'gnome'},i={species:'imp'};
 assert.ok(goodieKind(f,known('flask','healing-potion'))&&goodieKind(f,known('flask','water')));
 assert.ok(!goodieKind(f,known('flask','poison'))&&!goodieKind(f,{kind:'flask',contents:'water'}));
 assert.ok(goodieKind(g,{kind:'relic',qty:1})&&goodieKind(g,{kind:'gem'})&&goodieKind(g,known('mushroom','common')));
 assert.ok(!goodieKind(i,{kind:'relic',qty:1})&&goodieKind(i,{kind:'spell',rank:1})&&goodieKind(i,known('mushroom','common')));
 assert.ok(acceptsGoodie(f,4,{kind:'gem'}));assert.ok(!acceptsGoodie({...f,social:0,aggression:1},4,{kind:'gem'}));assert.ok(!acceptsGoodie(f,1,{kind:'gem'}));
 for(const species of ['fairy','gnome','imp']){const {n}=make(species);assert.equal(hostileGuard(n),false);}
});
test('seeded magical inventories are independent, finite, known safe and varied',()=>{
 const variants=new Set();for(let seed=0;seed<80;seed++){const n={species:'gnome',id:'gnome-A'},stock=magicalInventory(seed,n);variants.add(JSON.stringify(stock));assert.deepEqual(stock,magicalInventory(seed,n));assert.ok(stock.bags[0].contents.length<=8);assert.ok(stock.bags[0].contents.every(x=>goodieKind(n,x)));}assert.ok(variants.size>=4);
});
test('real gnome accepts a coin as a gift without minting another, same gift cannot repeat',()=>{
 const {s,p,n}=make('gnome');friendly(n);p.gold=3;const before=n.inventory.wallet;
 act(s,p,'magic-gift',n.id,'relic');assert.equal(p.gold,2);assert.equal(n.inventory.wallet,before+1);
 s.ap=1;assert.ok(!legalActions(s,p.id).some(a=>a.kind==='magic-gift'&&a.target===n.id&&a.give==='relic'));
});
test('real fairy barter requests may refuse and never take offered good before acceptance; successful exchange conserves stock',()=>{
 const {s,p,n}=make('fairy');friendly(n);n.inventory={wallet:0,bags:[{capacity:8,contents:[known('flask','water')]}]};assert.ok(receive(p,{kind:'gem'}));const prior=p.flasks.length;
 n.social=0;n.aggression=1;act(s,p,'npc-trade-request',n.id,'gem');assert.equal(p.gems,1);assert.equal(p.npcOffer,undefined);
 friendly(n);act(s,p,'npc-trade-request',n.id,'gem');assert.equal(p.gems,1);assert.ok(p.npcOffer);assert.equal(viewFor(s,p.id).players[0].npcOffer.item.contents,'water');
 act(s,p,'npc-trade-accept',n.id);assert.equal(p.gems,0);assert.equal(p.flasks.length,prior+1);assert.equal(p.flasks.at(-1).known,true);assert.deepEqual(n.inventory.bags[0].contents,[{kind:'gem'}]);
});
test('accepted deed transfers a tangible finite gift once; another creature cannot reward same deed',()=>{
 const {s,p,n}=make('imp');friendly(n);n.inventory={wallet:0,bags:[{capacity:8,contents:[{kind:'gem'}]}]};p.sigilDeedAwards=['Sun'];recordDeed(p,'trick','riddle-verified');
 assert.ok(considerDeed(p,n,5).accepted);act(s,p,'ask-magic-reward',n.id);assert.equal(p.gems,1);assert.equal(n.inventory.bags[0].contents.length,0);s.ap=1;assert.ok(!legalActions(s,p.id).some(a=>a.kind==='ask-magic-reward'&&a.target===n.id));
});
