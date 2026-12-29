import test from 'node:test';import assert from 'node:assert/strict';import {registerHooks} from 'node:module';
import {createGame,discover,legalActions,roomLootClaim} from '../rules.js';
import {newClaim,respond,planClaim,beginRolls,rollClaim,settleRolls} from '../loot-claims.js';
registerHooks({resolve(id,ctx,next){if(id==='cloudflare:workers')return {shortCircuit:true,url:'data:text/javascript,export class DurableObject {constructor(ctx,env){this.ctx=ctx;this.env=env}}'};return next(id,ctx);}});
const {VaultRoom}=await import('../../vault-room.js');
function setup({water=false,kind='relic',privateReward=false}={}){
 const roster=['A','B','C'].map(id=>({id,name:id,role:'warrior',race:'Human'}));const game=createGame({seed:86,startInForest:false,roster}); const [a,b,c]=game.players;
 for(const p of [a,b]){p.level=1;p.pos=8;p.gold=0;discover(game,p);}
 c.gold=0;game.guards=game.guards.filter(x=>x.level!==1);game.monsters=game.monsters.filter(x=>x.level!==1);game.turn=0;game.ap=1;game.sharedLootClaims=true;
 const t=game.boards[1][8];Object.assign(t,{gold:0,weapon:0,spell:0,armor:0,key:false,flask:null,food:false,bags:[],alliedChests:[],stash:[{kind,qty:1,...(kind==='weapon'?{rank:1}:{}),...(privateReward?{rewardOwners:['A']}:{}),groundStash:true}]});
 if(water)b.flasks.push({contents:'fairy-water',known:true});
 let data={code:'AABBCCDDEE',host:'A',roster,game,deadline:Date.now()+900000};const sockets=roster.map(({id})=>{let attachment={id,code:data.code};return{messages:[],serializeAttachment(x){attachment=x;},deserializeAttachment(){return attachment;},send(raw){this.messages.push(JSON.parse(raw));},close(){}}});
 const storage={get:()=>structuredClone(data),put:(_,v)=>{data=structuredClone(v);},getAlarm:()=>null,setAlarm(){},deleteAlarm(){}};const room=new VaultRoom({storage,getWebSockets:()=>sockets},{});
 const send=(i,m)=>room.webSocketMessage(sockets[i],JSON.stringify(m));return {get data(){return data},sockets,room,send};
}
const start=x=>x.send(0,{type:'action',revision:x.data.game.revision,action:{kind:'grab-item',target:'stash-0'}});
const reply=(x,i,response)=>x.send(i,{type:'loot-claim-response',id:x.data.lootClaim.id,response});
const roll=(x,i)=>x.send(i,{type:'loot-claim-roll',id:x.data.lootClaim.id});
const prompt=(x,i)=>x.sockets[i].messages.findLast(m=>m.type==='state')?.lootClaimPrompt;
const gold=x=>x.data.game.players.map(p=>p.gold);
test('contested loot restricts bulk and alternate transfer; one initiating turn, no out-of-turn action, remote viewer cannot claim',async()=>{
 const x=setup();assert.equal(legalActions(x.data.game,'A').some(a=>a.kind==='collect'),false);assert.deepEqual(roomLootClaim(x.data.game,'A','stash-0').players,['A','B']);
 await start(x);assert.equal(x.data.game.committedActions,1);assert.equal(x.data.game.ap,0);assert.deepEqual(prompt(x,2),{waiting:true});
 await reply(x,2,'claim');assert.equal(x.data.lootClaim.responses.C,undefined);
 await reply(x,0,'claim');await reply(x,0,'pass');assert.equal(x.data.lootClaim.responses.A,'claim');
 await reply(x,1,'pass');assert.deepEqual(gold(x),[1,0,0]);assert.equal(x.data.lootClaim,undefined);assert.equal(x.data.game.committedActions,1);assert.equal(x.data.game.turn,1);assert.equal(x.data.game.ap,1);
});
test('known fairy water winner consumes exactly one and ordinary water cannot gain priority',async()=>{
 const x=setup({water:true});x.data.game.players[0].flasks.push({contents:'water',known:true});x.data.game.players[1].flasks.push({contents:'fairy-water',known:true});
 await start(x);assert.equal(prompt(x,0).canUseWater,false);assert.equal(prompt(x,1).canUseWater,true);await reply(x,0,'fairy-water');assert.equal(x.data.lootClaim.responses.A,undefined);
 await reply(x,0,'claim');await reply(x,1,'fairy-water');assert.deepEqual(gold(x),[0,1,0]);assert.equal(x.data.game.players[1].flasks.filter(f=>f.contents==='fairy-water').length,1);assert.equal(x.data.game.players[0].flasks.at(-1).contents,'water');assert.equal(x.data.game.committedActions,1);
});
test('ordinary disputed rolls once each, tie by turn order, no rolls for sole claimant or priority claim',()=>{
 const q=newClaim({id:'1',from:'B',key:'stash-0',item:'relic',players:['B','A'],deadline:100});
 respond(q,'B','claim',false);respond(q,'A','claim',false);let calls=0;const die=()=>{calls++;return 12;};
 assert.deepEqual(planClaim(q,()=>true,()=>false),{rollers:['B','A']});assert.equal(calls,0);
 const single=structuredClone(q);single.responses.A='pass';assert.equal(planClaim(single,()=>true,()=>false).winner,'B');
 const priority=structuredClone(q);priority.responses.A='fairy-water';priority.responses.B='fairy-water';assert.deepEqual(planClaim(priority,()=>true,()=>true),{winner:'B',fairy:true,rolls:[]});assert.equal(calls,0);
 beginRolls(q,['B','A'],200);rollClaim(q,'A',die);assert.equal(settleRolls(q,()=>true),null);assert.throws(()=>rollClaim(q,'A',die));rollClaim(q,'B',die);
 assert.equal(calls,2);assert.deepEqual(settleRolls(q,()=>true),{winner:'B',fairy:false,rolls:[{id:'B',value:12},{id:'A',value:12}]});
});

