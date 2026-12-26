// A tile is a point at the board level; its six edge motifs form its lower dimension.
// No stored solution or target orientation: derive solved from neighbor edge relationships.
export const MOSAIC_DIRECTIONS=Object.freeze([[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]].map(Object.freeze));
const modulo=(x,n)=>((x%n)+n)%n;
const key=(q,r)=>`${q},${r}`;
function randomFor(seed){let n=(seed^0x8b82f11b)>>>0;return max=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return Math.floor(n/4294967296*max);};}
function shuffle(items,rng){const list=items.slice();for(let i=list.length-1;i>0;i--){const j=rng(i+1);[list[i],list[j]]=[list[j],list[i]];}return list;}
export function mosaicCoordinates(radius=2){if(!Number.isInteger(radius)||radius<1||radius>3)throw Error('Mosaic radius must be 1 to 3.');const tiles=[];for(let r=-radius;r<=radius;r++)for(let q=Math.max(-radius,-radius-r);q<=Math.min(radius,radius-r);q++)tiles.push({id:tiles.length,q,r});return tiles;}
function neighbors(tiles){const byPoint=new Map(tiles.map((t,i)=>[key(t.q,t.r),i]));return tiles.map(t=>MOSAIC_DIRECTIONS.map(([dq,dr])=>byPoint.get(key(t.q+dq,t.r+dr))??-1));}
export function mosaicEdges(tile){return Array.from({length:6},(_,d)=>tile.fragment[modulo(d-tile.turns,6)]);}
export function mosaicStatus(q){const ns=neighbors(q.tiles),edges=q.tiles.map(mosaicEdges);let matched=0,total=0;for(let a=0;a<ns.length;a++)for(let d=0;d<6;d++){const b=ns[a][d];if(b===-1){total++;matched+=Number(edges[a][d]===0);}else if(b>a){total++;matched+=Number(edges[a][d]===edges[b][(d+3)%6]);}}return {matched,total,solved:matched===total};}
export function createMosaic(seed,location={level:3,pos:6},radius=2){
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Seed must be a uint32.');
 const rng=randomFor(seed),tiles=mosaicCoordinates(radius).map(t=>({...t,fragment:Array(6).fill(0),turns:0})),ns=neighbors(tiles),links=[];
 for(let a=0;a<ns.length;a++)for(let d=0;d<6;d++)if(ns[a][d]>a)links.push({a,b:ns[a][d],d});
 // Start with a randomly generated connected pattern; add loops and branching motifs.
 const parents=tiles.map(t=>t.id),find=x=>{while(parents[x]!==x){parents[x]=parents[parents[x]];x=parents[x];}return x;};
 const wire=({a,b,d})=>{const motif=1+rng(4);tiles[a].fragment[d]=motif;tiles[b].fragment[(d+3)%6]=motif;};
 for(const l of shuffle(links,rng)){const a=find(l.a),b=find(l.b);if(a!==b){parents[b]=a;wire(l);}else if(rng(100)<44)wire(l);}
 const puzzle={id:'mosaic',kind:'mosaic',title:'The Hex Mosaic',level:location.level,pos:location.pos,radius,tiles,solved:false,claimed:false,reward:{kind:'relic',qty:5}};
 // Scramble the physical fragments before exposing them. The original alignment is discarded.
 for(const t of tiles){const offset=1+rng(5);t.fragment=Array.from({length:6},(_,d)=>t.fragment[modulo(d-offset,6)]);}
 if(mosaicStatus(puzzle).solved){const t=tiles.find(x=>new Set(x.fragment).size>1);t.fragment=t.fragment.slice(-1).concat(t.fragment.slice(0,-1));}
 if(mosaicStatus(puzzle).solved)throw Error('Mosaic scramble failed.');return puzzle;
}
export function mosaicChoices(q){return q&&!q.solved&&!q.claimed?q.tiles.map((_,to)=>({kind:'side-mosaic-turn',to})):[];}
export function applyMosaic(q,action){if(!action||!mosaicChoices(q).some(a=>a.kind===action.kind&&a.to===action.to)||Object.hasOwn(action,'give'))throw Error('Invalid mosaic move.');const tile=q.tiles[action.to];tile.turns=(tile.turns+1)%6;q.solved=mosaicStatus(q).solved;return q.solved;}
export function publicMosaic(q,canClaim){const s=mosaicStatus(q);return {id:q.id,kind:q.kind,title:q.title,radius:q.radius,solved:q.solved,claimed:q.claimed,canClaim:!!canClaim,progress:{matched:s.matched,total:s.total},tiles:q.tiles.map(t=>({id:t.id,q:t.q,r:t.r,edges:mosaicEdges(t)})),...(q.solved?{reward:{...q.reward}}:{})};}