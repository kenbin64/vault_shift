/** Merchant market math and public projection. Stock is inventory, not a generated offer. */
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const hash=(seed,id)=>{let x=seed>>>0;for(const c of id)x=Math.imul(x^c.charCodeAt(0),16777619)>>>0;return x;};
export function marketValue(item){
 if(!item)return 0;
 if(item.kind==='gem')return 4;
 if(item.kind==='sigil')return 4;
 if(item.kind==='flask')return item.known&&item.contents==='healing-potion'?3:2;
 if(item.kind==='food')return item.quality==='fine'?3:2;
 if(item.kind==='mushroom')return item.known&&item.contents!=='common'?3:1;
 if(item.kind==='bag')return item.capacity>=12?5:3;
 return item.rank?2+item.rank:2;
}
const money=(item,forest)=>item.kind==='relic'||forest&&item.kind==='mushroom'&&item.contents==='common'&&item.known;
export function marketGoods(n,forest){
 const rows=[];for(const [b,bag] of (n.inventory?.bags||[]).entries())for(const [i,item] of bag.contents.entries())if(!money(item,forest))rows.push({key:b+':'+i,item});
 return rows;
}
export function marketFunds(n,forest){return forest?(n.inventory?.bags||[]).flatMap(b=>b.contents).filter(x=>x.kind==='mushroom'&&x.known===true&&x.contents==='common').length:n.inventory?.wallet||0;}
export function marketPrices(n,item,trust,side){
 const base=marketValue(item),stock=marketGoods(n,false).filter(x=>x.item.kind===item.kind).length;
 const need=(item.kind==='food'&&((n.energy??12)<5||stock<2))||item.kind==='flask'&&n.hp<n.maxHp/2;
 const greed=clamp(n.marketGreed??.5,0,1),rapport=clamp(trust,0,10);
 // Greater demand, scarce stock and greed increase seller's minimum. Trust improves the deal.
 if(side==='buy'&&n.introMerchant&&item.kind==='bag'&&item.capacity===6)return {price:2,limit:2};
 if(side==='buy'&&(n.introMerchant||n.villageVendor)&&item.kind==='flask'&&item.known&&item.contents==='healing-potion')return {price:1,limit:1};
 if(side==='buy'){
  const floor=clamp(Math.ceil(base*(.75+.30*greed)+(need?1:0)-(rapport>=7?1:0)-(stock>=4?1:0)),1,20);
  return {price:floor+1+Math.round(greed),limit:floor};
 }
 const max=clamp(Math.floor(base*(1-.30*greed)+(need?1:0)+(rapport>=7?1:0)-(stock>=4?1:0)),1,20);
 return {price:Math.max(1,max-1),limit:max};
}
export function marketAccepts(n,trust,quote,price){
 if(!Number.isInteger(price)||price<1||trust<2||n.hp<=0||n.temperament==='hostile')return false;
 const limits=marketPrices(n,quote.item,trust,quote.side);if(quote.side==='buy'&&quote.currency==='gold')limits.limit=Math.max(1,limits.limit-1);
 return quote.side==='buy'?price>=limits.limit:price<=limits.limit;
}
export function marketPublicItem(item){const {contents,source,rewardOwners,...visible}=item;return {...visible,...(item.known===true&&contents?{contents}:{})};}
export function marketLabel(item){if(item.kind==='bag')return (item.capacity>=12?'Large bag (12 slots)':'Small bag (6 slots)');return item.contents&&item.known?item.contents.replaceAll('-',' '):item.symbol?item.symbol+' sigil':item.rank?'rank '+item.rank+' '+item.kind:item.quality?item.quality+' '+item.kind:item.kind;}
export function marketPublic(n,forest,trust){return {id:n.id,name:n.name,currency:forest?'mushrooms':'relics',funds:marketFunds(n,forest),stock:marketGoods(n,forest).map(row=>({key:row.key,item:marketPublicItem(row.item),price:marketPrices(n,row.item,trust,'buy').price,...(forest?{goldPrice:Math.max(1,marketPrices(n,row.item,trust,'buy').price-1)}:{}),label:marketLabel(row.item)}))};}
export function marketSeed(seed,n,forest){
 // Merchant's individual sale reserve, not buyer money. Forest currency is held as physical mushrooms.
 n.marketGreed=(hash(seed,n.id+'-market')%1000)/999;
 if(n.maskSeller)return;
 // A finite larger empty bag is a real piece of stock, not a fabricated offer on inspection.
 if(n.id!=='forest-merchant'&&!n.tackleMerchant&&!n.introMerchant&&!marketGoods(n,false).some(x=>x.item.kind==='bag'&&x.item.capacity>=12))
  n.inventory.bags.push({capacity:1,contents:[{kind:'bag',capacity:12}]});
 if(forest){n.inventory.wallet=2+hash(seed,n.id)%3;n.inventory.bags.push({capacity:10,contents:Array.from({length:5+hash(seed,n.id)%3},()=>({kind:'mushroom',contents:'common',known:true}))});}
 else n.inventory.wallet=4+hash(seed,n.id)%5;
}
export function quotePublic(q){return q?{target:q.target,side:q.side,key:q.key,give:q.give,price:q.price,currency:q.currency,countered:q.countered,status:q.status,item:marketPublicItem(q.item),label:marketLabel(q.item),...(q.side==='ground-swap'?{groundKey:q.groundKey,groundItem:marketPublicItem(q.groundItem),groundLabel:marketLabel(marketPublicItem(q.groundItem))}:{})}:null;}
export function marketCounters(q){if(q.countered)return [];const out=[];if(q.side==='buy')for(let i=1;i<q.price;i++)out.push(i);else for(let i=q.price+1;i<=Math.min(20,q.price+4);i++)out.push(i);return out;}
