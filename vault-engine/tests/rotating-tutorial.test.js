import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,legalActions,applyCore,viewFor,FOREST_LEVEL,neighbors} from '../rules.js';
import {rotateMask} from '../public/hex.js';
const make=(roles=['warrior'])=>createGame({seed:31,guidedOpening:'rotating-hub',roster:roles.map((role,i)=>({id:'P'+i,name:'Player '+i,role}))});
function act(s,i,kind,to){
 s.turn=i;s.ap=1;s.shifted=false;
 const p=s.players[i],a=legalActions(s,p.id).find(x=>x.kind===kind&&(to===undefined||x.to===to));
 assert.ok(a,kind+' at '+p.pos+' toward '+to);
 applyCore(s,p.id,a);
}
function go(s,i,to){s.turn=i;s.ap=1;s.shifted=false;
 for(let n=0;n<6&&!legalActions(s,s.players[i].id).some(a=>a.kind==='move'&&a.to===to);n++){act(s,i,'rotate',s.players[i].pos);s.ap=1;s.shifted=false;}
 act(s,i,'move',to);s.ap=1;s.shifted=false;
}
test('rotating merchant clearing has one trail; all safe spokes reachable by occupied rotation; portal stays paid',()=>{
 const s=make(),p=s.players[0],o=s.opening,board=s.boards[FOREST_LEVEL];
 const one=()=>assert.equal(rotateMask(board[o.merchant].mask,board[o.merchant].rotation).toString(2).split('1').length-1,1);
 act(s,0,'skip-intro');go(s,0,o.merchant);one();
 for(const to of o.safe.filter(x=>x!==o.merchant&&x!==o.start)){go(s,0,to);one();go(s,0,o.merchant);}
 assert.equal(legalActions(s,p.id).some(a=>a.kind==='enter-wilds'),false);
 assert.ok(!neighbors(s,FOREST_LEVEL,o.merchant).includes(o.wilds));
});
test('another adventurer cannot strand a player on a training spoke; both return safely',()=>{
 const s=make(['warrior','mage']),o=s.opening;
 for(let i=0;i<2;i++){act(s,i,'skip-intro');go(s,i,o.merchant);}
 s.turn=0;s.ap=1;go(s,0,o.forage);
 s.turn=1;s.ap=1;assert.ok(!legalActions(s,'P1').some(a=>a.kind==='rotate'));assert.ok(legalActions(s,'P1').some(a=>a.kind==='move'&&a.to===o.forage));
 go(s,1,o.forage);go(s,0,o.merchant);go(s,1,o.merchant);
 s.turn=1;s.ap=1;assert.ok(legalActions(s,'P1').some(a=>a.kind==='rotate'&&a.to===o.merchant));
});
test('each starting adventurer earns a private basic kit and two coins; shared supplies remain finite',()=>{
 const s=make(['warrior','mage','healer','rogue']),o=s.opening;
 for(let i=0;i<4;i++){act(s,i,'skip-intro');go(s,i,o.merchant);}
 s.turn=0;s.ap=1;go(s,0,o.forage);
 for(let i=1;i<4;i++){s.turn=i;s.ap=1;go(s,i,o.forage);}
 for(let i=0;i<4;i++){
  s.turn=i;s.ap=1;act(s,i,'forage-bag');act(s,i,'collect');const p=s.players[i];
  assert.ok(p.bags.length);assert.ok(p.gold>=2);assert.ok(p.food>=2);assert.ok(p.flasks.some(f=>f.contents==='healing-potion'));
  if(!['mage','healer'].includes(p.role)){assert.equal(p.weapon,0);assert.deepEqual(p.spareWeapons,[1]);act(s,i,'equip-spare-weapon');assert.equal(s.ap,0);}assert.ok(['mage','healer'].includes(p.role)?p.spell===1:p.weapon===1);
  assert.ok(!viewFor(s,p.id).boards[FOREST_LEVEL][o.forage].starterBagAvailable);
  go(s,i,o.merchant);
 }
});
