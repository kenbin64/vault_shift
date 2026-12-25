// A recorded deed is the result of a verified game action, not a roll or a claim from a client.
// One deed can earn one reward. Each creature considers it only once, based on its own values.
const profiles={
 fairy:{kindness:1,bravery:.8,clever:.5,goodie:.85,trick:.3},
 gnome:{kindness:.65,bravery:.55,clever:1,goodie:.8,trick:.55},
 imp:{kindness:.35,bravery:.65,clever:.8,goodie:.75,trick:1}
};
export const isMagical=n=>!!n&&!n.miniBoss&&n.type!=='boss'&&Object.hasOwn(profiles,n.species);
export function recordDeed(p,kind,reference){
 const key=kind+':'+reference;
 const deeds=p.deeds??=[];
 if(deeds.some(d=>d.key===key))return false;
 deeds.push({key,kind,level:p.level,claimed:false});return true;
}
export function eligibleDeeds(p,n){
 if(!isMagical(n))return [];
 const considered=n.consideredDeeds?.[p.id]??[];
 return (p.deeds??[]).filter(d=>!d.claimed&&!considered.includes(d.key)&&
   (d.kind!=='goodie'||d.key.startsWith('goodie:'+n.id+':')));
}
export function considerDeed(p,n,trust){
 const values=profiles[n.species];
 const candidates=eligibleDeeds(p,n).map(deed=>{
  const trait=deed.kind==='trick'?n.mischief:deed.kind==='clever'?n.intelligence:deed.kind==='bravery'?n.courage:n.social;
  return {deed,score:(values[deed.kind]??0)*.55+(trait??.5)*.25+trust*.025};
 }).sort((a,b)=>b.score-a.score||a.deed.key.localeCompare(b.deed.key));
 const best=candidates[0];if(!best)return null;
 const threshold=.52+(n.aggression??.5)*.14;
 return {...best,accepted:best.score>=threshold&&trust>=3};
}
export function markConsidered(p,n,deed,accepted){
 const considered=(n.consideredDeeds??={})[p.id]??=[];
 considered.push(deed.key);if(accepted)deed.claimed=true;
}
// Goodies are tangible and species-specific. Refusals never remove them from inventory.
export function goodieKind(n,item){
 if(!item||!isMagical(n))return false;
 if(item.kind==='flask')return n.species==='fairy'&&item.known===true&&item.contents==='water';
 if(item.kind==='mushroom')return item.known===true&&item.contents!=='poison';
 if(item.kind==='spell'||item.kind==='gem'||item.kind==='sigil')return true;
 return item.kind==='food'&&(n.species==='imp'||n.species==='gnome');
}
export function acceptsGoodie(n,trust){
 return trust>=3&&(.55*(n.social??.5)+.04*trust)>=.35+.2*(n.aggression??.5);
}
