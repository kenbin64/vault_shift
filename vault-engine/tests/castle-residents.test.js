import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,legalActions,applyCore,discover,viewFor,royalSupport,tile,monsterActions} from '../rules.js';
function make(){const s=createGame({seed:88,startInForest:false,roster:[{id:'A',name:'Ada',race:'Human',role:'warrior'},{id:'B',name:'Bea',race:'Human',role:'warrior'}]});s.guards=[];const p=s.players[0];p.gold=12;return{s,p};}
function stand(s,p,n){p.level=n.level;p.pos=n.pos;discover(s,p);s.turn=0;s.ap=1;s.monsters=s.monsters.filter(m=>m.id==='boss'||m.level!==p.level||m.pos!==p.pos);}
function act(s,p,kind,target){const a=legalActions(s,p.id).find(a=>a.kind===kind&&a.target===target);assert.ok(a,kind);applyCore(s,p.id,a);assert.equal(s.ap,0);}
test('castle nobles and knaves are distinct; merchants and nobles never accept courier employment',()=>{const{s,p}=make();const n=s.prisoners.find(n=>n.courtClass==='noble'),k=s.prisoners.find(n=>n.courtClass==='knave'),m=s.merchants.find(n=>n.level===3);assert.ok(n&&k&&m);for(const x of [n,m]){stand(s,p,x);assert.ok(!legalActions(s,p.id).some(a=>a.kind==='hire-courier'&&a.target===x.id));}stand(s,p,k);act(s,p,'hire-courier',k.id);assert.equal(k.courierFor,p.id);assert.equal(k.courtClass,'knave');assert.equal(k.courierCredit,3);});
test('a noble chooses political support based on deeds and never becomes a paid courier or fighter',()=>{const{s,p}=make(),n=s.prisoners.find(n=>n.courtClass==='noble');stand(s,p,n);p.reputation.renown=0;act(s,p,'enlist-noble',n.id);assert.equal(n.politicalAlly,undefined);stand(s,p,n);p.reputation.renown=30;act(s,p,'enlist-noble',n.id);assert.equal(n.politicalAlly,p.id);assert.equal(royalSupport(s,p.id).political,1);assert.equal(n.courierFor,undefined);assert.equal(n.allyTo,undefined);});
test('ordinary loose replenishment is not a chest; earned chest is private and visible only to contributor',()=>{const{s,p}=make();p.level=1;p.pos=s.boards[1].find(t=>t.id!==12&&!t.void&&!s.monsters.some(n=>n.level===1&&n.pos===t.id)).id;const q=s.players[1];q.level=p.level;q.pos=p.pos;discover(s,p);discover(s,q);const t=tile(s,p);Object.assign(t,{gold:0,weapon:0,spell:0,armor:0,key:false,bags:[],food:true,flask:'water',stash:[{kind:'flask',contents:'healing-potion'},{kind:'food'}]});assert.equal(viewFor(s,p.id).boards[p.level][p.pos].chestCount,0);t.stash.push({kind:'gem',rewardOwners:[p.id]});const a=viewFor(s,p.id).boards[p.level][p.pos],b=viewFor(s,q.id).boards[q.level][q.pos];assert.equal(a.chestCount,1);assert.equal(b.chestCount,0);assert.ok(a.stash.some(i=>i.earned));assert.ok(!b.stash.some(i=>i.earned));assert.ok(a.food&&a.flask);});

test('a castle resident is not an escaped prisoner: nearby monsters cannot acquire the spurious target',()=>{const {s}=make(),n=s.prisoners.find(n=>n.courtClass==='noble');const m=s.monsters.find(m=>m.level===n.level&&m.id!=='boss');m.pos=n.pos;m.awake=true;assert.ok(!monsterActions(s,m).some(a=>a.kind==='attack-npc'&&a.target===n.id));});

