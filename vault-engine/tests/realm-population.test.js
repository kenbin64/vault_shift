import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,discover,legalActions,viewFor} from '../rules.js';
import {executeTurn} from '../ai.js';
import {createCourtGuests,upgradeCourtTokens,invite,finishCourtDance,duration} from '../court.js';
import {installRealmPopulation} from '../realm-population.js';
const make=(seed=11)=>createGame({seed,startInForest:false,roster:[{id:'A',name:'Ada',role:'warrior',race:'Human',sex:'Male'},{id:'B',name:'Bea',role:'warrior',race:'Human',sex:'Female'}]});
const board=s=>{const p=s.players[0];p.level=4;p.pos=24;p.mask=3;p.gold=20;discover(s,p);s.turn=0;s.ap=1;return p;};
test('fresh realms provide four optional inhabitants in each castle and additional finite everyday supplies, without changing locks',()=>{
 const s=make();for(let level=3;level<6;level++)assert.equal(s.prisoners.filter(n=>n.level===level&&n.courtClass).length,4);
 const before=s.boards.map(b=>b.map(t=>({len:t.stash.length,truth:[t.mask,t.rotation,t.weapon,t.spell,t.armor,t.prisoner,t.grandChamber,t.runeGate,t.trap]})));
 assert.equal(installRealmPopulation(s),false);
 for(let l=0;l<6;l++){let added=0;for(const t of s.boards[l]){const old=before[l][t.id];assert.deepEqual([t.mask,t.rotation,t.weapon,t.spell,t.armor,t.prisoner,t.grandChamber,t.runeGate,t.trap],old.truth);if(t.stash.length>old.len){assert.equal(t.stash.length-old.len,1);assert.ok(!t.grandChamber&&!t.runeGate&&!t.trap);assert.ok(['food','flask','relic'].includes(t.stash.at(-1).kind));added++;}}assert.ok(added<=4);}
});
test('King is only published once discovered, is alive, and is never an attack action',()=>{
 const s=make(),p=s.players[0],king=s.monsters.find(m=>m.id==='boss');assert.ok(!viewFor(s,p.id).monsters.some(m=>m.id==='boss'));
 p.level=king.level;p.pos=king.pos;discover(s,p);
 assert.ok(viewFor(s,p.id).monsters.some(m=>m.id==='boss'&&m.hp>0));
 assert.ok(!legalActions(s,p.id).some(a=>a.target==='boss'&&['attack','cast-relic','subdue-enemy'].includes(a.kind)));
});
test('either gender may claim either token, but a claimant cannot get a second after jewel is consumed',()=>{
 const s=make(),[p,q]=s.players;p.mask=q.mask=3;p.bot=q.bot=true;
 const female=s.guests.findIndex(g=>g.sex==='Female'&&g.jewelHolder),male=s.guests.findIndex(g=>g.sex==='Male'&&g.jewelHolder);
 assert.ok(invite(s,p,female,0));assert.ok(finishCourtDance(s,p,duration));p.jewel=false;
 assert.equal(invite(s,p,male,0),false);assert.ok(invite(s,q,male,0));assert.ok(finishCourtDance(s,q,duration));
 assert.equal(s.guests.filter(g=>g.jewelGiven).length,2);
});
test('legacy single-token roster expands without changing the existing token award or guest index',()=>{
 const s=make();s.guests=createCourtGuests(11).slice(0,6);s.guests.forEach((g,i)=>{g.jewelHolder=i===2;g.jewelGiven=i===2;delete g.questionSuspicious;});
 s.players[0].jewel=true;s.players[0].danced=true;
 assert.ok(upgradeCourtTokens(s));assert.equal(s.guests.length,8);assert.equal(s.guests.filter(g=>g.jewelHolder).length,2);assert.equal(s.guests[2].jewelGiven,true);assert.equal(s.players[0].courtTokenClaimed,true);assert.equal(upgradeCourtTokens(s),false);
});
test('suspect question waits for explicit payment or refusal and consumes exactly one turn',()=>{
 let s=make(),p=board(s),to=s.guests.findIndex(g=>g.questionSuspicious),gold=p.gold;
 s=executeTurn(s,'A',{kind:'question-dancer',to});p=s.players[0];assert.equal(s.turn,0);assert.equal(s.committedActions,0);assert.equal(p.gold,gold);assert.ok(p.courtQuestion);
 const price=p.courtQuestion.price;assert.ok(legalActions(s,'A').every(a=>['court-pay','court-refuse'].includes(a.kind)));assert.throws(()=>executeTurn(s,'A',{kind:'end'}));
 s=executeTurn(s,'A',{kind:'court-pay',to});assert.equal(s.committedActions,1);assert.equal(s.players[0].gold,gold-price);assert.equal(s.turn,1);
 let r=make();p=board(r);to=r.guests.findIndex(g=>g.questionSuspicious);r=executeTurn(r,'A',{kind:'question-dancer',to});r=executeTurn(r,'A',{kind:'court-refuse',to});
 assert.equal(r.players[0].jailTurns,0);assert.deepEqual(r.players[0].castleAlert,{source:r.guests[to].id,level:4,pos:24});assert.equal(r.committedActions,1);
});
test('ordinary dancer clue offer is optional, truthful, and costs nothing until acceptance',()=>{
 let s=make(),p=board(s),to=s.guests.findIndex(g=>!g.questionSuspicious&&!g.jewelHolder);s.guests[to].recognition=1;
 s=executeTurn(s,'A',{kind:'question-dancer',to});assert.equal(s.players[0].gold,20);assert.equal(s.players[0].courtQuestion.kind,'clue');
 const price=s.players[0].courtQuestion.price;s=executeTurn(s,'A',{kind:'court-pay',to});assert.equal(s.players[0].gold,20-price);assert.ok(s.guests.some(g=>g.jewelHolder&&s.players[0].ballMessage.includes(g.ornament)));assert.equal(s.committedActions,1);
});

test('insufficient funds cannot be accepted as a bribe; refusal never charges',()=>{
 let s=make(),p=board(s),to=s.guests.findIndex(g=>g.questionSuspicious);p.gold=0;
 s=executeTurn(s,'A',{kind:'question-dancer',to});
 assert.deepEqual(legalActions(s,'A'),[{kind:'court-refuse',to}]);
 assert.throws(()=>executeTurn(s,'A',{kind:'court-pay',to}));
 s=executeTurn(s,'A',{kind:'court-refuse',to});assert.equal(s.players[0].gold,0);assert.equal(s.committedActions,1);
});
test('ordinary information offer can be declined safely without paying or revealing a clue',()=>{
 let s=make(),p=board(s),to=s.guests.findIndex(g=>!g.questionSuspicious&&!g.jewelHolder);s.guests[to].recognition=1;
 s=executeTurn(s,'A',{kind:'question-dancer',to});s=executeTurn(s,'A',{kind:'court-refuse',to});assert.equal(s.players[0].gold,20);assert.equal(s.players[0].jailTurns,0);assert.equal(s.committedActions,1);assert.ok(!s.guests.some(g=>g.jewelHolder&&s.players[0].ballMessage.includes(g.ornament)));
});
