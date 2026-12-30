import {inventoryStats} from './inventory.js';
import {basketPayables,inspectBasket} from './market-basket.js';
import {marketGoods,marketPrices,marketPublic,marketFunds,marketAccepts,marketLabel,marketCounters,quotePublic,marketPublicItem} from './merchant-market.js';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const saleKinds=['food','flask','mushroom','spell','mana-crystal','scry-relic','gem','weapon','armor','helmet','shield','torch','key','ale','flint','sigil'];
const canSell=(item,forest)=>!!item&&!(item.kind==='mushroom'&&item.contents==='common'&&forest)&&!(item.kind==='flask'&&item.known&&item.contents==='poison')&&!(item.kind==='mushroom'&&item.known&&item.contents==='poison');
const local=(s,p,n,d)=>!n.maskSeller&&n.hp>0&&d.sameRoom(n,p)&&!d.occupied(s,p.level,p.pos);
const isForest=(p,d)=>p.level===d.forest;
function validQuote(s,p,q,d){
 const n=s.merchants.find(x=>x.id===q?.target);if(!n||!local(s,p,n,d))return false;
 if(q.side==='ground-swap')return q.level===p.level&&q.pos===p.pos&&marketGoods(n,isForest(p,d)).some(row=>row.key===q.key&&same(row.item,q.item))&&d.groundItems(p).some(row=>row.key===q.groundKey&&same(row.item,q.groundItem));
 return q.side==='buy'?marketGoods(n,isForest(p,d)).some(row=>row.key===q.key&&same(row.item,q.item)):same(d.peekDrop(p,q.give),q.item);
}
/** Simulate both sides first; commit only complete transfer, including mushroom coins and item capacity. */
function settle(s,p,q,d,commit,barter=null){
 if(!validQuote(s,p,q,d))return false;
 const n=s.merchants.find(x=>x.id===q.target),buyer=structuredClone(p),seller=structuredClone(n),forest=isForest(p,d)&&q.currency!=='gold';
 if(q.side==='ground-swap'){
  // Evaluate exactly the same merchant buying and selling prices as carried barter.
  const trust=d.trustOf(n,p),goods=q.groundItem,value=marketPrices(n,goods,trust,'sell').limit;
  if(!canSell(goods,forest)||!marketAccepts(n,trust,{...q,side:'buy'},value)||!d.removeNpcGood(seller.inventory,q.item))return false;
  const {groundStash,stashOwner,rewardOwners,earned,...ordinary}=goods;
  if(!d.addNpcGood(seller,d.fromGiver(ordinary,p.id))||!d.receive(buyer,d.fromGiver(q.item,n.id)))return false;
  if(commit)d.takeGround(p,q.groundKey,q.groundItem);
 }else if(q.side==='buy'){
  if(!d.removeNpcGood(seller.inventory,q.item))return false;
  if(barter){
   for(const give of Array.isArray(barter)?barter:[barter]){const goods=d.peekDrop(buyer,give);if(!canSell(goods,isForest(p,d))||!d.removeItem(buyer,give)||!d.addNpcGood(seller,d.fromGiver(goods,p.id)))return false;}
  }else if(forest){if(!d.payMushrooms(buyer,seller,q.price))return false;}
  else{if(buyer.gold<q.price)return false;buyer.gold-=q.price;d.npcPay(seller,q.price);}
  if(!d.receive(buyer,d.fromGiver(q.item,n.id)))return false;
 }else{
  const goods=d.removeItem(buyer,q.give);if(!goods)return false;
  if(forest){
   if(marketFunds(seller,true)<q.price)return false;
   for(let i=0;i<q.price;i++){
    const token=(seller.inventory.bags||[]).flatMap(b=>b.contents).find(x=>x.kind==='mushroom'&&x.known===true&&x.contents==='common');
    if(!token||!d.removeNpcGood(seller.inventory,token)||!d.receive(buyer,d.fromGiver(token,n.id)))return false;
   }
  }else{if(seller.inventory.wallet<q.price||!d.receive(buyer,{kind:'relic',qty:q.price}))return false;seller.inventory.wallet-=q.price;}
  if(!d.addNpcGood(seller,d.fromGiver(goods,p.id)))return false;
 }
 if(commit){Object.assign(p,buyer);n.inventory=seller.inventory;delete p.marketQuote;d.trustGain(n,p);d.acquired(p,['buy','ground-swap'].includes(q.side)?q.item:{kind:forest?'mushroom':'relic',qty:q.price});d.log(n.name+': A fair bargain! Our trade is sealed for '+(q.side==='ground-swap'?'thy offered '+marketLabel(marketPublicItem(q.groundItem)):barter?'thy '+(Array.isArray(barter)?barter.map(x=>x.replaceAll('-',' ')).join(', '):barter.replaceAll('-',' ')):coinWords(q.price,q.currency))+'. May fortune favor thy journey.');}
 return true;
}
// The merchant's words describe only the public agreed quote and the player's own funds.
function payableItems(p,forest,d){
 const items=[];
 for(const give of [...new Set([...saleKinds,...(p.sigils||[]).map(x=>'sigil:'+x)])]){
  const item=d.peekDrop(p,give);
  if(canSell(item,forest))items.push({give,item});
 }
 return items;
}
/** Purpose: distinct basket identifiers, avoiding the overlapping generic sigil alias. Arguments: player (object). Return: string array. */
function basketKeys(p){return [...new Set([...saleKinds.filter(x=>x!=='sigil'),...(p.sigils||[]).map(x=>'sigil:'+x)])];}
function bagAdvice(s,p,q,d){
 const n=s.merchants.find(x=>x.id===q.target);
 if(!n)return null;
 const forest=isForest(p,d),shop=marketPublic(n,forest,d.trustOf(n,p));
 return shop.stock.find(row=>row.item.kind==='bag'&&row.item.capacity>=12&&row.key!==q.key&&d.canReceive(p,row.item))||null;
}
const coinWords=(qty,currency)=>qty+' '+(currency==='mushrooms'?(qty===1?'mushroom':'mushrooms'):(qty===1?'gold piece':'gold pieces'));
function marketSpeech(s,p,q,d){
 if(q.side==='ground-swap'){
  const terms=marketLabel(marketPublicItem(q.groundItem))+' for '+marketLabel(marketPublicItem(q.item));
  return settle(s,p,q,d,false)?'Good traveler, I accept these terms: '+terms+'. Shall we seal the bargain?':'Nay, good traveler, this bargain cannot be struck as things stand: '+terms+'. I shall leave both goods untouched.';
 }
 const price=coinWords(q.price,q.currency),ware=marketLabel(q.item);
 const offer=q.side==='buy'?'My offer is thus: '+ware+' for '+price+'.':'My offer is thus: '+price+' for thy '+ware+'.';
 const declined=q.status==='Counteroffer declined; original offer stands';
 const incomplete=q.status==='Counteroffer could not be completed; original offer stands';
 let words=(declined?'Nay, good traveler, that will not do. My original offer stands. ':incomplete?'Fair words, yet the bargain cannot be struck as things stand. My original offer stands. ':q.status==='Merchant counteroffer'?'Hear me, good traveler. I can meet thee partway. ':'Good traveler, hear me. ')+offer;
 if(q.side==='buy'){
  const funds=q.currency==='mushrooms'?d.currencyMushrooms(p):p.gold;
  const missing=Math.max(0,q.price-funds);
  if(missing)words+=' Thou must gather '+coinWords(missing,q.currency)+' more ere I part with my wares. Roam the paths and search the nearby woods and clearings for goods or treasure; return when thy purse is ready.';
  else if(!settle(s,p,q,d,false))words+=' Thy payment sufficeth, but our wares cannot pass betwixt us. Make room or seek another bargain.';
  const load=inventoryStats(p);
  if(load.slots>=load.slotLimit){
   const bag=bagAdvice(s,p,q,d);
   if(bag)words+=' Thy bags are full. I have a '+marketLabel(bag.item)+' for '+coinWords(bag.price,isForest(p,d)?'mushrooms':'gold')+(isForest(p,d)?' or '+coinWords(bag.goldPrice,'gold'):'')+'. Decline this offer first to inspect that bag.';
  }
 }else if(!settle(s,p,q,d,false))words+=' Alas, the exchange cannot be made as things stand. Seek another bargain.';
 return words;
}
export function marketView(s,p,d){
 const load=inventoryStats(p),full=load.slots>=load.slotLimit;
 const merchants=s.merchants.filter(n=>local(s,p,n,d)).map(n=>{
  const shop=marketPublic(n,isForest(p,d),d.trustOf(n,p));
  const bag=full&&bagAdvice(s,p,{target:n.id},d);
  return bag?{...shop,bagOffer:{key:bag.key,speech:'Thy bags are full, good traveler. I can sell thee an empty '+bag.label+' for '+coinWords(bag.price,isForest(p,d)?'mushrooms':'gold')+(isForest(p,d)?' or '+coinWords(bag.goldPrice,'gold'):'')+'.'}}:shop;
 });
 const q=p.marketQuote;
 return {merchants,quote:validQuote(s,p,q,d)?{...quotePublic(q),speech:marketSpeech(s,p,q,d),
  payable:q.side==='buy'&&!q.countered?basketPayables(p,basketKeys(p),item=>canSell(item,isForest(p,d)),d):[]}:null};
}
export function marketActions(s,p,n,d){
 if(!local(s,p,n,d))return [];
 const out=[],quote=p.marketQuote;
 if(validQuote(s,p,quote,d)){
  if(quote.target!==n.id)return [];
  out.push({kind:'market-cancel',target:n.id});
  if(settle(s,p,quote,d,false))out.push({kind:'market-commit',target:n.id});
  if(quote.side==='ground-swap')return out;
  for(const price of marketCounters(quote))out.push({kind:'market-counter',target:n.id,give:price});
  if(quote.side==='buy'&&!quote.countered){
   const payable=payableItems(p,isForest(p,d),d);
   for(const {give} of payable)out.push({kind:'market-barter-counter',target:n.id,give});
   if(payable.length)out.push({kind:'market-barter-basket',target:n.id});
  }
  return out;
 }
 if(!p.bot&&d.trustOf(n,p)>=2&&n.temperament!=='hostile'){
  for(const ground of d.groundItems(p))if(canSell(ground.item,isForest(p,d))&&['relic','bag',...saleKinds].includes(ground.item.kind)){
   for(const row of marketGoods(n,isForest(p,d)))out.push({kind:'market-ground-ask',target:n.id,give:row.key,want:ground.key});
  }
 }
 for(const row of marketGoods(n,isForest(p,d))){out.push({kind:'market-ask',target:n.id,give:row.key});if(isForest(p,d))out.push({kind:'market-ask-gold',target:n.id,give:row.key});}
 for(const give of [...new Set([...saleKinds,...(p.sigils||[]).map(x=>'sigil:'+x)])])if(canSell(d.peekDrop(p,give),isForest(p,d)))out.push({kind:'market-sell',target:n.id,give});
 return out;
}
// A quote holds its initiator's unused action until agreement or cancellation.
// An invalidated quote offers cancellation only, never an unauthorized transfer.
export function pendingMarketActions(s,p,d){
 const q=p.marketQuote;if(!q)return [];
 if(!validQuote(s,p,q,d))return [{kind:'market-cancel',target:q.target}];
 return marketActions(s,p,s.merchants.find(n=>n.id===q.target),d);
}
export function applyMarket(s,p,a,d){
 const n=s.merchants.find(x=>x.id===a.target);
 const choices=p.marketQuote?pendingMarketActions(s,p,d):n?marketActions(s,p,n,d):[];
 if(!choices.some(x=>x.kind===a.kind&&x.target===a.target&&x.give===a.give&&x.want===a.want))throw Error('Invalid merchant transaction.');
 if(a.kind==='market-cancel'){delete p.marketQuote;d.log((n?.name||'Merchant')+': As thou wilt, good traveler. May fortune guide thee until we meet again.');return;}
 if(a.kind==='market-commit'){if(!settle(s,p,p.marketQuote,d,true))throw Error('Trade is no longer possible.');return;}
 const trust=d.trustOf(n,p),forest=isForest(p,d);
 if(a.kind==='market-ground-ask'){
  const item=marketGoods(n,forest).find(x=>x.key===a.give)?.item,ground=d.groundItems(p).find(x=>x.key===a.want);
  if(!item||!ground||!canSell(ground.item,forest))throw Error('Invalid ground barter.');
  p.marketQuote={side:'ground-swap',target:n.id,key:a.give,item:structuredClone(item),groundKey:a.want,groundItem:structuredClone(ground.item),level:p.level,pos:p.pos,price:0,currency:forest?'mushrooms':'gold',countered:true,status:'Initial offer'};
  d.log(n.name+': '+marketSpeech(s,p,p.marketQuote,d));return;
 }
 if(a.kind==='market-barter-basket'){
  const q=p.marketQuote,offer=inspectBasket(p,n,a.items,basketKeys(p),item=>canSell(item,forest),trust,d);
  if(!offer)throw Error('Choose only items actually available in thy belongings.');
  q.countered=true;
  if(marketAccepts(n,trust,q,offer.value)&&settle(s,p,q,d,true,a.items))return;
  q.status='Counteroffer declined; original offer stands';d.log(n.name+': '+marketSpeech(s,p,q,d));return;
 }
 if(a.kind==='market-barter-counter'){
  const q=p.marketQuote,item=d.peekDrop(p,a.give);q.countered=true;
  // A seller accepts an offered item only at its ordinary buying valuation, not a fictional price.
  const value=marketPrices(n,item,trust,'sell').limit;
  if(marketAccepts(n,trust,q,value)&&settle(s,p,q,d,true,a.give))return;
  q.status='Counteroffer declined; original offer stands';d.log(n.name+': '+marketSpeech(s,p,q,d));return;
 }
 if(a.kind==='market-counter'){
  const q=p.marketQuote,price=a.give; q.countered=true;
  if(marketAccepts(n,trust,q,price)&&(q.side==='buy'||marketFunds(n,forest)>=price)){
   // Accepting a counter is the merchant's response and purchase/sale in the same transaction.
   if(settle(s,p,{...q,price},d,true))return;
   q.status='Counteroffer could not be completed; original offer stands';
  }
  else {
   const limits=marketPrices(n,q.item,trust,q.side),limit=q.side==='buy'&&q.currency==='gold'?Math.max(1,limits.limit-1):limits.limit;
   const midway=q.side==='buy'?price===limit-1&&limit<q.price:price===limit+1&&limit>q.price;
   // A reasonable near miss may earn a genuine revised quote. The player must accept it;
   // no goods or money move here, and the customer's single counter is still exhausted.
   if(midway&&(n.marketGreed??.5)<.9&&marketAccepts(n,trust,q,limit)&&(q.side==='buy'||marketFunds(n,forest)>=limit)){
    q.price=limit;q.status='Merchant counteroffer';
   }else q.status='Counteroffer declined; original offer stands';
  }
  d.log(n.name+': '+marketSpeech(s,p,q,d));return;
 }
 const side=a.kind==='market-ask'||a.kind==='market-ask-gold'?'buy':'sell',item=side==='buy'?marketGoods(n,forest).find(x=>x.key===a.give)?.item:d.peekDrop(p,a.give);
 if(!item||trust<2||n.temperament==='hostile'){d.log(n.name+': Nay, good traveler. No bargain shall be struck betwixt us this day.');return;}
 const currency=a.kind==='market-ask-gold'?'gold':forest?'mushrooms':'gold';let price=marketPrices(n,item,trust,side).price;if(a.kind==='market-ask-gold')price=Math.max(1,price-1);
 if(side==='sell'){price=Math.min(price,marketFunds(n,forest));if(price<1){d.log(n.name+': Alas, my purse is bare. I cannot buy thy wares this day.');return;}}
 p.marketQuote={target:n.id,side,item:structuredClone(item),...(side==='buy'?{key:a.give}:{give:a.give}),price,currency,countered:false,status:'Initial offer'};
 d.log(n.name+': '+marketSpeech(s,p,p.marketQuote,d));
}
