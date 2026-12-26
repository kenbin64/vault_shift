/** Three independent columns with engraved four-sided rings. A public tablet is the design, not an answer to hidden rotations. */
export const TOTEM_SIGILS=['Sun','Moon','Tree','Wave','Star','Flame','Eye','Leaf','Crown','Ankh','Spiral','Diamond','Mountain','Rain','Bird','Key'];
const mod=n=>(n+4)%4;
function rng(seed){let n=(seed^0xf2ab9231)>>>0;return max=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return Math.floor(n/4294967296*max);};}
function shuffle(items,next){const a=items.slice();for(let i=a.length-1;i;i--){const j=next(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
export function front(ring){return ring.faces[ring.turn];}
export function totemSolved(t){return t.rings.every((r,i)=>front(r)===t.design[i]);}
export function createTotem(seed,{level,pos},height=4){
 if(!Number.isInteger(height)||height<3||height>4)throw Error('Totem height must be 3 or 4.');
 const next=rng(seed),totems=[];
 for(let n=0;n<3;n++){
  const design=shuffle(TOTEM_SIGILS,next).slice(0,height),decoys=shuffle(TOTEM_SIGILS.filter(x=>!design.includes(x)),next);
  // Each desired glyph occurs on precisely one segment. Randomize engraved orientation and ring order independently.
  const rings=design.map((glyph,i)=>({id:i,faces:shuffle([glyph,...decoys.slice(i*3,i*3+3)],next),turn:next(4)}));
  const t={id:n,design,rings:shuffle(rings,next)};
  if(totemSolved(t))t.rings[0].turn=mod(t.rings[0].turn+1);
  totems.push(t);
 }
 return {id:'totem',kind:'totem',title:'Three Totems of the Ancients',level,pos,totems,solved:false,claimed:false,reward:{kind:'relic',qty:6}};
}
export function totemChoices(q){
 if(!q||q.solved)return [];
 return q.totems.flatMap((t,n)=>t.rings.flatMap((_,i)=>[{kind:'side-totem-turn',to:n,give:i},...(i<t.rings.length-1?[{kind:'side-totem-swap',to:n,give:i}]:[])]));
}
export function applyTotem(q,action){
 if(!totemChoices(q).some(a=>a.kind===action?.kind&&a.to===action.to&&a.give===action.give))throw Error('Invalid totem action.');
 const t=q.totems[action.to],i=action.give;
 if(action.kind==='side-totem-turn')t.rings[i].turn=mod(t.rings[i].turn+1);
 else [t.rings[i],t.rings[i+1]]=[t.rings[i+1],t.rings[i]];
 q.solved=q.totems.every(totemSolved);return q.solved;
}
export function publicTotem(q,canClaim){
 return {id:q.id,kind:q.kind,title:q.title,solved:q.solved,claimed:q.claimed,canClaim,totems:q.totems.map(t=>({id:t.id,design:t.design.slice(),rings:t.rings.map(r=>({id:r.id,faces:Array.from({length:4},(_,i)=>r.faces[mod(r.turn+i)])}))})),...(q.solved?{reward:{...q.reward}}:{})};
}
