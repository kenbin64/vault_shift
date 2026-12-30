import {saveNote} from './journal.js';
/** Court state lives only on the server's guest records. Public responses may describe observable manners and spoken clues, never the holder index. */
import {readiness,guests} from './character.js';
export const dancers=['Violet','Orion','Celeste','Florian','Iris','Leander','Aurora','Edmund'];
export const masks=[{price:2,name:'Velvet'},{price:5,name:'Silver'},{price:9,name:'Imperial'}];
export const duration=6000,cycle=3200;
export function aligned(ms){return Math.abs(ms%cycle-cycle/2)<=320;}
const ornaments=['a moon brooch','a feather fan','a sapphire pin','a lotus clasp','a silver rose','a golden ribbon','an amber pendant','an ivory cameo'];
function random(seed){let n=(seed>>>0)^0x6b8f311c;return ()=>{n=Math.imul(1664525,n)+1013904223|0;return (n>>>0)/4294967296;};}
export function createCourtGuests(seed){
 const next=random(seed), roster=guests(seed,dancers), looks=[...ornaments];
 // Shuffle ornaments independently of role; a spoken description identifies the guest only if learned.
 for(let i=looks.length-1;i>0;i--){const j=Math.floor(next()*(i+1));[looks[i],looks[j]]=[looks[j],looks[i]];}
 const femaleHolder=2*Math.floor(next()*4),maleHolder=2*Math.floor(next()*4)+1;
 const holders=new Set([femaleHolder,maleHolder]);
 const suspicious=new Set();
 for(const sex of [0,1]){
  const eligible=roster.map((_,i)=>i).filter(i=>i%2===sex&&!holders.has(i));
  eligible.splice(Math.floor(next()*eligible.length),1);
  eligible.forEach(i=>suspicious.add(i));
 }
 return roster.map((g,i)=>({...g,ornament:looks[i],sex:i%2?'Male':'Female',jewelHolder:holders.has(i),questionSuspicious:suspicious.has(i),jewelGiven:false,politicalMotive:holders.has(i)?'depose-the-king':'attend-the-ball',courtClass:'noble',recognition:next(),reserve:Math.floor(next()*9),suspicion:next()}));
}
export function acceptance(tier,i){return [28,40,34,48,30,43,39,36][i]+[0,20,42][tier-1];}
// Older campaigns retained their original holder, ornament, acceptance and awarded token.
export function upgradeCourtTokens(s){
 if(!s.guests?.length||s.guests.length===dancers.length&&s.guests.every(g=>typeof g.questionSuspicious==='boolean'))return false;
 const roster=s.guests,legacy=roster.findIndex(g=>g.jewelHolder);
 const fresh=createCourtGuests(s.seed??0);
 while(roster.length<dancers.length){
  const ornament=ornaments.find(x=>!roster.some(g=>g.ornament===x));
  roster.push({...fresh[roster.length],ornament,jewelHolder:false,politicalMotive:'attend-the-ball'});
 }
 if(roster.filter(g=>g.jewelHolder).length===1){
  const second=2*Math.floor(random(s.seed??0)()*4)+(1-legacy%2);
  roster[second].jewelHolder=true;roster[second].politicalMotive='depose-the-king';
 }
 for(const [i,g] of roster.entries()){g.sex??=i%2?'Male':'Female';g.questionSuspicious=false;}
 for(const sex of [0,1]){
  const eligible=roster.map((_,i)=>i).filter(i=>i%2===sex&&!roster[i].jewelHolder);
  eligible.splice(Math.floor(random((s.seed??0)+sex)()*eligible.length),1);
  eligible.forEach(i=>roster[i].questionSuspicious=true);
 }
 for(const p of s.players||[]){
  if(p.jewel)p.courtTokenClaimed=true;
  else if(p.danced&&!s.gearsStopped)p.danced=false;
 }
 return true;
}
export function courtClaimed(s){return !!s.guests?.some(g=>g.jewelGiven);}
const availableHolder=s=>s.guests?.some(g=>g.jewelHolder&&!g.jewelGiven);
export function courtPassage(s,p){return !!p.mask&&(!!p.danced||courtClaimed(s));}
export function courtNeedsMask(p,s){return !p.mask||(!courtPassage(s||{},p)&&p.mask<3&&(p.courtAttempted?.length||0)>=dancers.length);}
export function resetCourtAttempts(p){p.courtAttempted=[];p.declinedGuests=[];p.invitations=0;}
export function courtChoices(s,p){
 if(!p.mask||p.dance||p.courtTokenClaimed||p.jewel||p.danced||!availableHolder(s))return [];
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
 return {claimed:courtClaimed(s),guests:s.guests.map((g,i)=>({to:i,name:g.name,sex:g.sex,ornament:g.ornament,manner:disposition(g,p),attempted:!!p.courtAttempted?.includes(i),busy:s.players.some(q=>q.dance?.partner===i)}))};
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
 if(g.jewelHolder&&!g.jewelGiven&&!p.courtTokenClaimed&&!p.jewel&&!p.danced){
   g.jewelGiven=true;g.jewelClaimedBy=p.id;p.jewel=true;p.danced=true;p.courtTokenClaimed=true;
   p.ballMessage=g.name+' whispers: I serve the realm, not the King. I want him deposed. Your deeds convinced me to entrust you with a royal jewel. Fit it into the exposed gauntlet gears.';
   saveNote(p,g.name,'Fit the royal jewel into the exposed gauntlet gears.',{kind:'gears'});
 }else if(!availableHolder(s)){
   p.ballMessage=g.name+' thanks you. The royal jewels have already been entrusted to other adventurers.';
 }else{
   const holder=s.guests.find(x=>x.jewelHolder&&!x.jewelGiven);
   const clue=g.recognition>.62?' The one wearing '+holder.ornament+' is rumored to hold a royal trust.':' A guest with a distinctive ornament may know more.';
   p.ballMessage=g.name+' thanks you for the dance, but has no jewel to offer.'+clue+(courtNeedsMask(p)?' Return to the seller for a finer mask.':'');
   saveNote(p,g.name,clue.trim(),{kind:'court-jewel'});
 }
 return true;
}