test('castle guard rank rises by floor, with royal throne guards highest below the living king',()=>{const{s}=make();const king=s.monsters.find(n=>n.id==='boss'),layers=[3,4,5].map(level=>s.monsters.filter(n=>n.level===level&&n.type==='sentinel'));assert.equal(king.rank,5);for(const [i,layer] of layers.entries()){assert.ok(layer.length);assert.ok(layer.every(n=>n.rank===i+2));}assert.ok(layers[2].every(n=>n.rankTitle==='Royal throne guard'));});
import {retireProhibitedCouriers,neighbors,raiseCastleAlert,annotatedLegalActions} from '../rules.js';
import {executeTurn} from '../ai.js';
import {receive} from '../inventory.js';
function roundReset(s){s.ap=1;s.turn=0;}
test('knave sells a real item for gold, loyalty is purchasable and couriers remain available',()=>{
 const {s,p}=make(),k=s.prisoners.find(n=>n.courtClass==='knave');stand(s,p,k);
 Object.assign(k,{aggression:0,courage:0,social:1,inventory:{wallet:0,bags:[{capacity:8,contents:[{kind:'food'}]}]}});
 s.trust.push({observer:k.id,subject:p.id,points:10});p.gold=12;
 applyCore(s,p.id,{kind:'npc-trade-request',target:k.id,give:'relic'});assert.ok(p.npcOffer);
 roundReset(s);const before=p.food;applyCore(s,p.id,{kind:'npc-trade-accept',target:k.id});
 assert.equal(p.food,before+1);assert.equal(k.inventory.wallet,1);assert.equal(p.gold,11);
 roundReset(s);applyCore(s,p.id,{kind:'buy-knave-loyalty',target:k.id});
 assert.equal(k.loyalty,p.id);assert.equal(k.companyContract.kind,'loyal');assert.equal(p.gold,9);
 roundReset(s);assert.ok(legalActions(s,p.id).some(a=>a.kind==='hire-courier'&&a.target===k.id));
});
test('a noble only sells information, accepts an item, and offers an earned ally private information for free',()=>{
 const {s,p}=make(),n=s.prisoners.find(n=>n.courtClass==='noble');stand(s,p,n);
 n.inventory={wallet:0,bags:[{capacity:8,contents:[]}]};p.gems=1;p.gold=12;
 assert.ok(!legalActions(s,p.id).some(a=>['hire-courier','buy-knave-loyalty','buy-prisoner-loyalty','npc-trade-request'].includes(a.kind)&&a.target===n.id));
 const to=neighbors(s,p.level,p.pos)[0];assert.ok(Number.isInteger(to));s.boards[p.level][to].weapon=9;
 p.explored[p.level]=[p.pos];applyCore(s,p.id,{kind:'barter-information',target:n.id,give:'gem'});
 assert.equal(p.gems,0);assert.equal(n.inventory.bags[0].contents[0].kind,'gem');assert.equal(p.gold,12);
 roundReset(s);p.paidClueKeys=[];applyCore(s,p.id,{kind:'buy-information',target:n.id});assert.equal(p.gold,11);
 roundReset(s);p.paidClueKeys=[];p.reputation.renown=30;act(s,p,'enlist-noble',n.id);
 roundReset(s);p.paidClueKeys=[];const hints=p.hints.length;applyCore(s,p.id,{kind:'loyal-noble-information',target:n.id});
 assert.equal(p.gold,11);assert.ok(p.hints.length>hints);assert.equal(n.politicalAlly,p.id);
});
test('old guard courier retains owner cargo for retrieval but may not renew, accept cargo, or take another carrying job',()=>{
 const{s,p}=make(),q=s.players[1],g=createGame({seed:88,startInForest:false,roster:[{id:'A',name:'Ada',role:'warrior'}]}).guards.find(n=>n.level===3);
 Object.assign(g,{id:'guard-old-cargo',a:4,b:4,pos:4,disposition:'allied',allyTo:p.id,loyalty:p.id,courierFor:p.id,courierCredit:3,cargo:[{kind:'food'}],cargoOwner:null,carryLimit:10});s.guards.push(g);
 stand(s,p,{level:3,pos:4});q.level=p.level;q.pos=p.pos;discover(s,q);p.food=0;
 assert.ok(retireProhibitedCouriers(s));assert.equal(g.courierFor,null);assert.equal(g.cargoOwner,p.id);assert.equal(g.cargo.length,1);
 assert.ok(!retireProhibitedCouriers(s));
 assert.ok(!legalActions(s,p.id).some(a=>['hire-courier','renew-courier','cargo-food'].includes(a.kind)&&a.target===g.id));
 assert.ok(viewFor(s,p.id).ownedCargo.some(c=>c.id===g.id&&!c.active));assert.ok(!viewFor(s,q.id).ownedCargo.some(c=>c.id===g.id));
 applyCore(s,p.id,{kind:'cargo-request',target:g.id});assert.equal(g.cargo.length,0);assert.equal(p.food,1);assert.equal(g.courierRetired,false);
});
test('court report is not automatic for a respectful visitor, but a hostile-standing visitor may be reported by a noble or knave, with a real response',()=>{
 for(const kind of ['noble','knave']){
  let found=false;
  for(let seed=1;seed<=30&&!found;seed++){
   const s=createGame({seed,startInForest:false,roster:[{id:'A',name:'Ada',role:'warrior'}]}),p=s.players[0],n=s.prisoners.find(n=>n.courtClass===kind);s.guards=[];stand(s,p,n);
   applyCore(s,p.id,{kind:'talk-court-resident',target:n.id});assert.equal(p.castleAlert,undefined);
   roundReset(s);p.reputation.standings.guard=-10;s.trust.push({observer:n.id,subject:p.id,points:0});
   applyCore(s,p.id,{kind:'talk-court-resident',target:n.id});if(!p.castleAlert)continue;
   found=true;assert.equal(p.jailTurns,0);roundReset(s);assert.ok(!legalActions(s,p.id).some(a=>a.kind==='court-attack'));assert.ok(receive(p,{kind:'weapon',rank:1}));const equip=legalActions(s,p.id).find(a=>a.kind==='equip-spare-weapon');assert.ok(equip);applyCore(s,p.id,equip);assert.equal(s.ap,0);assert.equal(p.weapon,1);assert.ok(p.castleAlert);roundReset(s);const choices=annotatedLegalActions(s,p.id);
   assert.ok(choices.some(a=>a.kind==='court-surrender'));assert.ok(choices.some(a=>a.kind==='court-attack'));assert.ok(choices.some(a=>a.kind==='court-flee'&&a.rollRequirement==='d20'));
   applyCore(s,p.id,{kind:'court-surrender',target:n.id});assert.equal(p.jailTurns,3);assert.equal(s.ap,0);
  }
  assert.ok(found,kind);
 }
});
test('dancer and guard reports use the same flee action; controlled rolls demonstrate both escape and arrest',()=>{
 for(const source of ['dancer-2','guard-alert']){
  const{s,p}=make(),n=s.prisoners.find(n=>n.courtClass==='noble');stand(s,p,n);
  raiseCastleAlert(s,p,{id:source,name:'A witness'});
  const action=legalActions(s,p.id).find(a=>a.kind==='court-flee');assert.ok(action);
  let escaped=false,caught=false;
  for(let seed=0;seed<80&&!(escaped&&caught);seed++){
   const state=structuredClone(s);state.diceState=(seed*53882131)>>>0;
   const next=executeTurn(state,p.id,action),q=next.players[0];
   assert.equal(next.committedActions,(state.committedActions??0)+1);assert.equal(q.castleAlert,undefined);
   if(q.lastSneak.success){escaped=true;assert.equal(q.pos,action.to);}
   else{caught=true;assert.ok(q.jailTurns>0);}
  }
  assert.ok(escaped&&caught,source);
 }
});
test('court residents can be fought, spared or finished; mercy earns loyalty without paying',()=>{
 const{s,p}=make(),n=s.prisoners.find(n=>n.courtClass==='noble');stand(s,p,n);p.weapon=4;n.hp=1;p.gold=12;s.preview=true;
 applyCore(s,p.id,{kind:'court-attack',target:n.id});assert.equal(n.hp,0);assert.equal(n.subduedBy,p.id);
 roundReset(s);assert.ok(legalActions(s,p.id).some(a=>a.kind==='court-finish'&&a.target===n.id));assert.ok(legalActions(s,p.id).some(a=>a.kind==='court-spare'&&a.target===n.id));
 applyCore(s,p.id,{kind:'court-spare',target:n.id});assert.ok(n.hp>0);assert.equal(n.politicalAlly,p.id);assert.equal(p.gold,12);assert.equal(n.courierFor,undefined);
});
test('castle guard may report an adventurer after proven hostile standing; escape does not bypass locked exits',()=>{
 let found=false;
 for(let seed=1;seed<=30&&!found;seed++){
  const s=createGame({seed,startInForest:false,roster:[{id:'A',name:'Ada',role:'warrior'}]}),p=s.players[0],g=s.guards.find(n=>n.level===3);
  stand(s,p,{level:3,pos:g.a});p.reputation.standings.guard=-10;s.trust.push({observer:g.id,subject:p.id,points:0});g.loyal=true;
  applyCore(s,p.id,{kind:'talk-guard',target:g.id});if(!p.castleAlert)continue;
  found=true;assert.equal(p.jailTurns,0);roundReset(s);
  const legal=legalActions(s,p.id);assert.ok(legal.some(a=>a.kind==='court-surrender'));
  const rejected=neighbors(s,p.level,p.pos).find(to=>!legal.some(a=>a.kind==='court-flee'&&a.to===to));
  if(Number.isInteger(rejected))assert.throws(()=>applyCore(s,p.id,{kind:'court-flee',target:g.id,to:rejected}));
 }
 assert.ok(found);
});
