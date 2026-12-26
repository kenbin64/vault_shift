import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {WebSocket} from 'ws';
const root=import.meta.dirname,host='127.0.0.1:'+String(process.env.VAULT_PORT||7938),saveDir=fs.mkdtempSync(path.join(root,'qa-saves-')),code='AB'+Array.from(crypto.getRandomValues(new Uint8Array(4)),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
let server,clients=[];
async function start(){server=spawn(process.execPath,['local.mjs'],{cwd:root,env:{...process.env,VAULT_SAVE_DIR:saveDir},windowsHide:true,stdio:['ignore','pipe','pipe']});for(let i=0;i<100;i++){try{if((await fetch('http://'+host+'/vault-shift/play')).ok)return;}catch{}await sleep(100);}throw Error('Server not ready');}
async function stop(){if(!server)return;server.kill();await new Promise(r=>{if(server.exitCode!==null||server.signalCode)r();else server.once('exit',r)});server=null;}
async function wait(fn,label){for(let i=0;i<150;i++){if(fn())return;await sleep(40);}throw Error(label);}
async function conn(){const ws=new WebSocket('ws://'+host+'/vault-shift/socket/'+code,{headers:{Origin:'http://'+host}});const c={ws,state:null,key:null,error:null,received:[]};clients.push(c);ws.on('message',raw=>{const m=JSON.parse(raw.toString());if(m.type==='state')c.state=m;else if(m.type==='resume-key')c.key=m;else if(m.type==='error')c.error=m.message;c.received.push(m.type);});await new Promise((r,j)=>{ws.once('open',r);ws.once('error',j)});return c;}
async function send(c,m){await sleep(100);c.error=null;c.ws.send(JSON.stringify(m));}
const close=c=>{try{c.ws.close()}catch{}};
const rev=c=>c.state.game.revision, point=c=>c.state.game.committedActions, ids=c=>c.state.game.players.map(p=>p.id);
try{
 await start();const a=await conn(),b=await conn();
 await send(a,{type:'create',name:'Host',race:'Elf',role:'warrior',color:'#0050B5',appearance:{hairStyle:'long',glasses:true},mode:'competitive',max:4,solo:false});
 await wait(()=>a.state&&a.key,'Host key missing');await send(b,{type:'join',code,name:'Friend',race:'Halfling',role:'rogue',color:'#FFC000'});
 await wait(()=>b.state&&b.key&&a.state.room.roster.length===2,'Guest key missing');assert.notEqual(a.key.token,b.key.token);assert.ok(!JSON.stringify(a.state).includes(b.key.token));
 await send(a,{type:'start',fillBots:true});await wait(()=>a.state?.game&&b.state?.game,'Start failed');
 const identities=ids(a),hostId=a.state.you,friendId=b.state.you;await send(a,{type:'action',revision:rev(a),action:{kind:'end'}});await wait(()=>point(b)===1,'Turn not committed');
 await send(b,{type:'save-campaign',revision:rev(b)});await wait(()=>b.error,'Guest save was not rejected');assert.match(b.error,/Only the host/);
 await send(a,{type:'save-campaign',revision:rev(a)});await wait(()=>a.state.room.paused&&b.state.room.paused,'Save not acknowledged');
 const remaining=a.state.room.remainingMs,frozen=a.state.game.committedActions,frozenTurn=a.state.game.turn,gameBefore=a.state.game;
 assert.equal(a.state.room.deadline,null);assert.equal(b.state.legal.length,0);await sleep(700);assert.equal(point(a),frozen);assert.equal(a.state.room.remainingMs,remaining);
 await send(b,{type:'action',revision:rev(b),action:{kind:'end'}});await wait(()=>b.error,'Paused action not blocked');assert.match(b.error,/paused/);
 await send(b,{type:'resume-campaign',revision:rev(b)});await wait(()=>b.error,'Guest resume not blocked');assert.match(b.error,/Only the host/);
 const disk=path.join(saveDir,code+'.json');assert.ok(fs.existsSync(disk));const body=fs.readFileSync(disk,'utf8');assert.ok(!body.includes(a.key.token)&&!body.includes(b.key.token));const saved=JSON.parse(body);assert.equal(saved.game.committedActions,frozen);assert.deepEqual(saved.game.players.map(p=>p.id),identities);
 const ka=a.key.token,kb=b.key.token;close(a);close(b);await sleep(250);await stop();await start();
 const bad=await conn();await send(bad,{type:'resume',code,token:'0'.repeat(64)});await wait(()=>bad.error,'Invalid resume key accepted');assert.match(bad.error,/not found/);close(bad);
 const ar=await conn();await send(ar,{type:'resume',code,token:ka});await wait(()=>ar.state?.room.paused,'Host resume did not load checkpoint from disk');assert.equal(ar.state.you,hostId);assert.equal(point(ar),frozen);assert.equal(ar.state.game.turn,frozenTurn);assert.deepEqual(ids(ar),identities);assert.equal(ar.state.room.remainingMs,remaining);assert.equal(ar.state.game.players[0].appearance.glasses,true);assert.deepEqual(ar.state.game.boards,gameBefore.boards);
 await send(ar,{type:'resume-campaign',revision:rev(ar)});await wait(()=>ar.error,'Missing guest allows resume without explicit consent');assert.match(ar.error,/Wait for all original players/);
 const br=await conn();await send(br,{type:'resume',code,token:kb});await wait(()=>br.state?.room.paused&&ar.state?.room.missing.length===0,'Guest not reattached');assert.equal(br.state.you,friendId);
 await send(ar,{type:'resume-campaign',revision:rev(ar)});await wait(()=>!ar.state.room.paused&&!br.state.room.paused,'Host resume failed');assert.equal(point(ar),frozen);assert.ok(Math.abs(ar.state.room.deadline-Date.now()-remaining)<2000);
 await send(br,{type:'action',revision:rev(br),action:{kind:'end'}});await wait(()=>point(ar)>=frozen+1,'Resumed guest turn failed');
 close(ar);await wait(()=>br.state.room.paused,'Host disconnect did not automatically pause');const autopaused=point(br);
 const a2=await conn();await send(a2,{type:'resume',code,token:ka});await wait(()=>a2.state?.room.paused,'Automatic pause not resumable');assert.equal(point(a2),autopaused);close(br);await wait(()=>a2.state.room.missing.length===1,'Missing guest not reflected');
 await send(a2,{type:'resume-campaign',revision:rev(a2),fillBots:true});await wait(()=>!a2.state.room.paused,'Explicit AI substitute resume failed');assert.equal(a2.state.game.players.find(p=>p.id===friendId).bot,true);
 const b2=await conn();await send(b2,{type:'resume',code,token:kb});await wait(()=>b2.state?.you===friendId&&a2.state.game.players.find(p=>p.id===friendId).bot===false,'Guest could not reclaim seat');
 assert.ok(!JSON.stringify(a2.state).includes(kb));fs.writeFileSync(path.join(root,'campaign-socket-result.json'),JSON.stringify({status:'pass',hostOnly:true,pausedActionsRejected:true,clockFrozen:true,checkpointRecoveredAfterProcessRestart:true,identityPreserved:true,appearancePreserved:true,missingPlayerConsent:true,hostDisconnectAutoPause:true,returningGuestReclaimsSeat:true,fullWorldPrivate:true},null,2));console.log('Campaign socket persistence, authorization, identity, clock, process restart, and returning guests: PASS');
}finally{for(const c of clients)close(c);await sleep(150);await stop();}






