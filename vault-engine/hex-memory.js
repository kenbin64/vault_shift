import {mosaicCoordinates} from './hex-mosaic.js';
// The server owns the hidden layout. Each reveal spends one authoritative turn.
// The previous failed pair stays visible until the next reveal; the next click flips
// that pair down before revealing its own card, so no extra action is consumed.
function rngFor(seed){let n=(seed^0x1ac81d07)>>>0;return max=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return Math.floor(n/4294967296*max);};}
export function createMemory(seed,location={level:3,pos:7},radius=2){if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Seed must be a uint32.');const rng=rngFor(seed),coords=mosaicCoordinates(radius).filter(t=>t.q!==0||t.r!==0),pairs=coords.length/2,deck=Array.from({length:coords.length},(_,i)=>1+Math.floor(i/2));for(let n=deck.length-1;n>0;n--){const i=rng(n+1);[deck[n],deck[i]]=[deck[i],deck[n]];}
 return {id:'memory',kind:'memory',title:'Hexes of Memory',level:location.level,pos:location.pos,radius,pairs,tiles:coords.map((t,id)=>({id,q:t.q,r:t.r,symbol:deck[id]})),matched:[],revealed:[],solved:false,claimed:false,reward:{kind:'relic',qty:4}};
}
export function memoryChoices(q){if(!q||q.solved||q.claimed)return [];return q.tiles.filter(t=>!q.matched.includes(t.id)&&!(q.revealed.length===1&&q.revealed[0]===t.id)).map(t=>({kind:'side-memory-reveal',to:t.id}));}
export function applyMemory(q,action){if(!action||Object.hasOwn(action,'give')||!memoryChoices(q).some(a=>a.kind===action.kind&&a.to===action.to))throw Error('Invalid memory reveal.');if(q.revealed.length===2)q.revealed=[];q.revealed.push(action.to);
 if(q.revealed.length===2){const [a,b]=q.revealed;if(q.tiles[a].symbol===q.tiles[b].symbol){q.matched.push(a,b);q.revealed=[];}}
 q.solved=q.matched.length===q.tiles.length;return q.solved;
}
export function publicMemory(q,canClaim){const visible=new Set([...q.matched,...q.revealed]);return {id:q.id,kind:q.kind,title:q.title,radius:q.radius,solved:q.solved,claimed:q.claimed,canClaim:!!canClaim,progress:{matched:q.matched.length/2,total:q.pairs},stage:q.revealed.length===2?'mismatch':q.revealed.length===1?'first':'ready',tiles:q.tiles.map(t=>({id:t.id,q:t.q,r:t.r,matched:q.matched.includes(t.id),...(visible.has(t.id)?{symbol:t.symbol}:{})})),...(q.solved?{reward:{...q.reward}}:{})};}