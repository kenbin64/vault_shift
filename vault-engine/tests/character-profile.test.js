import test from 'node:test';import assert from 'node:assert/strict';
import {createPreset,readPreset,normalizeAppearance,appearanceDefaults,npcAppearance} from '../../portal/vault-shift/character-profile.js';
import {createGame,viewFor,legalActions} from '../rules.js';
const roster=[{id:'a',name:'Aeloria',race:'Elf',role:'warrior',sex:'Female',color:'#006400',appearance:{skin:'#A97050',eyes:'#2255CC',hair:'#AA5500',body:'#38774A',hairStyle:'long',eyeStyle:'sleepy',glasses:true,beard:false}},{id:'b',name:'B',race:'Halfling',role:'rogue',color:'#FFC000'}];
test('portable character preset round trips without executable content',()=>{const p=createPreset(roster[0]);const r=readPreset(JSON.stringify(p));assert.deepEqual(r,p);assert.equal(r.appearance.glasses,true);assert.equal(r.appearance.eyes,'#2255CC');assert.equal(r.color,'#006400');assert.throws(()=>readPreset('bad'));assert.throws(()=>readPreset(JSON.stringify({...p,role:'rogue'})));assert.throws(()=>normalizeAppearance({hair:'javascript:alert(1)'}));assert.throws(()=>normalizeAppearance({glasses:'yes'}));assert.throws(()=>normalizeAppearance({hairStyle:'http://x'}));});
test('server state and remote public player data retain validated appearance and color',()=>{const g=createGame({seed:11,roster});assert.deepEqual(g.players[0].appearance,roster[0].appearance);assert.deepEqual(viewFor(g,'b').players[0].appearance,roster[0].appearance);assert.equal(viewFor(g,'b').players[0].color,'#006400');assert.throws(()=>createGame({seed:11,roster:[{...roster[0],appearance:{skin:'<script>'}}]}));});
test('cosmetics have no effect on stats or legal moves',()=>{const a=createGame({seed:11,roster}),b=createGame({seed:11,roster:roster.map(({appearance,...p})=>p)});assert.deepEqual(legalActions(a,'a'),legalActions(b,'a'));for(const k of ['hp','energy','maxStrength','weapon','armor','race','role','pos','level'])assert.equal(a.players[0][k],b.players[0][k]);});
test('race clothing defaults differ; NPCs are stable individuals across renders',()=>{assert.equal(new Set(['Human','Dwarf','Elf','Wizard','Halfling'].map(r=>appearanceDefaults(r).body)).size,5);const a=npcAppearance({id:'merchant-1'}),b=npcAppearance({id:'merchant-2'});assert.deepEqual(a,npcAppearance({id:'merchant-1'}));assert.notDeepEqual(a.appearance,b.appearance);});

test('legacy presets gain race eye default, shape and unrestricted colors survive round trip; invalid shapes rejected',()=>{const legacy=createPreset({...roster[0],appearance:{hair:'#FF00CC',skin:'#AABBCC'}});assert.equal(legacy.appearance.eyeStyle,'almond');assert.equal(legacy.appearance.hair,'#FF00CC');assert.equal(readPreset(JSON.stringify(legacy)).appearance.skin,'#AABBCC');assert.throws(()=>normalizeAppearance({eyeStyle:'invalid'}));for(const eyeStyle of ['round','almond','narrow','wide','sleepy'])assert.equal(normalizeAppearance({eyeStyle},'Dwarf').eyeStyle,eyeStyle);});
test('new adventurers have no physical equipped kit; visible participant gear follows actual ranks only',()=>{const g=createGame({seed:11,roster});const a=g.players[0],b=g.players[1];for(const p of g.players)for(const k of ['armor','shield','weapon','spell'])assert.equal(p[k],0);a.armor=2;a.weapon=1;a.shield=1;a.shieldIntegrity=2;const visible=viewFor(g,'b').players[0];assert.equal(visible.armor,2);assert.equal(visible.weapon,1);assert.equal(visible.shield,1);assert.equal(visible.shieldIntegrity,2);a.pos=999;const unknown=viewFor(g,'b').players[0];assert.equal(unknown.pos,null);assert.equal(unknown.armor,undefined);});

test('all five races start in simple clothing, with basic role-adaptive gear in finite forest caches',()=>{
 const roles={Human:'warrior',Elf:'warrior',Dwarf:'warrior',Wizard:'mage',Halfling:'rogue'};
 for(const [race,role] of Object.entries(roles)){
 const g=createGame({seed:110,roster:[{id:'x',name:'X',race,role}]});
 for(const k of ['weapon','armor','shield','spell'])assert.equal(g.players[0][k],0,race+' has no earned gear at start');
 assert.ok(g.boards[6].some(t=>t.weapon===1));
 }
});

