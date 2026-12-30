import test from 'node:test';import assert from 'node:assert/strict';import {registerHooks} from 'node:module';
import {createGame,discover,legalActions,viewFor,applyCore} from '../rules.js';
import {canReceive} from '../inventory.js';
registerHooks({resolve(id,ctx,next){if(id==='cloudflare:workers')return {shortCircuit:true,url:'data:text/javascript,export class DurableObject {constructor(ctx,env){this.ctx=ctx;this.env=env}}'};return next(id,ctx);}});
const {VaultRoom}=await import('../../vault-room.js');
function setup(){
 const roster=['A','B','C'].map(id=>({id,name:id,role:'warrior',race:'Human'})),game=createGame({seed:86,startInForest:false,roster}),[a,b,c]=game.players;
 for(const p of [a,b]){p.level=1;p.pos=8;discover(game,p);}
 Object.assign(a,{starterBag:0,bags:[],handCarry:2,food:1,gold:2});Object.assign(b,{food:1,gold:5});game.sharedLootClaims=true;game.alliances=[['A','B']];game.guards=game.guards.filter(x=>x.level!==1);game.monsters=game.monsters.filter(x=>x.level!==1);
 const tile=game.boards[1][8];Object.assign(tile,{food:true,stash:[],bags:[],weapon:0,spell:0,armor:0,gold:0,flask:null,key:false});game.turn=0;game.ap=1;
 return {game,roster,a,b,c,tile};
}
const trade={kind:'player-trade-ground-offer',target:'field-food',give:'B',want:'relic'};
function roomFixture(){
 const {game,roster}=setup();let data={code:'AABBCCDDEE',host:'A',roster,game,deadline:Date.now()+900000};const sockets=roster.map(({id})=>{let attachment={id};return{messages:[],serializeAttachment(x){attachment=x;},deserializeAttachment(){return attachment;},send(raw){this.messages.push(JSON.parse(raw));},close(){}}});
 const storage={get:()=>structuredClone(data),put:(_,v)=>{data=structuredClone(v);},getAlarm:()=>null,setAlarm(){},deleteAlarm(){}};
 const room=new VaultRoom({storage,getWebSockets:()=>sockets},{}),send=(i,m)=>{sockets[i].serializeAttachment({id:roster[i].id,last:0});return room.webSocketMessage(sockets[i],JSON.stringify(m));};
 return {get data(){return data},sockets,room,send};
}
const prompt=(x,i)=>x.sockets[i].messages.findLast(m=>m.type==='state')?.tradePrompt;
test('actual held ground exchange: no pocket space needed for offered food, untouched until ally consents, one initiator action',async()=>{
 const x=roomFixture(),g=x.data.game,a=g.players[0];assert.equal(canReceive(a,{kind:'food'}),false);assert.ok(legalActions(g,'A').some(z=>JSON.stringify(z)===JSON.stringify(trade)));
 await x.send(0,{type:'action',revision:g.revision,action:trade});assert.equal(x.data.game.boards[1][8].food,true);assert.equal(x.data.game.committedActions,1);assert.equal(prompt(x,1).canAccept,true);assert.equal(prompt(x,1).ground,true);assert.deepEqual(prompt(x,2),{waiting:true});assert.deepEqual(prompt(x,1).counterGive,[]);
 const id=prompt(x,1).id;await x.send(2,{type:'trade-response',id,response:'accept'});assert.equal(x.data.game.boards[1][8].food,true);
 await x.send(1,{type:'trade-response',id,response:'accept'});assert.equal(x.data.game.boards[1][8].food,false);assert.equal(x.data.game.players[0].food,1);assert.equal(x.data.game.players[0].gold,3);assert.equal(x.data.game.players[1].food,2);assert.equal(x.data.game.players[1].gold,4);assert.equal(x.data.game.committedActions,1);assert.equal(x.data.game.turn,1);
 await x.send(1,{type:'trade-response',id,response:'accept'});assert.equal(x.data.game.players[0].gold,3);
});
test('deny or invalidated source or recipient capacity never transfers either party goods',async()=>{
 for(const mode of ['reject','missing','no-stock','capacity']){
  const x=roomFixture();await x.send(0,{type:'action',revision:x.data.game.revision,action:trade});const id=prompt(x,1).id;
  if(mode==='missing')x.data.game.boards[1][8].food=false;
  if(mode==='no-stock')x.data.game.players[1].gold=0;
  if(mode==='capacity'){const b=x.data.game.players[1];Object.assign(b,{starterBag:0,bags:[],handCarry:1,food:1});}
  await x.send(1,{type:'trade-response',id,response:mode==='reject'?'reject':'accept'});
  assert.equal(x.data.game.players[0].gold,2);assert.equal(x.data.game.players[1].food,1);
  if(mode==='reject'){assert.equal(x.data.game.turn,1);assert.equal(x.data.game.boards[1][8].food,true);}else{assert.equal(x.data.game.turn,0);assert.ok(x.sockets[1].messages.findLast(m=>m.type==='error'));}
 }
});
test('third-party claim, private cache or other-owned loot blocks ground trade even while initiator is full',()=>{
 const {game,a,b,c,tile}=setup();c.level=1;c.pos=8;discover(game,c);
 assert.equal(canReceive(a,{kind:'food'}),false);assert.ok(!legalActions(game,'A').some(z=>z.kind==='player-trade-ground-offer'&&z.target==='field-food'));
 assert.ok(!legalActions(game,'A').some(z=>['use-room-item','give-room-item','cargo-room-item'].includes(z.kind)&&z.target==='field-food'));
 assert.ok(!legalActions(game,'A').some(z=>z.kind==='eat-here'));
 c.pos=9;tile.food=false;tile.stash=[{kind:'food',groundStash:true,stashOwner:'B'},{kind:'food',rewardOwners:['A']},{kind:'food',rewardOwners:['B']}];
 assert.ok(!legalActions(game,'A').some(z=>z.kind==='player-trade-ground-offer'));
 tile.stash=[];tile.alliedChests=[{owner:'A',items:[{kind:'food'}]}];assert.ok(!legalActions(game,'A').some(z=>z.kind==='player-trade-ground-offer'));
});
test('direct ground eating, sending to eligible ally and courier need no initiating storage, use existing legal routes',()=>{
 for(const kind of ['use-room-item','give-room-item','cargo-room-item']){
  const {game,a,b,tile}=setup();game.sharedLootClaims=false;
  const n=game.prisoners.find(n=>!n.jailCell);Object.assign(n,{status:'free',role:'courier',level:a.level,pos:a.pos,hp:4,loyalty:a.id,race:'Human',courierFor:a.id,courierCredit:3,cargo:[],carryLimit:8,inventory:{wallet:0,bags:[{capacity:6,contents:[]}]}});
  assert.equal(canReceive(a,{kind:'food'}),false);
  const action=legalActions(game,'A').find(x=>x.kind===kind&&x.target==='field-food'&&(kind==='use-room-item'||x.give===(kind==='give-room-item'?b.id:n.id)));
  assert.ok(action,kind+' legal');applyCore(game,'A',action);assert.equal(tile.food,false);assert.equal(a.food,1);assert.equal(game.ap,0);
  if(kind==='give-room-item')assert.equal(b.food,2);if(kind==='cargo-room-item')assert.equal(n.cargo[0].kind,'food');
 }
});
test('a full carrier may give directly to the sole eligible allied recipient, but cannot bypass third-party claims',()=>{
 const {game,a,b,tile}=setup(),action=legalActions(game,'A').find(x=>x.kind==='give-room-item'&&x.target==='field-food'&&x.give==='B');
 assert.equal(canReceive(a,{kind:'food'}),false);assert.ok(action);applyCore(game,'A',action);assert.equal(tile.food,false);assert.equal(b.food,2);
});
