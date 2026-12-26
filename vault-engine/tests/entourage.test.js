import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,legalActions,applyCore,viewFor,discover,followers,payCompany,trustOf} from '../rules.js';
import {canReceive,receive} from '../inventory.js';
import {barterDecision,companyContract,companionReaction} from '../entourage.js';
const make=()=>{const s=createGame({seed:18,startInForest:false,roster:[{id:'Ada',name:'Ada',role:'warrior',race:'Human'}]}),p=s.players[0];p.level=1;p.pos=12;p.blade=true;discover(s,p);s.guards=s.guards.filter(g=>g.level!==1||g.a!==12&&g.b!==12);s.monsters=s.monsters.filter(m=>m.level!==1||m.pos!==12);return{s,p};};
function captive(s,p,id='friend'){const n={id,name:id,status:'free',role:'wanderer',loyalty:'self',level:p.level,pos:p.pos,hp:5,maxHp:5,strength:5,energy:10,courage:.9,aggression:.1,social:.95,temperament:'grateful',inventory:{wallet:0,bags:[{capacity:8,contents:[]}]},supplies:0,cargo:[],carryLimit:8};s.prisoners.push(n);return n;}
function act(s,p,n,kind,give){s.ap=1;const a=legalActions(s,p.id).find(a=>a.kind===kind&&a.target===n.id&&(give===undefined||a.give===give));assert.ok(a,kind+' not legal');applyCore(s,p.id,a);assert.equal(s.ap,0);}
test('loyal companions do not desert with no coin; paid entourage only receives wages and departs when funds run out',()=>{
 const{s,p}=make(),a=captive(s,p,'loyal'),b=captive(s,p,'paid');for(const n of [a,b]){n.allyTo=p.id;n.loyalty=p.id;n.role='companion';}
 companyContract(a,p.id,'loyal');companyContract(b,p.id,'paid');p.gold=2;
 assert.equal(followers(s,p).length,2);for(let i=0;i<6;i++)payCompany(s,p);assert.equal(p.gold,1);assert.equal(b.inventory.wallet,1);assert.equal(a.inventory.wallet,0);
 for(let i=0;i<6;i++)payCompany(s,p);assert.equal(p.gold,0);assert.deepEqual(followers(s,p).map(x=>x.id),['loyal']);assert.equal(b.allyTo,null);
 a.pos=13;assert.equal(followers(s,p).length,0);
});
test('actual accepted barter transfers item once and expires after finite own turns without coin',()=>{
 const{s,p}=make(),n=captive(s,p);p.gold=0;p.food=2;act(s,p,n,'entourage-barter','food');assert.equal(p.food,1);assert.ok(n.inventory.bags[0].contents.some(x=>x.kind==='food'));assert.equal(n.companyContract.kind,'barter');assert.equal(n.companyContract.remaining,6);
 assert.equal(viewFor(s,p.id).companyDetails[0].kind,'barter');for(let i=0;i<5;i++)payCompany(s,p);assert.ok(followers(s,p).includes(n));payCompany(s,p);assert.equal(n.companyContract,undefined);assert.equal(followers(s,p).length,0);
});
test('actual autonomous refusal keeps goods and loyalty; genuine gift does not convert loyal helper to paid',()=>{
 const{s,p}=make(),n=captive(s,p);p.food=2;n.aggression=1;n.courage=.1;n.social=0;act(s,p,n,'entourage-barter','food');assert.equal(n.allyTo,undefined);assert.equal(p.food,2);
 n.aggression=0;n.courage=1;n.social=1;n.allyTo=p.id;n.loyalty=p.id;n.role='companion';companyContract(n,p.id,'loyal');act(s,p,n,'entourage-gift','food');assert.equal(p.food,1);assert.equal(n.companyContract.kind,'loyal');s.ap=1;assert.ok(!legalActions(s,p.id).some(a=>a.kind==='entourage-gift'&&a.target===n.id&&a.give==='food'));
});
test('guard objects to liberation, grateful captive approves; direct real deed witnesses may protest, protest departure keeps entire cargo',()=>{
 const{s,p}=make(),friend=captive(s,p,'friend'),guard=s.guards[0];guard.level=p.level;guard.a=guard.b=p.pos;guard.disposition='allied';guard.allyTo=p.id;guard.loyalty=p.id;guard.aggression=.8;guard.hp=10;guard.maxHp=10;guard.cargo=[{kind:'gem'}];guard.cargoOwner=p.id;
 friend.allyTo=p.id;friend.loyalty=p.id;friend.role='companion';companyContract(guard,p.id,'loyal');
 s.trust.push({observer:guard.id,subject:p.id,points:4},{observer:friend.id,subject:p.id,points:4});
 const target=captive(s,p,'captive');target.status='captive';target.role='captive';s.boards[p.level][p.pos].prisoner=target.id;p.keys=1;
 act(s,p,target,'free-prisoner');assert.equal(trustOf(s,guard.id,p.id),1);assert.equal(trustOf(s,friend.id,p.id),6);assert.equal(guard.departure.choice,'wants-leave');assert.ok(!followers(s,p).includes(guard));
 p.food=12;act(s,p,guard,'npc-let-go');assert.equal(guard.allyTo,null);assert.equal(guard.cargoOwner,p.id);assert.equal(guard.cargo.length,1);assert.equal(guard.protestCargo,true);assert.ok(!s.boards[p.level][p.pos].stash.some(x=>x.kind==='gem'&&x.groundStash));s.ap=1;assert.ok(!legalActions(s,p.id).some(a=>a.kind==='cargo-request'&&a.target===guard.id));
 assert.ok(companionReaction(guard,'monster-victory')>0);assert.ok(companionReaction(friend,'cruelty')<0);
});
test('courier credit remains separate; no unpaid new cargo but returned cargo can be collected',()=>{
 const{s,p}=make(),n=captive(s,p,'courier');p.gold=0;p.food=2;n.allyTo=p.id;n.loyalty=p.id;n.role='courier';n.courierFor=p.id;n.courierCredit=0;n.cargo=[{kind:'gem'}];n.cargoOwner=p.id;
 assert.ok(!followers(s,p).includes(n));assert.ok(!legalActions(s,p.id).some(a=>a.kind==='cargo-food'&&a.target===n.id));assert.ok(legalActions(s,p.id).some(a=>a.kind==='cargo-request'&&a.target===n.id));
 act(s,p,n,'cargo-request');assert.equal(n.cargo.length,0);assert.equal(p.gems,1);
});

