// Authoritative campaign lifecycle: freeze elapsed time and keep identities private.
// Resume credentials are high-entropy bearer secrets. Only their hashes live in the room.
const TOKEN=/^[0-9a-f]{64}$/;
export const newResumeToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
export async function tokenDigest(token){if(typeof token!=='string'||!TOKEN.test(token))return null;const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));return Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');}
export async function issueResume(room,id){const token=newResumeToken();(room.resumeKeys??={})[id]=await tokenDigest(token);return token;}
export async function identifyResume(room,code,token){if(!room?.game||code!==room.code)return null;const hash=await tokenDigest(token);if(!hash)return null;return Object.entries(room.resumeKeys||{}).find(([id,h])=>h===hash&&room.roster.some(p=>p.id===id))?.[0]||null;}
// Forest uses index 6 internally, but precedes dungeon 0 and castle levels 3..5.
const levelOrder=level=>level===6?0:Number.isInteger(level)&&level>=0&&level<6?level+1:null;
const originalHuman=(room,id)=>Object.hasOwn(room.resumeKeys||{},id);
const seat=(room,id)=>room.game?.players.find(p=>p.id===id);
const checkpoint=(room,id)=>Object.hasOwn(room.rejoinCheckpoints||{},id)?room.rejoinCheckpoints[id]:null;
const liveHumans=(room,connectedIds)=>new Set(connectedIds??room.roster.filter(p=>!p.bot).map(p=>p.id));
const excluded=()=>({allowed:false,reason:'The party advanced to a new level while you were away. Your seat cannot rejoin this campaign.'});
const differentLevel=()=>({allowed:false,reason:'Return when all active players are together on your saved level.'});
// Keep the departure level on the first disconnect, never rewrite it after AI turns.
export function noteDeparture(room,id){
 if(!originalHuman(room,id)||checkpoint(room,id))return false;
 const p=seat(room,id);if(!p||levelOrder(p.level)===null)return false;
 (room.rejoinCheckpoints??={})[id]={level:p.level,excluded:false};return true;
}
// Invoke after every committed turn or level change and before persisting the room.
// For older saves, a missing seat without a checkpoint starts at its stored level;
// no historical departure level can be reconstructed from that old format.
export function updateRejoinCheckpoints(room,connectedIds){
 if(!room.game)return [];
 const live=liveHumans(room,connectedIds),advanced=[];
 for(const p of room.game.players){
  if(!originalHuman(room,p.id)||live.has(p.id))continue;
  noteDeparture(room,p.id);
  const c=checkpoint(room,p.id);if(!c||c.excluded)continue;
  const order=levelOrder(c.level);if(order===null)continue;
  const later=q=>levelOrder(q.level)!==null&&levelOrder(q.level)>order;
  if(later(p)||room.game.players.some(q=>q.id!==p.id&&originalHuman(room,q.id)&&live.has(q.id)&&later(q))){c.excluded=true;advanced.push(p.id);}
 }
 return advanced;
}
// This is an authoritative, separate check after authenticating the resume key.
// A temporary different-level denial is not exclusion; peers may catch up.
export function rejoinEligibility(room,id,connectedIds){
 if(!originalHuman(room,id)||!seat(room,id))return {allowed:false,reason:'Saved participant not found.'};
 const live=liveHumans(room,connectedIds);
 updateRejoinCheckpoints(room,live);
 const c=checkpoint(room,id);
 if(c?.excluded)return excluded();
 if(!c)return {allowed:true}; // already-connected replacement socket
 if(seat(room,id).level!==c.level||room.game.players.some(q=>q.id!==id&&originalHuman(room,q.id)&&live.has(q.id)&&q.level!==c.level))return differentLevel();
 return {allowed:true};
}
export function missingParticipants(room,connectedIds){const live=new Set(connectedIds);return room.roster.filter(p=>originalHuman(room,p.id)&&!live.has(p.id)&&!checkpoint(room,p.id)?.excluded);}
export function pauseCampaign(room,now){if(!room.game||room.game.phase!=='playing'||room.paused)return false;const left=Math.max(0,room.deadline-now);if(left===0)return false;room.paused=true;room.pausedAt=now;room.remainingMs=left;room.deadline=null;room.game.revision++;room.game.awards=[];room.game.sounds=[];return true;}
export function resumeCampaign(room,now){if(!room.paused||!room.game||room.game.phase!=='playing')return false;const delta=Math.max(0,now-room.pausedAt);for(const p of room.game.players)if(p.dance&&Number.isFinite(p.dance.start))p.dance.start+=delta;room.game.clock=now;room.deadline=now+room.remainingMs;room.paused=false;delete room.pausedAt;delete room.remainingMs;room.game.revision++;room.botBlocked=false;room.botBurst=0;return true;}
export function setHumanPresence(room,id,present){if(!originalHuman(room,id))return false;if(present){if(checkpoint(room,id)?.excluded)return false;if(room.rejoinCheckpoints)delete room.rejoinCheckpoints[id];}else noteDeparture(room,id);const p=room.roster.find(x=>x.id===id),g=seat(room,id);if(p)p.bot=!present;if(g)g.bot=!present;return true;}
export function publicCampaign(room,connectedIds){return {paused:!!room.paused,remainingMs:room.paused?room.remainingMs:null,savedAt:room.paused?room.pausedAt:null,missing:missingParticipants(room,connectedIds).map(p=>({id:p.id,name:p.name})),excluded:room.roster.filter(p=>originalHuman(room,p.id)&&checkpoint(room,p.id)?.excluded).map(p=>({id:p.id,name:p.name,reason:excluded().reason}))};}
