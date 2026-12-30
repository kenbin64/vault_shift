import {battleLook} from './vault-engine/battle-report.js';
import {roomLootClaim,awardClaimLoot,noteItemUse} from './vault-engine/rules.js';
import {newClaim,respond,allAnswered,planClaim,beginRolls,rollClaim,settleRolls,claimView,CLAIM_TTL_MS,ROLL_TTL_MS} from './vault-engine/loot-claims.js';
import {hasFairyWater,consumeFairyWater} from './vault-engine/magic-items.js';
import {botDecision} from './vault-engine/ai.js';
import {upgradeCourtTokens} from './vault-engine/court.js';
import {restoreOccupiedRoutes,repairStrandedExits,repairUnreachableRoutes} from './vault-engine/rotation-navigation.js';
import {restoreSafeOpening,seedSafeCurrency} from './vault-engine/guided-opening.js';
import {questionDefinition,QUESTION_TTL_MS,SOCIAL_COOLDOWN_MS} from './portal/vault-shift/social-questions.js';
import {setQuestMembership,questMembership,questMode,nearbyQuestKeys,pruneQuestMembership,isRemoteQuest} from './vault-engine/quest-parties.js';
import {validReaction,REACTION_COOLDOWN_MS} from './portal/vault-shift/emoji-reactions.js';
import {issueResume,identifyResume,missingParticipants,pauseCampaign,resumeCampaign,setHumanPresence,publicCampaign,noteDeparture,updateRejoinCheckpoints,rejoinEligibility} from './vault-engine/campaign-save.js';
import {normalizeAppearance} from './portal/vault-shift/character-profile.js';
import {choosePlayerColor} from './portal/vault-shift/player-colors.js';
import {validRaceRole,defaultRace} from './portal/vault-shift/races.js';
import {interactionCategory} from './portal/vault-shift/interaction.js';
import {DurableObject} from 'cloudflare:workers';
import {retireProhibitedCouriers,active,CLASSES,clearProposalsFor,createGame,expireCampaign,focusedDoorwayGuard,guardPassageQuote,legalActions,log,lootGuarded,viewFor,heldTradeView,settleHeldTrade,trustOf,canEnterRemoteQuest,setMapSharing,annotatedLegalActions} from './vault-engine/rules.js';
import {dismissDialogueTurn,executeTurn} from './vault-engine/ai.js';
const COUNT=4, LOBBY_MS=300000, GAME_MS=3600000, ROOM=/^[0-9A-F]{10}$/;
const timers={bot:450, finished:60000};
// Rejection sampling creates one uniform server D20, never a client-supplied score.
function authoritativeLootDie(){let n;do{n=crypto.getRandomValues(new Uint32Array(1))[0];}while(n>=4294967280);return 1+n%20;}
const NPC_RESPONSE_ACTIONS=new Set(['entourage-consult','ask-magic-reward','magic-gift','offer-flask','guard-bribe','guard-offer','guard-supply','guard-attack','guard-cast-relic','request-loyalty','request-guard-loyalty','mercy-clue','npc-trade-request','npc-trade-accept','npc-trade-decline','hire-guide','hire-courier','hire-courier-food','buy-information','barter-information','loyal-noble-information','enlist-noble','buy-knave-loyalty','buy-prisoner-loyalty','guide-passage','buy-spell','trade-spell']);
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
 sex:['Female','Male','Other'].includes(m.sex)?m.sex:'',color:choosePlayerColor(m.color,roster),appearance:normalizeAppearance(m.appearance,race),bot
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
 reactionTimes=new Map();
 socialTimes=new Map();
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
 async saved(){const room=await this.ctx.storage.get('room');if(room?.game){upgradeCourtTokens(room.game);retireProhibitedCouriers(room.game);room.game.smartRotation=true;room.game.sharedLootClaims=true;restoreSafeOpening(room.game);seedSafeCurrency(room.game);if(!room.game.occupiedRotation)restoreOccupiedRoutes(room.game);repairStrandedExits(room.game);repairUnreachableRoutes(room.game);}return room;}
 start(room){
  const fixtureSeed=this.env.VAULT_QA_SEED;
  const seed=typeof fixtureSeed==='string'&&/^\d{1,9}$/.test(fixtureSeed)?Number(fixtureSeed):crypto.getRandomValues(new Uint32Array(1))[0];
  room.game=createGame({seed,mode:room.mode,roster:room.roster,guidedOpening:'private-homes',freeRotation:true,fishingPassage:true,forestVillages:true});
 room.game.smartRotation=true;room.game.sharedLootClaims=true;
  room.deadline=Date.now()+GAME_MS;record(room,'The adventure begins.',1);
 }
 async publish(room){if(room.game){pruneQuestMembership(room.game);const ids=this.sockets().map(ws=>attachment(ws).id);for(const id of updateRejoinCheckpoints(room,ids)){const name=room.roster.find(p=>p.id===id)?.name||'A missing participant';record(room,name+' missed the level transition and cannot reclaim this campaign seat.');}}await this.ctx.storage.put('room',room);await this.schedule(room);this.broadcast(room);}
 broadcast(room){
  const view={code:room.code,host:room.host,max:room.max,mode:room.mode,roster:room.roster,started:!!room.game,socialWaiting:!!room.socialPending,deadline:room.deadline??null,...publicCampaign(room,this.sockets().map(ws=>attachment(ws).id))};
  for(const ws of this.sockets()){
   const {id}=attachment(ws);
   const game=room.game?viewFor(room.game,id):null;
   const viewer=game?.players.find(p=>p.id===id);
   const acquired=(room.game?.awards||[]).map((award,n)=>({award,n})).filter(({award})=>
     award.actor===id)
     .map(({award,n})=>({id:(award.at??room.game.revision)+':'+n,actor:award.actor,name:award.name,role:award.role,kind:award.kind,scene:award.scene,label:award.label,verb:award.verb,healthDelta:award.healthDelta,fromChest:award.fromChest,figure:battleLook(room.game,room.game.players.find(p=>p.id===award.actor))}));
   const sounds=(room.game?.sounds||[]).map((e,i)=>({...e,i})).filter(e=>e.actor===id||!e.privateCue&&viewer?.level===e.level&&viewer?.pos===e.pos).map(e=>({id:(e.at??room.game.revision)+':'+e.i,cue:e.cue}));
   const response=room.speech;const tradePrompt=heldTradeView(room.game,room.tradeHold,id);
   const visible=id===room.game?.dialogueTurn&&game&&response&&game.log.includes(response.text);
   const focused=room.game&&focusedDoorwayGuard(room.game,id);
   const priorQuote=room.guardQuotes?.[id];
   const guardQuote=(focused||priorQuote)&&guardPassageQuote(room.game,id,focused||priorQuote.target);
   send(ws,{type:'state',serverTime:Date.now(),you:id,room:view,game,acquired,sounds,visualCues:(game?.visualCues??[]),consultations:(room.game?.consultationResponses||[]).filter(x=>x.actor===id).map(x=>({...x,key:room.game.revision+':'+x.npc})),guardQuote,tradePrompt,lootClaimPrompt:claimView(room.lootClaim,id,!!room.game?.players.find(p=>p.id===id&&hasFairyWater(p))),events:room.events||[],speech:room.game?.dialogueTurn&&!room.tradeHold&&!room.lootClaim
      ?{...response,actor:room.game.dialogueTurn,canDismiss:id===room.game.dialogueTurn,
        speaker:visible?response.speaker:null,text:visible?response.text:(id===room.game.dialogueTurn?response.summary:'An adventurer is reading a dialogue response.')}
      :null,legal:room.game&&!room.paused&&!room.socialPending?annotatedLegalActions(room.game,id):[]});
  }
 }
 // Complete one held asker turn; replying/declining never consumes recipient AP.
 settleSocial(room,reason){
  const q=room.socialPending;if(!q)return false;delete room.socialPending;
  const g=room.game;if(g?.phase==='playing'&&g.ap===1&&active(g).id===q.from){
   const round=g.round,name=active(g).name;g.clock=Date.now();room.game=executeTurn(g,q.from,{kind:'end'});
   room.game.lastMove=name+' completed a question transaction.';record(room,room.game.lastMove,round);
   room.speech=null;room.botBlocked=false;room.botBurst=0;if(room.game.phase!=='playing')room.finished=Date.now();
  }
  for(const peer of this.sockets())if([q.from,q.to].includes(attachment(peer).id))send(peer,{type:'social-closed',id:q.id,reason});
  return true;
 }
 async schedule(room){
  const now=Date.now();
  if(room.paused){const pending=this.ctx.getWebSockets().map(attachment).filter(a=>!a.id&&a.connected).map(a=>a.connected+60000);if(pending.length)await this.ctx.storage.setAlarm(Math.max(now+25,Math.min(...pending)));else await this.ctx.storage.deleteAlarm();return;}
  let alarm=room.deadline||room.created+LOBBY_MS;
  if(room.socialPending)alarm=Math.min(alarm,room.socialPending.expires);if(room.lootClaim)alarm=Math.min(alarm,room.lootClaim.deadline);
  if(room.finished)alarm=room.finished+timers.finished;else if(room.tradeHold)alarm=Math.min(alarm,room.tradeHold.deadline);
  else if(room.game?.phase==='playing'&&!room.socialPending&&!room.game.dialogueTurn&&!room.botBlocked){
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
   if(m.type!=='quest-membership'&&m.type!=='trade-response'&&m.type!=='loot-claim-response'&&m.type!=='loot-claim-roll'&&Date.now()-(a.last||0)<80)return;
   if(m.type!=='quest-membership'&&m.type!=='trade-response'&&m.type!=='loot-claim-response'&&m.type!=='loot-claim-roll')ws.serializeAttachment({...a,last:Date.now()});
   if(m.type==='resume'){
    if(a.id)throw Error('Already in a room.');
    const id=await identifyResume(room,a.code,m.token);
    if(!id)throw Error('Saved campaign or private resume key not found.');
    if(room.game.phase!=='playing')throw Error('This campaign has already ended.');
    const eligibility=rejoinEligibility(room,id,this.sockets().map(ws=>attachment(ws).id));if(!eligibility.allowed)throw Error(eligibility.reason);
    if(m.cosmetic!==undefined){
     if(!m.cosmetic||typeof m.cosmetic!=='object'||!['Female','Male','Other'].includes(m.cosmetic.sex))throw Error('Choose a valid cosmetic profile.');
     const member=room.game.players.find(p=>p.id===id),row=room.roster.find(p=>p.id===id);
     const appearance=normalizeAppearance(m.cosmetic.appearance,member.race);
     member.appearance=appearance;member.sex=m.cosmetic.sex;row.appearance=appearance;row.sex=m.cosmetic.sex;
    }
    for(const other of this.sockets())if(other!==ws&&attachment(other).id===id){other.serializeAttachment({});close(other);}
    ws.serializeAttachment({...attachment(ws),id});
    setHumanPresence(room,id,true);if(!room.paused){room.botBlocked=false;room.botBurst=0;}
    await this.publish(room);return;
   }
   if(m.type==='create'||m.type==='join'){
    if(a.id)throw new Error('Already in a room.');
    if(m.type==='create'){
     if(room)throw new Error('Unable to create this room. Try again.');
     if(!Number.isInteger(m.max)||m.max<1||m.max>COUNT||!['competitive','cooperative'].includes(m.mode))
      throw new Error('Invalid game settings.');
     const code=a.code;
     if(!ROOM.test(code||''))throw new Error('Invalid room address.');
     const p=player(m);room={code,host:p.id,mode:m.mode,max:m.max,roster:[p],created:Date.now()};p.ready=true;
     ws.serializeAttachment({...attachment(ws),id:p.id});
     if(m.solo===true){addBots(room);this.start(room);}
    }else{
     if(!room||room.game||Date.now()>room.created+LOBBY_MS||m.code!==room.code||room.roster.length>=room.max)
      throw new Error('Room not found, full or already started.');
     const p=player(m,false,room.roster);p.ready=m.lobbyReady!==false;room.roster.push(p);ws.serializeAttachment({...attachment(ws),id:p.id});
    }
    const id=attachment(ws).id,token=await issueResume(room,id);
    await this.publish(room);send(ws,{type:'resume-key',code:room.code,token,name:room.roster.find(p=>p.id===id).name,host:room.host===id});return;
   }
   if(!room||!a.id||!room.roster.some(p=>p.id===a.id))throw new Error('Create or join a room first.');
   if(m.type==='lobby-ready'){
    if(room.game||typeof m.ready!=='boolean')throw Error('Readiness is available only in the invitation lobby.');
    room.roster.find(p=>p.id===a.id).ready=m.ready;await this.publish(room);return;
   }
   if(m.type==='lobby-remove'){
    if(room.game||room.host!==a.id||m.target===a.id)throw Error('Only the host may remove another waiting player.');
    const peer=this.sockets().find(s=>attachment(s).id===m.target);
    if(!peer)throw Error('That player is not in the waiting room.');
    await this.detach(peer);send(peer,{type:'left',reason:'The host removed you from the invitation room.'});close(peer);return;
   }
   if(m.type==='loot-claim-response'||m.type==='loot-claim-roll'){
    const q=room.lootClaim,member=room.game?.players.find(p=>p.id===a.id);
    if(!q||room.paused||!member||member.bot||m.id!==q.id)throw Error('No available loot claim.');
    if(Date.now()>=room.deadline){this.expire(room);await this.publish(room);return;}
    if(Date.now()>=q.deadline){this.finishLootClaim(room,false,true);await this.publish(room);return;}
    if(m.type==='loot-claim-roll'){
     if(!(roomLootClaim(room.game,q.from,q.key)?.players||[]).includes(a.id))throw Error('This adventurer is no longer eligible.');
     rollClaim(q,a.id,authoritativeLootDie);
     this.finishLootClaim(room);
    }else{
     respond(q,a.id,m.response,hasFairyWater(member));
     if(allAnswered(q))this.finishLootClaim(room);
    }
    await this.publish(room);return;
   }
   if(room.lootClaim&&!['reaction','leave','save-campaign'].includes(m.type))throw Error('Wait for the current loot claim.');
   if(['social-question','social-answer','social-decline'].includes(m.type)){
    const now=Date.now(),member=room.game?.players.find(p=>p.id===a.id);
    const reject=message=>send(ws,{type:'social-error',message});
    if(!member||member.bot||room.game.phase!=='playing'||room.paused){reject('Join an active adventure first.');return;}
    if(room.socialPending?.expires<=now){this.settleSocial(room,'expired');await this.publish(room);reject('The question expired.');return;}
    if(m.type==='social-question'){
      if(now-(this.socialTimes.get(a.id)||0)<SOCIAL_COOLDOWN_MS){reject('Wait a moment before asking again.');return;}
      const target=room.game.players.find(p=>p.id===m.target),recipient=target&&this.sockets().find(s=>attachment(s).id===target.id);
      if(room.socialPending||room.game.dialogueTurn||room.game.ap!==1||active(room.game).id!==member.id||m.revision!==room.game.revision||!legalActions(room.game,member.id).some(x=>x.kind==='end')){reject('Ask a question on your own available turn.');return;}
      if(!questionDefinition(m.question)||!target||target.id===member.id||target.bot||!recipient||target.level!==member.level||target.pos!==member.pos){reject('Choose a nearby connected adventurer and available question.');return;}
      const id=crypto.randomUUID(),q={id,from:member.id,to:target.id,question:m.question,expires:Math.min(now+QUESTION_TTL_MS,room.deadline)};
      room.socialPending=q;this.socialTimes.set(a.id,now);
      const event={type:'social-question',...q};send(ws,event);send(recipient,event);await this.publish(room);return;
    }
    const q=room.socialPending;
    if(!q||q.id!==m.id||q.to!==member.id||(m.type==='social-answer'&&!validReaction(member.race,m.reaction))){reject('No available question or valid emoji to answer.');return;}
    if(m.type==='social-answer'){
      const event={type:'social-answer',id:q.id,from:member.id,to:q.from,question:q.question,reaction:m.reaction};
      for(const peer of this.sockets())if([q.from,q.to].includes(attachment(peer).id))send(peer,event);
    }
    this.settleSocial(room,m.type==='social-answer'?'answered':'declined');await this.publish(room);return;
   }
   if(m.type==='reaction'){
    // Ephemeral public room event, server-derived sender and fixed ID only. No gameplay mutation.
    const member=room.game?.players.find(p=>p.id===a.id),now=Date.now();
    if(!member||member.bot||room.game.phase!=='playing'||!validReaction(member.race,m.reaction)){
     send(ws,{type:'reaction-error',message:'Choose an available reaction for your character.'});return;
    }
    if(now-(this.reactionTimes.get(a.id)||0)<REACTION_COOLDOWN_MS||now-(a.lastReaction||0)<REACTION_COOLDOWN_MS){
     send(ws,{type:'reaction-error',message:'Wait a moment before reacting again.'});return;
    }
    this.reactionTimes.set(a.id,now);ws.serializeAttachment({...attachment(ws),lastReaction:now});
    for(const peer of this.sockets())send(peer,{type:'reaction',player:a.id,reaction:m.reaction});
    return;
   }
   if(m.type==='leave'){await this.detach(ws);send(ws,{type:'left'});close(ws);return;}
   if(m.type==='save-campaign'){
    if(room.socialPending)throw Error('Wait for the question response before saving.');
    if(room.host!==a.id)throw Error('Only the host may save and pause the campaign.');
    if(!room.game||room.game.phase!=='playing')throw Error('No active campaign to save.');
    if(!Number.isInteger(m.revision)||m.revision!==room.game.revision)throw Error('Game changed; retry using the current board.');
    if(room.paused)throw Error('The campaign is already saved.');
    if(room.lootClaim)this.finishLootClaim(room,true);if(room.tradeHold)this.finishHeldTrade(room,'cancel');if(!pauseCampaign(room,Date.now())){this.expire(room);await this.publish(room);return;}
    record(room,'The host saved the campaign and paused the clock.');await this.publish(room);return;
   }
   if(m.type==='resume-campaign'){
    if(room.host!==a.id)throw Error('Only the host may resume the campaign.');
    if(!room.paused)throw Error('The campaign is not paused.');
    if(!Number.isInteger(m.revision)||m.revision!==room.game.revision)throw Error('Game changed; retry using the current board.');
    const ids=this.sockets().map(ws=>attachment(ws).id),missing=missingParticipants(room,ids);
    if(missing.length&&m.fillBots!==true)throw Error('Wait for all original players, or explicitly resume with AI substitutes.');
    for(const p of room.roster)setHumanPresence(room,p.id,ids.includes(p.id));
    resumeCampaign(room,Date.now());
    if(room.game.dialogueTurn&&missing.some(p=>p.id===room.game.dialogueTurn)){room.game=dismissDialogueTurn(room.game,room.game.dialogueTurn);room.speech=null;}
    record(room,'The host resumed the saved campaign.');await this.publish(room);return;
   }
   if(m.type==='map-sharing'){if(!room.game||room.paused)throw Error('Resume the campaign to change map sharing.');setMapSharing(room.game,a.id,m.share);await this.publish(room);return;}
   if(m.type==='quest-membership'){
    const s=room.game,p=s?.players.find(p=>p.id===a.id);if(!p||s.phase!=='playing'||room.paused)throw Error('Quest is unavailable while the campaign is paused or ended.');
    let key=m.key,previous=questMembership(s,a.id),mode=m.mode??'cooperative',remoteAuthorized=false;
    if(key===null){if(m.closeKey&&m.closeKey!==(isRemoteQuest(s,p)?'remote':previous))return;setQuestMembership(s,a.id,null);await this.publish(room);return;}
    if(m.invite!==undefined){
     const invitation=room.questInvites?.[a.id];
     if(typeof m.invite!=='string'||!invitation||invitation.token!==m.invite||Date.now()>invitation.expires||!s.players.some(x=>questMembership(s,x.id)===invitation.key))throw Error('Invitation expired or invalid.');
     if(!canEnterRemoteQuest(s,p))throw Error('Resolve the current encounter before accepting a side quest.');
     key=invitation.key;mode=invitation.mode;remoteAuthorized=true;delete room.questInvites[a.id];
    }
    if(key===previous)return;
    if(!canEnterRemoteQuest(s,p))throw Error('Resolve the encounter before entering this side quest.');
    setQuestMembership(s,a.id,key,mode,{remote:remoteAuthorized});if(remoteAuthorized){await this.publish(room);return;}
    const q=key.startsWith('activity:')?s.activities.find(x=>'activity:'+x.id===key):key.startsWith('puzzle:')?s.sideChallenges.find(x=>'puzzle:'+x.id===key):null;
    const title=q?.title??({hunt:'Woodland tracking',chance:'Lucky stones',maze:'Stone labyrinth',darts:'Woodland darts'}[q?.kind]??'River fishing');
    for(const peer of this.sockets()){const id=attachment(peer).id,other=s.players.find(x=>x.id===id);if(!other||other.bot||id===a.id||questMembership(s,id)===key)continue;const eligible=canEnterRemoteQuest(s,other);const token=Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join('');if(eligible)(room.questInvites??={})[id]={token,key,mode,expires:Date.now()+120000};send(peer,{type:'quest-invite',name:p.name,title,mode,token:eligible?token:null,eligible});}
    await this.publish(room);return;
   }
   if(room.paused)throw Error('Campaign saved and paused. Only the host can resume.');
   if(m.type==='start'){
    if(room.host!==a.id||room.game||Date.now()>=room.created+LOBBY_MS)throw new Error('Only the host can start an open lobby.');
    if(room.roster.some(p=>p.ready===false))throw Error('Wait for all players to be ready.');
    if(m.fillBots===true)addBots(room);
    this.start(room);await this.publish(room);return;
   }
   if(m.type==='trade-response'){
    if(room.paused||!room.tradeHold)throw Error('No pending trade transaction.');
    const h=room.tradeHold;if(Date.now()>=room.deadline){this.expire(room);await this.publish(room);return;}
    if(Date.now()>=h.deadline){this.finishHeldTrade(room,'cancel');await this.publish(room);return;}
    if(m.id!==h.id||a.id!==h.to||!['accept','reject','counter'].includes(m.response))throw Error('Invalid trade response.');
    this.finishHeldTrade(room,m.response,m.give,m.want);await this.publish(room);return;
   }
   if(m.type==='dismiss-dialogue'){if(room.tradeHold)throw Error('Waiting for a trade response.');
    if(!room.game||room.game.phase!=='playing')throw new Error('Game is not in progress.');
    if(Date.now()>=room.deadline){this.expire(room);await this.publish(room);return;}
    if(!Number.isInteger(m.revision)||m.revision!==room.game.revision)throw new Error('The dialogue already changed.');
    room.game=dismissDialogueTurn(room.game,a.id,{acknowledge:true});
    room.speech=null;room.botBlocked=false;room.botBurst=0;
    if(room.game.phase!=='playing')room.finished=Date.now();
    await this.publish(room);return;
   }
   if(m.type==='action'){
    if(room.socialPending)throw Error('Wait for the question response or expiry before another action.');
    if(!room.game||room.game.phase!=='playing')throw new Error('Game is not in progress.');
    if(Date.now()>=room.deadline){this.expire(room);await this.publish(room);return;}
    if(!Number.isInteger(m.revision)||m.revision!==room.game.revision)throw new Error('Game changed; retry using the current board.');
    if(!m.action||typeof m.action!=='object'||Array.isArray(m.action)||typeof m.action.kind!=='string')throw new Error('Invalid action.');
    if(room.tradeHold)throw Error('Waiting for the current trade response.');
    if(m.action.kind==='grab-item'&&this.beginLootClaim(room,a.id,m.action)){
     await this.publish(room);return;
    }
    if(['player-trade-offer','player-trade-ground-offer'].includes(m.action.kind)){
     const target=room.game.players.find(p=>p.id===(m.action.kind==='player-trade-ground-offer'?m.action.give:m.action.target));
     room.game.clock=Date.now();room.game=executeTurn(room.game,a.id,m.action,{holdTurn:true});
     const hold={id:Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join(''),from:a.id,to:target.id,deadline:Math.min(room.deadline,Date.now()+30000)};
     room.tradeHold=hold;room.speech=null;record(room,room.game.lastMove,room.game.round);
     if(target.bot||!this.sockets().some(peer=>attachment(peer).id===target.id)){
      const offer=heldTradeView(room.game,hold,target.id);
      const response=target.bot&&offer?.canAccept&&trustOf(room.game,target.id,a.id)>=5?'accept':'reject';this.finishHeldTrade(room,response);
     }
     await this.publish(room);return;
    }
    const prior=viewFor(room.game,a.id).log.slice(),round=room.game.round;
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
    const courtDialogue=['question-dancer','court-pay','court-refuse','ask-dance','finish-dance'].includes(m.action.kind);
    const dialogue=courtDialogue||m.action.kind==='talk-queen'||!!m.action.target&&interactionCategory(m.action.kind)==='dialogue'&&!m.action.kind.startsWith('alliance-')&&m.action.kind!=='submit-jail';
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
     const responseText=courtDialogue?lines.find(line=>line===room.game.players.find(p=>p.id===a.id)?.ballMessage):m.action.kind==='entourage-consult'?lines.find(line=>/I advise against|I am willing to fight|I prefer to watch/.test(line)):m.action.kind==='talk-queen'?lines.find(line=>line.startsWith('Fairy Queen:')):directlySpoken||(responsePossible&&name&&lines.find(line=>
       (line.startsWith(name+' ')||isGuard&&line.startsWith('A guard '))
       &&/\b(?:ask|ask[s]|agree[sd]?|refus\w*|offer\w*|demand\w*|accept\w*|warn\w*)\b/i.test(line)));
     const summary=gameView.lastMove;
     const noteReply=lines.find(line=>line.endsWith('received a private clue.'));
     if(dialogue||responseText||responsePossible&&!['guard-attack','guard-cast-relic'].includes(m.action.kind))room.speech={speaker:responseText&&m.action.target?m.action.target:a.id,text:responseText||noteReply||summary,summary,revision:room.game.revision};
     else{room.game=dismissDialogueTurn(room.game,a.id,{unspoken:true});room.speech=null;}
    }
    record(room,room.game.lastMove,round);
    if(room.game.phase!=='playing')room.finished=Date.now();
    room.botBlocked=false;room.botBurst=0;await this.publish(room);return;
   }
   throw new Error('Unknown message.');
  }catch(e){send(ws,{type:'error',message:e instanceof SyntaxError?'Invalid room message.':String(e.message||'Action unavailable.').slice(0,170)});}
 });}
 beginLootClaim(room,id,action){
  const g=room.game;
  if(!g.sharedLootClaims||!legalActions(g,id).some(a=>a.kind==='grab-item'&&a.target===action.target))return false;
  const info=roomLootClaim(g,id,action.target);
  if(!info||info.players.length<2)return false;
  if(action.useTurnToken===true)throw Error('Disputed loot is one transaction. Save the extra action token for another turn.');
  const claim=newClaim({id:crypto.randomUUID(),from:id,key:action.target,item:info.item,players:info.players,deadline:Math.min(room.deadline,Date.now()+CLAIM_TTL_MS)});
  // Consume the initiating action now, before any participant can respond; the turn remains held.
  g.clock=Date.now();room.game=executeTurn(g,id,{kind:'end'},{holdTurn:true});
  room.lootClaim=claim;room.speech=null;
  for(const player of room.game.players.filter(p=>p.bot&&claim.players.includes(p.id)))respond(claim,player.id,'claim',false);
  if(allAnswered(claim))this.finishLootClaim(room);
  return true;
 }
 finishLootClaim(room,cancel=false,expired=false){
  const q=room.lootClaim;if(!q)return;
  const g=room.game,player=id=>g.players.find(p=>p.id===id);
  const stillEligible=roomLootClaim(g,q.from,q.key)?.players||[];
  const eligible=id=>stillEligible.includes(id);
  let outcome;
  if(cancel)outcome={winner:null,fairy:false,rolls:[]};
  else if(q.phase==='roll')outcome=settleRolls(q,eligible,expired);
  else{
   outcome=planClaim(q,eligible,id=>hasFairyWater(player(id)));
   if(outcome.rollers){
    beginRolls(q,outcome.rollers,Math.min(room.deadline,Date.now()+ROLL_TTL_MS));
    // Only bot seats roll automatically; human players must click their own die.
    for(const id of q.rollers)if(player(id)?.bot)rollClaim(q,id,authoritativeLootDie);
    outcome=settleRolls(q,eligible);
   }
  }
  if(!outcome)return;
  if(outcome.winner){
   // Both grant and token consumption operate on a clone, so a failed validation cannot lose water.
   const next=structuredClone(g),winner=next.players.find(p=>p.id===outcome.winner);
   if(outcome.fairy){if(!consumeFairyWater(winner))throw Error('Fairy fountain water is no longer available.');noteItemUse(next,winner,{kind:'flask',known:true,contents:'fairy-water'});}
   awardClaimLoot(next,winner.id,q.key);
   room.game=next;
   const rolls=outcome.rolls.map(x=>player(x.id).name+' '+x.value).join(', ');
   record(room,winner.name+' received the disputed loot'+(outcome.fairy?' using Fairy fountain water.':rolls?' ('+rolls+').':'.'));
  }else record(room,'The loot claim concluded without an award.');
  delete room.lootClaim;room.speech=null;room.game=dismissDialogueTurn(room.game,q.from);room.botBlocked=false;room.botBurst=0;
  if(room.game.phase!=='playing')room.finished=Date.now();
 }
 finishHeldTrade(room,response,give,want){
  const h=room.tradeHold;if(!h)return;
  settleHeldTrade(room.game,h,h.to,response,give,want);
  delete room.tradeHold;room.speech=null;room.game=dismissDialogueTurn(room.game,h.from);room.botBlocked=false;room.botBurst=0;record(room,room.game.log.at(-1),room.game.round);
  if(room.game.phase!=='playing')room.finished=Date.now();
 }
 expire(room){delete room.lootClaim;if(room.tradeHold){const h=room.tradeHold;room.game.tradeOffers=room.game.tradeOffers.filter(x=>!(x.from===h.from&&x.to===h.to));delete room.tradeHold;}expireCampaign(room.game);delete room.game.dialogueTurn;room.speech=null;record(room,'The 60-minute match expired.');room.finished=Date.now();}
 async clear(){
  for(const ws of this.ctx.getWebSockets()){ws.serializeAttachment({});close(ws);}
  await this.ctx.storage.delete('room');await this.ctx.storage.deleteAlarm();
 }
 async detach(ws){
  const {id}=attachment(ws);ws.serializeAttachment({});
  if(!id)return;
  const room=await this.saved();if(!room)return;
  if(room.game)noteDeparture(room,id);if(room.lootClaim?.players.includes(id)){if(room.host===id||room.lootClaim.from===id)this.finishLootClaim(room,true);else{room.lootClaim.responses[id]="pass";if(room.lootClaim.phase==='roll'||allAnswered(room.lootClaim))this.finishLootClaim(room);}}
  if(room.socialPending&&[room.socialPending.from,room.socialPending.to].includes(id))this.settleSocial(room,'disconnected');if(room.game)setQuestMembership(room.game,id,null);if(room.questInvites)delete room.questInvites[id];if(room.tradeHold&&(room.tradeHold.from===id||room.tradeHold.to===id))this.finishHeldTrade(room,'cancel');
  if(room.paused){await this.publish(room);return;}
  if(room.game?.phase==='playing'&&(room.host===id||!this.sockets().length)){
   if(pauseCampaign(room,Date.now())){record(room,'Campaign automatically saved when the host or last player disconnected.');await this.publish(room);return;}
   this.expire(room);
  }
  if(!this.sockets().length){await this.clear();return;}
  if(!room.game){room.roster=room.roster.filter(p=>p.id!==id);if(room.resumeKeys)delete room.resumeKeys[id];}
  else{
   const member=room.game.players.find(p=>p.id===id);
   if(member){clearProposalsFor(room.game,id);setHumanPresence(room,id,false);const message=member.name+' disconnected; AI has taken over until they return.';log(room.game,message);record(room,message);}
   if(room.game.dialogueTurn===id){room.game=dismissDialogueTurn(room.game,id);room.speech=null;room.botBlocked=false;room.botBurst=0;}
   if(room.game.phase!=='playing')room.finished=Date.now();
  }
  if(room.host===id&&!room.game)room.host=attachment(this.sockets()[0]).id;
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
  if(room?.paused){await this.schedule(room);return;}
  if(!room||!this.sockets().length){await this.clear();return;}
  if((!room.game&&now>=room.created+LOBBY_MS)||(room.finished&&now>=room.finished+timers.finished)){await this.clear();return;}
  if(room.finished||!room.game){await this.schedule(room);return;}
  if(room.socialPending&&now>=room.socialPending.expires){this.settleSocial(room,'expired');await this.publish(room);return;}
  if(now>=room.deadline){this.expire(room);await this.publish(room);return;}if(room.lootClaim&&now>=room.lootClaim.deadline){this.finishLootClaim(room,false,true);await this.publish(room);return;}if(room.tradeHold&&now>=room.tradeHold.deadline){this.finishHeldTrade(room,'cancel');await this.publish(room);return;}
  if(room.game.phase==='playing'&&!room.socialPending&&!room.game.dialogueTurn&&!room.botBlocked){
   const a=active(room.game),skip=a.jailTurns>0&&!a.keys;
   if(skip||a.bot){
    try{
     room.speech=null;
     room.game.clock=Date.now();const round=room.game.round;
     const choice=skip?null:botDecision(room.game);
     if(choice?.action.kind==='grab-item'&&this.beginLootClaim(room,a.id,choice.action)){await this.publish(room);return;}
     room.game=skip?executeTurn(room.game,a.id,{kind:'end'}):executeTurn(room.game,a.id,choice.action,{trace:choice.trace});record(room,room.game.lastMove,round);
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
