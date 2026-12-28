import {FOREST_LEVEL,FOREST_START,dryWildsConnected} from './forest.js';
import {DIRECTIONS,edge} from './public/hex.js';
export const SIGILS=['Sun','Leaf','Moon'];
export const speciesSigil=species=>({imp:'Sun',gnome:'Leaf',fairy:'Moon'})[species];
export const validSigil=s=>SIGILS.includes(s);
export function installSigilVault(s){
 const f=s.forest,board=s.boards[FOREST_LEVEL],reserved=new Set([FOREST_START,f.queen,f.gate,...f.trials.map(t=>t.pos),...f.riverRoute,...s.monsters.filter(m=>m.level===FOREST_LEVEL).map(m=>m.pos),...s.merchants.filter(m=>m.level===FOREST_LEVEL).map(m=>m.pos)]);
 // Every mandatory hex must still be geometrically reachable without the optional vault.
 function connected(skip){const seen=new Set([FOREST_START]),q=[FOREST_START];for(const at of q)for(const d of DIRECTIONS){const to=edge(at,d);if(to!==null&&to!==skip&&!seen.has(to)&&!board[to].void){seen.add(to);q.push(to);}}return board.every(t=>t.id===skip||t.void||seen.has(t.id));}
 const candidates=board.filter(t=>!reserved.has(t.id)&&!t.void&&!t.openingZone&&t.id!==s.opening?.wilds&&t.terrain!=='river'&&connected(t.id)&&dryWildsConnected(s,board.filter(x=>x.terrain==='river').map(x=>x.id),t.id)).sort((a,b)=>DIRECTIONS.filter(d=>a.mask&d.bit).length-DIRECTIONS.filter(d=>b.mask&d.bit).length||a.id-b.id);
 if(!candidates.length)return;
 const t=candidates[0],symbol=SIGILS[(s.seed>>>0)%SIGILS.length];t.sigilSeal={symbol,open:false};
 t.stash.push({kind:'turn-token'},{kind:'gem'},{kind:'gem'},{kind:'flask',contents:'healing-potion'},{kind:'mushroom',contents:'revival'});
 f.sigilVault={pos:t.id,symbol};
}
export const lockedSigil=(s,level,pos)=>level===FOREST_LEVEL&&s.boards[level]?.[pos]?.sigilSeal&&!s.boards[level][pos].sigilSeal.open;
export function publicSigilGate(s,p,neighbors){if(p.level!==FOREST_LEVEL)return null;const v=s.forest?.sigilVault;if(!v||!DIRECTIONS.some(d=>edge(p.pos,d)===v.pos))return null;
 const seal=s.boards[p.level][v.pos].sigilSeal;return {pos:v.pos,symbol:v.symbol,open:seal.open,aligned:neighbors(s,p.level,p.pos).includes(v.pos),hasToken:(p.sigils||[]).includes(v.symbol)};}
