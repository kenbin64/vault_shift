import {marketPublicItem,marketLabel,marketPrices} from './merchant-market.js';

export const MAX_BASKET_UNITS=32;

/**
 * Purpose: list the actual sellable item sequence for each distinct payment key.
 * Arguments: player (object), keys (array of strings), maySell (function), deps (inventory operations).
 * Return: array of payment choices containing the public units in removal order.
 */
export function basketPayables(player,keys,maySell,deps){
 const options=[];
 for(const give of keys){
  const copy=structuredClone(player),units=[];
  for(let i=0;i<MAX_BASKET_UNITS;i++){
   const item=deps.peekDrop(copy,give);
   if(!maySell(item))break;
   units.push(marketPublicItem(item));
   if(!deps.removeItem(copy,give))break;
  }
  if(units.length)options.push({give,item:units[0],label:marketLabel(units[0]),quantity:units.length,units});
 }
 return options;
}

/**
 * Purpose: validate and value a complete proposed basket without touching either party.
 * Arguments: player (object), merchant (object), items (string array), keys (allowed strings), maySell (function), trust (number), deps (inventory operations).
 * Return: object with total merchant valuation and actual goods, or null for an invalid offer.
 */
export function inspectBasket(player,merchant,items,keys,maySell,trust,deps){
 if(!Array.isArray(items)||!items.length||items.length>MAX_BASKET_UNITS)return null;
 const allowed=new Set(keys),copy=structuredClone(player),goods=[];
 let value=0;
 for(const give of items){
  if(typeof give!=='string'||!allowed.has(give))return null;
  const item=deps.peekDrop(copy,give);
  if(!maySell(item)||!deps.removeItem(copy,give))return null;
  goods.push(item);value+=marketPrices(merchant,item,trust,'sell').limit;
 }
 return {value,goods};
}
