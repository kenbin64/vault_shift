import {renderCounterBasket} from './merchant-counter-basket.js';
// Stock rows and all actions are supplied by the authoritative private market projection.
// No browser-side prices, inventory, trade outcomes or hypothetical wares.
const categories=[
 {id:'weapons',label:'Weapons',icon:'weapon',kinds:['weapon','lance','blade']},
 {id:'food',label:'Food & drink',icon:'food',kinds:['food','ale','stored-fish']},
 {id:'magic',label:'Magic items',icon:'spell',kinds:['spell','mana-crystal','scry-relic','pixie-dust','sigil','gem','mushroom','flask']},
 {id:'armor',label:'Armor & shields',icon:'armor',kinds:['armor','shield','helmet','fire-mail']},
 {id:'bags',label:'Bags',icon:'bag',kinds:['bag','tackle-bag']},
 {id:'supplies',label:'Travel supplies',icon:'torch',kinds:['torch','flint','key','fishing-rod','fishing-bait']},
 {id:'other',label:'Other wares',icon:'chest',kinds:[]}
];
const currency=x=>x==='relics'?'gold':x||'gold';
const categoryFor=kind=>categories.find(c=>c.kinds.includes(kind))||categories.at(-1);
export function categoryStock(stock=[]){return categories.map(c=>({...c,stock:stock.filter(x=>categoryFor(x.item.kind).id===c.id)})).filter(c=>c.stock.length);}
/**
 * Purpose: group indistinguishable stock at the same published prices, preserving its physical stock keys.
 * Arguments: stock (array of public stock rows).
 * Return: array of grouped offers with their original rows and available unit counts.
 */
export function groupMerchantStock(stock=[]){
 const groups=new Map();
 for(const row of stock){
  const attributes=Object.entries(row.item).sort(([a],[b])=>a.localeCompare(b));
  const identity=JSON.stringify([row.label,attributes,row.price,row.goldPrice]);
  if(!groups.has(identity))groups.set(identity,{...row,rows:[],quantity:0});
  const group=groups.get(identity);
  if(!group.rows.some(unit=>unit.key===row.key)){group.rows.push(row);group.quantity++;}
 }
 return [...groups.values()];
}
/**
 * Purpose: select one current authoritative action per payment method for a physical stock unit.
 * Arguments: shop (public merchant), row (grouped or individual stock row), actions (legal actions), ground (optional ground item).
 * Return: array of authorized offers.
 */
