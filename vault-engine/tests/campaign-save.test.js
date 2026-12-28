import test from 'node:test';import assert from 'node:assert/strict';import {createGame} from '../rules.js';import {issueResume,identifyResume,pauseCampaign,resumeCampaign,missingParticipants,publicCampaign,setHumanPresence,noteDeparture,updateRejoinCheckpoints,rejoinEligibility} from '../campaign-save.js';
const room=()=>{const roster=[{id:'A',name:'Ada',race:'Elf',role:'warrior',color:'#0050B5',bot:false},{id:'B',name:'Bea',race:'Halfling',role:'rogue',color:'#FFC000',bot:false},{id:'C',name:'Bot',race:'Dwarf',role:'warrior',color:'#CC0000',bot:true}];return {code:'AB12345678',host:'A',roster,deadline:3700000,game:createGame({seed:31,roster})}};
test('resume key is random, hashed, private and tied to the individual campaign seat',async()=>{const r=room(),a=await issueResume(r,'A'),b=await issueResume(r,'B');assert.match(a,/^[0-9a-f]{64}$/);assert.notEqual(a,b);assert.equal(await identifyResume(r,r.code,a),'A');assert.equal(await identifyResume(r,'CD12345678',a),null);assert.equal(await identifyResume(r,r.code,'0'.repeat(64)),null);assert.ok(!JSON.stringify(r).includes(a));assert.ok(!JSON.stringify(publicCampaign(r,[])).includes(r.resumeKeys.A));assert.deepEqual(missingParticipants(r,['A']).map(p=>p.id),['B']);});
test('pause freezes exact game progress and time; resume adjusts active dance time without consuming a turn',async()=>{const r=room();r.game.players[0].dance={partner:2,start:100000};const before=structuredClone(r.game);assert(pauseCampaign(r,101000));assert.equal(r.remainingMs,3599000);assert.equal(r.deadline,null);assert.equal(r.game.committedActions,before.committedActions);const frozen=structuredClone(r.game);assert(!pauseCampaign(r,1900000));assert.deepEqual(r.game,frozen);assert(resumeCampaign(r,901000));assert.equal(r.deadline,4500000);assert.equal(r.game.players[0].dance.start,900000);assert.equal(r.game.committedActions,before.committedActions);assert.equal(r.game.diceState,before.diceState);assert.deepEqual(r.game.boards,before.boards);assert.deepEqual(r.game.sideChallenges,before.sideChallenges);assert.deepEqual(r.game.fishing,before.fishing);assert(!r.paused);});
test('AI substitution is limited to original humans and reversible when the original player returns',async()=>{const r=room();await issueResume(r,'A');await issueResume(r,'B');setHumanPresence(r,'B',false);assert(r.players===undefined);assert.equal(r.roster[1].bot,true);assert.equal(r.game.players[1].bot,true);setHumanPresence(r,'B',true);assert.equal(r.game.players[1].bot,false);setHumanPresence(r,'C',true);assert.equal(r.game.players[2].bot,true);});

