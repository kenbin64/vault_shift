// Authoritative d20 and damage dice. Actors share one hit formula and one mitigation formula.
import {shieldCondition} from './inventory.js';
import {questBladeReady,questLanceReady} from './equipment-state.js';
export function die(s,sides){
 if(s.preview)return sides===20?13:Math.ceil(sides/2);
 let x=s.diceState??((s.seed^0x9e3779b9)>>>0);x=(Math.imul(x,1664525)+1013904223)>>>0;s.diceState=x;return 1+Math.floor(x/4294967296*sides);
}
export const strengthBonus=strength=>Math.max(-2,Math.min(4,Math.floor(((strength??10)-10)/2)));
export const innateMagic=n=>['mage','healer'].includes(n.role)||['fairy','gnome','imp'].includes(n.species)&&!n.miniBoss;
export const staminaPenalty=n=>(n.energy??12)===0?2:(n.energy??12)<=3?1:0;
export const defenseRating=n=>Math.max(6,10+Math.min(3,n.armor||0)+(n.helmet?1:0)+(n.shield&&shieldCondition(n)>0?1:0)+(n.defenseBonus||0)-staminaPenalty(n));
export const canRelicCast=p=>!innateMagic(p)&&((p.spareSpells?.length||0)>0||p.mushroomBuff?.kind==='power');
export function profile(a,target,{relicRank=0,npc=false}={}){
 const caster=innateMagic(a),dragon=target.appearance==='dragon'&&!npc,charged=(a.mana??12)>0;
 let name,sides,gear=0,scale=1,magic=false;
 if(dragon){name=caster?'Lance ritual':'Lance';sides=12;gear=8+(caster?2:0);scale=2;}
 else if(relicRank>0){name='Relic spell';sides=10;gear=relicRank;scale=.5;magic=true;}
 else if(caster){if(charged){name='Spell';sides=a.spell?10:8;gear=(a.spell||0)+2+(a.blade?2:0);scale=.5;magic=true;}else{name='Dagger';sides=4;gear=1;scale=.5;}}
 else if(npc){name=a.name||'Creature';sides=a.appearance==='dragon'||a.species==='crocodile'?12:a.species==='snake'?6:a.type==='boss'||a.miniBoss?10:a.type==='sentinel'||a.id?.startsWith('guard-')?8:a.type==='goblin'?6:4;gear=(a.naturalDamage??Math.floor((a.level||0)/2))+(a.species==='crocodile'?4:0);scale=1;}
 else if(questBladeReady(a)&&a.questWeapon==='blade'){name='Longsword';sides=8;gear=2;scale=1.5;}
 else if(questLanceReady(a)&&(a.questWeapon==='lance'||!a.weapon&&!a.blade)){name='Lance';sides=12;gear=4;scale=1.25;}
 else if(a.race==='Dwarf'&&a.weapon){name='Axe';sides=8;gear=a.weapon||1;scale=1.5;}
 else if(a.race==='Halfling'){name=a.weapon?'Light blade':'Unarmed';sides=a.weapon?6:4;gear=a.weapon||0;scale=a.weapon?.75:.5;}
 else if(questBladeReady(a)){name='Longsword';sides=8;gear=2;scale=1.5;}
 else if(a.weapon){name='Weapon';sides=6;gear=a.weapon;}
 else{name='Unarmed';sides=4;scale=.5;}
 const str=strengthBonus(a.strength),training=Math.min(6,2+Math.max(0,Math.floor(((a.rank??1)-1)/2))),stamina=staminaPenalty(a),damageSTR=Math.trunc(str*scale);
 return {name,sides,defense:defenseRating(target),str,damageSTR,training,bonus:str+training-stamina,stamina,gear,magic};
}
function resolveRoll(s,a,target,options,company=0){
 const r=profile(a,target,options),roll=die(s,20),critical=roll===20,hit=critical||roll!==1&&roll+r.bonus>=r.defense,dice=hit?[die(s,r.sides)]:[];
 if(critical)dice.push(die(s,r.sides));
 const aid=Math.min(4,company),power=a.mushroomBuff?.kind==='power'?(innateMagic(a)?4:2):0;
 const damage=hit?Math.max(1,dice.reduce((x,y)=>x+y,0)+r.damageSTR+aid+r.gear+power-r.stamina):0;
 return {...r,roll,dice,hit,damage,aid,power,critical};
}
export function attackRoll(s,p,n,company=0,options={}){
 const result=resolveRoll(s,p,n,options,company);p.lastRoll=result;return result;
}
export function incomingRoll(s,n,target){return resolveRoll(s,n,target,{npc:true});}
export function mitigateDamage(target,damage,{apply=true}={}){
 // Strength adds attack force, never acts as passive armor. Actual protection
 // can absorb/deflect the entire blow; fatigue weakens active shield use.
 damage=Math.max(0,damage||0);const armor=Math.min(damage,Math.max(0,target.armor||0)+Math.min(2,target.helmet||0));
 let lost=damage-armor;
 const ward=target.mushroomBuff?.kind==='ward'?Math.min(lost,2):0;lost-=ward;
 const stamina=staminaPenalty(target),shieldLimit=target.shield?Math.max(0,target.shield+1-stamina):0;
 const shield=Math.min(lost,target.shield?shieldCondition(target):0,shieldLimit);lost-=shield;
 if(apply&&shield){target.shieldIntegrity=shieldCondition(target)-shield;if(target.shieldIntegrity===0)target.shield=0;}
 return {damage,strength:0,armor,ward,shield,stamina,lost,deflected:damage>0&&lost===0};
}
export function estimateDamage(a,target,options={}){const r=profile(a,target,options),power=a.mushroomBuff?.kind==='power'?(innateMagic(a)?4:2):0;return mitigateDamage(target,Math.max(1,Math.ceil(r.sides/2)+r.damageSTR+r.gear+power-r.stamina),{apply:false}).lost;}
