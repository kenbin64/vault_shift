import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,discover,legalActions,viewFor} from '../rules.js';
import {executeTurn} from '../ai.js';
import {battlePreview,battleChoices,battleOutcome,diceSummary} from '../../portal/vault-shift/battle-ui-core.js';

function fixture(){
 const s=createGame({startInForest:false,seed:88,roster:[{id:'A',name:'Ada',role:'warrior'},{id:'B',name:'Bea',role:'mage'},{id:'C',name:'Cy',role:'rogue'}]});
 const [p,b,c]=s.players,g=s.guards.find(n=>n.level===3);
 p.level=g.level;p.pos=g.a;b.level=p.level;b.pos=p.pos;
 p.hp=p.maxHp=30;p.strength=p.maxStrength=14;p.weapon=3;p.weaponIntegrity=80;
 g.hp=g.maxHp=50;discover(s,p);discover(s,b);
 p.appearance.hair='#8844BB';p.appearance.glasses=true;p.gold=19;
 const action=legalActions(s,p.id).find(a=>a.kind==='guard-attack'&&a.target===g.id);
 assert.ok(action);return {s,p,b,c,g,action};
}
test('head-on preview uses visible customized models without resolving a roll or spending a turn',()=>{
 const {s,p,g,action}=fixture(),snapshot=structuredClone(s),v=viewFor(s,p.id);
 const look=battlePreview(v,p.id,action);
 assert.equal(look.source.appearance.hair,p.appearance.hair);
 assert.equal(look.source.color,p.color);assert.equal(look.target.id,g.id);
 assert.equal(look.target.npcType,'guard');assert.equal(look.source.weapon,3);
 assert.equal(battlePreview(v,p.id,{kind:'move',target:g.id}),null);
 assert.equal(battlePreview(v,p.id,{kind:'guard-attack',target:'never-visible'}),null);
 assert.equal(battlePreview(viewFor(s,'C'),'C',action),null);
 assert.deepEqual(s,snapshot);assert.equal(v.battleReport,null);
});
test('authoritative ordered strikes preserve actual roll, damage, customization and HP',()=>{
 const {s,p,g,action}=fixture(),next=executeTurn(s,p.id,action),actor=next.players[0];
 const {strikes,serial}=viewFor(next,p.id).battleReport;
 assert.equal(serial,1);assert.equal(strikes.length,2);
 const [out,incoming]=strikes;
 assert.equal(out.source.id,p.id);assert.equal(out.target.id,g.id);
 assert.equal(out.roll.roll,actor.lastRoll.roll);assert.deepEqual(out.roll.dice,actor.lastRoll.dice);
 assert.equal(out.applied,actor.lastRoll.applied);assert.equal(out.before,50);assert.equal(out.after,next.guards.find(n=>n.id===g.id).hp);
 assert.equal(incoming.source.id,g.id);assert.equal(incoming.target.id,p.id);
 assert.equal(incoming.roll.roll,actor.lastIncoming.roll);assert.deepEqual(incoming.roll.dice,actor.lastIncoming.dice);
 assert.equal(incoming.before,30);assert.equal(incoming.after,actor.hp);assert.equal(incoming.applied,30-actor.hp);
 assert.equal(out.source.appearance.glasses,true);assert.equal(out.source.color,p.color);assert.ok(!('gold' in out.source));
 assert.match(diceSummary(incoming),/d20/);assert.equal(battleOutcome(out),out.roll.hit?(out.applied===0?'Deflected':out.roll.critical?'Critical hit':'Hit'):'Miss');
 assert.equal(next.committedActions,1);
});
test('battle evidence is private to event-time and current permitted viewers',()=>{
 const {s,p,b,c,action}=fixture(),next=executeTurn(s,p.id,action);
 assert.ok(viewFor(next,b.id).battleReport);assert.equal(viewFor(next,c.id).battleReport,null);
 const moved=next.players.find(n=>n.id===b.id);moved.level=c.level;moved.pos=c.pos;
 assert.equal(viewFor(next,b.id).battleReport,null);
 const late=next.players.find(n=>n.id===c.id);late.level=p.level;late.pos=p.pos;
 assert.equal(viewFor(next,c.id).battleReport,null);
 assert.ok(!('battleEvents' in viewFor(next,p.id)));
});
test('an armed bonus action still reports the actual surviving guard counterattack in that same turn',()=>{
 const {s,p,g,action}=fixture();p.turnTokens=1;
 const first=executeTurn(s,p.id,{...action,useTurnToken:true});
 assert.equal(first.players[0].pendingGuardCounter,undefined);
 const firstStrikes=viewFor(first,p.id).battleReport.strikes;
 assert.equal(firstStrikes.length,2);assert.equal(firstStrikes[1].source.id,g.id);
 assert.equal(firstStrikes[1].after,first.players[0].hp);assert.equal(first.committedActions,1);assert.equal(first.turn,0);
 const a=legalActions(first,p.id).find(a=>a.kind==='guard-attack'&&a.target===g.id);assert.ok(a);
 const second=executeTurn(first,p.id,a);const strikes=viewFor(second,p.id).battleReport.strikes;
 assert.equal(strikes.length,2);assert.equal(strikes[1].source.id,g.id);assert.equal(second.committedActions,2);
 assert.equal(strikes[1].before,first.players[0].hp);assert.equal(strikes[1].after,second.players[0].hp);
});
test('follow-up menu offers only legal actions for the real opponent and never spectator controls',()=>{
 const {s,p,g,action}=fixture(),next=executeTurn(s,p.id,action),report=viewFor(next,p.id).battleReport;
 const choices=[action,{kind:'guard-attack',target:'unrelated'},{kind:'spare-guard',target:g.id},{kind:'eat'},{kind:'heal',target:p.id},{kind:'heal',target:'B'},{kind:'move',to:1}];
 assert.deepEqual(battleChoices(choices,report,p.id),[choices[0],choices[2],choices[3],choices[4]]);
 assert.deepEqual(battleChoices(choices,report,'B'),[]);
});

test('hostile monster responds to the current player before the next multiplayer turn',()=>{
 const s=createGame({startInForest:false,seed:88,roster:[{id:'A',name:'Ada',role:'warrior'},{id:'B',name:'Bea',role:'warrior'}]}),p=s.players[0];
 const m=s.monsters.find(n=>n.level===1&&n.type!=='boss'&&n.hp>0);assert.ok(m);
 p.level=m.level;p.pos=m.pos;p.hp=p.maxHp=40;p.strength=p.maxStrength=16;p.weapon=2;p.weaponIntegrity=80;
 m.hp=m.maxHp=50;m.awake=true;m.disposition='active';m.aggression=1;m.courage=1;
 discover(s,p);s.guards=s.guards.filter(n=>n.level!==p.level);
 const a=legalActions(s,p.id).find(x=>x.kind==='attack'&&x.target===m.id);assert.ok(a);
 const next=executeTurn(s,p.id,a);const reply=viewFor(next,p.id).battleReport;
 assert.equal(next.committedActions,1);assert.equal(next.turn,1);assert.ok(reply.strikes.some(x=>x.source.id===m.id&&x.target.id===p.id));assert.equal(next.monsters.find(x=>x.id===m.id).lastResponseRound,s.round);
});
