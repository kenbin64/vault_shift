import {marketGoods,marketPrices,marketPublic,marketFunds,marketAccepts,marketLabel,marketCounters,quotePublic} from './merchant-market.js';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const saleKinds=['food','flask','mushroom','spell','mana-crystal','scry-relic','gem','weapon','armor','helmet','shield','torch','key','ale','flint','sigil'];
const canSell=(item,forest)=>!!item&&!(item.kind==='mushroom'&&item.contents==='common'&&forest)&&!(item.kind==='flask'&&item.known&&item.contents==='poison')&&!(item.kind==='mushroom'&&item.known&&item.contents==='poison');
const local=(s,p,n,d)=>!n.maskSeller&&n.hp>0&&d.sameRoom(n,p)&&!d.occupied(s,p.level,p.pos);
const isForest=(p,d)=>p.level===d.forest;
function validQuote(s,p,q,d){
 const n=s.merchants.find(x=>x.id===q?.target);if(!n||!local(s,p,n,d))return false;
 return q.side==='buy'?marketGoods(n,isForest(p,d)).some(row=>row.key===q.key&&same(row.item,q.item)):same(d.peekDrop(p,q.give),q.item);
}
/** Simulate both sides first; commit only complete transfer, including mushroom coins and item capacity. */
function settle(s,p,q,d,commit){
 if(!validQuote(s,p,q,d))return false;
 const n=s.merchants.find(x=>x.id===q.target),buyer=structuredClone(p),seller=structuredClone(n),forest=isForest(p,d)&&q.currency!=='gold';
 if(q.side==='buy'){
  if(!d.removeNpcGood(seller.inventory,q.item))return false;
  if(forest){if(!d.payMushrooms(buyer,seller,q.price))return false;}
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
 if(commit){Object.assign(p,buyer);n.inventory=seller.inventory;delete p.marketQuote;d.trustGain(n,p);d.acquired(p,q.side==='buy'?q.item:{kind:forest?'mushroom':'relic',qty:q.price});d.log(n.name+': Trade completed for '+q.price+' '+(forest?'mushrooms':'relics')+'.');}
 return true;
}
export function marketView(s,p,d){
 const merchants=s.merchants.filter(n=>local(s,p,n,d)).map(n=>marketPublic(n,isForest(p,d),d.trustOf(n,p)));
 return {merchants,quote:validQuote(s,p,p.marketQuote,d)?quotePublic(p.marketQuote):null};
}
export function marketActions(s,p,n,d){
 if(!local(s,p,n,d))return [];
 const out=[],quote=p.marketQuote;
 if(validQuote(s,p,quote,d)){
  if(quote.target!==n.id)return [];
  out.push({kind:'market-cancel',target:n.id});
  if(settle(s,p,quote,d,false))out.push({kind:'market-commit',target:n.id});
  for(const price of marketCounters(quote))out.push({kind:'market-counter',target:n.id,give:price});
  return out;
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
 if(!choices.some(x=>x.kind===a.kind&&x.target===a.target&&x.give===a.give))throw Error('Invalid merchant transaction.');
 if(a.kind==='market-cancel'){delete p.marketQuote;d.log((n?.name||'Merchant')+': Perhaps another time.');return;}
 if(a.kind==='market-commit'){if(!settle(s,p,p.marketQuote,d,true))throw Error('Trade is no longer possible.');return;}
 const trust=d.trustOf(n,p),forest=isForest(p,d);
 if(a.kind==='market-counter'){
  const q=p.marketQuote,price=a.give; q.countered=true;
  if(marketAccepts(n,trust,q,price)&&(q.side==='buy'||marketFunds(n,forest)>=price)){
   // Accepting a counter is the merchant's response and purchase/sale in the same transaction.
   if(settle(s,p,{...q,price},d,true))return;
   q.status='Counteroffer could not be completed; original offer stands';
  }
  else q.status='Counteroffer declined; original offer stands';
  d.log(n.name+': '+q.status+'.');return;
 }
 const side=a.kind==='market-ask'||a.kind==='market-ask-gold'?'buy':'sell',item=side==='buy'?marketGoods(n,forest).find(x=>x.key===a.give)?.item:d.peekDrop(p,a.give);
 if(!item||trust<2||n.temperament==='hostile'){d.log(n.name+': I will not negotiate.');return;}
 const currency=a.kind==='market-ask-gold'?'gold':forest?'mushrooms':'gold';let price=marketPrices(n,item,trust,side).price;if(a.kind==='market-ask-gold')price=Math.max(1,price-1);
 if(side==='sell'){price=Math.min(price,marketFunds(n,forest));if(price<1){d.log(n.name+': I have no funds to buy.');return;}}
 p.marketQuote={target:n.id,side,item:structuredClone(item),...(side==='buy'?{key:a.give}:{give:a.give}),price,currency,countered:false,status:'Initial offer'};
 d.log(n.name+': '+(side==='buy'?'I ask ':'I offer ')+price+' '+(currency==='mushrooms'?'mushrooms':'gold')+' for '+marketLabel(item)+'.');
}
