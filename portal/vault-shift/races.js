// Race defines feasible class and equipment choices, not destiny or a fixed personality.
export const RACE_ROLES={Human:['warrior','mage','healer'],Elf:['warrior','mage','healer'],Dwarf:['warrior'],Wizard:['mage','healer'],Halfling:['rogue']};
export const defaultRace=role=>role==='rogue'?'Halfling':role==='mage'?'Wizard':'Human';
export const validRaceRole=(race,role)=>Object.hasOwn(RACE_ROLES,race)&&RACE_ROLES[race].includes(role);
export const raceAffinity=(a,b)=>{if(!a||!b||a===b)return 0;const pair=[a,b].sort().join(':');return ({'Elf:Human':1,'Dwarf:Human':-1,'Dwarf:Elf':-2})[pair]??0;};
export function raceProfile(p){return {weaponStyle:p.race==='Dwarf'?'Axe':p.race==='Halfling'?'Light blade':['mage','healer'].includes(p.role)?'Magic / dagger':'Weapon',armorLimit:p.race==='Halfling'?1:4};}