export function stockOffers(shop,row,actions,ground=null){
 const keys=new Set((row.rows||[row]).map(unit=>unit.key));
 if(ground){const action=actions.find(a=>a.kind==='market-ground-ask'&&a.target===shop.id&&keys.has(a.give)&&a.want===ground.key);return action?[{kind:action.kind,action}]:[];}
 return [{kind:'market-ask',price:row.price,currency:currency(shop.currency)},{kind:'market-ask-gold',price:row.goldPrice,currency:'gold'}].filter(x=>Number.isFinite(x.price)).map(x=>({...x,action:actions.find(a=>a.kind===x.kind&&a.target===shop.id&&keys.has(a.give))})).filter(x=>x.action);
}
export function marketCounterOptions(quote,actions){
 return [
  ...actions.filter(a=>a.kind==='market-counter').map(action=>({label:action.give+' '+currency(quote.currency),action})),
  ...actions.filter(a=>a.kind==='market-barter-counter').map(action=>{const item=quote.payable?.find(p=>p.give===action.give);return item?{label:'Offer my '+item.label,action,item:item.item||{kind:action.give.split(':')[0]}}:null;}).filter(Boolean)
 ];
}
function node(tag,text='',className=''){const n=document.createElement(tag);if(text)n.textContent=text;if(className)n.className=className;return n;}
function portrait(icons,kind){const src=icons?.[kind];if(!src)return null;const img=node('img');img.src=src;img.alt='';img.className='market-portrait';return img;}
const displayLabel=(row)=>row.label||String(row.item.kind).replaceAll('-',' ');
export function renderQuoteControls(root,{quote,actions,icons,invoke,inventory,disabled=false}){
 const stage=node('div','','market-item-closeup'),img=portrait(icons,quote.item?.kind);
 if(img)stage.append(img);else stage.append(node('small','No model available'));
 if(quote.side==='ground-swap')stage.append(node('strong','Receive '+quote.label),node('span','Offer from ground: '+quote.groundLabel));
 else stage.append(node('strong',(quote.side==='buy'?'Buy ':'Sell ')+quote.label),node('span',quote.price+' '+currency(quote.currency)));
 root.append(stage);
 if(quote.speech)root.append(node('p',quote.speech,'merchant-words'));else if(quote.status)root.append(node('p',quote.status));
 const controls=node('div','','market-final-actions');
 const button=(label,kind,handler,off=false)=>{const b=node('button',label);b.type='button';b.dataset.proposalKind=kind;b.dataset.kind=kind;b.disabled=disabled||off;b.onclick=handler;return b;};
 const inspect=button('Inventory','market-inspect',inventory);inspect.dataset.marketInventory='true';inspect.title='Inspect your belongings without spending a turn';controls.append(inspect);const accept=actions.find(a=>a.kind==='market-commit'),deny=actions.find(a=>a.kind==='market-cancel');
 // A refused action remains visually understandable, but cannot be sent.
 controls.append(button('Accept','market-commit',()=>accept&&invoke(accept),!accept));
 if(deny)controls.append(button('Deny','market-cancel',()=>invoke(deny)));
 root.append(controls);
 const offers=marketCounterOptions(quote,actions),basket=actions.find(a=>a.kind==='market-barter-basket');
 if(offers.length||basket){
  const counter=button('Counter','market-counter',()=>{controls.hidden=true;choices.hidden=false;if(basket)openBasket();});controls.append(counter);
  const choices=node('div','','market-counter-choices');choices.hidden=true;
  const coinOffers=offers.filter(o=>!o.item),itemOffers=offers.filter(o=>o.item);
  const backToQuote=()=>{choices.hidden=true;controls.hidden=false;home();};
  const back=()=>button('Back','market-back',backToQuote);
  function confirmOffer(offer,returnTo){choices.replaceChildren(node('strong',offer.label),button('Confirm offer','market-counter-confirm',()=>invoke(offer.action)),button('Back','market-back',returnTo));}
  function coins(){
   choices.replaceChildren(node('strong','Choose a new '+currency(quote.currency)+' price'));
   const select=node('select');select.setAttribute('aria-label','Counter price');
   for(const [index,offer] of coinOffers.entries()){const option=node('option',offer.label);option.value=String(index);select.append(option);}
   choices.append(select,button('Review offer','market-coin-review',()=>{const offer=coinOffers[Number(select.value)];if(offer)confirmOffer(offer,coins);}),button('Back','market-back',home));
  }
  function items(){
   choices.replaceChildren(node('strong','Choose from your belongings'));
   const grid=node('div','','market-category-grid');choices.append(grid);
   for(const category of categoryStock(itemOffers)){
    const b=button(category.label+' ('+category.stock.length+')','market-pay-category',()=>listing(category)),img=portrait(icons,category.icon);if(img)b.prepend(img);grid.append(b);
   }
   choices.append(button('Back','market-back',home));
  }
  function listing(category){
   choices.replaceChildren(node('strong',category.label),button('Back to categories','market-back',items));
   for(const offer of category.stock){const b=button(offer.label,'market-pay-item',()=>confirmOffer(offer,()=>listing(category))),img=portrait(icons,offer.item.kind);if(img)b.prepend(img);choices.append(b);}
  }
  function openBasket(){renderCounterBasket(choices,{quote,action:basket,button,node,portrait,icons,invoke,back:backToQuote,accept,deny,coins:coinOffers.length?coins:null});}
  function home(){if(basket){openBasket();return;}choices.replaceChildren(node('strong','How wouldst thou counter?'));if(coinOffers.length)choices.append(button('Offer '+currency(quote.currency),'market-pay-coins',coins));if(itemOffers.length)choices.append(button('Offer an item','market-pay-items',items));choices.append(back());}
  home();root.append(choices);
 }
}
export function renderStock(root,{shop,actions,icons,invoke,disabled=false,ground=null}){
 const stock=groupMerchantStock(ground?shop.stock.filter(row=>stockOffers(shop,row,actions,ground).length):shop.stock);
 const screen=node('div','','market-stock-screen');root.append(screen);
 const button=(label,kind,handler)=>{const b=node('button',label,'market-stock-button');b.type='button';b.dataset.kind=kind;b.disabled=disabled;b.onclick=handler;return b;};
 function home(){
  screen.replaceChildren(node('strong',ground?'Swap '+ground.label+' for merchant wares':'Choose the merchant’s wares'));
  const grid=node('div','','market-category-grid');screen.append(grid);
  for(const c of categoryStock(stock)){
   // Category availability is actual merchant stock, not an invented type.
   const b=button(c.label+' ('+c.stock.length+')','market-category',()=>listing(c)),img=portrait(icons,c.icon);if(img)b.prepend(img);grid.append(b);
  }
  if(!grid.children.length)screen.append(node('small','Sold out.'));
  if(!ground&&shop.bagOffer){const group=categoryStock(stock).find(c=>c.id==='bags'),row=group?.stock.find(r=>r.rows.some(unit=>unit.key===shop.bagOffer.key));if(row){screen.append(node('p',shop.bagOffer.speech,'merchant-words'),button('See larger empty bag','market-bag-offer',()=>detail(group,row)));}}
  const sells=ground?[]:actions.filter(a=>a.kind==='market-sell');
  if(sells.length){
   const b=button('Sell an item','market-sell-menu',()=>{screen.replaceChildren(node('strong','Offer an item from thy belongings'),button('Back to categories','market-back',home));for(const a of sells)screen.append(button(a.give.replaceAll('-',' '),'market-sell',()=>invoke(a)));});screen.append(b);
  }
 }
 function listing(category){
  screen.replaceChildren(node('strong',category.label),button('Back to categories','market-back',home));
  const list=node('div','','market-stock-list');screen.append(list);
  for(const row of category.stock){
   const offers=stockOffers(shop,row,actions,ground),label=displayLabel(row)+(' ('+row.quantity+' in stock)')+' · '+[row.price+' '+currency(shop.currency),...(Number.isFinite(row.goldPrice)?[row.goldPrice+' gold']:[])].join(' / ');
   const b=button(label,'market-ware',()=>detail(category,row));const img=portrait(icons,row.item.kind);if(img)b.prepend(img);list.append(b);
   if(!offers.length)b.disabled=true;
  }
 }
 function detail(category,row){
  screen.replaceChildren(button('Back to '+category.label,'market-back',()=>listing(category)));
  const stage=node('div','','market-item-closeup'),img=portrait(icons,row.item.kind);if(img)stage.append(img);else stage.append(node('small','No model available'));
  stage.append(node('strong',displayLabel(row)));stage.append(node('small',row.quantity+' in stock. One unit per purchase.'));screen.append(stage);
  for(const offer of stockOffers(shop,row,actions,ground))screen.append(button(ground?'Offer '+ground.label+' from ground':'Ask: '+offer.price+' '+offer.currency,offer.kind,()=>invoke(offer.action)));
 }
 home();
}

