// River encounters: pure, serializable state with deterministic fish personality and chance.
// Only the authoritative turn engine may apply these actions. No UI randomness changes rewards.
import {questMembership,questAnchor,isRemoteQuest} from './quest-parties.js';
const SPECIES=[
 {name:'Silverfin',color:'#a8c6ce',food:'plain',gift:null},
 {name:'River trout',color:'#eeaa85',food:'fine',gift:null},
 {name:'Whisper carp',color:'#dbba67',food:'plain',gift:'clue'},
 {name:'Pearlscale',color:'#83c5c6',food:'fine',gift:'gem'},
 {name:'Copper dace',color:'#c68650',food:'plain',gift:null},
 {name:'Moonfin',color:'#b6b4e7',food:'fine',gift:'mushroom'}
];
export const FISH_SPOTS=['Reeds by the bank','Midstream','Deep eddy'];
export const FISH_REELS=['Gentle reel','Firm reel'];
export const FISH_PRICES={rod:2,bait:1,tackle:3};
export const FISH_ACTIONS=new Set(['fish-cast','fish-reel','fish-keep','fish-eat','fish-release','fish-withdraw','fish-buy-rod','fish-buy-bait','fish-buy-tackle','fish-borrow-rod','fish-forage-bait','fish-wait']);
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export function fishHash(seed,key){let h=(seed^2166136261)>>>0;for(const c of String(key))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);return(h^(h>>>16))>>>0;}
const fraction=(seed,key)=>fishHash(seed,key)/4294967296;
function makeFish(seed,site,i){const r=name=>fraction(seed,site+':'+i+':'+name),species=(i===0?2:i===1?3:Math.floor(r('species')*SPECIES.length));return {id:site+':fish-'+i,species,zone:Math.floor(r('zone')*3),hunger:Math.round((.34+r('hunger')*.63)*1000)/1000,caution:Math.round((.10+r('caution')*.62)*1000)/1000,strength:Math.round((.18+r('strength')*.72)*1000)/1000,curiosity:Math.round((.25+r('curiosity')*.72)*1000)/1000,status:'free',rewarded:false};}
const wet=t=>!!t&&(t.terrain==='river'||t.forestDock||t.forestEdges?.some(e=>e==='river'||e==='bridge'));
export function installFishing(s){if(!s.forest||s.fishing)return false;const level=s.forest.level,board=s.boards[level];if(!Array.isArray(board))return false;
 const banks=board.filter(t=>wet(t)&&!t.void&&!t.openingZone&&!t.forestGate&&!t.queenFountain&&!t.forestTrial);
 const sites=banks.map(t=>{const id=level+':'+t.id,count=4+fishHash(s.seed,id)%3;return {id,level,pos:t.id,fish:Array.from({length:count},(_,i)=>makeFish(s.seed,id,i)),sessions:[],attempts:0};});
 s.fishing={sites};
 if(s.fishingPassage){
  const dock=s.forest.riverRoute[0],base=s.merchants.find(m=>m.level===level);
  const merchant={...structuredClone(base),id:'lake-tackle-merchant',name:'Lake bait and tackle merchant',pos:dock,level,stationed:true,tackleMerchant:true,introMerchant:false,villageVendor:false,inventory:{wallet:0,bags:[{capacity:8,contents:Array.from({length:s.players.length},()=>({kind:'tackle-bag'}))}]}};
  s.merchants.push(merchant);
  // Every new campaign has a dry dock, a dedicated shop and a renewable shoreline.
  // No token, loan or grub is granted merely for arriving.
  s.boards[level][dock].waterFeature='pool';
 }
 // A single seeded optional shore chest contains starting tackle. Never put loot on river tiles.
 const shore=banks.filter(t=>!t.forestDock&&t.terrain!=='river'&&!t.prisoner&&!s.monsters?.some(n=>n.level===level&&n.pos===t.id));
 const chestChoices=shore.length?shore:banks.filter(t=>t.terrain!=='river');if(chestChoices.length){const chest=chestChoices[fishHash(s.seed,'tackle-chest')%chestChoices.length];(chest.stash??=[]).push({kind:'fishing-rod'},{kind:'fishing-bait'},{kind:'fishing-bait'},{kind:'fishing-bait'});}
 for(const m of s.merchants||[])if(m.level===level){m.inventory??={wallet:0,bags:[]};m.inventory.bags??=[];m.inventory.bags.push({capacity:8,contents:[{kind:'fishing-rod'},...Array.from({length:7},()=>({kind:'fishing-bait'}))]});}
 return true;
}
export const fishSite=(s,p)=>{const a=questAnchor(s,p,'fish');return a?s.fishing?.sites.find(x=>x.level===a.level&&x.pos===a.pos)??null:null;};
function session(site,p,create=false){if(!site)return null;let value=site.sessions.find(x=>x.player===p.id);if(!value&&create){value={player:p.id,phase:'idle',fish:null,message:'Choose a casting spot.',zone:1};site.sessions.push(value);}return value??{player:p.id,phase:'idle',fish:null,message:'Choose a casting spot.',zone:1};}
const atMerchant=(s,p)=>!isRemoteQuest(s,p)&&s.forest?.level===p.level&&([...s.merchants].filter(m=>m.level===p.level&&m.pos===p.pos&&m.inventory?.bags).sort((a,b)=>Number(!!b.tackleMerchant)-Number(!!a.tackleMerchant))[0]);
const hasStock=(n,kind)=>n?.inventory?.bags?.some(b=>b.contents.some(i=>i.kind===kind))||false;
const currency=p=>(p.mushrooms||[]).filter(x=>x.known===true&&x.contents==='common').length;
const rod=p=>p.fishingRods||0,bait=p=>p.fishingBait||0;
const food=f=>({kind:'food',quality:'fine'});
const fishById=(site,id)=>site.fish.find(f=>f.id===id);
const item=kind=>({kind});
const lake=(s,p,site)=>!!s.fishingPassage&&site?.pos===s.forest.riverRoute[0]&&!isRemoteQuest(s,p)&&p.level===site.level&&p.pos===site.pos;
const effectiveRod=(p,q,local)=>rod(p)||Number(local&&!!q?.borrowedRod);
const effectiveBait=(p,q,local)=>bait(p)+Number(local&&!!q?.shoreBait);
const tackleKind=type=>type==='tackle'?'tackle-bag':'fishing-'+type;
const fishItem=(p,f,canReceive)=>p.tackleBag&&canReceive(p,{kind:'stored-fish',quality:'fine'})?{kind:'stored-fish',quality:'fine'}:food(f);
function shoalNeedsRest(site){return !site.fish.some(f=>f.status==='free'&&fishWillingness(f,f.zone,0)>=.31);}
function restShoal(s,site){
 const free=site.fish.filter(f=>f.status==='free');
 for(const f of free){f.hunger=Math.max(.65,f.hunger);f.caution=Math.min(.35,f.caution);}
 // New fish are distinct individual catches, never resurrected IDs or repeated prizes.
 if(!free.length){site.shoalSerial=(site.shoalSerial||0)+1;const offset=100+site.shoalSerial*4;
  for(let i=0;i<4;i++)site.fish.push(makeFish(s.seed,site.id,offset+i));
 }
}
export function fishActions(s,p,{canReceive=()=>true}={}){
 if(!s.forest||p.jailTurns||p.bot&&!s.fishingPassage)return [];
 const a=[],m=atMerchant(s,p),site=fishSite(s,p),q=session(site,p);
 if(m){for(const type of (m.tackleMerchant?['rod','bait','tackle']:['rod','bait'])){const k=tackleKind(type);if(hasStock(m,k)&&currency(p)>=FISH_PRICES[type]&&canReceive(p,item(k)))a.push({kind:'fish-buy-'+type,target:m.id,price:FISH_PRICES[type]});}}
 if(!site)return a;
 if(q.phase==='idle'){
  if(lake(s,p,site)){
   if(!effectiveRod(p,q,lake(s,p,site)))a.push({kind:'fish-borrow-rod'});
   if(!effectiveBait(p,q,lake(s,p,site)))a.push({kind:'fish-forage-bait'});
   if(shoalNeedsRest(site))a.push({kind:'fish-wait'});
  }
  if(effectiveRod(p,q,lake(s,p,site))&&effectiveBait(p,q,lake(s,p,site))&&site.fish.some(f=>f.status==='free'))for(let to=0;to<3;to++)a.push({kind:'fish-cast',to});
 }
 else if(q.phase==='bite'){if(effectiveRod(p,q,lake(s,p,site)))for(let to=0;to<2;to++)a.push({kind:'fish-reel',to});a.push({kind:'fish-withdraw'});}
 else if(q.phase==='caught'){const f=fishById(site,q.fish);if(f&&canReceive(p,fishItem(p,f,canReceive)))a.push({kind:'fish-keep'});a.push({kind:'fish-eat'},{kind:'fish-release'});}
 return a;
}
// Individual fish choose whether to approach BEFORE a separate environmental bite chance.
// Hunger, curiosity, preferred depth and their caution matter; seed/attempt changes the tiny disturbance.
export function fishWillingness(f,zone,disturbance){return f.hunger*.75+f.curiosity*.23+(f.zone===zone?.33:-.17)-f.caution*.47-disturbance;}
function awardFor(f){const gift=SPECIES[f.species].gift;if(gift==='gem')return {item:{kind:'gem'}};if(gift==='mushroom')return {item:{kind:'mushroom',contents:'common',known:true}};if(gift==='clue')return {clue:'The Fairy Queen waits at her fountain on the edge of the forest. Complete the imp, gnome and fairy trials before seeking the Ankh.'};return {};}
function takeStock(m,kind){for(const b of m.inventory.bags){const i=b.contents.findIndex(x=>x.kind===kind);if(i!==-1)return b.contents.splice(i,1)[0];}return null;}
function pay(p,n){let left=n;for(let i=p.mushrooms.length-1;i>=0&&left;i--)if(p.mushrooms[i].known===true&&p.mushrooms[i].contents==='common'){p.mushrooms.splice(i,1);left--;}if(left)throw Error('Not enough currency mushrooms.');}
export function applyFishing(s,p,a,io){
 const choices=fishActions(s,p,io);if(!choices.some(x=>x.kind===a.kind&&x.to===a.to&&x.target===a.target))throw Error('Invalid fishing action.');
 const result={message:'',item:null,clue:null,acquired:false};
 if(a.kind.startsWith('fish-buy-')){const m=atMerchant(s,p),type=a.kind.slice(9),k=tackleKind(type);const good=item(k);if(!io.receive(p,good))throw Error('No inventory room.');pay(p,FISH_PRICES[type]);takeStock(m,k);m.mushroomWages=(m.mushroomWages||0)+FISH_PRICES[type];result.message='Bought '+(type==='rod'?'a fishing rod':type==='tackle'?'a tackle bag (6 fish)':'a piece of bait')+' for '+FISH_PRICES[type]+' currency mushroom(s).';result.item=good;result.acquired=true;return result;}
 const site=fishSite(s,p),q=session(site,p,true),seed=s.seed;const selected=()=>fishById(site,q.fish);
 if(a.kind==='fish-borrow-rod'){q.borrowedRod=true;q.message='The tackle merchant lends you a rod for fishing at this lake only.';}
 else if(a.kind==='fish-forage-bait'){q.shoreBait=true;q.message='You found a grub beneath a stone and baited your line.';}
 else if(a.kind==='fish-wait'){restShoal(s,site);q.message='You rested the water; new hungry fish have returned.';}
 else if(a.kind==='fish-cast'){
  if(lake(s,p,site)&&q.shoreBait)q.shoreBait=false;else if(!io.removeItem(p,'fishing-bait'))throw Error('No bait.');q.zone=a.to;site.attempts++;q.attempt=site.attempts;const disturbance=fraction(seed,site.id+':cast:'+site.attempts)*.23;
  const ready=site.fish.filter(f=>f.status==='free').map(f=>({f,score:fishWillingness(f,a.to,disturbance)})).filter(x=>x.score>=.31).sort((a,b)=>b.score-a.score||a.f.id.localeCompare(b.f.id));
  q.lastBite=false;q.fish=null;
  if(!ready.length)q.message='The fish saw the bait and chose to ignore it.';
  else{const f=ready[0].f,prob=clamp(.52+ready[0].score*.34-f.caution*.18,.15,.96);if(fraction(seed,site.id+':bite:'+site.attempts+':'+f.id)<prob){f.status='hooked';q.fish=f.id;q.phase='bite';q.lastBite=true;q.message='A fish takes the bait! Choose how to reel it in.';}else q.message='A fish approached, but the current carried the bait away.';f.hunger=clamp(f.hunger-.025,0,1);}
 }else if(a.kind==='fish-reel'){
  const f=selected();const pressure=a.to===0?.37:.69,skill=clamp((p.strength||10)/20,.25,.8),chance=clamp(.83+skill*.19-f.strength*.38-Math.abs(pressure-(f.strength*.75+.15))*.40,.22,.96);
  if(fraction(seed,site.id+':reel:'+(q.attempt??site.attempts)+':'+f.id)<chance){f.status='caught';q.phase='caught';q.landedIds??=[];if(!q.landedIds.includes(f.id))q.landedIds.push(f.id);q.message='You caught a '+SPECIES[f.species].name+'. Keep it, eat now, or release it.';}
  else{f.status='free';f.caution=clamp(f.caution+.04,0,.95);q.phase='idle';q.fish=null;q.message='The fish fought free and vanished into the current.';}
 }else if(a.kind==='fish-withdraw'){const f=selected();if(f)f.status='free';q.phase='idle';q.fish=null;q.message='You lifted the line and let the fish go.';}
 else if(a.kind==='fish-keep'){const f=selected(),good=fishItem(p,f,io.canReceive);if(!io.receive(p,good))throw Error('No room for the catch.');f.status='kept';q.phase='idle';q.fish=null;q.message='You kept the '+SPECIES[f.species].name+' for food.';result.item=good;result.acquired=true;}
 else if(a.kind==='fish-eat'){const f=selected(),good=food(f);if(typeof io.eat!=='function')throw Error('Direct consumption is unavailable.');io.eat(p,good);f.status='kept';q.phase='idle';q.fish=null;q.message='You ate your '+SPECIES[f.species].name+' immediately.';}
 else if(a.kind==='fish-release'){
  const f=selected(),name=SPECIES[f.species].name;f.status='free';f.caution=clamp(f.caution+.05,0,.95);f.hunger=clamp(f.hunger-.12,0,1);q.phase='idle';q.fish=null;
  q.message='You released the '+name+'. It swims away unharmed.';
  if(s.fishingPassage&&!p.fishPassageEarned){p.fishPassageEarned=true;result.passageToken=true;q.message+=' It grants you a Lakekeeper Token for passage beyond the forest.';}
  // Once per fish, across everyone in this campaign. Returning a released fish earns no second reward.
  if(!f.rewarded){f.rewarded=true;const award=awardFor(f);if(award.clue){result.clue=award.clue;q.message+=' It whispers: '+award.clue;}else if(award.item){result.item=award.item;result.acquired=io.receive(p,award.item);if(!result.acquired)(s.boards[p.level][p.pos].stash??=[]).push({...award.item,rewardOwners:[p.id]});q.message+=' It leaves a gift'+(result.acquired?'.':' beside your feet; your bag is full.');}}
 }
 result.message=q.message;return result;
}
// Only the player's current encounter and visible silhouettes, no seed, fish traits or hidden prizes.
export function publicFishing(s,p,io={}){
 const site=fishSite(s,p),m=atMerchant(s,p);if(!site&&!m)return null;const q=session(site,p),f=q?.fish&&fishById(site,q.fish);return {atRiver:!!site,site:site?.id??null,phase:q?.phase??'idle',zone:q?.zone??1,score:q?.landedIds?.length??0,scoreboard:site&&questMembership(s,p.id)==='fish:'+site.id?s.players.filter(x=>questMembership(s,x.id)==='fish:'+site.id).map(x=>({name:x.name,score:site.sessions.find(q=>q.player===x.id)?.landedIds?.length??0})):[],message:q?.message??'Buy tackle from the traveling merchant.',rod:effectiveRod(p,q,lake(s,p,site)),bait:effectiveBait(p,q,lake(s,p,site)),borrowedRod:lake(s,p,site)&&!!q?.borrowedRod,shoreBait:lake(s,p,site)&&!!q?.shoreBait,lake:lake(s,p,site),passageRequired:!!s.fishingPassage,passageEarned:!!p.fishPassageEarned,tackleCapacity:p.tackleBag?6:0,storedFish:p.fishingCatch||0,fishRemaining:site?.fish.filter(f=>f.status==='free').length??0,visibleFish:site?site.fish.filter(f=>f.status==='free').map(f=>({zone:f.zone,color:SPECIES[f.species].color})):[],caught:q?.phase==='caught'&&f?{name:SPECIES[f.species].name,color:SPECIES[f.species].color}:null,merchant:m?{name:m.name,rod:hasStock(m,'fishing-rod'),bait:hasStock(m,'fishing-bait'),tackle:!!m.tackleMerchant&&hasStock(m,'tackle-bag'),prices:{...FISH_PRICES}}:null,choices:fishActions(s,p,io)};
}

export function pruneFishing(s){
 for(const site of s.fishing?.sites||[])for(const q of site.sessions){const p=s.players.find(x=>x.id===q.player);if(!p||!lake(s,p,site)){delete q.borrowedRod;delete q.shoreBait;}if(q.phase==='idle')continue;if(p&&fishSite(s,p)===site&&!p.jailTurns&&(!p.bot||s.fishingPassage))continue;const f=fishById(site,q.fish);if(f&&f.status!=='kept')f.status='free';q.phase='idle';q.fish=null;q.message='The unattended fish escaped into the river.';}
}