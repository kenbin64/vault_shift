import {createTotem,totemChoices,applyTotem,publicTotem} from './totem-puzzle.js';
import {questAnchor} from './quest-parties.js';
import {createMosaic,mosaicChoices,applyMosaic,publicMosaic} from './hex-mosaic.js';
import {createMemory,memoryChoices,applyMemory,publicMemory} from './hex-memory.js';
// Optional chamber puzzles. Store inputs and derive solved conditions; never store a second answer.
function randomFor(seed,salt){
 let n=(seed^salt)>>>0;
 return max=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return Math.floor(n/4294967296*max);};
}
function shuffled(list,random){
 const a=list.slice();for(let i=a.length-1;i>0;i--){const j=random(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;
}
// A pyramid is a composition of adjacent sums. Its upper stones are derived from the base.
export function pyramidFromBase(base){
 const a=base[0]+base[1],b=base[1]+base[2],c=base[2]+base[3];
 return [a+2*b+c,a+b,b+c,a,b,c,...base];
}
export function pyramidSolved(c){
 return c.length===10&&c.every(Number.isInteger)&&[0,1,2,3,4,5].every((i)=>c[i]===c[[1,3,4,6,7,8][i]]+c[[2,4,5,7,8,9][i]]);
}
export function installSideChallenges(s){
 const random=randomFor(s.seed,0xbe48da19);
 const choose=(level)=>{
  const options=s.boards[level].filter(t=>!t.void&&![0,12,24].includes(t.id)&&!t.sideChallenge&&!t.grandChamber&&!t.runeGate&&!t.gauntletTrial&&!t.sealWarden&&!t.fireMail&&!t.maskSeller&&!t.trap&&!t.prisoner&&!s.monsters.some(n=>n.level===level&&n.pos===t.id)&&!s.merchants.some(n=>n.level===level&&n.pos===t.id));
  const quiet=options.filter(t=>!s.guards.some(g=>g.level===level&&(g.a===t.id||g.b===t.id)));
  const picks=quiet.length?quiet:options;if(!picks.length)throw Error('No optional puzzle chamber available.');
  return picks[random(picks.length)];
 };
 const eyeRoom=choose(1),pyramidRoom=choose(2);
 const angles=Array.from({length:6},()=>random(4));if(angles.filter(Boolean).length<2){angles[0]=1;angles[3]=2;}
 const base=Array.from({length:4},()=>1+random(7));if(new Set(base).size===1)base[3]=base[3]%7+1;
 const full=pyramidFromBase(base),blanks=[0,...shuffled([1,2,3,4,5],random).slice(0,3)].sort((a,b)=>a-b);
 const cells=full.map((v,i)=>blanks.includes(i)?null:v);
 const missing=blanks.map(i=>full[i]);let decoy=1+random(20);while(missing.includes(decoy))decoy=decoy%24+1;
 const bank=shuffled([...missing,decoy],random);
 const eye={id:'eye',kind:'eye',title:'Eye of Horus',level:1,pos:eyeRoom.id,angles,solved:false,claimed:false,reward:{kind:'relic',qty:2}};
 const pyramid={id:'pyramid',kind:'pyramid',title:'Pyramid of Sums',level:2,pos:pyramidRoom.id,cells,blanks,bank,solved:false,claimed:false,reward:{kind:'armor',rank:2}};
 s.sideChallenges=[eye,pyramid];eyeRoom.sideChallenge=eye.kind;pyramidRoom.sideChallenge=pyramid.kind;
 // Optional chambers remain outside the mandatory path; choose a safe unused hex.
 const extra=(order,make,kind,reward)=>{for(const level of order){let room;try{room=choose(level);}catch{continue;}if(room){const q=make(s.seed,{level,pos:room.id});q.reward=reward;room.sideChallenge=kind;s.sideChallenges.push(q);return;}}throw Error('No valid room for '+kind);};
 extra([3,1,2,4],createMosaic,'mosaic',{kind:'armor',rank:3});
 extra([1,3,2,4],createMemory,'memory',{kind:'shield',rank:2});
 extra([4,2,3,1],createTotem,'totem',{kind:'relic',qty:6});
}
export function currentSide(s,p){const a=questAnchor(s,p,'puzzle');return a?s.sideChallenges?.find(q=>q.level===a.level&&q.pos===a.pos)??null:null;}
export function remainingBank(q){
 const bank=q.bank.slice();for(const i of q.blanks){if(q.cells[i]==null)continue;const at=bank.indexOf(q.cells[i]);if(at>=0)bank.splice(at,1);}
 return bank;
}
export function sideChoices(q){
 if(!q||q.solved)return [];
 if(q.kind==='totem')return totemChoices(q);
 if(q.kind==='mosaic')return mosaicChoices(q);if(q.kind==='memory')return memoryChoices(q);
 if(q.kind==='eye')return q.angles.map((_,to)=>({kind:'side-eye-turn',to}));
 const bank=remainingBank(q),options=[];
 for(const to of q.blanks){
  const choices=new Set(bank);
  for(const give of choices)options.push({kind:'side-pyramid-place',to,give});
  if(q.cells[to]!=null)options.push({kind:'side-pyramid-clear',to});
 }
 return options;
}
export function applySide(q,action){
 if(q?.kind==='totem')return applyTotem(q,action);
 if(q?.kind==='mosaic')return applyMosaic(q,action);if(q?.kind==='memory')return applyMemory(q,action);
 if(!sideChoices(q).some(a=>a.kind===action.kind&&a.to===action.to&&a.give===action.give))throw Error('Invalid challenge move.');
 if(q.kind==='eye')q.angles[action.to]=(q.angles[action.to]+1)%4;
 else if(action.kind==='side-pyramid-clear')q.cells[action.to]=null;
 else q.cells[action.to]=action.give;
 q.solved=q.kind==='eye'?q.angles.every(x=>x===0):pyramidSolved(q.cells);
 return q.solved;
}
export function publicSide(q,canClaim){
 if(q?.kind==='totem')return publicTotem(q,canClaim);
 if(!q)return null;
 if(q.kind==='mosaic')return publicMosaic(q,canClaim);if(q.kind==='memory')return publicMemory(q,canClaim);
 return {id:q.id,title:q.title,kind:q.kind,solved:q.solved,claimed:q.claimed,canClaim,
  ...(q.kind==='eye'?{angles:q.angles.slice()}:{cells:q.cells.slice(),blanks:q.blanks.slice(),bank:remainingBank(q)}),
  ...(q.solved?{reward:{...q.reward}}:{})};
}
