import {DIRECTIONS,TURN,edge,rotateMask} from './public/hex.js';
import {FOREST_LEVEL} from './forest.js';

// Route partitions: the protected tutorial is unlocked by its paid portal,
// not by cutting a trail. Dry woodland must also work without the optional
// river voyage or sigil vault. Only board geometry is changed; quest rules
// remain enforced separately by legalActions.
function partitions(s,level){
 const board=s.boards[level];
 const live=board.filter(t=>!t.void).map(t=>t.id);
 if(level!==FOREST_LEVEL)return [live];
 const safe=new Set(s.opening?.safe ?? []),wild=live.filter(id=>!safe.has(id));
 return [wild,wild.filter(id=>board[id].terrain!=='river'&&!board[id].sigilSeal)];
}
function reached(board,ids){
 const allowed=new Set(ids),seen=new Set(ids.slice(0,1));
 for(const a of seen)for(const d of DIRECTIONS){
  const b=edge(a,d);
  if(allowed.has(b)&&(rotateMask(board[a].mask,board[a].rotation)&d.bit)&&(rotateMask(board[b].mask,board[b].rotation)&d.back))seen.add(b);
 }
 return seen;
}
export function occupiedRoutesConnected(s,level){
 const board=s.boards[level];
 return partitions(s,level).every(ids=>reached(board,ids).size===ids.length);
}
function connect(board,a,b,d){
 for(const [id,bit] of [[a,d.bit],[b,d.back]]){
  const t=board[id],base=rotateMask(bit,-t.rotation);
  t.mask|=base;
  if(t.forestEdges){
   const index=DIRECTIONS.findIndex(side=>side.bit===base);
   t.forestEdges[index]=['river','bridge'].includes(t.forestEdges[index])?'bridge':'trail';
  }
 }
}
// Deterministically add the minimum number of bridges between disconnected
// components. Prefer already existing one-sided trails. Never cross safe
// boundaries or fill voids. Retain all inventory, positions and credentials.
export function restoreOccupiedRoutes(s){
 if(s.occupiedRotation)return false;
 for(const [level,board] of s.boards.entries()){
  for(const ids of partitions(s,level)){
   const allowed=new Set(ids);let seen=reached(board,ids);
   while(seen.size<ids.length){
    const candidates=[];
    for(const a of seen)for(const d of DIRECTIONS){
     const b=edge(a,d);
     if(!allowed.has(b)||seen.has(b))continue;
     const missing=Number(!(rotateMask(board[a].mask,board[a].rotation)&d.bit))+Number(!(rotateMask(board[b].mask,board[b].rotation)&d.back));
     candidates.push({a,b,d,missing});
    }
    candidates.sort((a,b)=>a.missing-b.missing||a.a-b.a||a.b-b.b);
    const next=candidates[0];if(!next)throw Error('Disconnected board geometry on level '+level);
    connect(board,next.a,next.b,next.d);seen=reached(board,ids);
   }
  }
 }
 s.occupiedRotation=true;return true;
}
// A clockwise turn may open shortcuts, but may not strand the party by
// severing the last connected route. The tutorial's first turn is separate.
export function rotationKeepsRoutes(s,level,pos){
 // Classic boards allow trail changes. Guided campaigns protect the last route.
 // New campaigns permit occupied clockwise turns even when routes temporarily disconnect.
 if(s.freeRotation||!s.occupiedRotation||!s.opening)return true;
 // Tutorial alignment is governed by canRotateOpeningHub, not the wilds connectivity gate.
 if(level===FOREST_LEVEL&&s.opening.rotatingHub&&pos===s.opening.merchant)return true;
 const tile=s.boards[level][pos],previous=tile.rotation;
 tile.rotation=(previous+1)%TURN;
 try{return occupiedRoutesConnected(s,level);}
 finally{tile.rotation=previous;}
}
