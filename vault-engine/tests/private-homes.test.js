import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,legalActions,applyCore,viewFor,neighbors,canEnterRemoteQuest,FOREST_LEVEL} from '../rules.js';
import {HOME_TERRITORY_LEVEL} from '../private-homes.js';
import {executeBot} from '../ai.js';
import {contextActions} from '../../portal/vault-shift/context-actions.js';
import {repairStrandedExits,occupiedRoutesConnected} from '../rotation-navigation.js';

const make=(count=4,bots=false)=>createGame({seed:31,guidedOpening:'private-homes',freeRotation:true,fishingPassage:true,forestVillages:true,
 roster:Array.from({length:count},(_,i)=>({id:'P'+i,name:'Adventurer '+i,role:['warrior','mage','rogue','healer'][i],bot:bots}))});
function take(state,p,kind){
 state.turn=state.players.indexOf(p);state.ap=1;state.shifted=false;
 const action=legalActions(state,p.id).find(a=>a.kind===kind);
 assert.ok(action,kind);return applyCore(state,p.id,action);
}
function ready(state,p){state.turn=state.players.indexOf(p);state.ap=1;state.shifted=false;}

test('all four adventurers have distinct private homes in an unnumbered territory; not the Enchanted Forest',()=>{
 const s=make();assert.equal(s.homeTerritoryLevel,HOME_TERRITORY_LEVEL);
 assert.equal(new Set(s.players.map(p=>p.pos)).size,4);
 for(const p of s.players){
  assert.equal(p.level,HOME_TERRITORY_LEVEL);assert.equal(s.boards[p.level][p.pos].homeOwner,p.id);
  assert.equal(p.gold,0);assert.deepEqual(p.bags,[]);assert.equal(p.weapon,0);
  assert.deepEqual(neighbors(s,p.level,p.pos),[]);assert.equal(canEnterRemoteQuest(s,p),false);
  const v=viewFor(s,p.id);assert.equal(v.levelNames[p.level],'Home Territory');
  assert.equal(v.opening.stage,'home');assert.equal(v.opening.canSkip,false);
  assert.equal(v.boards[p.level].filter(t=>t.discovered).length,1);
  assert.equal(v.boards[p.level][p.pos].privateHome,true);
  for(const other of s.players.filter(q=>q!==p)){
   assert.equal(v.boards[p.level][other.pos].void,true);
   assert.equal(v.players.find(q=>q.id===other.id).pos,null);
  }
 }
});
test('rotation and departure are distinct turns; destination is the merchant in Home Territory',()=>{
 const s=make(2),p=s.players[0];ready(s,p);
 assert.ok(!legalActions(s,p.id).some(a=>a.kind==='leave-home'));
 assert.throws(()=>applyCore(s,p.id,{kind:'leave-home',to:s.opening.merchant}));
 const home=p.pos;take(s,p,'rotate');assert.equal(s.ap,0);assert.equal(p.pos,home);
 take(s,p,'leave-home');assert.equal(s.ap,0);
 assert.equal(p.level,FOREST_LEVEL);assert.equal(p.pos,s.opening.merchant);
 assert.equal(viewFor(s,p.id).levelNames[FOREST_LEVEL],'Home Territory');
 assert.equal(viewFor(s,p.id).opening.stage,'merchant');assert.equal(p.wildsUnlocked,false);
 assert.deepEqual(p.explored[HOME_TERRITORY_LEVEL],[]);
 ready(s,p);assert.equal(legalActions(s,p.id).some(a=>a.kind==='enter-wilds'),false);
 assert.throws(()=>applyCore(s,p.id,{kind:'move',to:home}));
});
test('other homes remain private after departure and cannot be entered through a forged move',()=>{
 const s=make(4),p=s.players[0],q=s.players[1];const home=q.pos;
 take(s,p,'rotate');take(s,p,'leave-home');ready(s,p);
 assert.throws(()=>applyCore(s,p.id,{kind:'leave-home',to:home}));
 assert.throws(()=>applyCore(s,p.id,{kind:'move',to:home}));
 const v=viewFor(s,p.id);assert.equal(v.boards[HOME_TERRITORY_LEVEL][home].void,true);
 assert.equal(v.players.find(x=>x.id===q.id).pos,null);
 ready(s,q);assert.equal(viewFor(s,p.id).players.find(x=>x.id===q.id).pos,null);
 assert.equal(viewFor(s,p.id).turnWatch.current.zone,'private');
 assert.equal(occupiedRoutesConnected(s,HOME_TERRITORY_LEVEL),true);
 repairStrandedExits(s);assert.deepEqual(neighbors(s,q.level,q.pos),[]);
});
test('solo bot exits the private home without getting stranded',()=>{
 let s=make(1,true);
 for(let i=0;i<4&&s.players[0].level===HOME_TERRITORY_LEVEL;i++)s=executeBot(s);
 assert.equal(s.players[0].level,FOREST_LEVEL);
});
test('legacy rotating-hub games retain existing starting coordinates',()=>{
 const s=createGame({seed:31,guidedOpening:'rotating-hub',freeRotation:true,roster:[{id:'P',name:'Legacy',role:'warrior'}]});
 assert.equal(s.players[0].level,FOREST_LEVEL);assert.equal(s.players[0].pos,s.opening.start);
 assert.equal(s.homeTerritoryLevel,undefined);
});

