import {COUNT,DIRECTIONS,edge} from './public/hex.js';
export const FOREST_LEVEL=6,FOREST_START=12;
export const forestLevel=level=>level===FOREST_LEVEL;
export function makeForest(seed){
 let state=(seed^0x48aa98b1)>>>0;
 const roll=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/2**32;};
 const tiles=Array.from({length:COUNT},(_,id)=>({id,mask:0,rotation:0,gold:0,flask:null,weapon:0,spell:0,armor:0,food:false,key:false,prisoner:null,bags:[],stash:[],trap:null,outdoors:true,illumination:.92,forestEdges:Array(6).fill('trees'),forest:true}));
 // A connected trail network, plus a few loops. River-crossing edges have physical bridges.
 const visited=new Set([FOREST_START]),stack=[FOREST_START];
 const connect=(a,d,b)=>{tiles[a].mask|=d.bit;tiles[b].mask|=d.back;};
 while(stack.length){const a=stack.at(-1),next=DIRECTIONS.map(d=>({d,b:edge(a,d)})).filter(({b})=>b!==null&&!visited.has(b));
  if(!next.length){stack.pop();continue;}const {d,b}=next[Math.floor(roll()*next.length)];connect(a,d,b);visited.add(b);stack.push(b);
 }
 for(const a of tiles)for(const d of DIRECTIONS){const b=edge(a.id,d);if(b!==null&&a.id<b&&roll()<.17)connect(a.id,d,b);}
 // Reproducible stream branches separate every clearing with either forest trunks or water.
 for(const a of tiles)for(const [i,d] of DIRECTIONS.entries()){
  const b=edge(a.id,d);if(b!==null&&a.id>b)continue;
  const wet=((a.id*13+(b??37)*7+(seed>>>0)%11)%5)<2;
  const type=(a.mask&d.bit)?(wet?'bridge':'trail'):(wet?'river':'trees');
  a.forestEdges[i]=type;if(b!==null)tiles[b].forestEdges[(i+3)%6]=type;
 }
 const far=[0,4,20,24],queen=far[Math.floor(roll()*far.length)],gate=far[(far.indexOf(queen)+2)%4];
 tiles[queen].queenFountain=true;tiles[queen].waterFeature='fountain';tiles[queen].habitatTheme='waterside';
 tiles[gate].forestGate=true;tiles[gate].habitatTheme='woodland';
 for(const t of tiles){if(t.id===queen||t.id===gate||t.id===FOREST_START)continue;
  t.habitatTheme=t.forestEdges.some(e=>e==='river'||e==='bridge')?'waterside':'woodland';
  if(t.forestEdges.includes('river'))t.waterFeature='pool';
  if(roll()<.40)t.food=true;if(roll()<.20)t.flask=roll()<.20?'poison':'water';
  t.stash.push({kind:'mushroom',contents:'common',known:true});
  if(roll()<.12)t.stash.push({kind:'gem'});
  if(roll()<.38)t.stash.push({kind:'mushroom',contents:['power','ward','revival','poison'][Math.floor(roll()*4)]});
 }
 // Shuffled orientations mean traversing without turning can hit dead ends.
 for(const t of tiles)if(t.id!==FOREST_START&&roll()<.58)t.rotation=1+Math.floor(roll()*5);
 // The forest encourages provision gathering without bypassing quest gear.
 tiles[FOREST_START].stash.push({kind:'mushroom',contents:'common',known:true},{kind:'mushroom',contents:'common',known:true});
 tiles[FOREST_START].food=true;tiles[FOREST_START].flask='water';tiles[FOREST_START].habitatTheme='woodland';
 return {tiles,queen,gate};
}
export const queenWords="Fairy Queen: Thou hast proven thy worth. Take this Ankh to open the dungeon. Defeat Red Fire Death and unlock the secret passage to the castle with the Ankh. Earn the King's respect, and the crown shall be thine. Go forth, brave traveler!";


