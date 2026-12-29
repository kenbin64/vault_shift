// Separate finite resources: fire armor absorbs heat, breath recharges in a turn,
// and healers replenish their reserve through actual restorative supplies or gifts.
import {fireMailReady} from './equipment-state.js';
export const FIRE_ARMOR_MAX=36, HEALING_MAX=8, DRAGON_BREATH_MAX=1;
export const fireCondition=p=>fireMailReady(p)?Math.max(0,p.fireMailCondition??FIRE_ARMOR_MAX):0;
export const breathReady=n=>(n.fireBreath??DRAGON_BREATH_MAX)>0;
export const healReserve=p=>p.role==='healer'?Math.max(0,p.healingReserve??HEALING_MAX):0;
export function restoreHealing(p,amount){if(p.role!=='healer')return 0;const before=healReserve(p);p.healingReserve=Math.min(HEALING_MAX,before+Math.max(0,amount));return p.healingReserve-before;}
export function absorbFire(p,damage){const blocked=Math.min(Math.floor(damage/2),fireCondition(p));if(fireMailReady(p))p.fireMailCondition=fireCondition(p)-blocked;return {damage:damage-blocked,blocked};}
export function spendHealing(p,target){if(!healReserve(p)||!target||target.hp<=0||target.hp>=target.maxHp)return false;p.healingReserve=healReserve(p)-1;target.hp=Math.min(target.maxHp,target.hp+3+(p.mushroomBuff?.kind==='power'?2:0));return true;}
