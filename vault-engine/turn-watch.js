import {chestEquipment} from './chest-rewards.js';
import {rotateMask} from './public/hex.js';
import {questMembership,isRemoteQuest} from './quest-parties.js';
import {publicActivity} from './activity-scenes.js';
import {publicFishing} from './river-fishing.js';
import {currentSide,publicSide} from './side-challenges.js';
/** Turn snapshots use actor visuals, not coordinates, routes or private inventories. */
const actorLook=(actor,player=false)=>({
 name:actor.name||actor.rankTitle||actor.species||actor.role||'Adventurer',
 race:actor.race||'Human',role:actor.role||'warrior',sex:actor.sex||'Other',
 appearance:actor.appearance?structuredClone(actor.appearance):undefined,color:player?actor.color:undefined,
 armor:actor.armor||0,helmet:actor.helmet||0,mask:actor.mask||0,weapon:actor.weapon||0,spell:actor.spell||0,shield:actor.shield||0,
 shieldIntegrity:actor.shieldIntegrity||0,rankTitle:actor.rankTitle||'',species:actor.species||'',player
});
const same=(p,n)=>n.level===p.level&&(n.pos===p.pos||n.a===p.pos||n.b===p.pos);
function visibleActivity(s,p,type){
 const a=type!=='fish'&&type!=='puzzle'?publicActivity(s,p):null;
 if(a){const {kind,title,phase,roll,coinFace,coinCall,score,scoreboard,attempts,position,facing,open,trail}=a;return {kind,title,phase,roll,coinFace,coinCall,score,scoreboard,attempts,position,facing,open,trail};}
 const f=type!=='activity'&&type!=='puzzle'?publicFishing(s,p):null;
 if(f?.atRiver){const {phase,zone,visibleFish,caught,score,scoreboard}=f;return {kind:'fish',title:'River fishing',phase,zone,visibleFish,caught,score,scoreboard,rod:!!f.rod};}
 const side=type!=='activity'&&type!=='fish'?publicSide(currentSide(s,p),false):null;
 if(side){const {id,reward,canClaim,...visible}=side;return {...visible,kind:side.kind==='totem'?'totem':'puzzle'};}
 return null;
}
// Only room-common objects are observable across the table. No contents, ownership or hidden
// poison/enchanted traits are included, even when the active player has an earned reward here.
export function publicCommonLoot(t,p){
 const items=[];
 if(t.gold)items.push({kind:'relic',qty:t.gold});
 for(const kind of ['weapon','spell','armor'])if(t[kind])items.push(chestEquipment(t,p,{kind,rank:t[kind]}));
 for(const kind of ['food','flask','key'])if(t[kind])items.push({kind});
 for(const item of t.stash||[])if(!item.rewardOwners)items.push(item);
 for(const bag of t.bags||[])items.push({kind:'bag',capacity:bag.capacity});
 const tally=new Map();
 for(const item of items){const key=item.kind+':'+(item.rank||0)+':'+(item.capacity||0),row=tally.get(key)||{kind:item.kind,...(item.rank?{rank:item.rank}:{}),...(item.capacity?{capacity:item.capacity}:{}),qty:0};row.qty+=item.qty||1;tally.set(key,row);}
 return [...tally.values()];
}
export function isolatedTurnScene(s,p,showActivity=false){
 if(!p)return null;
 if(isRemoteQuest(s,p)){const key=questMembership(s,p.id),type=key.split(':')[0];return {hero:actorLook(p,true),otherActors:s.players.filter(x=>x.id!==p.id&&questMembership(s,x.id)===key).map(q=>actorLook(q,true)),zone:'quest',terrain:null,water:false,activity:visibleActivity(s,p,type)};}
 const t=s.boards[p.level]?.[p.pos];if(!t)return null;
 const mask=rotateMask(t.mask||0,t.rotation||0);
 const visual={boundary:Array.from({length:6},(_,i)=>t.outdoors?(t.forestEdges?.[i]==='river'?'river':mask&(1<<i)?(t.forestEdges?.[i]==='bridge'?'bridge':'path'):'trees'):(mask&(1<<i)?'door':'wall')),
 chest:!!t.runeGate,
 fountain:t.waterFeature==='fountain'};
 const players=s.players.filter(q=>q.id!==p.id&&same(p,q)).map(q=>actorLook(q,true));
 const npcs=[...s.monsters,...s.guards,...s.merchants,...s.prisoners].filter(n=>same(p,n)&&!n.courierFor&&n.hp!==0&&!n.fled&&n.status!=='lost'&&!n.defeated&&n.disposition!=='killed'&&(!n.jailCell||p.jailTurns)).map(n=>actorLook(n));
 return {hero:actorLook(p,true),otherActors:[...players,...npcs].slice(0,6),zone:t.outdoors?'forest':p.level>=3?'castle':'dungeon',
   terrain:t.outdoors?(t.habitatTheme||'forest'):null,water:!!t.waterFeature,visual,commonLoot:publicCommonLoot(t,p),activity:showActivity?visibleActivity(s,p,showActivity):null};
}
export function watchAction(kind){
 if(/attack|cast-|strike|finish-guard|subdue|^finish$/.test(kind))return 'Combat';
 if(kind==='unlock-keyed-passage')return 'Unlocking a passage';
 if(/claim|reward/.test(kind))return 'Completing a challenge';
 if(/collect|grab-item/.test(kind))return 'Collecting an item';
 if(/puzzle|trial|rune|side-|ring|mosaic|memory|totem|activity-/.test(kind))return 'A challenge';
 if(/fish/.test(kind))return 'Fishing';
 if(/move|stairs|ascend|sail/.test(kind))return 'Moving to another hex';
 if(/rotate/.test(kind))return 'Rotating the hex';
 if(/talk|ask|request|mercy|alliance|petition|bribe|disclose|information/.test(kind))return 'Conversation';
 if(/trade|buy|sell|barter|give|cargo/.test(kind))return 'Trading or sharing';
 if(/heal|drink|eat|recover/.test(kind))return 'Restoring supplies or health';
 return 'Taking an action';
}
// A denied scene still shows the actor's figure and action, never the surrounding hex or activity.
function characterOnly(scene){
 return scene?{hero:structuredClone(scene.hero),zone:'private',otherActors:[],terrain:null,water:false,commonLoot:[],activity:null}:null;
}
export function publicTurnWatch(s,viewer,maySeeDetails){
 const active=s.players[s.turn],quest=active&&questMembership(s,active.id);
 const current=isolatedTurnScene(s,active,quest?.split(':')[0]||false);
 const raw=s.lastTurnWatch;
 let last=null;
 if(raw){
  // Old saves have no audience metadata. They fail closed rather than disclosing stored room contents.
  const actor=s.players.find(p=>p.id===raw.actorId);
  const allowed=!!viewer&&!!actor&&raw.audience?.includes(viewer.id)&&maySeeDetails(s,viewer,actor);
  last={serial:raw.serial,action:raw.action,dice:structuredClone(raw.dice),scene:allowed?structuredClone(raw.scene):characterOnly(raw.scene)};
 }
 return {current:viewer&&maySeeDetails(s,viewer,active)?current:characterOnly(current),last,serial:s.turnWatchSerial||0};
}
export function rememberTurnAction(s,p,kind,maySeeDetails){
 s.turnWatchSerial=(s.turnWatchSerial||0)+1;
 const r=p.lastRoll,sneak=p.lastSneak;
 const dice=r?{d20:r.roll,damageDice:r.dice||[],sides:r.sides,hit:r.hit,damage:r.applied??r.damage}:sneak?{d20:sneak.roll,hit:sneak.success}:null;
 s.lastTurnWatch={serial:s.turnWatchSerial,actorId:p.id,audience:s.players.filter(viewer=>maySeeDetails(s,viewer,p)).map(viewer=>viewer.id),action:watchAction(kind),dice,scene:isolatedTurnScene(s,p,kind.startsWith('fish-')?'fish':kind.startsWith('activity-')?'activity':kind.startsWith('side-')?'puzzle':false)};
}

