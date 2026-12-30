import {DIRECTIONS,TURN,edge,rotateMask,chamberNeighbor} from './public/hex.js';
import {FOREST_LEVEL} from './forest.js';

// Route partitions: the protected tutorial is unlocked by its paid portal,
// not by cutting a trail. Dry woodland must also work without the optional
// river voyage or sigil vault. Only board geometry is changed; quest rules
// remain enforced separately by legalActions.
function partitions(s,level){
 if(level===s.homeTerritoryLevel)return [];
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
// A useful return route must be alignable by turning the occupied hex alone.
// Keep dry exits available without a fee; locks and royal admission still apply.
function escapeSides(s,p){
 const board=s.boards[p.level],here=board?.[p.pos];if(!here||here.void)return [];
 const safe=new Set(p.level===FOREST_LEVEL?s.opening?.safe??[]:[]);
 return DIRECTIONS.filter(d=>{const n=chamberNeighbor(board,p.pos,d);if(n===null||safe.has(n)!==safe.has(p.pos))return false;
 const t=board[n];return !(t.sigilSeal&&!t.sigilSeal.open)&&!(t.grandChamber==='Masquerade Ball'&&!p.mask)&&
  !(t.terrain==='river'&&here.terrain!=='river'&&!p.riverVoyage);
 });
}
export function potentialEscape(s,p){
 const board=s.boards[p.level],here=board?.[p.pos];if(!here?.mask)return false;
 return escapeSides(s,p).some(d=>{const n=chamberNeighbor(board,p.pos,d);return (rotateMask(board[n].mask,board[n].rotation)&d.back)!==0;});
}
// The rotating training hub has its own merchant-assisted return mechanism.
const trainingSpoke=(s,p)=>p.level===FOREST_LEVEL&&s.opening?.rotatingHub&&s.opening.safe.includes(p.pos);
export function rotationStrandsPlayer(s,level,pos,steps=1){
 if(!s.freeRotation)return false;
 const board=s.boards[level],tile=board?.[pos];if(!tile||tile.void)return false;
 const affected=s.players.filter(p=>p.level===level&&p.pos!==pos&&!p.jailTurns&&!trainingSpoke(s,p)&&potentialEscape(s,p));
 const old=tile.rotation;tile.rotation=(old+steps)%TURN;
 try{return affected.some(p=>!potentialEscape(s,p));}finally{tile.rotation=old;}
}
// Repair only an already stranded adventurer in an older campaign. Preserve
// position, inventory, gates, other rotations and explored-map privacy.
export function repairStrandedExits(s){
 if(!s.freeRotation)return false;let changed=false;
 for(const p of s.players){
  if(p.level===s.homeTerritoryLevel||p.jailTurns||trainingSpoke(s,p)||potentialEscape(s,p))continue;
  const board=s.boards[p.level],choices=escapeSides(s,p).map(d=>({d,to:chamberNeighbor(board,p.pos,d)}));
  choices.sort((a,b)=>Number((p.explored?.[p.level]??[]).includes(b.to))-Number((p.explored?.[p.level]??[]).includes(a.to))||a.to-b.to);
  if(choices.length){const {to,d}=choices[0];connect(board,p.pos,to,d);changed=true;}
 }
 return changed;
}
// A directed route A -> B is eventually traversable by turning A, provided
// B has a road facing A. An occupied B may eventually be turned by its own
// occupant, never by a remote player. Preserve the entire reachable partition
// when a player leaves a hex; momentary misalignment during rotation is valid.
function flexibleHexes(s,level,departure=null){
 return new Set(s.players.filter(p=>p.level===level&&!p.jailTurns).map(p=>departure?.id===p.id?departure.to:p.pos));
}
function potentialReach(board,ids,flexible,reverse=false){
 const allowed=new Set(ids),seen=new Set(ids.slice(0,1));
 for(const a of seen)for(const d of DIRECTIONS){const b=edge(a,d);if(!allowed.has(b))continue;
  const source=reverse?b:a,target=reverse?a:b,back=reverse?d.bit:d.back;
  if(board[source].mask&&(flexible.has(target)||(rotateMask(board[target].mask,board[target].rotation)&back)))seen.add(b);
 }
 return seen;
}
export function eventualRoutesConnected(s,level,departure=null){
 const board=s.boards[level],flex=flexibleHexes(s,level,departure);
 return partitions(s,level).every(ids=>potentialReach(board,ids,flex).size===ids.length&&potentialReach(board,ids,flex,true).size===ids.length);
}
// Restore just the cut edges in a previously damaged board, with the same
// deterministic partition boundaries as map generation. No rotations, player
// progress, inventory, credentials or locks are changed by this repair.
export function repairUnreachableRoutes(s){
 if(!s.freeRotation)return false;let changed=false;
 for(const [level,board] of s.boards.entries()){
  const flex=flexibleHexes(s,level);
  for(const ids of partitions(s,level))for(const reverse of [false,true]){
   const allowed=new Set(ids);let seen=potentialReach(board,ids,flex,reverse);
   while(seen.size<ids.length){const choices=[];
    for(const a of seen)for(const d of DIRECTIONS){const b=edge(a,d);if(!allowed.has(b)||seen.has(b))continue;
     const missing=Number(!(rotateMask(board[a].mask,board[a].rotation)&d.bit))+Number(!(rotateMask(board[b].mask,board[b].rotation)&d.back));
     choices.push({a,b,d,missing});
    }
    choices.sort((a,b)=>a.missing-b.missing||a.a-b.a||a.b-b.b);const next=choices[0];if(!next)break;
    connect(board,next.a,next.b,next.d);changed=true;seen=potentialReach(board,ids,flex,reverse);
   }
  }
 }
 return changed;
}
// A clockwise turn may open shortcuts, but may not strand the party by
// severing the last connected route. The tutorial's first turn is separate.
export function rotationKeepsRoutes(s,level,pos,steps=1){
 // Classic boards allow trail changes. Guided campaigns protect the last route.
 // New campaigns permit occupied clockwise turns even when routes temporarily disconnect.
 if(s.freeRotation)return !rotationStrandsPlayer(s,level,pos,steps);
 if(!s.occupiedRotation||!s.opening)return true;
 // Tutorial alignment is governed by canRotateOpeningHub, not the wilds connectivity gate.
 if(level===FOREST_LEVEL&&s.opening.rotatingHub&&pos===s.opening.merchant)return true;
 const tile=s.boards[level][pos],previous=tile.rotation;
 tile.rotation=(previous+steps)%TURN;
 try{return occupiedRoutesConnected(s,level);}
 finally{tile.rotation=previous;}
}
