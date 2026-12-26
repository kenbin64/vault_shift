import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,viewFor,legalActions,applyCore,endTurn,discover,monsterActions,applyMonster} from '../rules.js';
import {adjacentRooms,restoreMana} from '../magic-vision.js';
import {receive,canReceive} from '../inventory.js';
function fixture(role='mage',count=2){
 const s=createGame({seed:19,startInForest:false,roster:[{id:'A',name:'Ada',role,race:'Human'},{id:'B',name:'Bea',role:'warrior',race:'Human'}].slice(0,count)}),p=s.players[0];p.level=1;p.pos=12;p.blade=true;discover(s,p);s.guards=[];s.monsters=s.monsters.filter(m=>m.level!==p.level||m.pos!==p.pos);return{s,p};
}
function action(s,p,kind,to){s.turn=s.players.indexOf(p);s.ap=1;const a=legalActions(s,p.id).find(x=>x.kind===kind&&(to===undefined||x.to===to));assert.ok(a,kind);applyCore(s,p.id,a);assert.equal(s.ap,0);}
test('mana scry spends three only on adjacent, private temporary, unchanged exploration and no passive recharge',()=>{
 const{s,p}=fixture(),q=s.players[1];s.alliances=[[p.id,q.id]];q.level=p.level;q.pos=p.pos;discover(s,q);
 const to=adjacentRooms(s.boards[p.level],p.pos).find(x=>!p.explored[p.level].includes(x)),far=s.boards[p.level].find(t=>!t.void&&t.id!==p.pos&&!adjacentRooms(s.boards[p.level],p.pos).includes(t.id)).id;
 const before=JSON.stringify(p.explored);p.mana=6;
 assert.throws(()=>applyCore(s,p.id,{kind:'scry-mana',to:far}));assert.equal(p.mana,6);
 action(s,p,'scry-mana',to);assert.equal(p.mana,3);assert.equal(viewFor(s,p.id).magicGlimpse.to,to);assert.equal(viewFor(s,q.id).magicGlimpse,null);assert.equal(JSON.stringify(p.explored),before);assert.equal(viewFor(s,p.id).boards[p.level][to].discovered,false);
 endTurn(s);assert.equal(p.mana,3);action(s,p,'end');assert.equal(viewFor(s,p.id).magicGlimpse,null);
 action(s,p,'scry-mana',to);assert.equal(p.mana,0);s.ap=1;assert.ok(!legalActions(s,p.id).some(a=>a.kind==='scry-mana'));endTurn(s);assert.equal(p.mana,0);
});
test('single use scry relic is carried traded/dropped by ordinary inventory and no nonmagic mana',()=>{
 const{s,p}=fixture('warrior',1),to=adjacentRooms(s.boards[p.level],p.pos)[0];
 assert.equal(p.maxMana,0);assert.equal(restoreMana(p,8),0);assert.ok(receive(p,{kind:'scry-relic'}));assert.ok(receive(p,{kind:'mana-crystal'}));
 action(s,p,'scry-relic',to);assert.equal(p.scryRelics,0);s.ap=1;assert.ok(!legalActions(s,p.id).some(a=>a.kind==='scry-relic'||a.kind==='scry-mana'||a.kind==='use-mana-crystal'));
 action(s,p,'drop-mana-crystal');assert.equal(p.manaCrystals,0);assert.ok(s.boards[p.level][p.pos].stash.some(x=>x.kind==='mana-crystal'&&x.groundStash));
 p.food=100;assert.equal(canReceive(p,{kind:'scry-relic'}),false);
});
test('finite crystal recovery, potion replenishes, no duplication or refill at full',()=>{
 const{s,p}=fixture('mage',1);p.mana=0;assert.ok(receive(p,{kind:'mana-crystal'}));action(s,p,'use-mana-crystal');assert.equal(p.mana,8);assert.equal(p.manaCrystals,0);
 endTurn(s);assert.equal(p.mana,8);assert.ok(receive(p,{kind:'flask',contents:'healing-potion',known:true}));action(s,p,'drink');assert.equal(p.mana,p.maxMana);
 assert.ok(receive(p,{kind:'mana-crystal'}));s.ap=1;assert.ok(!legalActions(s,p.id).some(a=>a.kind==='use-mana-crystal'));assert.equal(p.manaCrystals,1);
});
test('Ankh warning is passive adjacent boolean, no map reveal or precise contents',()=>{
 const{s,p}=fixture(),to=adjacentRooms(s.boards[p.level],p.pos)[0],far=s.boards[p.level].find(t=>!t.void&&t.id!==p.pos&&!adjacentRooms(s.boards[p.level],p.pos).includes(t.id)).id;
 s.boards[p.level][to].trap={kind:'pit',sprung:false};s.boards[p.level][far].trap={kind:'pit',sprung:false};assert.deepEqual(viewFor(s,p.id).ankhWarnings,[]);
 p.ankh=true;const v=viewFor(s,p.id);assert.ok(v.ankhWarnings.some(x=>x.to===to&&x.warning===true));assert.ok(!v.ankhWarnings.some(x=>x.to===far));assert.ok(v.ankhWarnings.every(x=>Object.keys(x).length===2));assert.equal(s.ap,1);assert.equal(v.boards[p.level][to].discovered,false);
});
test('seeded public crystal total finite and deterministic; unique Seer Stone still works beyond adjacent',()=>{
 const{s,p}=fixture('mage',1),count=s.boards.flat().flatMap(t=>t.stash).filter(x=>x.kind==='mana-crystal').length;assert.ok(count>=18);assert.equal(fixture('mage',1).s.boards.flat().flatMap(t=>t.stash).filter(x=>x.kind==='mana-crystal').length,count);
 p.seerStone=true;const far=s.boards[p.level].find(t=>!t.void&&t.id!==p.pos&&!adjacentRooms(s.boards[p.level],p.pos).includes(t.id)).id;action(s,p,'scry',far);assert.equal(p.vision.pos,far);
});

