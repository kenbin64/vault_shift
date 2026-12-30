import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,viewFor,legalActions,applyCore,neighbors,discover} from '../rules.js';
import {executeTurn,dismissDialogueTurn} from '../ai.js';
import {inventoryStats} from '../inventory.js';
import {saveNote,pruneNotes,visitNote} from '../journal.js';

const make=()=>createGame({seed:88,startInForest:false,roster:[{id:'A',name:'Ada',role:'warrior'},{id:'B',name:'Bea',role:'warrior'}]});
test('the actual lockkeeper purchase creates a private note, requires one acknowledgement, and removes it only upon fulfillment',()=>{
 let s=make();const before=inventoryStats(s.players[0]);
 const buy=legalActions(s,'A').find(a=>a.kind==='buy-information');
 assert.ok(buy);s=executeTurn(s,'A',buy,{holdTurn:true});const p=s.players[0];
 assert.equal(s.ap,0);assert.equal(s.dialogueTurn,'A');assert.equal(s.committedActions,1);assert.equal(p.hints.length,1);
 const note=p.hints[0];assert.equal(note.fulfill.kind,'blade-door');assert.deepEqual(viewFor(s,'A').players[0].hints,[{source:note.source,text:note.text}]);
 assert.equal(viewFor(s,'B').players[0].hints,undefined);
 assert.equal(inventoryStats(p).capacity,before.capacity);
 assert.throws(()=>dismissDialogueTurn(s,'B',{acknowledge:true}));
 s=dismissDialogueTurn(s,'A',{acknowledge:true});
 assert.equal(s.committedActions,1);assert.equal(s.players[s.turn].id,'B');assert.equal(viewFor(s,'A').players[0].hints.length,1);
 assert.ok(viewFor(s,'A').log.includes('Ada: So be it.'));assert.ok(!viewFor(s,'B').log.includes('Ada: So be it.'));
 const player=s.players[0];s.turn=0;
 // Preserve actual lock logic: solve the six dials via legal actions, then open the indicated door.
 for(let i=0;i<6;i++)while(player.hex.turns[i]){s.ap=1;applyCore(s,'A',{kind:'turn-lock',to:i});assert.equal(player.hints.length,1);}
 s.ap=1;applyCore(s,'A',{kind:'open-hex',to:note.fulfill.door});assert.equal(player.hints.length,0);
});
test('journal preserves unfulfilled and legacy notes indefinitely, consumes no inventory, and hides private objective coordinates',()=>{
 const s=make(),[p,q]=s.players;const before=inventoryStats(p);p.hints=[{source:'Legacy',text:'A note from an old campaign.'}];
 for(let i=0;i<20;i++)saveNote(p,'Guide','note '+i,visitNote({level:1,pos:1}));
 saveNote(p,'Guide','different clue',visitNote({level:1,pos:2}));
 assert.deepEqual(inventoryStats(p),before);
 assert.equal(p.hints.length,22);s.turn=1;assert.equal(viewFor(s,p.id).players[0].hints.length,22);assert.ok(!JSON.stringify(viewFor(s,p.id).players[0].hints).includes('fulfill'));
 assert.equal(viewFor(s,q.id).players[0].hints,undefined);
 p.level=1;p.pos=1;pruneNotes(s,p,{kind:'move',actor:p.id});assert.deepEqual(p.hints.map(n=>n.text),['A note from an old campaign.','different clue']);
});
test('a paid noble direction stays saved when turn ends, until actual matching destination entry',()=>{
 const s=make(),p=s.players[0],n=s.prisoners.find(n=>n.courtClass==='noble');s.guards=[];p.level=n.level;p.pos=n.pos;discover(s,p);
 s.monsters=s.monsters.filter(m=>m.id==='boss'||m.level!==p.level||m.pos!==p.pos);n.inventory={wallet:0,bags:[{capacity:8,contents:[]}]};p.gold=12;
 const adjacent=neighbors(s,p.level,p.pos)[0];assert.ok(Number.isInteger(adjacent));s.boards[p.level][adjacent].weapon=9;p.explored[p.level]=[p.pos];
 const a=legalActions(s,p.id).find(a=>a.kind==='buy-information'&&a.target===n.id);assert.ok(a);applyCore(s,p.id,a);
 assert.equal(p.gold,11);assert.equal(p.hints.length,1);const target=p.hints[0].fulfill;
 assert.equal(target.pos,adjacent);
 s.monsters=s.monsters.filter(m=>m.id==='boss'||m.level!==p.level||m.pos!==target.pos);s.boards[p.level][target.pos].trap=null;
 s.ap=1;const move=legalActions(s,p.id).find(a=>a.kind==='move'&&a.to===target.pos);assert.ok(move);applyCore(s,p.id,move);assert.equal(p.hints.length,0);
});
test('a paid masquerade clue becomes a private note and disappears once the royal jewel is earned',()=>{
 const s=make(),p=s.players[0];p.level=4;p.pos=24;p.mask=3;p.gold=12;discover(s,p);
 const guest=s.guests.findIndex(g=>!g.questionSuspicious&&!g.jewelHolder&&g.recognition>=.35);assert.notEqual(guest,-1);
 const question=legalActions(s,p.id).find(a=>a.kind==='question-dancer'&&a.to===guest);assert.ok(question);applyCore(s,p.id,question);
 const pay=legalActions(s,p.id).find(a=>a.kind==='court-pay');assert.ok(pay);applyCore(s,p.id,pay);
 assert.equal(p.hints.length,1);assert.match(p.hints[0].text,/royal trust/);assert.equal(viewFor(s,'B').players[0].hints,undefined);
 const actualHolder=s.guests.findIndex(g=>g.jewelHolder&&!g.jewelGiven);
 s.ap=1;applyCore(s,p.id,{kind:'ask-dance',to:actualHolder});assert.equal(p.hints.length,1);
 s.clock=(p.dance.start??0)+30000;s.ap=1;applyCore(s,p.id,{kind:'finish-dance'});
 assert.equal(p.jewel,true);assert.equal(p.hints.length,1);assert.equal(p.hints[0].fulfill.kind,'gears');
});
