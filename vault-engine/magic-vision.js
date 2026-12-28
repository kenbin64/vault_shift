import {DIRECTIONS,chamberNeighbor} from './public/hex.js';
export const SCRY_COST=3,MANA_CRYSTAL_RESTORE=8;
export function restoreMana(n,amount){if(!Number.isFinite(n.maxMana)||n.maxMana<=0)return 0;const old=Number.isFinite(n.mana)?n.mana:0;n.mana=Math.min(n.maxMana,Math.max(0,old)+Math.max(0,amount));return n.mana-old;}
export function adjacentRooms(board,pos){return [...new Set(DIRECTIONS.map(d=>chamberNeighbor(board,pos,d)).filter(to=>Number.isInteger(to)&&to!==pos&&!board[to]?.void))];}
export function scryActions(s,p){
 const to=adjacentRooms(s.boards[p.level],p.pos),out=[];
 for(const id of to){if(p.maxMana>0&&p.mana>=SCRY_COST)out.push({kind:'scry-mana',to:id});if(p.scryRelics>0)out.push({kind:'scry-relic',to:id});}
 return out;
}
export function makeGlimpse(s,p,to,hasDanger){
 if(!adjacentRooms(s.boards[p.level],p.pos).includes(to))throw Error('Only the next adjacent chamber can be glimpsed.');
 const tile=s.boards[p.level][to],features=[];
 if(hasDanger(s,p,to))features.push('Danger');
 if(tile.food||tile.flask||tile.stash?.some(i=>['food','flask','mushroom'].includes(i.kind)))features.push('Provisions');
 if(tile.gold||tile.bags?.length||tile.stash?.some(i=>['relic','gem','weapon','armor','spell','mana-crystal','scry-relic'].includes(i.kind))||tile.weapon||tile.armor||tile.spell)features.push('Treasure or equipment');
 if(tile.prisoner)features.push('A captive');
 if(tile.waterFeature)features.push('Water');
 if(tile.grandChamber||tile.runeGate||tile.sigilSeal)features.push('An unusual chamber');
 return {level:p.level,from:p.pos,to,features:features.length?features:['No obvious contents']};
}
export function visibleGlimpse(p){const g=p.magicGlimpse;return g&&g.level===p.level&&g.from===p.pos?{to:g.to,features:[...g.features]}:null;}
export function ankhWarnings(s,p,hasDanger){return p.ankh&&(p.level<3||p.level===6)?adjacentRooms(s.boards[p.level],p.pos).filter(to=>hasDanger(s,p,to)).map(to=>({to,warning:true})):[];}
function hash(seed,key){let n=seed>>>0;for(const c of key)n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;return n;}
/** Actual finite loot. Entrance stashes are known upon arrival; no hidden regeneration or respawn. */
export function installMagicLoot(s,forestLevel,entry){
 const casters=Math.max(1,s.players.filter(p=>p.maxMana>0).length);
 for(const [level,board] of s.boards.entries()){
  const start=level===forestLevel?s.players[0].spawn:entry;
  const tile=board[start];if(tile&&!tile.void){for(let i=0;i<3*casters;i++)tile.stash.push({kind:'mana-crystal',groundStash:true});if(level%2===0)tile.stash.push({kind:'scry-relic'});}
  const safe=board.filter(t=>!t.void&&!t.openingZone&&t.id!==start&&!t.grandChamber&&!t.runeGate&&!t.gauntletTrial&&!t.maskSeller&&!t.prisoner&&!t.trap&&!s.monsters.some(n=>n.level===level&&n.pos===t.id));
  const ordered=safe.sort((a,b)=>hash(s.seed,level+':'+a.id)-hash(s.seed,level+':'+b.id));
  for(const t of ordered.slice(0,Math.min(3,ordered.length)))t.stash.push({kind:'mana-crystal'});
  if(ordered[3])ordered[3].stash.push({kind:'scry-relic'});
 }
}
