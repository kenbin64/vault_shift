import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,legalActions,applyCore} from '../rules.js';
import {DIRECTIONS,edge,rotateMask} from '../public/hex.js';
function fixture(){
 const s=createGame({seed:31,guidedOpening:'rotating-hub',freeRotation:true,roster:[{id:'P',name:'QA',role:'warrior'}]});
 s.smartRotation=true;s.guards=[];
 const p=s.players[0];p.level=1;p.pos=7;p.openingDone=true;p.wildsUnlocked=true;
 const board=s.boards[p.level];for(const t of board){t.mask=0;t.rotation=0;t.void=false;t.trap=null;delete t.sigilSeal;delete t.grandChamber;}
 const side=DIRECTIONS.find(d=>edge(p.pos,d)!==null&&![s.dragonPuzzle.pos,12,24].includes(edge(p.pos,d)));const dest=edge(p.pos,side);
 for(const npc of s.monsters)if(npc.level===p.level&&[p.pos,dest].includes(npc.pos))npc.pos=24;
 return {s,p,board,side,dest};
}
const options=({s,p})=>legalActions(s,p.id);
const turn=({s})=>{s.ap=1;s.shifted=false;};
test('skips two empty orientations in one action and opens the next legal outlet',()=>{
 const f=fixture(),{s,p,board,side,dest}=f;board[p.pos].mask=rotateMask(side.bit,-3);board[dest].mask=side.back;
 const before=JSON.stringify(s),r=options(f).find(a=>a.kind==='rotate');assert.equal(JSON.stringify(s),before);assert.equal(r.steps,3);assert.equal(r.dir,1);
 const remote=board[dest].rotation;applyCore(s,p.id,r);assert.equal(s.ap,0);assert.equal(board[p.pos].rotation,3);assert.equal(board[dest].rotation,remote);
 turn(f);assert.ok(options(f).some(a=>a.kind==='move'&&a.to===dest));
});
test('sole existing return stays aligned; no rotation action or consumed turn',()=>{
 const f=fixture(),{s,p,board,side,dest}=f;board[p.pos].mask=side.bit;board[dest].mask=side.back;
 assert.ok(options(f).some(a=>a.kind==='move'&&a.to===dest));assert.ok(!options(f).some(a=>a.kind==='rotate'));
 const before=JSON.stringify(s);assert.throws(()=>applyCore(s,p.id,{kind:'rotate',to:p.pos,dir:1}));assert.equal(JSON.stringify(s),before);assert.equal(s.ap,1);
});
test('ordinary incoming trail can be retraced if all alignments are now blocked',()=>{
 const f=fixture(),{s,p,board,side,dest}=f;const from=p.pos;board[from].mask=side.bit;board[dest].mask=side.back;
 applyCore(s,p.id,options(f).find(a=>a.kind==='move'&&a.to===dest));turn(f);
 assert.deepEqual(p.inboundHex,{level:p.level,pos:from,arrived:dest});for(const t of board)if(t.id!==dest)t.mask=0;
 const a=options(f).find(a=>a.kind==='retreat');assert.equal(a.to,from);applyCore(s,p.id,a);assert.equal(p.pos,from);assert.equal(s.ap,0);assert.equal(board[from].rotation,0);
});
test('retreat cannot bypass a newly sealed incoming sigil',()=>{
 const f=fixture(),{s,p,board,side,dest}=f;const from=p.pos;board[from].mask=side.bit;board[dest].mask=side.back;
 applyCore(s,p.id,options(f).find(a=>a.kind==='move'&&a.to===dest));turn(f);for(const t of board)if(t.id!==dest)t.mask=0;board[from].sigilSeal={open:false,symbol:'Forest'};
 assert.ok(!options(f).some(a=>a.kind==='retreat'||a.kind==='move'&&a.to===from));assert.equal(s.ap,1);
});
