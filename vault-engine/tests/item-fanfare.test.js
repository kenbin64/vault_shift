import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,applyCore,legalActions,viewFor,discover} from '../rules.js';
import {receive} from '../inventory.js';
function setup(role='warrior'){
 const s=createGame({seed:14,roster:[{id:'A',name:'Ada',role,race:'Human'},{id:'B',name:'Ben',role:'warrior',race:'Human'}]});const p=s.players[0];
 p.bags=[12];p.mushrooms=[];p.flasks=[];s.guards=[];s.monsters=s.monsters.filter(n=>n.id==='boss'||n.species==='dragon'||n.level!==p.level);return {s,p};
}
test('item use records actual healing, repeats on subsequent committed turns, and remains private',()=>{
 const {s,p}=setup('mage');
 for(const lost of [2,1]){
  p.hp=p.maxHp-lost;s.ap=1;receive(p,{kind:'mushroom',contents:'common'});
  applyCore(s,p.id,{kind:'eat-mushroom'});assert.equal(p.hp,p.maxHp);assert.equal(s.ap,0);
  const e=s.awards.find(e=>e.scene==='use');assert.equal(e.healthDelta,lost);assert.equal(e.name,'Ada');assert.equal(e.verb,'eats');assert.equal(e.kind,'mushroom');assert.equal(e.privateLoot,true);
  assert.equal(viewFor(s,'B').awards,undefined);
 }
});
test('poison and zero-gain consumptions are accurate and do not commit on illegal input',()=>{
 const {s,p}=setup();p.hp=2;receive(p,{kind:'flask',contents:'poison'});
 applyCore(s,p.id,{kind:'drink'});assert.equal(s.awards[0].healthDelta,-1);assert.match(s.awards[0].label,/poisoned/);
 s.ap=1;p.hp=p.maxHp;receive(p,{kind:'flask',contents:'water'});applyCore(s,p.id,{kind:'drink'});assert.equal(s.awards[0].healthDelta,0);
 s.ap=1;const before=structuredClone(s.awards);assert.throws(()=>applyCore(s,p.id,{kind:'drink'}));assert.deepEqual(s.awards,before);
});
test('repeated same-kind pickups each record acquisition and retain private scope',()=>{
 const {s,p}=setup();const t=s.boards[p.level][p.pos];t.stash=[{kind:'relic',qty:2}];discover(s,p);
 for(let i=0;i<2;i++){
  s.ap=1;const a=legalActions(s,p.id).find(a=>a.kind==='grab-item'&&String(a.target).includes('stash'));assert.ok(a);
  applyCore(s,p.id,a);assert.ok(s.awards.some(e=>e.kind==='relic'&&e.privateLoot&&e.actor===p.id));
 }
});

test('actual room server publishes item use and the customized figure only to its recipient',async()=>{
 const {registerHooks}=await import('node:module');
 registerHooks({resolve(id,ctx,next){if(id==='cloudflare:workers')return{shortCircuit:true,url:'data:text/javascript,export class DurableObject {constructor(ctx,env){this.ctx=ctx;this.env=env}}'};return next(id,ctx);}});
 const {VaultRoom}=await import('../../vault-room.js');
 const {s,p}=setup('mage');p.hp=p.maxHp-3;p.appearance={hairColor:'#733c26',skin:'#d0a780'};p.color='#cc5522';
 receive(p,{kind:'mushroom',contents:'common',known:true});p.pos=s.players[1].pos;discover(s,p);
 let data={code:'AB12CD34EF',host:'A',roster:s.players.map(({id,name,role})=>({id,name,role})),game:s,deadline:Date.now()+900000};
 const sockets=data.roster.map(({id})=>({attachment:{id},messages:[],deserializeAttachment(){return this.attachment;},serializeAttachment(x){this.attachment=x;},send(raw){this.messages.push(JSON.parse(raw));}}));
 const room=new VaultRoom({storage:{get:()=>structuredClone(data),put:(_,v)=>{data=structuredClone(v);},setAlarm(){},deleteAlarm(){}},getWebSockets:()=>sockets},{});
 room.broadcast(data);
 await room.webSocketMessage(sockets[0],JSON.stringify({type:'action',revision:s.revision,action:{kind:'eat-mushroom'}}));
 const [mine,theirs]=sockets.map(ws=>ws.messages.findLast(x=>x.type==='state'));
 const e=mine.acquired.find(a=>a.scene==='use'&&a.kind==='mushroom');
 assert.ok(e);assert.equal(e.healthDelta,3);assert.equal(e.figure.id,'A');assert.equal(e.figure.color,'#cc5522');assert.equal(e.figure.appearance.skin,'#d0a780');assert.equal(e.figure.flasks,undefined);
 assert.equal(theirs.acquired.length,0);assert.equal(data.game.committedActions,1);assert.equal(data.game.turn,1);
});