test('expiry passes unanswered claims and leaves eligible declared claimant award',async()=>{
 const x=setup();await start(x);await reply(x,0,'claim');x.data.lootClaim.deadline=Date.now()-1;await x.room.alarm();assert.deepEqual(gold(x),[1,0,0]);assert.equal(x.data.game.turn,1);assert.equal(x.data.lootClaim,undefined);
});
test('private reward and class eligibility cannot open a dispute',async()=>{
 const x=setup({privateReward:true});assert.equal(roomLootClaim(x.data.game,'A','stash-0'),null);await start(x);assert.deepEqual(gold(x),[1,0,0]);assert.equal(x.data.lootClaim,undefined);
 const y=setup({kind:'weapon'});y.data.game.players[1].role='mage';assert.deepEqual(roomLootClaim(y.data.game,'A','stash-0').players,['A']);
});


test('declared fairy water is retained if all other players pass',async()=>{
 const x=setup({water:true});await start(x);await reply(x,0,'pass');await reply(x,1,'fairy-water');assert.deepEqual(gold(x),[0,1,0]);assert.equal(x.data.game.players[1].flasks.filter(f=>f.contents==='fairy-water').length,1);
});
test('participant disconnect resolves as pass; initiator disconnect cancels',async()=>{
 for(const departing of [0,1]){
  const x=setup();await start(x);if(departing===1)await reply(x,0,'claim');
  await x.room.webSocketClose(x.sockets[departing]);assert.equal(x.data.lootClaim,undefined);assert.equal(x.data.game.committedActions,1);assert.deepEqual(gold(x),departing===1?[1,0,0]:[0,0,0]);assert.equal(x.data.game.ap,1);
 }
});
test('a bot responds without spending another turn and has one roll',async()=>{
 const x=setup();x.data.game.players[1].bot=true;await start(x);assert.equal(x.data.lootClaim.responses.B,'claim');await reply(x,0,'claim');assert.equal(x.data.lootClaim.phase,'roll');assert.ok(x.data.lootClaim.rolls.B>=1);await roll(x,0);assert.equal(gold(x)[0]+gold(x)[1],1);assert.equal(x.data.game.turn,1);assert.equal(x.data.game.committedActions,1);assert.match(x.data.events.at(-1).text,/A \d+, B \d+/);
});
test('full inventory cannot claim a room item',()=>{
 const x=setup();const p=x.data.game.players[1];p.starterBag=0;p.bags=[];p.handCarry=0;assert.deepEqual(roomLootClaim(x.data.game,'A','stash-0').players,['A']);
});

test('human die prompt appears only after two claims; authenticated clicks settle once without spending turns',async()=>{
 const x=setup();await start(x);assert.equal(prompt(x,0).phase,'claim');await reply(x,0,'claim');await reply(x,1,'claim');
 assert.equal(x.data.lootClaim.phase,'roll');assert.equal(prompt(x,0).canRoll,true);assert.equal(prompt(x,1).canRoll,true);assert.deepEqual(x.data.lootClaim.rolls,{});
 await roll(x,2);assert.deepEqual(x.data.lootClaim.rolls,{});await roll(x,0);assert.ok(prompt(x,0).ownRoll>=1&&prompt(x,0).ownRoll<=20);assert.equal(prompt(x,0).canRoll,false);
 const value=x.data.lootClaim.rolls.A;await roll(x,0);assert.equal(x.data.lootClaim.rolls.A,value);assert.equal(x.data.game.committedActions,1);assert.equal(x.data.game.ap,0);
 await roll(x,1);assert.equal(x.data.lootClaim,undefined);assert.equal(gold(x).slice(0,2).reduce((a,b)=>a+b),1);assert.equal(x.data.game.committedActions,1);assert.equal(x.data.game.turn,1);assert.equal(x.data.game.ap,1);
});
test('roll timeout forfeits omitted clicks; no clicks means no reward',async()=>{
 for(const click of [false,true]){
  const x=setup();await start(x);await reply(x,0,'claim');await reply(x,1,'claim');if(click)await roll(x,0);
  x.data.lootClaim.deadline=Date.now()-1;await x.room.alarm();assert.equal(x.data.lootClaim,undefined);assert.deepEqual(gold(x),click?[1,0,0]:[0,0,0]);assert.equal(x.data.game.committedActions,1);assert.equal(x.data.game.ap,1);
 }
});
test('disconnect in rolling phase removes disconnected claimant; remaining claimant receives loot without a die',async()=>{
 const x=setup();await start(x);await reply(x,0,'claim');await reply(x,1,'claim');assert.deepEqual(x.data.lootClaim.rolls,{});
 await x.room.webSocketClose(x.sockets[1]);assert.equal(x.data.lootClaim,undefined);assert.deepEqual(gold(x),[1,0,0]);assert.equal(x.data.game.committedActions,1);assert.equal(x.data.game.ap,1);assert.doesNotMatch(x.data.events.at(-1).text,/\(A \d+/);
});