test('campaign identity keeps one original character and earned equipment; new games carry only cosmetic presets',async()=>{
 const r=room(),p=r.game.players[0];r.roster[0].appearance={hatStyle:'cap',hatColor:'#112233',beltColor:'#654321',lowerStyle:'skirt'};p.appearance={...p.appearance,...r.roster[0].appearance};p.weapon=1;p.armor=2;p.helmet=1;p.gold=9;p.xp=14;p.bags=[12,12];
 const key=await issueResume(r,p.id),before=structuredClone(p);assert(pauseCampaign(r,101000));assert(resumeCampaign(r,301000));assert.deepEqual(r.game.players[0],before);
 const newRoster=r.roster.map((row,i)=>i?row:{...row,id:'New-A',name:'Another adventurer'}),fresh={...room(),code:'CD12345678',host:'New-A',roster:newRoster,game:createGame({seed:31,roster:newRoster})};
 const q=fresh.game.players[0];assert.equal(q.appearance.hatColor,'#112233');assert.equal(q.weapon,0);assert.equal(q.armor,0);assert.equal(q.helmet,0);const baseline=createGame({seed:31,roster:newRoster}).players[0];assert.equal(q.gold,baseline.gold);assert.notEqual(q.gold,p.gold);assert.deepEqual(q.bags,baseline.bags);assert.notDeepEqual(q.bags,p.bags);assert.equal(q.xp,0);
 const freshKey=await issueResume(fresh,q.id);assert.notEqual(key,freshKey);assert.equal(await identifyResume(fresh,fresh.code,key),null);assert.equal(await identifyResume(r,r.code,key),p.id);
});
test('disconnect checkpoint permits timely same-level return without changing the saved character',async()=>{
 const r=room();await issueResume(r,'A');await issueResume(r,'B');r.game.players[0].level=0;r.game.players[1].level=0;
 const before=structuredClone(r.game.players[1]);assert(setHumanPresence(r,'B',false));assert.equal(r.rejoinCheckpoints.B.level,0);
 assert.equal(noteDeparture(r,'B'),false);assert.deepEqual(updateRejoinCheckpoints(r,['A']),[]);assert.deepEqual(rejoinEligibility(r,'B',['A']),{allowed:true});
 assert(setHumanPresence(r,'B',true));assert.equal(r.rejoinCheckpoints.B,undefined);assert.deepEqual(r.game.players[1],before);
});
test('crossing forest to dungeon excludes the missing human even when their substitute stays behind',async()=>{
 const r=room();const key=await issueResume(r,'B');await issueResume(r,'A');r.game.players[0].level=6;r.game.players[1].level=6;
 setHumanPresence(r,'B',false);r.game.players[0].level=0;assert.deepEqual(updateRejoinCheckpoints(r,['A']),['B']);
 assert.equal(r.rejoinCheckpoints.B.level,6);assert(r.rejoinCheckpoints.B.excluded);assert.equal(await identifyResume(r,r.code,key),'B');
 const result=rejoinEligibility(r,'B',['A']);assert.equal(result.allowed,false);assert.match(result.reason,/advanced to a new level/);
 assert.equal(setHumanPresence(r,'B',true),false);assert.equal(r.game.players[1].bot,true);assert.equal(r.game.players[1].level,6);
 r.game.players[0].level=6;assert.equal(rejoinEligibility(r,'B',['A']).allowed,false);assert.deepEqual(missingParticipants(r,['A']),[]);
});
test('a substitute cannot earn a later level on behalf of the absent original human',async()=>{
 const r=room();await issueResume(r,'B');await issueResume(r,'A');r.game.players[0].level=1;r.game.players[1].level=1;
 setHumanPresence(r,'B',false);r.game.players[1].level=2;assert.deepEqual(updateRejoinCheckpoints(r,['A']),['B']);
 assert.equal(rejoinEligibility(r,'B',['A']).allowed,false);assert.equal(r.rejoinCheckpoints.B.level,1);
 r.game.players[1].level=1;assert.equal(rejoinEligibility(r,'B',['A']).allowed,false);
});
test('different active-human level blocks temporarily when nobody advanced beyond the checkpoint',async()=>{
 const r=room();await issueResume(r,'A');await issueResume(r,'B');r.game.players[0].level=0;r.game.players[1].level=1;
 setHumanPresence(r,'B',false);r.game.players[2].level=5;assert.deepEqual(updateRejoinCheckpoints(r,['A']),[]);assert.equal(rejoinEligibility(r,'B',['A']).allowed,false);
 assert.equal(r.rejoinCheckpoints.B.excluded,false);r.game.players[0].level=1;assert.equal(rejoinEligibility(r,'B',['A']).allowed,true);
});
test('legacy saves initialize missing checkpoints at stored level; pause, host return and excluded-seat notice preserve privacy',async()=>{
 const r=room();await issueResume(r,'A');const b=await issueResume(r,'B');r.game.players[0].level=1;r.game.players[1].level=1;
 r.roster[1].bot=true;r.game.players[1].bot=true;
 assert.equal(r.rejoinCheckpoints,undefined);assert.equal(rejoinEligibility(r,'B',['A']).allowed,true);assert.equal(r.rejoinCheckpoints.B.level,1);
 assert(pauseCampaign(r,1000));assert(noteDeparture(r,'A'));assert.equal(rejoinEligibility(r,'A',[]).allowed,true);setHumanPresence(r,'A',true);
 assert(resumeCampaign(r,2000));r.game.players[0].level=2;assert.deepEqual(updateRejoinCheckpoints(r,['A']),['B']);
 const visible=publicCampaign(r,['A']);assert.deepEqual(visible.missing,[]);assert.equal(visible.excluded[0].name,'Bea');
 assert.equal(Object.hasOwn(visible.excluded[0],'level'),false);assert(!JSON.stringify(visible).includes(b));assert(!JSON.stringify(visible).includes(r.resumeKeys.B));assert(!JSON.stringify(visible).includes('rejoinCheckpoints'));
 assert.equal(r.roster.length,3);assert.equal(r.game.players.length,3);
});