test('magical creatures grant mana only through actual limited blessings, do not passively recharge',()=>{
 const{s,p}=fixture('mage',1),n=s.monsters.find(m=>m.species==='fairy');assert.ok(n);n.level=p.level;n.pos=p.pos;n.mana=3;n.maxMana=8;n.hp=n.maxHp=6;n.disposition='friendly';n.lastMagicRound=-5;p.mana=0;s.trust.push({observer:n.id,subject:p.id,points:8});
 assert.ok(monsterActions(s,n).some(a=>a.kind==='bless'&&a.target===p.id));applyMonster(s,n.id,{kind:'bless',target:p.id});assert.equal(p.mana,4);assert.equal(n.mana,1);applyMonster(s,n.id,{kind:'wait'});assert.equal(n.mana,1);
});
test('visible loose mana crystal can be consumed in one turn even when bag full, no remote consumption',()=>{
 const{s,p}=fixture('mage',1);p.mana=0;p.food=100;
 const tile=s.boards[p.level][p.pos],number=tile.stash.filter(x=>x.kind==='mana-crystal').length;
 assert.ok(number>0);assert.equal(canReceive(p,{kind:'mana-crystal'}),false);
 action(s,p,'use-mana-crystal-here');assert.equal(p.mana,8);assert.equal(p.manaCrystals,0);assert.equal(tile.stash.filter(x=>x.kind==='mana-crystal').length,number-1);
 tile.stash=tile.stash.filter(x=>x.kind!=='mana-crystal');p.mana=0;const adjacent=adjacentRooms(s.boards[p.level],p.pos)[0];s.boards[p.level][adjacent].stash.push({kind:'mana-crystal',groundStash:true});s.ap=1;
 assert.ok(!legalActions(s,p.id).some(a=>a.kind==='use-mana-crystal-here'));assert.throws(()=>applyCore(s,p.id,{kind:'use-mana-crystal-here'}));
});