test('Enchanted Forest starts only after the merchant is paid and the traveler enters the portal',()=>{
 const s=make(1),p=s.players[0],o=s.opening;
 take(s,p,'rotate');take(s,p,'leave-home');take(s,p,'talk-merchant');
 function go(to){
  for(let i=0;i<6;i++){
   ready(s,p);const move=legalActions(s,p.id).find(a=>a.kind==='move'&&a.to===to);
   if(move){applyCore(s,p.id,move);return;}
   const back=legalActions(s,p.id).find(a=>a.kind==='merchant-return'&&a.to===to);
   if(back){applyCore(s,p.id,back);return;}
   take(s,p,'rotate');
  }
  assert.fail('No route to '+to);
 }
 go(o.forage);take(s,p,'forage-bag');take(s,p,'collect');
 if(p.spareWeapons.length)take(s,p,'equip-spare-weapon');
 go(o.merchant);ready(s,p);
 assert.equal(viewFor(s,p.id).levelNames[FOREST_LEVEL],'Home Territory');
 assert.equal(legalActions(s,p.id).some(a=>a.kind==='enter-wilds'),false);
 take(s,p,'pay-wilds');assert.equal(viewFor(s,p.id).levelNames[FOREST_LEVEL],'Home Territory');
 take(s,p,'enter-wilds');assert.equal(viewFor(s,p.id).levelNames[FOREST_LEVEL],'Enchanted Forest');
 assert.equal(p.pos,o.wilds);
});

// The rendered board must offer a real selectable destination after rotation.
test('home rotation reveals exactly one adjacent clickable exit without creating a public room',()=>{
 const s=make(4);const p=s.players[0];
 assert.equal(viewFor(s,p.id).boards[p.level].filter(t=>t.homeExit).length,0);
 take(s,p,'rotate');ready(s,p);
 const v=viewFor(s,p.id),board=v.boards[p.level],exit=board.find(t=>t.homeExit);
 assert.ok(exit,'the aligned home has a selectable adjacent exit');
 assert.equal(exit.id,p.pos+1);assert.equal(exit.frontier,true);
 assert.equal(s.boards[p.level][exit.id].void,true);
 const legal=legalActions(s,p.id),chosen=contextActions(legal,{tile:exit.id},{position:p.pos,board,currentFloor:true});
 assert.deepEqual(chosen,legal.filter(a=>a.kind==='leave-home'));
 assert.deepEqual(contextActions(legal,{tile:p.pos},{position:p.pos,board,currentFloor:true}),chosen);
 assert.equal(viewFor(s,s.players[1].id).boards[p.level].filter(t=>t.homeExit).length,0);
 take(s,p,'leave-home');assert.equal(viewFor(s,p.id).boards[HOME_TERRITORY_LEVEL].filter(t=>t.homeExit).length,0);
});
test('new adventurers have no carried possessions, no food and no coins',()=>{
 const s=make(4);
 for(const p of s.players){
  const v=viewFor(s,p.id).players.find(x=>x.id===p.id);
  assert.equal(v.food,0);assert.equal(v.gold,0);assert.equal(v.load.slots,0);
  assert.deepEqual(v.belongings.bags,[]);assert.deepEqual(v.belongings.hands.items,[]);
 }
});

