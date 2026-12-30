import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {WebSocket} from 'ws';
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),host='127.0.0.1:'+String(process.env.VAULT_PORT||7938),server=spawn(process.execPath,['local.mjs'],{cwd:import.meta.dirname,windowsHide:true,stdio:['ignore','pipe','pipe']});
async function wait(fn,message){for(let i=0;i<150;i++){if(fn())return;await sleep(40);}throw Error(message);}
async function connect(code){const ws=new WebSocket('ws://'+host+'/vault-shift/socket/'+code,{headers:{Origin:'http://'+host}});const c={ws,last:null,error:null};ws.on('message',raw=>{const m=JSON.parse(raw.toString());if(m.type==='state')c.last=m;else if(m.type==='error')c.error=m.message;});await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject);});return c;}
const send=async(c,msg)=>{await sleep(110);c.ws.send(JSON.stringify(msg));};
const results=[];
try{let ready=false;for(let i=0;i<100;i++){try{if((await fetch('http://'+host+'/vault-shift/play')).ok){ready=true;break;}}catch{}await sleep(100);}assert.ok(ready);
 for(let count=1;count<=4;count++){
  const code=('C0DE00000'+count).slice(-10),clients=[],first=await connect(code);clients.push(first);
  await send(first,{type:'create',name:'QA1',race:'Human',role:'warrior',mode:'competitive',max:count,solo:false});
  await wait(()=>first.last?.room?.roster?.length===1,'create failed');
  for(let i=2;i<=count;i++){const c=await connect(code);clients.push(c);await send(c,{type:'join',name:'QA'+i,race:i===2?'Halfling':'Elf',role:i===2?'rogue':'warrior',code});await wait(()=>first.last?.room?.roster?.length===i,'join failed');}
  await send(first,{type:'start',fillBots:false});await wait(()=>clients.every(c=>c.last?.game?.phase==='playing'),'start failed');
  const initial=first.last.game.revision;
  if(count>1){await send(clients[1],{type:'action',revision:initial,action:{kind:'end'}});await wait(()=>clients[1].error,'out-of-turn not rejected');assert.equal(first.last.game.committedActions,0);}
  const homes=clients.map(c=>c.last.game.players.find(p=>p.id===c.last.you));
  assert.equal(new Set(homes.map(p=>p.pos)).size,count);
  for(const [i,c] of clients.entries()){const me=homes[i];assert.equal(me.level,c.last.game.homeTerritoryLevel);
   assert.equal(c.last.game.boards[me.level].filter(t=>t.discovered).length,1);
   for(const other of homes.filter(p=>p.id!==me.id))assert.equal(c.last.game.boards[me.level][other.pos].void,true);}
  for(let i=0;i<count;i++){const c=clients[i];assert.equal(c.last.game.players[c.last.game.turn].id,c.last.you);
   const action=c.last.legal.find(a=>a.kind==='rotate'&&a.to===homes[i].pos);assert.ok(action,'own home rotation');assert.ok(!c.last.legal.some(a=>a.kind==='leave-home'));
   await send(c,{type:'action',revision:c.last.game.revision,action});await wait(()=>clients.every(x=>x.last.game.committedActions===i+1),'home rotation not synchronized');}
  for(let i=0;i<count;i++){const c=clients[i],action=c.last.legal.find(a=>a.kind==='leave-home'&&a.to===13);assert.ok(action,'aligned private departure');
   await send(c,{type:'action',revision:c.last.game.revision,action});await wait(()=>clients.every(x=>x.last.game.committedActions===count+i+1),'home departure not synchronized');
   const p=c.last.game.players.find(p=>p.id===c.last.you);assert.equal(p.pos,13);assert.equal(p.wildsUnlocked,false);assert.equal(c.last.game.levelNames[p.level],'Home Territory');}
  assert.equal(first.last.game.round,3);assert.equal(first.last.game.players[first.last.game.turn].id,first.last.you);
  const old=first.last.game.committedActions;first.error=null;await send(first,{type:'action',revision:initial,action:{kind:'end'}});await wait(()=>first.error,'stale not rejected');assert.equal(first.last.game.committedActions,old);
  results.push({players:count,committed:old,round:first.last.game.round,staleRejected:true,wrongTurnRejected:count>1,allSocketsSynchronized:true});
  for(const c of clients)c.ws.close();
 }
 await fs.writeFile(new URL('./socket-matrix-result.json',import.meta.url),JSON.stringify(results,null,2));console.log(JSON.stringify(results));
}finally{server.kill();}

