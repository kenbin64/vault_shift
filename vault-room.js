import {choosePlayerColor} from './portal/vault-shift/player-colors.js';
import {validRaceRole,defaultRace} from './portal/vault-shift/races.js';
import {interactionCategory} from './portal/vault-shift/interaction.js';
import {DurableObject} from 'cloudflare:workers';
import {active,CLASSES,clearProposalsFor,createGame,expireCampaign,focusedDoorwayGuard,guardPassageQuote,legalActions,log,viewFor} from './vault-engine/rules.js';
import {dismissDialogueTurn,executeBot,executeTurn} from './vault-engine/ai.js';
const COUNT=4, LOBBY_MS=300000, GAME_MS=3600000, ROOM=/^[0-9A-F]{10}$/;
const timers={bot:450, finished:60000};
const NPC_RESPONSE_ACTIONS=new Set(['ask-magic-reward','magic-gift','offer-flask','guard-bribe','guard-offer','guard-supply','guard-attack','guard-cast-relic','request-loyalty','request-guard-loyalty','mercy-clue','npc-trade-request','npc-trade-accept','npc-trade-decline','hire-guide','hire-courier','hire-courier-food','buy-information','guide-passage','buy-spell','trade-spell']);
function record(room,text,round=room.game?.round){
 if(typeof text!=='string'||!text.trim())return;
 const events=room.events??=[];
 events.push({round,text:text.slice(0,450)});
 if(events.length>100)events.splice(0,events.length-100);
}
const fail=(message, status=400)=>new Response(message,{status,headers:{'Cache-Control':'no-store'}});
export function vaultRoomRoute(request,env,url){
 const code=url.pathname.split('/').at(-1);
 if(request.method!=='GET'||request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return fail('WebSocket required',426);
 if(request.headers.get('Origin')!==url.origin)return fail('Origin not allowed',403);
 if(!ROOM.test(code))return fail('Invalid invitation');
 return env.VAULT_ROOMS.getByName(code).fetch(request);
}
const safeString=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
const player=(m,bot=false,roster=[])=>{const role=typeof m.role==='string'&&Object.hasOwn(CLASSES,m.role)?m.role:'warrior',race=m.race||defaultRace(role);if(!validRaceRole(race,role))throw Error('This race cannot choose that class.');return ({
 id:crypto.randomUUID(),name:safeString(m.name,24)||'Adventurer',
 role,
 race,
 sex:['Female','Male','Other'].includes(m.sex)?m.sex:'',color:choosePlayerColor(m.color,roster),bot
});};
function addBots(room){
 const roles=Object.keys(CLASSES),names=['Bram','Lyra','Orin','Mira'];
 while(room.roster.length<room.max){
  const slot=room.roster.length;room.roster.push(player({name:names[slot]+' (AI)',role:roles[slot]},true,room.roster));
 }
}
function viewLogOverlap(before,after){
 let n=Math.min(before.length,after.length);
 while(n>0&&!before.slice(-n).every((line,i)=>line===after[i]))n--;
 return n;
}
const attachment=ws=>ws.deserializeAttachment()||{};
function send(ws,value){try{ws.send(JSON.stringify(value));}catch{}}
function close(ws,code=1000){try{ws.close(code);}catch{}}
export class VaultRoom extends DurableObject {
 queue=Promise.resolve();
 serial(fn){const task=this.queue.then(fn);this.queue=task.catch(()=>{});return task;}
 async fetch(request){return this.serial(async()=>{
  if(this.ctx.getWebSockets().length>=8)return fail('This room has too many connections',429);
  const [client,server]=Object.values(new WebSocketPair());
  this.ctx.acceptWebSocket(server);
  server.serializeAttachment({connected:Date.now(),code:new URL(request.url).pathname.split("/").at(-1)});
  if(!(await this.ctx.storage.getAlarm()))await this.ctx.storage.setAlarm(Date.now()+60000);
  send(server,{type:'hello'});
  return new Response(null,{status:101,webSocket:client});
 });}
 sockets(){return this.ctx.getWebSockets().filter(ws=>attachment(ws).id);}
 async saved(){return await this.ctx.storage.get('room');}
 start(room){
  const fixtureSeed=this.env.VAULT_QA_SEED;
  const seed=typeof fixtureSeed==='string'&&/^\d{1,9}$/.test(fixtureSeed)?Number(fixtureSeed):crypto.getRandomValues(new Uint32Array(1))[0];
  room.game=createGame({seed,mode:room.mode,roster:room.roster});
  room.deadline=Date.now()+GAME_MS;record(room,'The adventure begins.',1);
 }
 async publish(room){await this.ctx.storage.put('room',room);await this.schedule(room);this.broadcast(room);}
 broadcast(room){
  const view={code:room.code,host:room.host,max:room.max,mode:room.mode,roster:room.roster,started:!!room.game,deadline:room.deadline??null};
  for(const ws of this.sockets()){
   const {id}=attachment(ws);
   const game=room.game?viewFor(room.game,id):null;
   const viewer=game?.players.find(p=>p.id===id);
   const acquired=(room.game?.awards||[]).map((award,n)=>({award,n})).filter(({award})=>
     award.actor===id||(!award.privateLoot&&viewer?.level===award.level&&viewer?.pos===award.pos))
     .map(({award,n})=>({id:(award.at??room.game.revision)+':'+n,actor:award.actor,name:award.name,role:award.role,kind:award.kind,scene:award.scene,label:award.label,fromChest:award.fromChest}));
   const sounds=(room.game?.sounds||[]).map((e,i)=>({...e,i})).filter(e=>e.actor===id||!e.privateCue&&viewer?.level===e.level&&viewer?.pos===e.pos).map(e=>({id:(e.at??room.game.revision)+':'+e.i,cue:e.cue}));
   const response=room.speech;
   const visible=game&&response&&[...game.players,...game.guards,...game.monsters,...game.prisoners,...game.merchants].some(x=>x.id===response.speaker)
      && game.log.includes(response.text);
   const focused=room.game&&focusedDoorwayGuard(room.game,id);
   const priorQuote=room.guardQuotes?.[id];
   const guardQuote=(focused||priorQuote)&&guardPassageQuote(room.game,id,focused||priorQuote.target);
   send(ws,{type:'state',serverTime:Date.now(),you:id,room:view,game,acquired,sounds,guardQuote,events:room.events||[],speech:room.game?.dialogueTurn
      ?{...response,actor:room.game.dialogueTurn,canDismiss:id===room.game.dialogueTurn,
        speaker:visible?response.speaker:null,text:visible?response.text:(id===room.game.dialogueTurn?response.summary:'An adventurer is reading a dialogue response.')}
      :null,legal:room.game?legalActions(room.game,id):[]});
  }
 }
 async schedule(room){
  const now=Date.now();
  let alarm=room.deadline||room.created+LOBBY_MS;
  if(room.finished)alarm=room.finished+timers.finished;
  else if(room.game?.phase==='playing'&&!room.game.dialogueTurn&&!room.botBlocked){
   const actor=active(room.game);
   if(actor.bot||(actor.jailTurns>0&&!actor.keys))alarm=Math.min(alarm,now+timers.bot);
  }
  for(const ws of this.ctx.getWebSockets()){const a=attachment(ws);if(!a.id&&a.connected)alarm=Math.min(alarm,a.connected+60000);}
  await this.ctx.storage.setAlarm(Math.max(now+25,alarm));
 }
 webSocketMessage(ws,raw){return this.serial(async()=>{
  try{
   if(typeof raw!=='string'||raw.length>8192||new TextEncoder().encode(raw).length>8192){close(ws,1009);return;}
   const m=JSON.parse(raw);if(!m||typeof m!=='object'||Array.isArray(m))throw new Error('Invalid room message.');
   let room=await this.saved();const a=attachment(ws);
   if(Date.now()-(a.last||0)<80)return;
   ws.serializeAttachment({...a,last:Date.now()});
   if(m.type==='create'||m.type==='join'){
    if(a.id)throw new Error('Already in a room.');
    if(m.type==='create'){
     if(room)throw new Error('Unable to create this room. Try again.');
     if(!Number.isInteger(m.max)||m.max<1||m.max>COUNT||!['competitive','cooperative'].includes(m.mode))
      throw new Error('Invalid game settings.');
     const code=a.code;
     if(!ROOM.test(code||''))throw new Error('Invalid room address.');
     const p=player(m);room={code,host:p.id,mode:m.mode,max:m.max,roster:[p],created:Date.now()};
     ws.serializeAttachment({...attachment(ws),id:p.id});
     if(m.solo===true){addBots(room);this.start(room);}
    }else{
     if(!room||room.game||Date.now()>room.created+LOBBY_MS||m.code!==room.code||room.roster.length>=room.max)
      throw new Error('Room not found, full or already started.');
     const p=player(m,false,room.roster);room.roster.push(p);ws.serializeAttachment({...attachment(ws),id:p.id});
    }
    await this.publish(room);return;
   }
   if(!room||!a.id||!room.roster.some(p=>p.id===a.id))throw new Error('Create or join a room first.');
   if(m.type==='leave'){await this.detach(ws);send(ws,{type:'left'});close(ws);return;}
   if(m.type==='start'){
    if(room.host!==a.id||room.game||Date.now()>=room.created+LOBBY_MS)throw new Error('Only the host can start an open lobby.');
    if(m.fillBots===true)addBots(room);
    this.start(room);await this.publish(room);return;
   }
   if(m.type==='dismiss-dialogue'){
    if(!room.game||room.game.phase!=='playing')throw new Error('Game is not in progress.');
    if(Date.now()>=room.deadline){this.expire(room);await this.publish(room);return;}
    if(!Number.isInteger(m.revision)||m.revision!==room.game.revision)throw new Error('The dialogue already changed.');
    room.game=dismissDialogueTurn(room.game,a.id);
    room.speech=null;room.botBlocked=false;room.botBurst=0;
    if(room.game.phase!=='playing')room.finished=Date.now();
    await this.publish(room);return;
   }
   if(m.type==='action'){
    if(!room.game||room.game.phase!=='playing')throw new Error('Game is not in progress.');
    if(Date.now()>=room.deadline){this.expire(room);await this.publish(room);return;}
    if(!Number.isInteger(m.revision)||m.revision!==room.game.revision)throw new Error('Game changed; retry using the current board.');
    if(!m.action||typeof m.action!=='object'||Array.isArray(m.action)||typeof m.action.kind!=='string')throw new Error('Invalid action.');
    const prior=room.game.log.slice(),round=room.game.round;
    const quotes=room.guardQuotes??={};
    if(m.action.kind==='guard-offer'){
     const locked=quotes[a.id],now=guardPassageQuote(room.game,a.id,m.action.target);
     if(!locked||locked.target!==m.action.target||now?.price==null)throw new Error('Speak to this guard before offering a bribe.');
     if(m.action.acceptCounter===true&&now.counter!==m.action.give)throw new Error('The guard no longer offers that amount.');
     if(!Number.isSafeInteger(m.action.give))throw new Error('Choose a whole number of relics to offer.');
    }
    if(m.action.kind==='guard-bribe'&&m.action.quotedPrice!==undefined){
     const locked=quotes[a.id],now=guardPassageQuote(room.game,a.id,m.action.target);
     if(!locked||locked.target!==m.action.target||now?.price==null||now.price!==locked.price||now.price!==m.action.quotedPrice)throw new Error('The guard no longer offers that price. Ask for a new quote.');
    }
    const dialogue=!!m.action.target&&interactionCategory(m.action.kind)==='dialogue'&&!m.action.kind.startsWith('alliance-')&&m.action.kind!=='submit-jail';
    const responsePossible=!!m.action.target&&NPC_RESPONSE_ACTIONS.has(m.action.kind);
    room.game.clock=Date.now();room.game=executeTurn(room.game,a.id,m.action,{holdTurn:dialogue||responsePossible});
    if(['talk-guard','guard-offer','guard-supply','guard-attack','guard-cast-relic','guard-bribe'].includes(m.action.kind))quotes[a.id]=guardPassageQuote(room.game,a.id,m.action.target);
    else delete quotes[a.id];
    room.speech=null;
    if(room.game.dialogueTurn){
     const gameView=viewFor(room.game,a.id);
     const target=[...gameView.players,...gameView.guards,...gameView.monsters,...gameView.prisoners,...gameView.merchants].find(x=>x.id===m.action.target);
     const previous=viewLogOverlap(prior,gameView.log);
     const lines=gameView.log.slice(previous);
     const isGuard=gameView.guards.some(g=>g.id===m.action.target), isPrisoner=gameView.prisoners.some(x=>x.id===m.action.target);
     const name=isGuard?'Guard':isPrisoner?'Prisoner':target?.name;
     const directlySpoken=name&&lines.find(line=>line.startsWith(name+': ')
       ||m.action.kind==='read-creature'&&line.startsWith(name+' ')
       ||m.action.kind==='talk-prisoner'&&line==='The prisoner refuses to talk.');
     const responseText=m.action.kind==='talk-queen'?lines.find(line=>line.startsWith('Fairy Queen:')):directlySpoken||(responsePossible&&name&&lines.find(line=>
       (line.startsWith(name+' ')||isGuard&&line.startsWith('A guard '))
       &&/\b(?:ask|ask[s]|agree[sd]?|refus\w*|offer\w*|demand\w*|accept\w*|warn\w*)\b/i.test(line)));
     const summary=gameView.lastMove;
     if(dialogue||responseText)room.speech={speaker:responseText?m.action.target:a.id,text:responseText||summary,summary,revision:room.game.revision};
     else{room.game=dismissDialogueTurn(room.game,a.id,{unspoken:true});room.speech=null;}
    }
    record(room,room.game.lastMove,round);
    if(room.game.phase!=='playing')room.finished=Date.now();
    room.botBlocked=false;room.botBurst=0;await this.publish(room);return;
   }
   throw new Error('Unknown message.');
  }catch(e){send(ws,{type:'error',message:e instanceof SyntaxError?'Invalid room message.':String(e.message||'Action unavailable.').slice(0,170)});}
 });}
 expire(room){expireCampaign(room.game);delete room.game.dialogueTurn;room.speech=null;record(room,'The 60-minute match expired.');room.finished=Date.now();}
 async clear(){
  for(const ws of this.ctx.getWebSockets()){ws.serializeAttachment({});close(ws);}
  await this.ctx.storage.delete('room');await this.ctx.storage.deleteAlarm();
 }
 async detach(ws){
  const {id}=attachment(ws);ws.serializeAttachment({});
  if(!id)return;
  const room=await this.saved();if(!room)return;
  if(!this.sockets().length){await this.clear();return;}
  if(!room.game)room.roster=room.roster.filter(p=>p.id!==id);
  else{
   const p=room.roster.find(p=>p.id===id),member=room.game.players.find(p=>p.id===id);
   if(p)p.bot=true;
   if(member){clearProposalsFor(room.game,id);member.bot=true;const message=member.name+' disconnected; AI has taken over.';log(room.game,message);record(room,message);}
   if(room.game.dialogueTurn===id){room.game=dismissDialogueTurn(room.game,id);room.speech=null;room.botBlocked=false;room.botBurst=0;}
   if(room.game.phase!=='playing')room.finished=Date.now();
  }
  if(room.host===id)room.host=attachment(this.sockets()[0]).id;
  await this.publish(room);
 }
 webSocketClose(ws){return this.serial(async()=>{await this.detach(ws);close(ws);});}
 webSocketError(ws){return this.serial(async()=>{await this.detach(ws);close(ws);});}
 alarm(){return this.serial(async()=>{
  const now=Date.now();
  for(const ws of this.ctx.getWebSockets()){
   const a=attachment(ws);if(!a.id&&a.connected&&now-a.connected>=60000){ws.serializeAttachment({});close(ws);}
  }
  const room=await this.saved();
  if(!room||!this.sockets().length){await this.clear();return;}
  if((!room.game&&now>=room.created+LOBBY_MS)||(room.finished&&now>=room.finished+timers.finished)){await this.clear();return;}
  if(room.finished||!room.game){await this.schedule(room);return;}
  if(now>=room.deadline){this.expire(room);await this.publish(room);return;}
  if(room.game.phase==='playing'&&!room.game.dialogueTurn&&!room.botBlocked){
   const a=active(room.game),skip=a.jailTurns>0&&!a.keys;
   if(skip||a.bot){
    try{
     room.speech=null;
     room.game.clock=Date.now();const round=room.game.round;room.game=skip?executeTurn(room.game,a.id,{kind:'end'}):executeBot(room.game);record(room,room.game.lastMove,round);
     const next=active(room.game);
     room.botBurst=next&&(next.bot||(next.jailTurns>0&&!next.keys))?(room.botBurst||0)+1:0;
     room.botBlocked=room.botBurst>=32;
     if(room.game.phase!=='playing')room.finished=now;
    }catch{room.botBlocked=true;for(const ws of this.sockets())send(ws,{type:'error',message:'Bot decision unavailable.'});}
    if(room.botBlocked)for(const ws of this.sockets())send(ws,{type:'error',message:'Automatic turns paused. You can leave the match.'});
    await this.publish(room);return;
   }
  }
  await this.schedule(room);
 });}
}
