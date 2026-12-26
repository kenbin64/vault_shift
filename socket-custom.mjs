import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {WebSocket} from 'ws';
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),host='127.0.0.1:'+String(process.env.VAULT_PORT||7938),server=spawn(process.execPath,['local.mjs'],{cwd:import.meta.dirname,windowsHide:true,stdio:['ignore','pipe','pipe']});
async function wait(fn,message){for(let i=0;i<150;i++){if(fn())return;await sleep(40);}throw Error(message);}
async function connect(code){const ws=new WebSocket('ws://'+host+'/vault-shift/socket/'+code,{headers:{Origin:'http://'+host}});const c={ws,last:null,error:null};ws.on('message',raw=>{const m=JSON.parse(raw.toString());if(m.type==='state')c.last=m;else if(m.type==='error')c.error=m.message;});await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject);});return c;}
const send=async(c,msg)=>{await sleep(110);c.ws.send(JSON.stringify(msg));};
try{await wait(async()=>true,'');let ready=false;for(let i=0;i<100;i++){try{if((await fetch('http://'+host+'/vault-shift/play')).ok){ready=true;break;}}catch{}await sleep(100);}assert.ok(ready);
const code='ABC0105F00',a=await connect(code),b=await connect(code);await send(a,{type:'create',name:'Human1',race:'Elf',role:'warrior',sex:'Female',color:'#006400',appearance:{glasses:true,hairStyle:'long'},mode:'competitive',max:4,solo:false});await wait(()=>a.last?.room?.roster?.length===1,'create failed');await send(b,{type:'join',name:'Human2',race:'Halfling',role:'rogue',color:'#CC0000',appearance:{beard:true,eyes:'#775533'},code});await wait(()=>a.last?.room?.roster?.length===2,'join failed');await send(b,{type:'start',fillBots:true});await wait(()=>b.error,'nonhost allowed');assert.equal(a.last.room.started,false);await send(a,{type:'start',fillBots:true});await wait(()=>a.last?.game?.phase==='playing'&&b.last?.game?.phase==='playing','start failed');assert.equal(a.last.game.players.length,4);assert.equal(a.last.game.players.find(p=>p.name==='Human2').appearance.beard,true);assert.equal(b.last.game.players.find(p=>p.name==='Human1').appearance.glasses,true);assert.equal(b.last.game.players.find(p=>p.name==='Human1').color,'#006400');assert.equal(a.last.game.players.find(p=>p.name==='Human2').color,'#CC0000');assert.equal(a.last.game.players.filter(p=>p.bot).length,2);for(const c of [a,b]){assert.equal(c.last.game.players[c.last.game.turn].id,c.last.you); await send(c,{type:'action',revision:c.last.game.revision,action:{kind:'end'}});await wait(()=>a.last.game.committedActions>=([a,b].indexOf(c)+1),'human action failed');}await wait(()=>a.last.game.round>=2&&b.last.game.round>=2,'bots failed to play');console.log(JSON.stringify({codeFormat:'10 uppercase hex',hostOnlyStart:true,humans:2,bots:2,round:a.last.game.round,committed:a.last.game.committedActions,synchronized:a.last.game.revision===b.last.game.revision}));a.ws.close();b.ws.close();}finally{server.kill();}






