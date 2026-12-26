/** Court state lives only on the server's guest records. Public responses may describe observable manners and spoken clues, never the holder index. */
import {readiness,guests} from './character.js';
export const dancers=['Violet','Orion','Celeste','Florian','Iris','Leander'];
export const masks=[{price:2,name:'Velvet'},{price:5,name:'Silver'},{price:9,name:'Imperial'}];
export const duration=6000,cycle=3200;
export function aligned(ms){return Math.abs(ms%cycle-cycle/2)<=320;}
const ornaments=['a moon brooch','a feather fan','a sapphire pin','a lotus clasp','a silver rose','a golden ribbon'];
function random(seed){let n=(seed>>>0)^0x6b8f311c;return ()=>{n=Math.imul(1664525,n)+1013904223|0;return (n>>>0)/4294967296;};}
export function createCourtGuests(seed){
 const next=random(seed), roster=guests(seed,dancers), looks=[...ornaments];
 // Shuffle ornaments independently of role; a spoken description identifies the guest only if learned.
 for(let i=looks.length-1;i>0;i--){const j=Math.floor(next()*(i+1));[looks[i],looks[j]]=[looks[j],looks[i]];}
 const holder=Math.floor(next()*roster.length);
 return roster.map((g,i)=>({...g,ornament:looks[i],jewelHolder:i===holder,jewelGiven:false,politicalMotive:i===holder?'depose-the-king':'attend-the-ball',courtClass:'noble',recognition:next(),reserve:Math.floor(next()*9),suspicion:next()}));
}
export function acceptance(tier,i){return [28,40,34,48,30,43][i]+[0,20,42][tier-1];}
export function courtClaimed(s){return !!s.guests?.some(g=>g.jewelGiven);}
export function courtPassage(s,p){return !!p.mask&&(!!p.danced||courtClaimed(s));}
export function courtNeedsMask(p,s){return !p.mask||(!courtPassage(s||{},p)&&p.mask<3&&(p.courtAttempted?.length||0)>=dancers.length);}
export function resetCourtAttempts(p){p.courtAttempted=[];p.declinedGuests=[];p.invitations=0;}
export function courtChoices(s,p){
 if(!p.mask||p.dance||p.danced||courtClaimed(s))return [];
 return dancers.flatMap((_,to)=>{
   if(p.courtAttempted?.includes(to)||s.players.some(q=>q.dance?.partner===to))return [];
   return [{kind:'ask-dance',to}]; 
 });
}
function disposition(g,p){
 const reputation=Math.min(.35,Math.max(0,(p.xp||0)/200));
 if(g.recognition+reputation>.82)return 'recognizes';
 if(g.suspicion>.5&&p.mask<3)return 'suspicious';
 return 'curious';
}
export function publicCourt(s,p){
 // Only observation; nothing encodes a preferred guest or answer except a clue actually earned in play.
 return {claimed:courtClaimed(s),guests:s.guests.map((g,i)=>({to:i,name:g.name,ornament:g.ornament,manner:disposition(g,p),attempted:!!p.courtAttempted?.includes(i),busy:s.players.some(q=>q.dance?.partner===i)}))};
}
export function invite(s,p,i,now){
 if(!courtChoices(s,p).some(a=>a.to===i))return false;
 const g=s.guests[i],manner=disposition(g,p);
 p.invitations=(p.invitations||0)+1;
 p.courtAttempted??=[];p.courtAttempted.push(i);
 const condition=Math.round((readiness(g)-.75)*30);
 const resolve=g.politicalMotive==='depose-the-king'?Math.min(16,(p.reputation?.renown||0)+Math.floor((p.xp||0)/8)):0;
 const interest=acceptance(p.mask,i)+condition+resolve+(manner==='recognizes'?8:0)-(manner==='suspicious'?8:0);
 const reserve=24+Math.round(40*(1-g.courage))+Math.max(0,8-g.energy)+g.reserve;
 // Imperial masks grant the right of a ceremonial dance; even a wary guest accepts politely.
 if(g.hp<=0||(p.mask<3&&interest<reserve)){
   p.declinedGuests??=[];p.declinedGuests.push(i);
   p.ballMessage=g.name+(manner==='suspicious'?' looks you over. "I do not recognize you."':' declines with a bow.')+(courtNeedsMask(p)?' Return to the seller for a finer mask.':' Try another guest.');
   return true;
 }
 g.energy=Math.max(0,g.energy-2);
 p.dance={partner:i,start:now};
 p.ballMessage=g.name+(manner==='recognizes'?' recognizes tales of your adventures and accepts.':' accepts politely.');// No information about possession until the dance ends.
 return true;
}
export function finishCourtDance(s,p,now){
 if(!p.dance||(!p.bot&&now-p.dance.start<duration))return false;
 const g=s.guests[p.dance.partner];delete p.dance;
 if(g.jewelHolder&&!courtClaimed(s)){
   g.jewelGiven=true;p.jewel=true;p.danced=true;
   p.ballMessage=g.name+' whispers: I serve the realm, not the King. I want him deposed. Your deeds convinced me to entrust you with the single jewel. Fit it into the exposed gauntlet gears.';
 }else if(courtClaimed(s)){
   p.danced=true;p.ballMessage=g.name+' thanks you. The jewel has already been entrusted to another adventurer.';
 }else{
   const holder=s.guests.find(x=>x.jewelHolder);
   const clue=g.recognition>.62?' The one wearing '+holder.ornament+' is rumored to hold a royal trust.':' A guest with a distinctive ornament may know more.';
   p.ballMessage=g.name+' thanks you for the dance, but has no jewel.'+clue+(courtNeedsMask(p)?' Return to the seller for a finer mask.':'');
 }
 return true;
}

