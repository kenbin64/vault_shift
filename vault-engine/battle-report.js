// Replay evidence is emitted only by the authoritative turn, not by preview simulations.
// Actor look is intentionally limited to rendered cosmetics and combat-visible equipment.
import {selectedQuestWeapon,fireMailReady} from './equipment-state.js';
export function battleLook(s,row){
 const player=s.players.some(p=>p.id===row.id);
 return {id:row.id,name:row.name||row.rankTitle||row.species||'Opponent',
  race:row.race||'Human',role:row.role||'warrior',sex:row.sex||'Other',
  player,npcType:player?null:s.guards.includes(row)?'guard':s.prisoners.includes(row)?'prisoner':'monster',
  type:row.type,species:row.species,rankTitle:row.rankTitle,courtClass:row.courtClass,
  appearance:row.appearance?structuredClone(row.appearance):undefined,color:player?row.color:undefined,
  weapon:row.weapon||0,armor:row.armor||0,helmet:row.helmet||0,mask:row.mask||0,
  shield:row.shield||0,shieldIntegrity:row.shieldIntegrity,spell:row.spell||0,questWeapon:player?selectedQuestWeapon(row):null,fireMailEquipped:player&&!!fireMailReady(row),
  maxHp:row.maxHp??null,hp:row.hp??null};
}
export function battleAudience(s,owner,maySee){
 if(s.preview||!Array.isArray(s.battleEvents))return [];
 return s.players.filter(viewer=>maySee(s,viewer,owner)).map(viewer=>viewer.id);
}
export function recordBattleStrike(s,source,target,roll,before,after,applied,owner,audience,detail={}){
 if(s.preview||!Array.isArray(s.battleEvents)||!roll||!owner)return;
 s.battleEvents.push({owner:owner.id,audience,source:battleLook(s,source),target:battleLook(s,target),
  roll:{name:roll.name,sides:roll.sides,roll:roll.roll,bonus:roll.bonus,defense:roll.defense,
    dice:[...(roll.dice||[])],hit:!!roll.hit,critical:!!roll.critical,rawDamage:roll.damage||0,magic:!!roll.magic},
  before,after,applied,detail:{fireBlocked:detail.fireBlocked||0,armor:detail.armor||0,shield:detail.shield||0,ward:detail.ward||0,
   resetHp:detail.resetHp??null,defeat:detail.defeat||null}});
}
export function publicBattleReport(s,viewer,maySee){
 const strikes=(s.battleEvents||[]).filter(e=>e.audience?.includes(viewer.id)&&
  maySee(s,viewer,s.players.find(p=>p.id===e.owner))).map(({audience,owner,...event})=>structuredClone(event));
 return strikes.length?{serial:s.committedActions??0,strikes}:null;
}
