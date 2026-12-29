// Only the server-supplied legal list can furnish a follow-up battle control.
const attackKinds=new Set(['attack','attack-magic','cast-relic','subdue-enemy','guard-attack','guard-cast-relic','npc-fight','court-attack']);
const mercyKinds=new Set(['spare','spare-guard','finish','finish-guard','request-loyalty','request-guard-loyalty','submit-jail','court-spare','court-finish','court-surrender']);
const recoveryKinds=new Set(['eat','drink','eat-mushroom','drink-ale','combat-recover','use-mana-crystal','use-mana-crystal-here','eat-here','drink-here','eat-mushroom-here']);
// Only preview an attack from the server's legal list, using its visible actor rows. Ranged attacks may span hexes. No roll, damage, or turn result is generated.
export function battlePreview(game,viewer,action){
 if(!game||!attackKinds.has(action?.kind)||!action.target)return null;
 const source=game.players.find(p=>p.id===viewer);
 if(!source)return null;
 const groups=[['guard',game.guards],['prisoner',game.prisoners],['monster',game.monsters]];
 for(const [npcType,rows] of groups){
  const target=(rows||[]).find(r=>r.id===action.target&&!r.travelingCourier&&r.level===source.level);
  if(target)return {source:{...source,player:true},target:{...target,player:false,npcType,name:target.name||target.rankTitle||target.species||'Opponent'}};
 }
 return null;
}
export function battleChoices(legal,report,viewer){
 if(!report?.strikes?.some(e=>e.source.id===viewer||e.target.id===viewer))return [];
 const opponents=new Set(report.strikes.flatMap(e=>e.source.id===viewer?[e.target.id]:e.target.id===viewer?[e.source.id]:[]));
 return (legal||[]).filter(a=>(attackKinds.has(a.kind)||mercyKinds.has(a.kind))?opponents.has(a.target):
   a.kind==='heal'?a.target===viewer:recoveryKinds.has(a.kind)&&(!a.target||opponents.has(a.target)));
}
export function battleOutcome(strike){const r=strike.roll;
 return !r.hit?'Miss':strike.applied===0?'Deflected':r.critical?'Critical hit':'Hit';
}
export function diceSummary(strike){const r=strike.roll;
 return 'd20 '+r.roll+(r.bonus>=0?' + ':' - ')+Math.abs(r.bonus)+' vs '+r.defense+
  (r.dice.length?' - '+r.dice.join(' + ')+' on d'+r.sides:'');
}