test('same-room dismissal recovers only fitting cargo, overflow becomes public loot',()=>{
 const{s,p}=make(),n=captive(s,p,'carrier');n.courierFor=p.id;n.courierCredit=3;n.role='courier';n.cargoOwner=p.id;n.cargo=[{kind:'food'},{kind:'gem'}];
 p.food=0;p.strength=p.maxStrength=100;while(canReceive(p,{kind:'food'}))receive(p,{kind:'food'});p.food--;p.foodQuality?.pop();const before=p.food;act(s,p,n,'dismiss-courier');assert.equal(n.courierFor,null);assert.equal(p.food,before+1);assert.equal(n.cargo.length,0);assert.equal(n.cargoOwner,null);assert.ok(s.boards[p.level][p.pos].stash.some(x=>x.kind==='gem'&&x.groundStash&&!x.rewardOwners));
});
test('wage refusal is a single real turn; paid companion protests, voluntary ally watches if reluctant',()=>{
 const{s,p}=make(),n=captive(s,p,'paid');n.allyTo=p.id;n.loyalty=p.id;n.role='companion';companyContract(n,p.id,'paid');p.gold=10;p.payTurns=5;
 s.trust.push({observer:n.id,subject:p.id,points:5});act(s,p,n,'entourage-refuse-wages');assert.equal(p.gold,10);assert.equal(n.departure.choice,'wants-leave');assert.equal(trustOf(s,n.id,p.id),2);assert.ok(!followers(s,p).includes(n));
 const other=captive(s,p,'quiet');other.allyTo=p.id;other.loyalty=p.id;other.role='companion';other.hp=1;other.energy=0;other.strength=1;other.courage=0;companyContract(other,p.id,'loyal');
 assert.equal(viewFor(s,p.id).companyDetails.find(x=>x.name==='quiet').stance,'watching');
});


test('a real consultation costs one turn, individual caution warns against attacking a magical being, ignoring advice may trigger protest',()=>{
 const{s,p}=make(),n=captive(s,p,'cautious');n.allyTo=p.id;n.loyalty=p.id;n.role='companion';n.aggression=.1;n.courage=.2;companyContract(n,p.id,'loyal');
 s.trust.push({observer:n.id,subject:p.id,points:4});
 const foe=s.monsters.find(m=>m.species==='fairy'&&m.id!=='fairy-queen');assert.ok(foe);foe.level=p.level;foe.pos=p.pos;foe.hp=foe.maxHp=6;foe.disposition='friendly';discover(s,p);
 const consult=legalActions(s,p.id).find(a=>a.kind==='entourage-consult'&&a.target===n.id&&a.want===foe.id);assert.ok(consult);applyCore(s,p.id,consult);assert.equal(s.ap,0);assert.equal(n.companyConsultations[p.id].response,'against');
 s.ap=1;const attack=legalActions(s,p.id).find(a=>a.kind==='attack-magic'&&a.target===foe.id);assert.ok(attack);applyCore(s,p.id,attack);assert.equal(s.ap,0);assert.equal(trustOf(s,n.id,p.id),2);assert.equal(n.departure.reason,'protest');assert.ok(!followers(s,p).includes(n));
});