export function dryWildsConnected(s,riverIds=[],skip=null){
 if(!s.opening)return true;
 const board=s.boards[FOREST_LEVEL],blocked=new Set([...s.opening.safe,...riverIds,...(skip==null?[]:[skip])]),start=s.opening.wilds;
 if(blocked.has(start))return false;
 const seen=new Set([start]);for(const at of seen)for(const d of DIRECTIONS){const to=edge(at,d);if(to!==null&&!blocked.has(to)&&!board[to].void)seen.add(to);}
 return board.every(t=>t.void||blocked.has(t.id)||seen.has(t.id));
}
export function installRiverRoute(s){
 const f=s.forest,board=s.boards[FOREST_LEVEL],reserved=new Set([FOREST_START,...(s.opening?[...s.opening.safe,s.opening.wilds]:[]),f.queen,f.gate,...f.trials.map(t=>t.pos),...s.monsters.filter(n=>n.level===FOREST_LEVEL).map(n=>n.pos),...s.merchants.filter(n=>n.level===FOREST_LEVEL).map(n=>n.pos)]);
 for(const t of board)t.terrain=t.id===FOREST_START||t.forestGate?'land':t.forestTrial==='gnome'?'garden':'forest';
 const candidates=s.opening?[]:DIRECTIONS.map(d=>({d,to:edge(FOREST_START,d)})).filter(({to})=>to!==null&&!reserved.has(to));
 // Find a two-water-cell voyage starting at a dry dock. This is a real board route.
 let route=null;
 for(const first of candidates){const next=DIRECTIONS.map(d=>({d,to:edge(first.to,d)})).find(({to})=>to!==null&&to!==FOREST_START&&!reserved.has(to));if(next){route=[FOREST_START,first.to,next.to];break;}}
 if(!route){
  for(const t of board){if(reserved.has(t.id))continue;const d=DIRECTIONS.find(d=>{const to=edge(t.id,d);return to!==null&&!reserved.has(to)&&dryWildsConnected(s,[to])});if(d){route=[t.id,edge(t.id,d)];break;}}
 }
 if(!route)throw Error('No river route');f.riverRoute=route.slice();
 for(const id of route.slice(1)){const t=board[id];t.terrain='river';t.rotation=0;t.stash=[];t.gold=0;t.food=false;t.flask=null;t.waterFeature=null;t.habitatTheme=null;t.outdoors=true;}
 const dock=board[route[0]];dock.terrain='land';dock.forestDock=true;dock.stash.push({kind:'mushroom',contents:'common',known:true});
 for(let i=1;i<route.length;i++){
  const a=board[route[i-1]],b=board[route[i]],j=DIRECTIONS.findIndex(d=>edge(a.id,d)===b.id),d=DIRECTIONS[j];a.rotation=0;b.rotation=0;
  a.mask|=d.bit;b.mask|=d.back;a.forestEdges[j]='bridge';b.forestEdges[(j+3)%6]='bridge';
 }
}

// Forest domains are contiguous, deterministic, and bounded. Terrain and quest
// layout remain untouched; only the habitat membership and visual theme change.
export function installForestDomains(s,neighbors){
 const residents=s.monsters.filter(n=>n.level===FOREST_LEVEL&&['gnome','imp','fairy'].includes(n.species));
 const board=s.boards[FOREST_LEVEL],claims=new Map(),frontier=[];
 const theme={gnome:'garden',imp:'woodland',fairy:'waterside'};
 for(const n of residents){n.habitat={level:FOREST_LEVEL,home:n.pos,hexes:[n.pos]};claims.set(n.pos,n.id);frontier.push({n,pos:n.pos,depth:0});}
 for(let i=0;i<frontier.length;i++){const {n,pos,depth}=frontier[i];
  if(depth>=2)continue;
  for(const to of DIRECTIONS.map(d=>edge(pos,d)).filter(id=>id!==null)){
   const tile=board[to];if(claims.has(to)||tile.void||tile.terrain==='river'||tile.openingZone||tile.forestGate||tile.forestDock||tile.queenFountain||to===FOREST_START)continue;
   claims.set(to,n.id);n.habitat.hexes.push(to);tile.habitatTheme=theme[n.species];frontier.push({n,pos:to,depth:depth+1});
  }
 }
}