test('a funded but exhausted private-home adventurer can pay and enter without compulsory weapon or bag',()=>{
 const s=make(1),p=s.players[0],o=s.opening;
 take(s,p,'rotate');take(s,p,'leave-home');take(s,p,'talk-merchant');
 Object.assign(p,{gold:3,strength:0,energy:0,food:7,foodQuality:[],bags:[6,12,6],forageBagFound:true,flasks:[{kind:'flask',known:true,contents:'healing-potion'}]});ready(s,p);
 const legal=legalActions(s,p.id);assert.ok(legal.some(a=>a.kind==='pay-wilds'&&a.give==='relic'));
 assert.doesNotMatch(JSON.stringify(viewFor(s,p.id).opening),/undefined/);
 assert.match(viewFor(s,p.id).opening.recoveryNotice,/energy.*strength|strength.*energy/i);
 assert.ok(legal.some(a=>a.kind==='return-home'));assert.ok(legal.some(a=>a.kind==='eat'));
 take(s,p,'pay-wilds');assert.equal(p.gold,2);assert.equal(p.wildsUnlocked,true);assert.equal(p.pos,o.merchant);
 take(s,p,'enter-wilds');assert.equal(p.pos,o.wilds);assert.equal(viewFor(s,p.id).levelNames[FOREST_LEVEL],'Enchanted Forest');
});
test('exhausted adventurer can return only to their own cottage, rest, preserve goods and leave again',()=>{
 const s=make(2),p=s.players[0],q=s.players[1],home=p.pos,other=q.pos;
 take(s,p,'rotate');take(s,p,'leave-home');take(s,p,'talk-merchant');
 Object.assign(p,{gold:3,food:7,strength:0,energy:0,bags:[6,12,6],wildsUnlocked:true});ready(s,p);
 assert.ok(legalActions(s,p.id).some(a=>a.kind==='return-home'));
 assert.throws(()=>applyCore(s,p.id,{kind:'move',to:other}));
 take(s,p,'return-home');assert.equal(p.pos,home);assert.equal(p.level,HOME_TERRITORY_LEVEL);assert.equal(p.gold,3);assert.equal(p.food,7);assert.equal(p.wildsUnlocked,true);
 assert.equal(q.pos,other);assert.equal(viewFor(s,p.id).boards[p.level][other].void,true);
 take(s,p,'rest-home');assert.equal(p.strength,p.maxStrength);assert.equal(p.energy,12);
 take(s,p,'rotate');take(s,p,'leave-home');assert.equal(p.pos,s.opening.merchant);assert.equal(p.gold,3);assert.equal(p.wildsUnlocked,true);
 ready(s,p);assert.ok(legalActions(s,p.id).some(a=>a.kind==='enter-wilds'));
});

test('a paid private-home adventurer can enter while another adventurer explores a safe spoke, then that adventurer can return',()=>{
 const s=make(2),p=s.players[0],q=s.players[1],o=s.opening;s.smartRotation=true;
 for(const player of [p,q]){take(s,player,'rotate');take(s,player,'leave-home');take(s,player,'talk-merchant');}
 function go(player,to){
  for(let i=0;i<6;i++){
   ready(s,player);const travel=legalActions(s,player.id).find(a=>['move','merchant-return'].includes(a.kind)&&a.to===to);
   if(travel){applyCore(s,player.id,travel);return;}
   take(s,player,'rotate');
  }
  assert.fail('No safe route '+to);
 }
 go(q,o.forage);p.gold=2;take(s,p,'pay-wilds');take(s,p,'enter-wilds');assert.equal(p.pos,o.wilds);
 go(q,o.merchant);assert.equal(q.pos,o.merchant);assert.equal(q.wildsUnlocked,false);
});
test('no money means no portal even in private-home campaigns; both currencies are separate legal choices when held',()=>{
 const s=make(1),p=s.players[0];
 take(s,p,'rotate');take(s,p,'leave-home');take(s,p,'talk-merchant');ready(s,p);
 assert.ok(!legalActions(s,p.id).some(a=>a.kind==='pay-wilds'||a.kind==='enter-wilds'));
 p.gold=1;p.mushrooms=[{contents:'common',known:true}];
 assert.deepEqual(legalActions(s,p.id).filter(a=>a.kind==='pay-wilds').map(a=>a.give).sort(),['mushroom','relic']);
});
