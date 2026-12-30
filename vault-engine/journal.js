// Information is saved separately from inventory. Fulfillment data is server-private.
export function saveNote(p,source,text,fulfill=null){
 if(!text)return;
 (p.hints??=[]).push({source,text,...(fulfill?{fulfill}:{})});
}
export function visibleNotes(p){return (p.hints??[]).map(({source,text})=>({source,text}));}
export function pruneNotes(s,p,action){
 if(!p.hints?.length)return;
 p.hints=p.hints.filter(note=>{
  const f=note.fulfill;
  // Old saves have no verifiable completion metadata; preserve their notes.
  if(!f)return true;
  switch(f.kind){
   case 'visit':return p.level!==f.level||p.pos!==f.pos||!!p.jailTurns;
   case 'meet':return !s.players.some(q=>q.id===f.player&&q.level===p.level&&q.pos===p.pos&&!q.jailTurns&&!p.jailTurns);
   case 'blade-door':return !p.hex?.opened?.includes(f.door)&&!p.blade;
   case 'scry':return action?.kind!=='scry'||action.actor!==p.id;
   case 'court-jewel':return !p.courtTokenClaimed&&!p.jewel;
   case 'gears':return !s.gearsStopped;
   default:return true;
  }
 });
}
export const visitNote=goal=>({kind:'visit',level:goal.level,pos:goal.pos});
