import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,viewFor,grantDirection,neighbors,FOREST_LEVEL,allianceAction,knownTo,sharedMap,legalActions,applyCore,setMapSharing,followers} from '../rules.js';
test('directions expose one adjacent step, never reveal destination hex, coordinates or hidden content',()=>{
 const s=createGame({seed:88,startInForest:false,roster:[{id:'A',name:'Ada',role:'warrior'},{id:'B',name:'Bea',role:'warrior'}]});
 const [a,b]=s.players;a.level=1;a.pos=12;a.explored[1]=[12];s.guards=[];const goal=s.boards[1].find(t=>t.id!==a.pos&&!neighbors(s,1,a.pos).includes(t.id)&&!t.void);
 assert.ok(goal);grantDirection(s,a,{level:1,pos:goal.id},'guide');const v=viewFor(s,a.id);
 assert.equal(v.boards[1][goal.id].discovered,false);assert.equal(v.boards[1][goal.id].gold,0);assert.ok(!('revealedClues' in v.players[0]));assert.ok(!('paidClueKeys' in v.players[0]));assert.ok(!('paidDirection' in v.players[0]));assert.equal(viewFor(s,b.id).paidDirection,null);
 if(v.paidDirection){assert.ok(!('destination' in v.paidDirection));assert.notEqual(v.paidDirection.to,goal.id);assert.equal(v.paidDirection.from,a.pos);}
});
test('allied map history is shared only when reunited; the alliance persists while separated',()=>{
 const s=createGame({seed:88,roster:[{id:'A',name:'Ada',role:'warrior'},{id:'B',name:'Bea',role:'warrior'}]});const [a,b]=s.players;
 a.explored[FOREST_LEVEL]=[12,1];b.explored[FOREST_LEVEL]=[12,2];allianceAction(s,'A',{kind:'offer',target:'B'});allianceAction(s,'B',{kind:'accept',target:'A'});
 assert.ok(knownTo(s,a,FOREST_LEVEL,2));b.pos=2;assert.ok(!knownTo(s,a,FOREST_LEVEL,2));assert.deepEqual(sharedMap(s,a)[FOREST_LEVEL],[12,1]);
 const before=JSON.stringify(s);assert.equal(viewFor(s,'A').boards[FOREST_LEVEL][2].discovered,false);assert.deepEqual(sharedMap(s,a)[FOREST_LEVEL],[12,1]);assert.equal(JSON.stringify(s),before);assert.equal(s.alliances.length,1);
 b.pos=12;assert.ok(knownTo(s,a,FOREST_LEVEL,2));assert.deepEqual(sharedMap(s,a)[FOREST_LEVEL],[12,1,2]);allianceAction(s,'A',{kind:'leave',target:'B'});assert.ok(!knownTo(s,a,FOREST_LEVEL,2));assert.equal(viewFor(s,'A').boards[FOREST_LEVEL][2].discovered,false);assert.deepEqual(a.explored[FOREST_LEVEL],[12,1]);
});
test('actual movement can follow an ally or scout a separate route while keeping alliance membership',()=>{
 const s=createGame({seed:91,startInForest:false,roster:[{id:'A',name:'Ada',role:'warrior'},{id:'B',name:'Bea',role:'warrior'}]});const [a,b]=s.players;
 const level=1,origin=12,branch=neighbors(s,level,origin)[0];assert.ok(Number.isInteger(branch));const next=neighbors(s,level,branch).find(x=>x!==origin)??s.boards[level].find(x=>x.id!==origin&&x.id!==branch&&!x.void).id;
 s.guards=[];for(const x of [origin,branch,next]){const t=s.boards[level][x];t.mask=63;t.rotation=0;t.void=false;t.trap=null;delete t.sealWarden;delete t.grandChamber;}
 for(const m of s.monsters)if(m.level===level&&[origin,branch,next].includes(m.pos)){m.hp=0;m.defeated=true;m.disposition='killed';}
 a.blade=b.blade=true;a.level=b.level=level;a.pos=b.pos=origin;a.explored[level]=[origin];b.explored[level]=[origin];allianceAction(s,'A',{kind:'offer',target:'B'});allianceAction(s,'B',{kind:'accept',target:'A'});
 const move=(i,to)=>{s.turn=i;s.ap=1;const p=s.players[i],legal=legalActions(s,p.id).find(x=>x.kind==='move'&&x.to===to);assert.ok(legal,'legal movement to '+to);applyCore(s,p.id,legal);};
 move(0,branch);assert.equal(s.alliances.length,1);assert.equal(b.followPath[0].pos,branch);assert.equal(knownTo(s,b,level,branch),false);assert.equal(viewFor(s,'B').boards[level][branch].discovered,true);move(1,branch);assert.equal(s.alliances.length,1);assert.equal(b.followPath.length,0);
 const onward=neighbors(s,level,branch).find(x=>x!==origin);assert.ok(Number.isInteger(onward));s.boards[level][onward].mask=63;s.boards[level][onward].rotation=0;s.boards[level][onward].trap=null;
 for(const m of s.monsters)if(m.level===level&&m.pos===onward){m.hp=0;m.defeated=true;m.disposition='killed';}
 move(0,onward);move(1,origin);assert.equal(s.alliances.length,1);assert.ok(!knownTo(s,b,level,onward));b.pos=a.pos;assert.ok(knownTo(s,b,level,onward));allianceAction(s,'B',{kind:'leave',target:'A'});assert.equal(s.alliances.length,0);assert.ok(!knownTo(s,b,level,onward));
});


test('allied map sharing is mutual and freely toggled, and remote followers cannot assist in combat',()=>{
 const s=createGame({seed:88,roster:[{id:'A',name:'Ada',role:'warrior'},{id:'B',name:'Bea',role:'warrior'}]});const [a,b]=s.players;
 a.explored[FOREST_LEVEL]=[12,1];b.explored[FOREST_LEVEL]=[12,2];allianceAction(s,'A',{kind:'offer',target:'B'});allianceAction(s,'B',{kind:'accept',target:'A'});
 const ap=s.ap,round=s.round;assert.ok(knownTo(s,a,FOREST_LEVEL,2));setMapSharing(s,'B',false);assert.ok(!knownTo(s,a,FOREST_LEVEL,2));assert.ok(!knownTo(s,b,FOREST_LEVEL,1));assert.equal(s.ap,ap);assert.equal(s.round,round);setMapSharing(s,'B',true);assert.ok(knownTo(s,a,FOREST_LEVEL,2));
 const m=s.monsters.find(n=>n.level===FOREST_LEVEL);m.hp=5;m.allyTo=a.id;m.disposition='allied';a.gold=5;m.pos=(a.pos+1)%25;assert.ok(!followers(s,a).includes(m));m.pos=a.pos;assert.ok(followers(s,a).includes(m));
});
