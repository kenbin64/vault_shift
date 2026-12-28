// Shared, bounded cosmetic profile. Appearance never changes combat, race or class rules.
import {PLAYER_COLORS} from './player-colors.js';
import {RACE_ROLES,validRaceRole} from './races.js';
export const HAIR_STYLES=Object.freeze(['bald','short','swept','long','bun','curly','straight','bouffant','spiky','part-bald','short-afro','long-afro']);
export const BEARD_STYLES=Object.freeze(['short','full','goatee','moustache','braided']);
export const EYE_STYLES=Object.freeze(['round','almond','narrow','wide','sleepy']);
export const HAT_STYLES=Object.freeze(['default','cap','wizard','hood','leaf','brimmed','none']);
// Legacy profiles omit hat data; derive their look from class and race without changing saved schema.
export function starterHatStyle(race,role){
 if(race==='Wizard'||role==='mage')return 'wizard';
 if(role==='healer')return 'hood';
 if(race==='Elf')return 'leaf';
 if(race==='Halfling')return 'brimmed';
 return 'cap';
}
export function starterHat(appearance,race,role){return {style:appearance?.hatStyle&&appearance.hatStyle!=='default'?appearance.hatStyle:starterHatStyle(race,role),color:appearance?.hatColor||appearance?.body||appearanceDefaults(race).body};}
export const LOWER_STYLES=Object.freeze(['default','pants','skirt']);
export const lowerStyle=(a,race,sex)=>a?.lowerStyle&&a.lowerStyle!=='default'?a.lowerStyle:race==='Halfling'&&sex==='Female'?'skirt':'pants';
export const BODY_STYLES=Object.freeze(['Other','Female','Male']);
const HEX=/^#[0-9a-f]{6}$/i;
const bodyByRace={Human:'#31618C',Elf:'#397A52',Dwarf:'#9B623A',Wizard:'#644780',Halfling:'#806A35'};
export const appearanceDefaults=(race='Human')=>({skin:'#D3A477',eyes:'#425C68',hair:'#4F3024',body:bodyByRace[race]||bodyByRace.Human,hairStyle:'short',eyeStyle:race==='Elf'?'almond':'round',glasses:false,beard:false});
export function normalizeAppearance(value,race='Human'){
 const a=appearanceDefaults(race);if(value==null)return a;
 if(typeof value!=='object'||Array.isArray(value))throw Error('Choose a valid character appearance.');
 for(const k of ['skin','eyes','hair','body'])if(k in value){if(typeof value[k]!=='string'||!HEX.test(value[k]))throw Error('Invalid character color: '+k);a[k]=value[k].toUpperCase();}
 if('hatColor' in value){if(typeof value.hatColor!=='string'||!HEX.test(value.hatColor))throw Error('Invalid hat color.');a.hatColor=value.hatColor.toUpperCase();}
 for(const k of ['beltColor','buckleColor'])if(k in value){if(typeof value[k]!=='string'||!HEX.test(value[k]))throw Error('Invalid belt color: '+k);a[k]=value[k].toUpperCase();}
 if('lowerStyle' in value){if(!LOWER_STYLES.includes(value.lowerStyle))throw Error('Invalid clothing style.');a.lowerStyle=value.lowerStyle;}
 if('hatStyle' in value){if(!HAT_STYLES.includes(value.hatStyle))throw Error('Invalid hat style.');a.hatStyle=value.hatStyle;}
 if('beardStyle' in value){if(!BEARD_STYLES.includes(value.beardStyle))throw Error('Invalid beard style.');a.beardStyle=value.beardStyle;}
 if('hairStyle' in value){if(!HAIR_STYLES.includes(value.hairStyle))throw Error('Invalid hair style.');a.hairStyle=value.hairStyle;}
 if('eyeStyle' in value){if(!EYE_STYLES.includes(value.eyeStyle))throw Error('Invalid eye style.');a.eyeStyle=value.eyeStyle;}
 for(const k of ['glasses','beard'])if(k in value){if(typeof value[k]!=='boolean')throw Error('Invalid character accessory.');a[k]=value[k];}
 return a;
}
export const appearanceKey=p=>JSON.stringify([p.race,p.role,p.sex,p.color,normalizeAppearance(p.appearance,p.race)]);
export function createPreset(p){
 const name=typeof p.name==='string'?p.name.trim():'';
 if(!name||name.length>24||!validRaceRole(p.race,p.role))throw Error('Enter a valid name, race and class.');
 const sex=p.sex||'Other',color=p.color||'';if(!BODY_STYLES.includes(sex)||color&&!PLAYER_COLORS.includes(color))throw Error('Choose a valid body style and player color.');
 return {format:'vault-shift-character',version:1,name,race:p.race,role:p.role,sex,color,appearance:normalizeAppearance(p.appearance,p.race)};
}
export function readPreset(text){
 if(typeof text!=='string'||text.length>8192)throw Error('Character preset is too large.');
 let p;try{p=JSON.parse(text);}catch{throw Error('Character preset is not valid JSON.');}
 if(!p||p.format!=='vault-shift-character'||p.version!==1)throw Error('Choose a Vault Shift character preset.');
 return createPreset(p);
}
// NPCs stay individually recognizable without randomizing their look between frames.
export function npcAppearance(row){
 let hash=2166136261;for(const c of String(row.id||row.name||'npc'))hash=Math.imul(hash^c.charCodeAt(0),16777619)>>>0;
 const skins=['#D3A477','#A97050','#E6BB92','#79503A'],hair=['#4F3024','#A66E39','#B9AEA0','#25252B'],eyes=['#425C68','#3D5F47','#674831','#394B81'];
 const body=['#536B63','#8A4A48','#576681','#796E45','#725579'];
 const a={skin:skins[hash%4],hair:hair[(hash>>>3)%4],eyes:eyes[(hash>>>5)%4],body:body[(hash>>>7)%5],hairStyle:HAIR_STYLES[1+(hash>>>10)%4],eyeStyle:EYE_STYLES[(hash>>>15)%5],glasses:hash%9===0,beard:hash%7===0};
 return {...row,appearance:a,sex:BODY_STYLES[(hash>>>12)%3]};
}
