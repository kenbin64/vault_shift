import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,viewFor,allianceAction,setMapSharing,FOREST_LEVEL} from '../rules.js';
import {visitedMapLevels,layoutMapCells} from '../../portal/vault-shift/private-map.js';
const make=()=>createGame({seed:110,roster:[{id:'A',name:'Ada',role:'mage'},{id:'B',name:'Bea',role:'warrior'}]});
const ids=levels=>levels.find(l=>l.level===FOREST_LEVEL).cells.map(c=>c.id);
test('dropdown lists only personally visited levels; active marker and unvisited clues never create map tiles',()=>{
 const s=make(),[a,b]=s.players;a.explored[FOREST_LEVEL]=[a.pos];b.level=1;b.pos=2;b.explored[1]=[2];s.turn=1;
 const v=viewFor(s,'A'),levels=visitedMapLevels(v,'A');assert.deepEqual(levels.map(x=>x.level),[FOREST_LEVEL]);assert.deepEqual(ids(levels),[a.pos]);
 // A clue-only glimpse is not a visit, even when projected as discovered.
 v.boards[FOREST_LEVEL][2]={id:2,discovered:true,clueOnly:true,shared:true,mask:63};assert.deepEqual(ids(visitedMapLevels(v,'A')),[a.pos]);
 a.level=0;a.pos=12;a.explored[0]=[12];const now=visitedMapLevels(viewFor(s,'A'),'A');assert.deepEqual(now.map(x=>x.level),[FOREST_LEVEL,0]);assert.ok(now[1].cells.some(c=>c.here));
});
test('mutual same-hex alliance sharing adds only authorized history and removes it on separation',()=>{
 const s=make(),[a,b]=s.players;a.explored[FOREST_LEVEL]=[12];b.explored[FOREST_LEVEL]=[12,2];a.pos=b.pos=12;
 allianceAction(s,'A',{kind:'offer',target:'B'});allianceAction(s,'B',{kind:'accept',target:'A'});
 let l=visitedMapLevels(viewFor(s,'A'),'A');assert.ok(ids(l).includes(2));assert.equal(l[0].cells.find(c=>c.id===2).shared,true);
 setMapSharing(s,'B',false);assert.deepEqual(ids(visitedMapLevels(viewFor(s,'A'),'A')),[12]);
 setMapSharing(s,'B',true);b.pos=2;s.turn=1;assert.deepEqual(ids(visitedMapLevels(viewFor(s,'A'),'A')),[12]);
 b.pos=12;assert.ok(ids(visitedMapLevels(viewFor(s,'A'),'A')).includes(2));
});
test('previously visited private active hex remains a blank hex, never exposes its live content',()=>{
 const s=make(),[a,b]=s.players;a.pos=12;b.pos=2;b.explored[FOREST_LEVEL]=[2,12];s.turn=0;
 s.boards[FOREST_LEVEL][12].gold=99;const levels=visitedMapLevels(viewFor(s,'B'),'B'),cell=levels[0].cells.find(c=>c.id===12);
 assert.deepEqual(cell,{id:12,mask:0,shared:false,here:false});assert.ok(!JSON.stringify(levels).includes('99'));
});
test('map geometry fits visible cells without creating any unexplored placeholders',()=>{
 const cells=[{id:12,mask:2},{id:13,mask:8}],l=layoutMapCells(cells);assert.equal(l.cells.length,2);
 assert.ok(l.width>l.height);for(const c of l.cells){assert.ok(c.x>0&&c.x<l.width&&c.y>0&&c.y<l.height);}
 assert.deepEqual(layoutMapCells([]).cells,[]);
});
