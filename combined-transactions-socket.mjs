import assert from 'node:assert/strict';import fs from 'node:fs';import {spawn} from 'node:child_process';import {WebSocket} from 'ws';
const host='127.0.0.1:'+String(process.env.VAULT_PORT||7938),code='CDEF123456',sleep=ms=>new Promise(r=>setTimeout(r,ms));
const server=spawn(process.execPath,['local.mjs'],{cwd:import.meta.dirname,windowsHide:true,stdio:['ignore','pipe','pipe']});const clients=[];
async function wait(fn,label){for(let i=0;i<200;i++){if(fn())return;await sleep(60);}throw Error(label);}
async function conn(){const c={events:[]};c.ws=new WebSocket('ws://'+host+'/vault-shift/socket/'+code,{headers:{Origin:'http://'+host}});clients.push(c);c.ws.on('message',raw=>{const m=JSON.parse(raw.toString());c.events.push(m);if(m.type==='state')c.state=m;});await new Promise((resolve,reject)=>{c.ws.once('open',resolve);c.ws.once('error',reject)});return c;}
async function send(c,m){await sleep(140);c.ws.send(JSON.stringify(m));}
const me=c=>c.state.game.players.find(p=>p.id===c.state.you),turn=c=>c.state.game.players[c.state.game.turn].id;
async function act(c,action){await send(c,{type:'action',revision:c.state.game.revision,action});}
try{
 for(let i=0;i<100;i++){try{if((await fetch('http://'+host+'/vault-shift/play')).ok)break;}catch{}await sleep(80);}
 const a=await conn(),b=await conn(),c=await conn();await send(a,{type:'create',name:'Ada',race:'Human',role:'warrior',color:'#FFC000',mode:'competitive',max:3,solo:false});await wait(()=>a.state,'host');await send(b,{type:'join',code,name:'Bea',race:'Elf',role:'warrior',color:'#0050B5'});await send(c,{type:'join',code,name:'Cy',race:'Halfling',role:'rogue',color:'#CC0000'});await wait(()=>a.state.room.roster.length===3,'three players');await send(a,{type:'start',fillBots:false});await wait(()=>clients.every(x=>x.state?.game),'game');
 await act(a,a.state.legal.find(x=>x.kind==='collect'));await wait(()=>turn(b)===b.state.you&&me(a).food>0,'host collected');
 await send(b,{type:'social-question',target:a.state.you,question:'trade',revision:b.state.game.revision});await wait(()=>a.events.some(x=>x.type==='social-question')&&b.state.room.socialWaiting,'question hold');const q=a.events.find(x=>x.type==='social-question');assert.ok(!c.events.some(x=>x.type==='social-question'));assert.equal(b.state.legal.length,0);await act(b,{kind:'end'});await wait(()=>b.events.some(x=>x.type==='error'&&x.message.includes('question')),'blocked concurrent action');
 await send(a,{type:'social-answer',id:q.id,reaction:'thumbs-up'});await wait(()=>turn(c)===c.state.you&&c.state.game.committedActions===2,'question answered one turn');
 const offer=c.state.legal.find(x=>x.kind==='player-trade-offer'&&x.target===a.state.you&&x.give==='relic'&&x.want==='food');assert.ok(offer);const food=me(a).food;await act(c,offer);await wait(()=>a.state.tradePrompt?.recipient&&c.state.game.ap===0,'trade pending');
 await send(c,{type:'social-question',target:a.state.you,question:'trade',revision:c.state.game.revision});await wait(()=>c.events.some(x=>x.type==='social-error'),'social blocked by trade');
 await send(a,{type:'trade-response',id:a.state.tradePrompt.id,response:'accept'});await wait(()=>turn(a)===a.state.you&&a.state.game.ap===1&&!a.state.tradePrompt,'trade settled');assert.equal(a.state.game.committedActions,3);assert.equal(me(a).food,food-1);assert.equal(me(c).food,1);
 fs.writeFileSync('combined-transactions-result.json',JSON.stringify({threeRealSockets:true,privateQuestions:true,oneAskerTurn:true,oneTradeTurn:true,recipientAPIntact:true,noCrossHold:true,atomicInventory:true},null,2));console.log('PASS combined social and trade one-turn holds, private prompts and atomic actual transfer.');
}finally{for(const c of clients)c.ws.close();server.kill();}