export function courtQuestionChoices(s,p){
 if(!p.mask||p.dance)return [];
 if(p.courtQuestion){
  const {to,price}=p.courtQuestion;
  return [...(p.gold>=price?[{kind:'court-pay',to}]:[]),{kind:'court-refuse',to}];
 }
 if(p.bot)return [];
 return s.guests.flatMap((g,to)=>p.courtQuestioned?.includes(to)||s.players.some(q=>q.dance?.partner===to)?[]:[{kind:'question-dancer',to}]);
}
export function questionDancer(s,p,to){
 if(!courtQuestionChoices(s,p).some(a=>a.kind==='question-dancer'&&a.to===to))return null;
 const g=s.guests[to];(p.courtQuestioned??=[]).push(to);
 if(!g.questionSuspicious){
  const holder=s.guests.find(x=>x.jewelHolder&&!x.jewelGiven);
  // Ordinary guests may know a genuine clue; nobody is charged merely for asking.
  if(!g.jewelHolder&&holder&&g.recognition>=.35){
   const price=1+g.reserve%2;
   p.courtQuestion={to,price,kind:'clue'};
   p.ballMessage=g.name+' replies: What an odd question. For '+price+' relics I can share something I heard.';
   return {pending:true};
  }
  p.ballMessage=g.name+' replies: What an odd question. I came here to dance.';
  return {pending:false};
 }
 const price=2+g.reserve%3,demand=g.recognition>=.5;
 p.courtQuestion={to,price,demand,kind:'suspicion'};
 p.ballMessage=g.name+(demand?' replies: Pay '+price+' relics or I shall summon the guard.':' says: Your questions arouse suspicion. I shall summon the guard. You may offer '+price+' relics for my silence.');
 return {pending:true};
}
export function resolveCourtQuestion(s,p,pay){
 const q=p.courtQuestion;if(!q||pay&&p.gold<q.price)return null;
 const g=s.guests[q.to];delete p.courtQuestion;
 if(q.kind==='clue'){
  const holder=s.guests.find(x=>x.jewelHolder&&!x.jewelGiven);
  if(pay&&holder){p.gold-=q.price;p.ballMessage=g.name+' whispers: The one wearing '+holder.ornament+' is rumored to hold a royal trust.';saveNote(p,g.name,'The one wearing '+holder.ornament+' is rumored to hold a royal trust.',{kind:'court-jewel'});}
  else p.ballMessage=g.name+' bids you a pleasant evening.';
  return {capture:false};
 }
 if(pay){p.gold-=q.price;p.ballMessage=g.name+' accepts the gold and remains silent.';}
 else p.ballMessage=g.name+' called the castle guard.';
 return {capture:!pay,source:g.id};
}