test('starter headwear follows class, remains cosmetic and saves optional tint',async()=>{
 const {starterHat,starterHatStyle,HAT_STYLES}=await import('../../portal/vault-shift/character-profile.js');
 assert.equal(starterHatStyle('Wizard','mage'),'wizard');assert.equal(starterHatStyle('Human','warrior'),'cap');assert.equal(starterHatStyle('Elf','warrior'),'leaf');assert.equal(starterHatStyle('Halfling','rogue'),'brimmed');assert.equal(starterHatStyle('Human','healer'),'hood');
 const a=normalizeAppearance({hatStyle:'wizard',hatColor:'#ff00cc'},'Elf');assert.equal(a.hatColor,'#FF00CC');assert.deepEqual(starterHat(a,'Elf','warrior'),{style:'wizard',color:'#FF00CC'});assert.throws(()=>normalizeAppearance({hatStyle:'iron-helmet'}));assert.throws(()=>normalizeAppearance({hatColor:'url(x)'}));assert.ok(HAT_STYLES.includes('none'));
 const customized={...roster[0],appearance:{...roster[0].appearance,hatStyle:'cap',hatColor:'#12ABEF'}};
 assert.equal(readPreset(JSON.stringify(createPreset(customized))).appearance.hatColor,'#12ABEF');
 const original=createGame({seed:11,roster}),changed=createGame({seed:11,roster:[customized,roster[1]]});assert.equal(changed.players[0].helmet,0);assert.equal(changed.players[0].armor,0);assert.deepEqual(legalActions(original,'a'),legalActions(changed,'a'));assert.equal(viewFor(changed,'b').players[0].appearance.hatColor,'#12ABEF');
});
test('cosmetic belt and buckle colors round trip and never grant gear',()=>{
 const cosmetic={...roster[0],appearance:{...roster[0].appearance,beltColor:'#8B4513',buckleColor:'#E6CA75'}};
 const p=readPreset(JSON.stringify(createPreset(cosmetic)));assert.equal(p.appearance.beltColor,'#8B4513');assert.equal(p.appearance.buckleColor,'#E6CA75');
 assert.throws(()=>normalizeAppearance({beltColor:'invalid'}));assert.throws(()=>normalizeAppearance({buckleColor:'<script>'}));
 const a=createGame({seed:11,roster:[cosmetic,roster[1]]}),b=createGame({seed:11,roster});assert.deepEqual(legalActions(a,'a'),legalActions(b,'a'));assert.equal(a.players[0].armor,0);assert.equal(viewFor(a,'b').players[0].appearance.buckleColor,'#E6CA75');
});
test('lower outfit choice defaults appropriately and remains entirely cosmetic',async()=>{
 const {lowerStyle}=await import('../../portal/vault-shift/character-profile.js');
 assert.equal(lowerStyle({},'Halfling','Female'),'skirt');assert.equal(lowerStyle({},'Human','Female'),'pants');assert.equal(lowerStyle({lowerStyle:'pants'},'Halfling','Female'),'pants');assert.equal(lowerStyle({lowerStyle:'skirt'},'Human','Male'),'skirt');
 const p=readPreset(JSON.stringify(createPreset({...roster[0],appearance:{lowerStyle:'skirt'}})));assert.equal(p.appearance.lowerStyle,'skirt');assert.throws(()=>normalizeAppearance({lowerStyle:'armor'}));
 const changed=createGame({seed:11,roster:[{...roster[0],appearance:{lowerStyle:'skirt'}},roster[1]]}),a=createGame({seed:11,roster});assert.deepEqual(legalActions(changed,'a'),legalActions(a,'a'));
});
test('expanded hair and beard styles are validated and preserved without changing stats',async()=>{
 const {HAIR_STYLES,BEARD_STYLES}=await import('../../portal/vault-shift/character-profile.js');
 for(const hairStyle of HAIR_STYLES)assert.equal(normalizeAppearance({hairStyle}).hairStyle,hairStyle);
 for(const beardStyle of BEARD_STYLES)assert.equal(normalizeAppearance({beard:true,beardStyle}).beardStyle,beardStyle);
 assert.throws(()=>normalizeAppearance({beardStyle:'invalid'}));assert.throws(()=>normalizeAppearance({hairStyle:'invalid'}));
 const custom={...roster[0],appearance:{hairStyle:'curly',beard:true,beardStyle:'braided'}};
 assert.deepEqual(readPreset(JSON.stringify(createPreset(custom))).appearance,createPreset(custom).appearance);
 const a=createGame({seed:11,roster:[custom,roster[1]]}),b=createGame({seed:11,roster});assert.deepEqual(legalActions(a,'a'),legalActions(b,'a'));
});