/** Match a selected, currently packed item only to server-supplied legal actions.
 * Aggregate consumption actions target the next actual item of that kind,
 * never a different known flask or a different ranked piece of equipment. */
export function itemKey(item){return JSON.stringify([item.kind,item.index??0,item.rank??null,item.symbol??null,item.contents??null,item.fuel??null,item.quality??null]);}
export function matchingBagActions(item,items,legal){
 if(!item)return [];
 const gear=['weapon','armor','helmet','shield'];
 const first=predicate=>items.find(predicate)?.index;
 const ordinary=first(x=>x.kind==='flask'&&x.contents!=='fairy-water');
 const potion=first(x=>x.kind==='flask'&&x.contents==='healing-potion');
 const mushroom=first(x=>x.kind==='mushroom'&&x.contents==='revival');
 return legal.filter(action=>{
  const kind=action.kind,index=item.index??0;
  if(gear.includes(item.kind)&&kind==='equip-spare-'+item.kind)return (action.to??0)===index;
  if(kind===item.kind&&kind.startsWith('equip-'))return true;
  if(kind==='drink')return item.kind==='flask'&&index===ordinary;
  if(kind==='combat-recover'){
   return action.give==='potion'?item.kind==='flask'&&index===potion:action.give==='mushroom'?item.kind==='mushroom'&&index===mushroom:action.give==='ration'?item.kind==='food'&&index===0:action.give==='mana-crystal'&&item.kind==='mana-crystal'&&index===0;
  }
  const consumption={eat:'food','eat-stored-fish':'stored-fish','eat-mushroom':'mushroom','drink-ale':'ale','use-mana-crystal':'mana-crystal'};
  return consumption[kind]===item.kind&&index===0;
 });
}

/**
 * Purpose: collapse indistinguishable units only within their current bag.
 * Arguments: items (array of public actual items, including indices).
 * Return: array of groups with stable identities, physical units and quantity.
 */
export function groupBagItems(items=[]){
 const groups=new Map();
 for(const item of items){
  const attributes=Object.entries(item).filter(([key])=>!['index','qty'].includes(key)).sort(([a],[b])=>a.localeCompare(b));
  const key=JSON.stringify(attributes);
  if(!groups.has(key))groups.set(key,{key,item,units:[],quantity:0});
  const group=groups.get(key);group.units.push(item);group.quantity+=item.qty??1;
 }
 return [...groups.values()];
}
/**
 * Purpose: expose one equivalent legal action per grouped bag item, retaining the authoritative index.
 * Arguments: group (object), items (array of actual items), legal (array of actions).
 * Return: array of distinct applicable actions for units in that bag.
 */
export function matchingGroupedBagActions(group,items,legal){
 const seen=new Set(),result=[];
 for(const item of group.units)for(const action of matchingBagActions(item,items,legal)){
  const key=JSON.stringify([action.kind,action.give,action.target]);
  if(!seen.has(key)){seen.add(key);result.push(action);}
 }
 return result;
}
