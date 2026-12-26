/** Species tendencies, not scripts: personal traits, trust and verified deeds determine each decision. */
const profiles={
 fairy:{kindness:1,bravery:.75,clever:.74,goodie:.85,trick:.3,wisdom:1,strength:.3},
 gnome:{kindness:.65,bravery:.75,clever:1,goodie:.8,trick:.55,wisdom:.55,strength:1},
 imp:{kindness:.35,bravery:.65,clever:.86,goodie:.75,trick:1,wisdom:.45,strength:.45}
};
export const isMagical=n=>!!n&&!n.miniBoss&&n.type!=='boss'&&Object.hasOwn(profiles,n.species);
export function recordDeed(p,kind,reference){
 const key=kind+':'+reference,deeds=p.deeds??=[];
 if(deeds.some(d=>d.key===key))return false;
 deeds.push({key,kind,level:p.level,claimed:false});return true;
}
export function eligibleDeeds(p,n){
 if(!isMagical(n))return [];
 const considered=n.consideredDeeds?.[p.id]??[];
 return (p.deeds??[]).filter(d=>!d.claimed&&!considered.includes(d.key)&&(d.kind!=='goodie'||d.key.startsWith('goodie:'+n.id+':')));
}
export function considerDeed(p,n,trust){
 if(!isMagical(n))return null;
 const values=profiles[n.species];
 const candidates=eligibleDeeds(p,n).map(deed=>{
  const trait=deed.kind==='trick'?n.mischief:deed.kind==='clever'||deed.kind==='wisdom'?n.intelligence:deed.kind==='bravery'||deed.kind==='strength'?n.courage:n.social;
  return {deed,score:(values[deed.kind]??0)*.55+(trait??.5)*.25+trust*.025};
 }).sort((a,b)=>b.score-a.score||a.deed.key.localeCompare(b.deed.key));
 const best=candidates[0];if(!best)return null;
 return {...best,accepted:best.score>=.52+(n.aggression??.5)*.14&&trust>=3};
}
export function markConsidered(p,n,deed,accepted){
 const considered=(n.consideredDeeds??={})[p.id]??=[];
 if(!considered.includes(deed.key))considered.push(deed.key);if(accepted)deed.claimed=true;
}
/** Only identified safe consumables count. A gold relic is a collectible for gnomes, not forest currency. */
const likes={
 imp:{mushroom:1,spell:.95,'mana-crystal':.96,'scry-relic':.9,sigil:.72,gem:.52,food:.6},
 gnome:{relic:1,gem:.95,'mana-crystal':.65,'scry-relic':.62,mushroom:.92,sigil:.66,food:.68,spell:.55},
 fairy:{flask:1,spell:.95,'mana-crystal':.98,'scry-relic':.9,gem:.94,sigil:1,mushroom:.64}
};
export function magicalValue(n,item){
 if(!item||!isMagical(n))return 0;
 if(item.kind==='flask'&&(item.known!==true||!['water','healing-potion'].includes(item.contents)))return 0;
 if(item.kind==='mushroom'&&(item.known!==true||item.contents==='poison'))return 0;
 return likes[n.species][item.kind]??0;
}
export const goodieKind=(n,item)=>magicalValue(n,item)>0;
export function acceptsGoodie(n,trust,item){
 if(!isMagical(n)||trust<3)return false;
 const affinity=magicalValue(n,item);
 return affinity>0&&(.55*(n.social??.5)+.04*trust+.28*affinity)>=.48+.34*(n.aggression??.5);
}
export function magicalOfferKinds(p){
 return ['food','flask','mushroom','spell','gem','relic','mana-crystal','scry-relic',...(p.sigils||[]).map(symbol=>'sigil:'+symbol)].filter((v,i,a)=>a.indexOf(v)===i);
}
function seedRoll(seed,id){let x=seed>>>0;for(const c of id)x=Math.imul(x^c.charCodeAt(0),16777619)>>>0;return x;}
/** Finite, independently owned stock initialized once, after the forest population is finalized. */
export function magicalInventory(seed,n){
 const stock={
 imp:[{kind:'mushroom',contents:'common',known:true},{kind:'mushroom',contents:'power',known:true},{kind:'spell',rank:1},{kind:'mana-crystal'},{kind:'scry-relic'},{kind:'sigil',symbol:'Sun'}],
 gnome:[{kind:'relic',qty:1},{kind:'gem'},{kind:'mushroom',contents:'common',known:true},{kind:'mushroom',contents:'ward',known:true},{kind:'mana-crystal'},{kind:'sigil',symbol:'Leaf'}],
 fairy:[{kind:'flask',contents:'water',known:true},{kind:'flask',contents:'healing-potion',known:true},{kind:'gem'},{kind:'spell',rank:1},{kind:'mana-crystal'},{kind:'scry-relic'},{kind:'sigil',symbol:'Moon'}]
 }[n.species];
 if(!stock)return null;
 const roll=seedRoll(seed,n.id),items=stock.filter((_,i)=>i!==roll%stock.length).map(x=>({...x}));
 const wallet=items.filter(x=>x.kind==='relic').reduce((sum,x)=>sum+x.qty,0)+(n.species!=='gnome'?1+roll%2:0);
 return {wallet,bags:[{capacity:8,contents:items.filter(x=>x.kind!=='relic')}]};
}
export function magicalRewardGoods(n,goods){
 return goods.filter(x=>x.kind!=='sigil'&&(x.kind==='relic'||goodieKind(n,x))).sort((a,b)=>magicalValue(n,a)-magicalValue(n,b)||a.kind.localeCompare(b.kind));
}
