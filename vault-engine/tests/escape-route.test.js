import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,legalActions,applyCore,FOREST_LEVEL,neighbors} from '../rules.js';
import {potentialEscape,repairStrandedExits} from '../rotation-navigation.js';
import {DIRECTIONS,edge,rotateMask} from '../public/hex.js';
const game=()=>createGame({seed:3,guidedOpening:'rotating-hub',freeRotation:true,roster:[{id:'A',name:'A',role:'warrior'},{id:'B',name:'B',role:'warrior'}]});
const turn=(s,i)=>{s.turn=i;s.ap=1;s.shifted=false;return legalActions(s,s.players[i].id);};
function act(s,i,kind,to){const p=s.players[i],a=turn(s,i).find(x=>x.kind===kind&&(to===undefined||x.to===to));assert.ok(a,kind);applyCore(s,p.id,a);}
function dungeon(){const s=game();s.guards=[];s.monsters=[];for(const p of s.players){p.level=1;p.pos=5;p.openingDone=true;p.wildsUnlocked=true;}act(s,0,'move',0);return s;}
test('reproduced seed 3 softlock: another player cannot rotate away the only alignable exit',()=>{
 const s=dungeon(),a=s.players[0],board=s.boards[1];assert.equal(a.pos,0);assert.equal(potentialEscape(s,a),true);
 const old=board[5].rotation;assert.ok(!turn(s,1).some(a=>a.kind==='rotate'));assert.throws(()=>applyCore(s,'B',{kind:'rotate',to:5,dir:1}),/Illegal action/);assert.equal(board[5].rotation,old);
 act(s,0,'move',5);assert.equal(a.pos,5);assert.ok(turn(s,1).some(a=>a.kind==='rotate'));
});
test('older stranded save is repaired without changing position, inventory or rotations',()=>{
 const s=dungeon(),p=s.players[0],board=s.boards[1];p.gold=7;p.bags=[6];board[5].rotation=1;assert.equal(potentialEscape(s,p),false);
 const rotations=board.map(t=>t.rotation),before=structuredClone(p);assert.equal(repairStrandedExits(s),true);assert.equal(repairStrandedExits(s),false);assert.equal(potentialEscape(s,p),true);assert.deepEqual(p,before);assert.deepEqual(board.map(t=>t.rotation),rotations);
 for(let i=0;i<6&&!turn(s,0).some(a=>a.kind==='move');i++)act(s,0,'rotate',p.pos);assert.ok(turn(s,0).some(a=>a.kind==='move'));
});
test('a waiting training player can ask merchant to align return without another player doing it',()=>{
 const s=game(),o=s.opening,b=s.boards[FOREST_LEVEL];for(let i=0;i<2;i++){act(s,i,'skip-intro');for(let n=0;n<6&&!turn(s,i).some(a=>a.kind==='move'&&a.to===o.merchant);n++)act(s,i,'rotate',o.start);act(s,i,'move',o.merchant);}
 for(let n=0;n<6&&!turn(s,0).some(a=>a.kind==='move'&&a.to===o.forage);n++)act(s,0,'rotate',o.merchant);act(s,0,'move',o.forage);act(s,1,'rotate',o.merchant);
 assert.ok(!turn(s,0).some(a=>a.kind==='move'&&a.to===o.merchant));act(s,0,'merchant-return',o.merchant);assert.equal(s.players[0].pos,o.merchant);assert.equal(s.ap,0);assert.equal(o.safe.includes(s.players[0].pos),true);assert.equal(s.players[0].wildsUnlocked,false);
});
