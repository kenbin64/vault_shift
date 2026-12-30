import {marketGoods,marketFunds} from './merchant-market.js';
import {DIRECTIONS,edge,rotateMask} from './public/hex.js';
export const OPENING={layout:'hub',start:12,merchant:13,forage:14,supplies:8,coins:7,bags:18,wilds:17,safe:[12,13,14,7,8,18],merchantId:'forest-merchant'};
const forestLevel=6;
export const openingProtected=(s,level,pos)=>!!s.opening&&level===forestLevel&&s.opening.safe.includes(pos);
const direction=(a,b)=>DIRECTIONS.find(d=>edge(a,d)===b);
const open=(board,a,b)=>{const d=direction(a,b);return !!d&&!!(rotateMask(board[a].mask,board[a].rotation)&d.bit)&&!!(rotateMask(board[b].mask,board[b].rotation)&d.back);};
function connect(board,a,b,on=true){
 const d=direction(a,b),i=DIRECTIONS.indexOf(d);if(!d)return;
 if(on){board[a].mask|=d.bit;board[b].mask|=d.back;}
 else{board[a].mask&=~d.bit;board[b].mask&=~d.back;}
 for(const [id,side] of [[a,i],[b,(i+3)%6]])board[id].forestEdges[side]=on?'trail':'trees';
}
// The tutorial has a single initial rotation. Once aligned, its route is safe and reversible;
// players and NPCs cannot rotate a shared foraging path closed on one another.
const safeLinks=o=>o.layout==='hub'?o.safe.filter(id=>id!==o.merchant).map(id=>[o.merchant,id]):[[12,13],[13,14],[14,19],[19,18]];
export function restoreSafeOpening(s,force=false){
 if(!s?.opening||(!force&&s.opening.fixedSafeRoutes))return false;
 const board=s.boards[forestLevel];if(!board||!s.opening.safe.every(id=>board[id]?.id===id))return false;
 const aligned=!force&&(s.players.some(p=>p.openingDone||p.level!==forestLevel||p.pos!==s.opening.start)||open(board,s.opening.start,s.opening.merchant));
 for(const id of s.opening.safe){const t=board[id];t.mask=0;t.rotation=0;t.forestEdges=Array(6).fill('trees');}
 for(const [a,b] of safeLinks(s.opening))connect(board,a,b);
 if(s.opening.rotatingHub){
   // One rotating road in the merchant clearing. Spokes retain their fixed return road.
   const hub=board[s.opening.merchant],entry=direction(s.opening.merchant,s.opening.start);
   hub.mask=entry.bit;hub.forestEdges=Array(6).fill('trees');hub.forestEdges[DIRECTIONS.indexOf(entry)]='trail';
 }
 board[s.opening.start].rotation=aligned?0:5;
 s.opening.fixedSafeRoutes=true;if(!force)seedSafeCurrency(s);return true;
}
export function configureOpeningMap(s,board,rotatingHub=false){
 s.opening={...OPENING,...(rotatingHub?{rotatingHub:true}:{})};const {start,merchant,forage}=s.opening,restricted=new Set([start,merchant]);
 for(const a of restricted)for(const d of DIRECTIONS){const b=edge(a,d);if(b!==null)connect(board,a,b,false);}
 for(const [a,b] of safeLinks(s.opening))connect(board,a,b);
 // The portal lands in the connected wilds, independent of the protected clearing chain.
 const safe=new Set(s.opening.safe),outside=new Set([s.opening.wilds]);
 const spreadWild=()=>{for(const a of outside)for(const d of DIRECTIONS){const b=edge(a,d);if(b!==null&&!safe.has(b)&&(board[a].mask&d.bit)&&(board[b].mask&d.back))outside.add(b);}};
 spreadWild();while(outside.size<board.length-safe.size){const pair=[...outside].flatMap(a=>DIRECTIONS.map(d=>[a,edge(a,d)])).find(([,b])=>b!==null&&!safe.has(b)&&!outside.has(b));if(!pair)throw Error('Wilds disconnected');connect(board,...pair);outside.add(pair[1]);spreadWild();}
 for(const id of s.opening.safe){const t=board[id];t.openingZone=true;t.rotation=0;t.terrain='land';t.habitatTheme='woodland';t.waterFeature=null;t.food=false;t.flask=null;t.gold=0;t.weapon=0;t.spell=0;t.armor=0;t.key=false;t.bags=[];t.stash=[];t.trap=null;}
 board[start].rotation=5;restoreSafeOpening(s,true);
}
// Common foraged currency is finite and shared; every roster size has enough starting supply.
export function seedSafeCurrency(s){
 if(!s?.opening||s.opening.safeCurrencySeeded)return false;
 const board=s.boards[forestLevel],count=s.players.length;
 const coin=s.opening.coins??19,bag=s.opening.bags??18;board[coin].gold=(board[coin].gold||0)+count*2;board[bag].gold=(board[bag].gold||0)+count;
 board[bag].stash.push(...Array.from({length:count*2},()=>({kind:'mushroom',contents:'common',known:true})));
 s.opening.safeCurrencySeeded=true;return true;
}
export function resetOpeningLoadout(s){
 if(!s.opening)return;const board=s.boards[forestLevel],{start,merchant,forage,merchantId}=s.opening,supplies=s.opening.supplies??19,bag=s.opening.bags??18;
 for(const id of s.opening.safe){const t=board[id];t.gold=0;t.food=false;t.flask=null;t.key=false;t.weapon=0;t.armor=0;t.spell=0;t.bags=[];t.stash=[];delete t.hiddenGold;delete t.keyedPassage;delete t.forestDock;t.waterFeature=null;}
 for(const p of s.players){p.gold=0;p.bags=[];p.starterBag=0;p.handCarry=2;p.openingDone=false;p.forageBagFound=false;p.wildsUnlocked=false;p.spawn=start;}
 board[forage].stash=Array.from({length:s.players.length*2},()=>({kind:'mushroom',contents:'common',known:true}));board[forage].food=true;board[supplies].food=true;board[supplies].stash=Array.from({length:s.players.length},()=>({kind:'flask',contents:'healing-potion',known:true}));board[supplies].stash.push(...Array.from({length:s.players.length*2},()=>({kind:'mushroom',contents:'common',known:true})));board[bag].bags=Array.from({length:s.players.length},()=>({capacity:12,contents:[{kind:'food'},{kind:'food'}]}));
 const seller=s.merchants.find(n=>n.id===merchantId);seller.introMerchant=true;seller.inventory.bags.push({capacity:8,contents:Array.from({length:s.players.length},()=>({kind:'bag',capacity:6}))});seller.inventory.bags.push({capacity:s.players.length*3,contents:Array.from({length:s.players.length*3},()=>({kind:'flask',contents:'healing-potion',known:true}))});const vendor=s.merchants.find(n=>n.villageVendor);if(vendor)vendor.inventory.bags.push({capacity:s.players.length*4,contents:Array.from({length:s.players.length*4},()=>({kind:'flask',contents:'healing-potion',known:true}))});
 seedSafeCurrency(s);
 if(s.opening.rotatingHub){
   // Finite hidden training treasure. No hazard is ever seeded in a safe clearing.
   board[s.opening.coins].hiddenGold=s.players.length*2;
 }
 s.log=['You begin empty-handed in a quiet clearing. Turn its trail to reach the traveling merchant.'];
}
export const introWords="Roaming merchant: No bag? Forage these safe clearings for a bag, arms, mushrooms and coins. Return equipped; one mushroom or coin opens the wilds. Turn thy own hex to align trails. Attacks and weapon changes cost a turn each. Beware unknown flasks. We of the Merchants' Guild roam. Good luck, traveler!";
// If another traveler turned the merchant hub, the player may ask the
// merchant to align the shared return road and enter in the same transaction.
// The player must first align their own spoke, and never turns a remote hex.
export function merchantReturnAction(s,p){
 const o=s.opening;if(!s.freeRotation||!o?.rotatingHub||p.level!==forestLevel||p.pos===o.merchant||!o.safe.includes(p.pos))return null;
 const board=s.boards[forestLevel],d=direction(p.pos,o.merchant);
 if(!d||!(rotateMask(board[p.pos].mask,board[p.pos].rotation)&d.bit)||open(board,p.pos,o.merchant))return null;
 return {kind:'merchant-return',to:o.merchant};
}
export function alignMerchantReturn(s,p){
 const a=merchantReturnAction(s,p);if(!a)throw Error('No merchant return request available.');
 const hub=s.boards[forestLevel][a.to],d=direction(p.pos,a.to);
 const rotation=Array.from({length:6},(_,i)=>i).find(i=>rotateMask(hub.mask,i)&d.back);
 if(rotation===undefined)throw Error('No return road.');hub.rotation=rotation;return a.to;
}
export function guidedActions(s,p){
 if(!s.opening||p.level!==forestLevel)return null;
 const {start,merchant,merchantId}=s.opening,board=s.boards[forestLevel];
 if(p.pos===start){const a=[{kind:'end'}];if(!p.openingDone)a.push({kind:'skip-intro'});if(open(board,start,merchant))a.push({kind:'move',to:merchant});if(s.freeRotation||!open(board,start,merchant))a.push({kind:'rotate',to:start,dir:1});const back=merchantReturnAction(s,p);if(back)a.push(back);return a;}
 if(p.pos===merchant&&!p.openingDone){const a=[{kind:'end'},{kind:'talk-merchant',target:merchantId}];if(open(board,merchant,start))a.push({kind:'move',to:start});return a;}
 return null;
}
// No player can rotate the hub out from under a player using a safe spoke.
export function canRotateOpeningHub(s,p){
 const o=s.opening;
 return !!o?.rotatingHub&&p.level===forestLevel&&p.pos===o.merchant&&p.openingDone&&
  !s.players.some(q=>q.level===forestLevel&&o.safe.includes(q.pos)&&q.pos!==o.merchant);
}
export function restrictOpeningActions(s,p,actions){
 if(!s.opening||p.level!==forestLevel)return actions;const {start,merchant,forage}=s.opening;
 const back=merchantReturnAction(s,p);if(back)actions=[...actions,back];
 return actions.filter(a=>{
  if(['move','embark-river','sneak-guard'].includes(a.kind)&&s.opening.safe.includes(p.pos)!==s.opening.safe.includes(a.to))return false;
  if(a.kind==='rotate'&&(s.opening.safe.includes(a.to)||s.opening.safe.includes(p.pos)))
   return s.freeRotation?a.to===p.pos:canRotateOpeningHub(s,p)&&a.to===merchant;
  // The hub can turn freely. Do not let its last occupant abandon another
  // adventurer on a disconnected training spoke: align their return first.
  if(!s.homeTerritoryLevel&&s.freeRotation&&s.opening.rotatingHub&&p.pos===merchant&&['move','enter-wilds'].includes(a.kind)&&
     !s.players.some(q=>q.id!==p.id&&q.level===forestLevel&&q.pos===merchant)){
   const stranded=s.players.some(q=>q.id!==p.id&&q.level===forestLevel&&s.opening.safe.includes(q.pos)&&q.pos!==merchant&&
       (a.kind==='enter-wilds'||q.pos!==a.to));
   if(stranded)return false;
  }
  if(s.opening.layout!=='hub'&&a.kind==='move'&&p.pos===merchant&&![start,forage].includes(a.to))return false;
  if(a.kind==='move'&&a.to===start&&p.pos!==merchant)return false;
  if(s.opening.layout!=='hub'&&a.kind==='move'&&a.to===merchant&&![start,forage].includes(p.pos))return false;
  return true;
 });
}
export const equippedForWilds=p=>p.bags.length>0&&(['mage','healer'].includes(p.role)?p.spell>0:p.weapon>0);
/** Purpose: private-home campaigns require payment; older campaigns retain their equipment gate. Arguments: state (object), player (object). Return: boolean. */
export const mayPayWilds=(s,p)=>!!s.homeTerritoryLevel||equippedForWilds(p);
export const needsForestCure=p=>p.venom&&!p.flasks.some(x=>x?.known===true&&x.contents==='healing-potion');
function hubOpeningBotAction(s,p,actions){
 const o=s.opening,{start,merchant,forage,supplies,coins,bags,merchantId}=o;
 const find=kind=>actions.find(a=>a.kind===kind),go=to=>actions.find(a=>a.kind==='move'&&a.to===to),route=to=>p.pos===to?null:p.pos===merchant?(go(to)||find('rotate')||find('end')):(go(merchant)||find('merchant-return')||find('rotate')||find('end'));
 if(p.pos===start)return go(merchant)||find('merchant-return')||find('rotate');
 if(p.pos===merchant&&!p.openingDone)return find('talk-merchant');
 // Bots assist a waiting player on a different training spoke before pursuing
 // their own objective. They cannot turn a hub they do not occupy.
 if(s.freeRotation&&p.pos===merchant){
  const waiting=s.players.find(q=>q.id!==p.id&&q.level===forestLevel&&o.safe.includes(q.pos)&&q.pos!==merchant);
  if(waiting)return go(waiting.pos)?find('end'):find('rotate')||find('end');
 }
 if(!o.safe.includes(p.pos))return p.pos===o.wilds&&p.wildsUnlocked&&needsForestCure(p)?find('return-safe'):null;
 const cure=p.venom&&actions.find(a=>a.kind==='combat-recover'&&a.give==='potion');if(cure)return cure;
 if(p.wildsUnlocked&&needsForestCure(p)){
  const vendor=s.merchants.find(n=>n.villageVendor),first=s.merchants.find(n=>n.id===merchantId);
  const potion=n=>n&&marketGoods(n,true).find(x=>x.item.kind==='flask'&&x.item.known&&x.item.contents==='healing-potion');
  if(p.pos===supplies&&s.boards[6][supplies].stash.some(i=>i.kind==='flask'&&i.known)){const c=find('collect');if(c)return c;}
  const seller=p.pos===merchant?first:p.pos===supplies?vendor:null,stock=potion(seller);
  if(seller){
   const commit=find('market-commit');if(commit)return commit;
   // A quote may be unaffordable; cancel it before gathering currency or selling.
   const cancel=find('market-cancel');if(cancel)return cancel;
   const common=p.mushrooms.some(x=>x.known===true&&x.contents==='common');
   if(stock&&(common||p.gold>0)){const quote=actions.find(a=>a.kind===(common?'market-ask':'market-ask-gold')&&a.give===stock.key);if(quote)return quote;}
   if(stock&&!common&&p.gold===0&&marketFunds(seller,true)>0){
    // Sell ordinary provisions or spare treasure, never the quest's sigil.
    for(const give of ['gem','ale','food','mana-crystal','torch']){if(give==='food'&&p.food<2)continue;const sale=actions.find(a=>a.kind==='market-sell'&&a.give===give);if(sale)return sale;}
   }
   const work=find('work-for-antidote');if(work)return work;
   if(stock&&!common&&p.gold===0){const c=find('collect');if(c)return c;const search=find('search-cache');if(search&&s.boards[forestLevel][p.pos].hiddenGold)return search;
    const target=[coins,bags,forage,supplies].find(id=>id!==p.pos&&(s.boards[forestLevel][id].gold||s.boards[forestLevel][id].hiddenGold||s.boards[forestLevel][id].stash.some(i=>i.kind==='mushroom'&&i.known&&i.contents==='common')));if(target!=null)return route(target)||find('end');
   }
  }
  if(!p.gold&&!p.mushrooms.some(x=>x.known===true&&x.contents==='common')){const c=find('collect');if(c)return c;const search=find('search-cache');if(search&&s.boards[forestLevel][p.pos].hiddenGold)return search;}
  if(potion(vendor)||s.boards[6][supplies].stash.some(i=>i.kind==='flask'&&i.known))return route(supplies)||find('end');
  if(potion(first))return route(merchant)||find('end');
 }
 if(p.wildsUnlocked)return p.pos===merchant?find('enter-wilds'):route(merchant);
 if(!p.forageBagFound)return p.pos===forage?find('forage-bag'):route(forage);
 if(!equippedForWilds(p))return find('equip-spare-weapon')||(p.pos===forage?find('collect'):route(forage));
 if(!p.bags.includes(12)){const b=find('collect-bag');if(p.pos===bags&&b)return b;if(s.boards[6][bags].bags.length)return route(bags);}
 const money=p.gold>0||p.mushrooms.some(m=>m.known&&m.contents==='common');
 if(!money){const c=find('collect');if(c)return c;const target=[coins,supplies,bags,forage].find(id=>s.boards[6][id].gold||s.boards[6][id].stash.some(i=>i.kind==='mushroom'&&i.known&&i.contents==='common'));return target!=null?route(target):find('end');}
 return p.pos===merchant?find('pay-wilds'):route(merchant);
}
export function openingBotAction(s,p,actions){
 if(s.opening?.layout==='hub'&&p.level===forestLevel)return hubOpeningBotAction(s,p,actions);
 if(!s.opening||p.level!==forestLevel)return null;
 const {start,merchant,forage,merchantId}=s.opening;
 if(p.pos===start)return actions.find(a=>a.kind==='move'&&a.to===merchant)||actions.find(a=>a.kind==='rotate'&&a.to===start);
 if(p.pos===merchant&&!p.openingDone)return actions.find(a=>a.kind==='talk-merchant'&&a.target===merchantId);
 if(p.wildsUnlocked&&needsForestCure(p)){
  if(p.pos===s.opening.wilds){const back=actions.find(a=>a.kind==='return-safe');if(back)return back;}
  if(p.pos===merchant){
   const n=s.merchants.find(m=>m.id===merchantId&&m.pos===merchant),commit=actions.find(a=>a.kind==='market-commit');if(commit)return commit;
   const cancel=actions.find(a=>a.kind==='market-cancel');if(cancel)return cancel;
   const stock=n&&marketGoods(n,true).find(x=>x.item.kind==='flask'&&x.item.known&&x.item.contents==='healing-potion');
   if(stock){const quote=actions.find(a=>a.kind==='market-ask'&&a.give===stock.key&&p.mushrooms.some(m=>m.known&&m.contents==='common'))||actions.find(a=>a.kind==='market-ask-gold'&&a.give===stock.key&&p.gold>0);if(quote)return quote;}
   if(s.merchants.some(n=>n.villageVendor&&marketGoods(n,true).some(x=>x.item.kind==='flask'&&x.item.known&&x.item.contents==='healing-potion'))||s.boards[6][19].stash.some(i=>i.kind==='flask'&&i.known||i.kind==='mushroom'&&i.known&&i.contents==='common'))return actions.find(a=>a.kind==='move'&&a.to===forage)||actions.find(a=>a.kind==='rotate'&&a.to===forage)||null;
  }
  if(p.pos===forage)return actions.find(a=>a.kind==='move'&&a.to===19)||actions.find(a=>a.kind==='rotate'&&a.to===19)||actions.find(a=>a.kind==='rotate'&&a.to===forage)||null;
  if(p.pos===19){
   const collect=actions.find(a=>a.kind==='collect');if(collect)return collect;
   const n=s.merchants.find(m=>m.villageVendor&&m.pos===19),commit=actions.find(a=>a.kind==='market-commit');if(commit)return commit;
   const cancel=actions.find(a=>a.kind==='market-cancel');if(cancel)return cancel;
   const stock=n&&marketGoods(n,true).find(x=>x.item.kind==='flask'&&x.item.known&&x.item.contents==='healing-potion');
   if(stock){const quote=actions.find(a=>a.kind==='market-ask'&&a.give===stock.key&&p.mushrooms.some(m=>m.known&&m.contents==='common'))||actions.find(a=>a.kind==='market-ask-gold'&&a.give===stock.key&&p.gold>0);if(quote)return quote;
    const sale=actions.find(a=>a.kind==='market-sell'&&['gem','flask','ale','food','mushroom'].includes(a.give));if(sale)return sale;
   }
  }
 }
 if(p.venom&&p.flasks.some(x=>x?.known===true&&x.contents==='healing-potion')){const cure=actions.find(a=>a.kind==='combat-recover'&&a.give==='potion');if(cure)return cure;}
 if(p.pos===merchant){const portal=actions.find(a=>a.kind==='enter-wilds')||actions.find(a=>a.kind==='pay-wilds');if(portal)return portal;}
 if(p.pos===merchant&&!p.forageBagFound){const move=actions.find(a=>a.kind==='move'&&a.to===forage);if(move)return move;return actions.find(a=>a.kind==='rotate'&&a.to===forage);}
 if(p.pos===forage&&!p.forageBagFound)return actions.find(a=>a.kind==='forage-bag');
 const gear=['mage','healer'].includes(p.role)?p.spell:p.weapon;
 if(!gear){const equip=actions.find(a=>a.kind==='equip-spare-weapon');if(equip)return equip;}
 if(p.pos===forage&&!gear){const collect=actions.find(a=>a.kind==='collect');if(collect)return collect;}
 if(!p.bags.includes(12)){
  if(p.pos===forage)return actions.find(a=>a.kind==='move'&&a.to===19)||actions.find(a=>a.kind==='rotate'&&a.to===19)||actions.find(a=>a.kind==='rotate'&&a.to===forage)||null;
  if(p.pos===19){const collect=actions.find(a=>a.kind==='collect'),tile=s.boards[6][19];if(collect&&(tile.food||tile.stash.some(x=>x.kind==='flask'&&x.known)))return collect;return actions.find(a=>a.kind==='move'&&a.to===18)||actions.find(a=>a.kind==='rotate'&&a.to===18)||actions.find(a=>a.kind==='rotate'&&a.to===19)||null;}
  if(p.pos===18){const bag=actions.find(a=>a.kind==='collect-bag');if(bag)return bag;}
 }
 if(equippedForWilds(p)&&!p.wildsUnlocked){
  if(p.pos===18){const b=actions.find(a=>a.kind==='collect-bag');if(b)return b;const collect=actions.find(a=>a.kind==='collect');if(collect&&s.boards[6][18].stash.some(i=>i.kind==='food'))return collect;}
  if(p.pos===19){const t=s.boards[6][19],c=actions.find(a=>a.kind==='collect');if(c&&(t.food||t.stash.some(i=>i.kind==='flask'&&i.known)||!p.mushrooms?.some(m=>m.known&&m.contents==='common')))return c;}
  const back={18:19,19:14,14:13}[p.pos];
  if(back!=null){const m=actions.find(a=>a.kind==='move'&&a.to===back);if(m)return m;const d=direction(p.pos,back),board=s.boards[6];if(d){const cell=!(rotateMask(board[p.pos].mask,board[p.pos].rotation)&d.bit)?p.pos:back;const a=actions.find(x=>x.kind==='rotate'&&x.to===cell);if(a)return a;}}
  if(p.pos===merchant)return actions.find(a=>a.kind==='pay-wilds')||actions.find(a=>a.kind==='move'&&a.to===forage);
 }
 if(p.wildsUnlocked&&s.opening.safe.includes(p.pos)){
  const back={18:19,19:14,14:13}[p.pos];if(back!=null){const move=actions.find(a=>a.kind==='move'&&a.to===back);if(move)return move;const d=direction(p.pos,back),board=s.boards[6];if(d){const cell=!(rotateMask(board[p.pos].mask,board[p.pos].rotation)&d.bit)?p.pos:back;const a=actions.find(x=>x.kind==='rotate'&&x.to===cell);if(a)return a;}}
 }
 if(p.pos===merchant&&p.wildsUnlocked)return actions.find(a=>a.kind==='enter-wilds');
 return null;
}