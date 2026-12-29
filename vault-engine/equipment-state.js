// Ownership of mandatory quest rewards is distinct from selecting them for use.
// Older snapshots without a selection retain their original equipped behavior.
export const questBladeReady=p=>p.blade&&(p.questWeapon===undefined||p.questWeapon==='blade');
export const questLanceReady=p=>p.lance&&(p.questWeapon===undefined||p.questWeapon==='lance');
export const selectedQuestWeapon=p=>p.questWeapon!==undefined?p.questWeapon:p.lance&&p.level===2?'lance':p.blade?'blade':p.lance?'lance':null;
export const fireMailReady=p=>p.fireMail&&p.fireMailEquipped!==false;
export function grantQuestWeapon(p,kind){
 if(!p[kind]&&p.questWeapon===undefined)p.questWeapon=p.blade?'blade':p.lance?'lance':null;
 p[kind]=true;
}
export const questShieldReady=p=>p.questShieldPending>0;
export function grantQuestShield(p,rank=2){p.questShieldPending=Math.max(rank,p.questShieldPending||0);}
export function selectQuestWeapon(p,kind){if(!['blade','lance'].includes(kind)||!p[kind])return false;p.questWeapon=kind;return true;}
export function selectCarriedWeapon(p){if(!p.weapon)return false;p.questWeapon=null;return true;}
export function hasAttackGear(p){return p.role==='mage'||p.role==='healer'||!!(p.weapon&&(p.weaponIntegrity??1)>0||questBladeReady(p)||questLanceReady(p));}