// An ally may not wish to share private inventory. These requestable item types
// are legal offers, not claims that the ally has an item.
export function renderAllyRequest(root,{ally,ground,actions,icons,invoke,back,disabled=false}){
 const screen=node('div','','market-stock-screen');root.replaceChildren(screen);
 const button=(text,kind,handler)=>{const b=node('button',text,'market-stock-button');b.type='button';b.dataset.kind=kind;b.disabled=disabled;b.onclick=handler;return b;};
 const rows=actions.map(action=>({item:{kind:String(action.want).split(':')[0]},label:String(action.want).replaceAll('-',' '),action}));
 const groups=categoryStock(rows);
 function home(){screen.replaceChildren(node('strong','Request an item from '+ally),button('Back','ally-back',back));const grid=node('div','','market-category-grid');screen.append(grid);
  for(const group of groups){const b=button(group.label,'ally-request-category',()=>list(group)),img=portrait(icons,group.icon);if(img)b.prepend(img);grid.append(b);}
 }
 function list(group){screen.replaceChildren(node('strong',group.label),button('Back to categories','ally-back',home));for(const row of group.stock){const b=button('Request '+row.label,'ally-request-item',()=>review(group,row)),img=portrait(icons,row.item.kind);if(img)b.prepend(img);screen.append(b);}}
 function review(group,row){screen.replaceChildren(node('strong','Offer '+ground+' for '+row.label),button('Send offer to '+ally,'ally-confirm',()=>invoke(row.action)),button('Back','ally-back',()=>list(group)));}
 home();
}
