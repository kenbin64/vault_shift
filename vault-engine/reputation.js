// Renown is public evidence of victories. Species standing is separate from personal trust.
const cap=(v,min,max)=>Math.min(max,Math.max(min,v));
export const faction=n=>n.id?.startsWith('guard-')||n.type==='sentinel'?'guard':n.status==='free'||n.status==='captive'?'prisoner':n.id?.includes('merchant')?'merchant':n.species||n.type||'human';
export const standing=(p,n)=>p.reputation?.standings?.[faction(n)]??0;
function state(p){return p.reputation??={renown:0,standings:{},victories:[]};}
export function reputationAggression(p,n,delta){const r=state(p),key=faction(n);r.standings[key]=cap((r.standings[key]??0)+delta,-10,10);return r.standings[key];}
export function reputationVictory(p,n){const r=state(p);if(r.victories.includes(n.id))return 0;r.victories.push(n.id);const gain=n.type==='boss'?3:['snake','crocodile'].includes(n.species)?2:1;r.renown+=gain;return gain;}
export function reputationRecruitment(p,n){return cap((p.reputation?.renown??0)*1.5,0,12)+standing(p,n)*2;}
export function reputationTrust(p,n,personal){return cap(personal+standing(p,n)/2,0,10);}
