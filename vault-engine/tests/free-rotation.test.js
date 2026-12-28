import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,legalActions,applyCore,neighbors,FOREST_LEVEL} from '../rules.js';
import {DIRECTIONS,edge,rotateMask} from '../public/hex.js';
const make=(roles=['warrior'])=>createGame({seed:31,guidedOpening:'rotating-hub',freeRotation:true,roster:roles.map((role,i)=>({id:'P'+i,name:'P'+i,role}))});
function choices(s,i){s.turn=i;s.ap=1;s.shifted=false;return legalActions(s,s.players[i].id);}
function act(s,i,kind,to){const a=choices(s,i).find(x=>x.kind===kind&&(to===undefined||x.to===to));assert.ok(a,kind+' at '+s.players[i].pos+' towards '+to);applyCore(s,s.players[i].id,a);return a;}
function go(s,i,to){for(let n=0;n<6&&!choices(s,i).some(x=>x.kind==='move'&&x.to===to);n++)act(s,i,'rotate',s.players[i].pos);act(s,i,'move',to);}
test('free-rotation campaign permits each clockwise sixty-degree turn, even when no current trail matches',()=>{
 const s=make(),p=s.players[0],o=s.opening,b=s.boards[FOREST_LEVEL];
 const from=b[p.pos].rotation,others=b.map(t=>t.rotation);
 act(s,0,'rotate',p.pos);assert.equal(s.ap,0);assert.equal(b[p.pos].rotation,(from+1)%6);
 assert.ok(b.every(t=>t.id===p.pos||t.rotation===others[t.id]));
 act(s,0,'rotate',p.pos);assert.equal(b[p.pos].rotation,(from+2)%6);
 choices(s,0);assert.throws(()=>applyCore(s,p.id,{kind:'rotate',to:o.merchant,dir:1}));
 act(s,0,'skip-intro');go(s,0,o.merchant);go(s,0,o.forage);
 const prior=b[p.pos].rotation;act(s,0,'rotate',p.pos);assert.equal(b[p.pos].rotation,(prior+1)%6);go(s,0,o.merchant);
 p.pos=o.wilds;p.wildsUnlocked=true;
 const old=b[p.pos].rotation;act(s,0,'rotate',p.pos);assert.equal(b[p.pos].rotation,(old+1)%6);
});
test('hub rotates even while another player forages but last occupant cannot abandon the return path',()=>{
 const s=make(['warrior','mage']),o=s.opening;
 for(let i=0;i<2;i++){act(s,i,'skip-intro');go(s,i,o.merchant);}
 go(s,0,o.forage);const prior=s.boards[FOREST_LEVEL][o.merchant].rotation;
 act(s,1,'rotate',o.merchant);assert.equal(s.boards[FOREST_LEVEL][o.merchant].rotation,(prior+1)%6);
 for(let n=0;n<6;n++){
  assert.ok(!choices(s,1).some(a=>a.kind==='move'&&a.to!==o.forage));
  act(s,1,'rotate',o.merchant);
 }
 for(let n=0;n<6&&!choices(s,0).some(a=>a.kind==='move'&&a.to===o.merchant);n++)act(s,1,'rotate',o.merchant);
 go(s,0,o.merchant);
 assert.equal(s.players[0].pos,o.merchant);assert.equal(s.players[1].pos,o.merchant);
});
test('matching paths are still required and rotation does not bypass a locked rune or sigil',()=>{
 const s=make(),p=s.players[0],o=s.opening,board=s.boards[FOREST_LEVEL];p.openingDone=true;p.wildsUnlocked=true;
 const dest=board.find(t=>t.sigilSeal&&!t.sigilSeal.open);
 assert.ok(dest);
 const d=DIRECTIONS.find(side=>{const pos=edge(dest.id,side);return pos!==null&&!o.safe.includes(pos)&&!board[pos].void;});
 assert.ok(d);p.pos=edge(dest.id,d);const approach=board[p.pos];
 s.monsters=s.monsters.filter(n=>n.level!==FOREST_LEVEL||n.pos!==p.pos);s.guards=[];
 delete approach.forestTrial;delete approach.sealWarden;
 const toward=DIRECTIONS.find(side=>edge(p.pos,side)===dest.id);
 approach.mask=toward.bit;approach.rotation=0;dest.mask=toward.back;dest.rotation=0;
 assert.ok(neighbors(s,FOREST_LEVEL,p.pos).includes(dest.id));let a=choices(s,0);
 assert.ok(a.some(x=>x.kind==='rotate'));assert.ok(!a.some(x=>x.kind==='move'&&x.to===dest.id));
 assert.throws(()=>applyCore(s,p.id,{kind:'move',to:dest.id}));
 act(s,0,'rotate',p.pos);assert.equal(dest.sigilSeal.open,false);
});
