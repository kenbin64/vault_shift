// Quest membership is not a world alliance. A remote session stores the original physical location
// and a separate quest key; quest helpers alone can use this anchor.
export function questKey(type,q){return q ? type+':'+q.id : null;}
export function questByKey(s,key){
 if(typeof key!=='string')return null;
 for(const [type,list] of [['activity',s.activities],['puzzle',s.sideChallenges],['fish',s.fishing?.sites]]){const q=list?.find(q=>questKey(type,q)===key);if(q)return {type,q};}return null;
}
export function nearbyQuestKeys(s,p){
 return [...(s.activities||[]).filter(q=>q.level===p.level&&q.pos===p.pos).map(q=>questKey('activity',q)),
 ...(s.sideChallenges||[]).filter(q=>q.level===p.level&&q.pos===p.pos).map(q=>questKey('puzzle',q)),
 ...(s.fishing?.sites||[]).filter(q=>q.level===p.level&&q.pos===p.pos).map(q=>questKey('fish',q))];
}
export function questMembership(s,id){
 const p=s.players.find(p=>p.id===id),m=s.questMembers?.[id];
 if(!p||!m||p.bot||p.jailTurns||s.phase!=='playing'||!questByKey(s,m.key))return null;
 return m.remote?(p.level===m.originLevel&&p.pos===m.originPos?m.key:null):nearbyQuestKeys(s,p).includes(m.key)?m.key:null;
}
export const questMode=(s,id)=>questMembership(s,id)?s.questMembers[id].mode:null;
export const isRemoteQuest=(s,p)=>!!(p&&questMembership(s,p.id)&&s.questMembers[p.id].remote);
export function questAnchor(s,p,type){
 if(!isRemoteQuest(s,p))return {level:p.level,pos:p.pos};
 const q=questByKey(s,questMembership(s,p.id));return q?.type===type?{level:q.q.level,pos:q.q.pos}:null;
}
export function setQuestMembership(s,id,key,mode='cooperative',{remote=false}={}){
 const p=s.players.find(p=>p.id===id);
 if(key===null){if(s.questMembers)delete s.questMembers[id];return;}
 const target=questByKey(s,key),local=nearbyQuestKeys(s,p??{}).includes(key);
 if(!p||p.bot||p.jailTurns||s.phase!=='playing'||!target||(!local&&!remote))throw Error('You must be present at this side quest or accept an invitation.');
 if(!['cooperative','competitive'].includes(mode))throw Error('Invalid quest mode.');
 if(target.type==='puzzle'&&mode!=='cooperative')throw Error('This shared puzzle supports cooperative play.');
 const existing=s.players.find(x=>questMembership(s,x.id)===key);
 if(existing&&questMode(s,existing.id)!==mode)throw Error('Join the existing quest party mode.');
 (s.questMembers??={})[id]={key,mode,remote:!local,originLevel:p.level,originPos:p.pos};
}
export function pruneQuestMembership(s){for(const id of Object.keys(s.questMembers??{}))if(!questMembership(s,id))delete s.questMembers[id];}
export function publicQuestParty(s,p,key){if(!key)return null;const existing=s.players.find(x=>questMembership(s,x.id)===key);return {key:isRemoteQuest(s,p)?'remote':key,remote:isRemoteQuest(s,p),mode:existing?questMode(s,existing.id):null,competitiveAllowed:!key.startsWith('puzzle:'),joined:questMembership(s,p.id)===key,members:s.players.filter(x=>questMembership(s,x.id)===key).map(({id,name})=>({id,name}))};}
export const inActivityParty=(s,p,q)=>questMembership(s,p.id)===questKey('activity',q)&&questMode(s,p.id)==='cooperative';
