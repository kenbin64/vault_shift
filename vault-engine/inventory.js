/** Deterministic equipment, mass and bag-slot constraints. No AI judges capacity. */
import {validSigil} from './sigil.js';
export const SMALL_BAG_SLOTS=6, LARGE_BAG_SLOTS=12, PERSONAL_BAG_UNITS=4;
export function bagSize(capacity){return Number(capacity)>6?LARGE_BAG_SLOTS:SMALL_BAG_SLOTS;}
function bagUnitsFor(capacity){return bagSize(capacity)===LARGE_BAG_SLOTS?2:1;}
function personalBags(p){
 const bags=(p.bags||[]).map(bagSize);
 if((p.starterBag??6)>0)bags.unshift(bagSize(p.starterBag??6));
 return bags;
}
function bagDropIndex(p,kind){
 const sacks=p.bags||[],size=kind==='small-bag'?SMALL_BAG_SLOTS:kind==='large-bag'?LARGE_BAG_SLOTS:null;
 return size===null?sacks.length-1:sacks.findLastIndex(x=>bagSize(x)===size);
}
export const isMagic=p=>p.role==='mage'||p.role==='healer';
export const weaponStrength=rank=>rank>0?8+rank*2:0;
export const weaponMax=rank=>40+rank*16;
export const shieldMax=rank=>5+rank*4;
export const weaponCondition=p=>p.weapon?(p.weaponIntegrity??weaponMax(p.weapon)):0;
export const shieldCondition=p=>p.shield?(p.shieldIntegrity??shieldMax(p.shield)):0;
const spareConditions=p=>{p.spareWeaponIntegrity??=[];while(p.spareWeaponIntegrity.length<p.spareWeapons.length)p.spareWeaponIntegrity.push(null);return p.spareWeaponIntegrity;};
export function equipSpareWeapon(p,index=null){
 if(isMagic(p)||!p.spareWeapons.length)return false;
 const i=index==null?p.spareWeapons.findIndex(rank=>p.maxStrength>=weaponStrength(rank)):index;if(!Number.isInteger(i)||i<0||i>=p.spareWeapons.length||p.maxStrength<weaponStrength(p.spareWeapons[i]))return false;
 const conditions=spareConditions(p),rank=p.spareWeapons.splice(i,1)[0],condition=conditions.splice(i,1)[0]??weaponMax(rank);
 if(p.weapon){p.spareWeapons.push(p.weapon);conditions.push(weaponCondition(p));}
 p.weapon=rank;p.weaponIntegrity=condition;p.questWeapon=null;return true;
}
export function equipSpareShield(p,index=0){
 if(!Number.isInteger(index)||index<0||index>=(p.spareShields?.length||0))return false;const next=p.spareShields.splice(index,1)[0];
 if(p.shield)p.spareShields.push({rank:p.shield,condition:shieldCondition(p)});
 p.shield=next.rank;p.shieldIntegrity=next.condition??shieldMax(next.rank);return true;
}
export function equipSpareArmor(p,index=0){
 if(!Number.isInteger(index)||index<0||index>=(p.spareArmor?.length||0)||p.race==='Halfling'&&p.spareArmor[index]>1)return false;
 const rank=p.spareArmor.splice(index,1)[0];if(p.armor)p.spareArmor.push(p.armor);p.armor=rank;return true;
}
export function equipSpareHelmet(p,index=0){
 if(!Number.isInteger(index)||index<0||index>=(p.spareHelmets?.length||0)||p.race==='Halfling'&&p.spareHelmets[index]>1)return false;
 const rank=p.spareHelmets.splice(index,1)[0];if(p.helmet)p.spareHelmets.push(p.helmet);p.helmet=rank;return true;
}
export function itemWeight(item){
  switch(item.kind){
    case 'relic':return .15*(item.qty??1);
    case 'weapon':return item.light?.75+.3*(item.rank||1):1+(item.rank||1);
    case 'armor':return 1+(item.rank||1)*.8;
    case 'helmet':return .65+(item.rank||1)*.35;
    case 'shield':return 1+(item.rank||1)*.65;
    case 'spell':return .25;
    case 'food':return .65;
    case 'ale':return .8;
    case 'gem':return .15;
    case 'sigil':return .15;
    case 'fishing-rod':return 1.1;
    case 'fishing-bait':return .1;
    case 'tackle-bag':return .65;
    case 'stored-fish':return .65;
    case 'turn-token':case 'scry-relic':case 'mana-crystal':case 'pixie-dust':return .1;
    case 'mushroom':return .25;
    case 'torch':return .65;
    case 'flint':return .2;
    case 'flask':return .8;
    case 'key':return .2;
    case 'bag':return .5+bagSize(item.capacity)*.1;
    default:throw new Error('Unknown inventory item');
  }
}
function slotItems(p){
  const weapons=p.spareWeapons||[],spells=p.spareSpells||[],armor=p.spareArmor||[],ordinal={};
  return [
    ...weapons.map((rank,index)=>({kind:'weapon',rank,condition:p.spareWeaponIntegrity?.[index]??weaponMax(rank)})),...spells.map(rank=>({kind:'spell',rank})),...armor.map(rank=>({kind:'armor',rank})),...(p.spareHelmets||[]).map(rank=>({kind:'helmet',rank})),...(p.spareShields||[]).map(item=>({kind:'shield',rank:item.rank,condition:item.condition})),
    ...Array.from({length:p.fishingRods||0},()=>({kind:'fishing-rod'})),...Array.from({length:p.fishingBait||0},()=>({kind:'fishing-bait'})),...Array.from({length:p.pixieDust||0},()=>({kind:'pixie-dust'})),...Array.from({length:p.turnTokens||0},()=>({kind:'turn-token'})),...Array.from({length:p.scryRelics||0},()=>({kind:'scry-relic'})),...Array.from({length:p.manaCrystals||0},()=>({kind:'mana-crystal'})),...(p.sigils||[]).map(symbol=>({kind:'sigil',symbol})),...Array.from({length:p.ale||0},()=>({kind:'ale'})),...Array.from({length:p.food},(_,i)=>({kind:'food',...(p.foodQuality?.[i]==='fine'?{quality:'fine'}:{})})),...p.flasks.map(x=>({kind:'flask',...(x?.known===true?{known:true,contents:x.contents}:{})})),...(p.mushrooms||[]).map(x=>({kind:'mushroom',...(x?.known===true?{known:true,contents:x.contents}:{})})),...Array.from({length:p.gems||0},()=>({kind:'gem'})),...(p.torches||[]).map(x=>({kind:'torch',fuel:x.fuel})),...Array.from({length:p.flint||0},()=>({kind:'flint'})),...Array.from({length:p.keys},()=>({kind:'key'})),
    ...(p.gold?[{kind:'relic',qty:p.gold}]:[])
  ].map(item=>({...item,index:ordinal[item.kind]=(ordinal[item.kind]??-1)+1}));
}
export function inventoryStats(p){
  const bags=personalBags(p),items=slotItems(p);
  const equipped=[...(p.activeTorch?[{kind:'torch'}]:[]),...(p.weapon?[{kind:'weapon',rank:p.weapon,light:p.race==='Halfling'}]:[]),...(p.spell?[{kind:'spell',rank:p.spell}]:[]),...(p.armor?[{kind:'armor',rank:p.armor}]:[]),...(p.helmet?[{kind:'helmet',rank:p.helmet}]:[]),...(p.shield?[{kind:'shield',rank:p.shield}]:[])];
  const tackle=p.tackleBag?[{kind:'tackle-bag'},...Array.from({length:p.fishingCatch||0},()=>({kind:'stored-fish'}))]:[];
  const total=[...items,...equipped,...tackle,...bags.map(capacity=>({kind:'bag',capacity}))].reduce((sum,item)=>sum+itemWeight(item),0);
  const weight=Math.round(total*100)/100,weightLimit=p.strength*2,slots=items.length,bagUnits=bags.reduce((sum,capacity)=>sum+bagUnitsFor(capacity),0),slotLimit=Math.min(PERSONAL_BAG_UNITS*SMALL_BAG_SLOTS,bags.length?bags.reduce((sum,capacity)=>sum+capacity,0):(p.handCarry||0));
  return {weight,weightLimit,slots,slotLimit,bags:bags.length,bagUnits,maxBagUnits:PERSONAL_BAG_UNITS,smallBags:bags.filter(x=>x===SMALL_BAG_SLOTS).length,largeBags:bags.filter(x=>x===LARGE_BAG_SLOTS).length,overweight:weight>weightLimit+1e-9||slots>slotLimit};
}
// Physical bag capacities are real; item addresses are a deterministic view of
// the existing pooled slots, not saved player-controlled placement. No mutation.
export function belongingsView(p){
 const items=slotItems(p),load=inventoryStats(p),physical=personalBags(p);
 let offset=0,remaining=load.slotLimit,bagOffset=0;
 const bags=physical.map((capacity,index)=>{
  const starter=index===0&&(p.starterBag??6)>0,id=starter?'starter':'bag-'+(++bagOffset),usable=Math.min(capacity,remaining);
  const contents=items.slice(offset,offset+usable);offset+=usable;remaining-=usable;
  return {id,starter,capacity,usable,slots:contents.length,items:contents};
 });
 const hands=physical.length?null:{capacity:load.slotLimit,items:items.slice(0,load.slotLimit)};
 if(hands)offset=load.slotLimit;
 const tackle=p.tackleBag?{capacity:6,items:Array.from({length:p.fishingCatch||0},(_,index)=>({kind:'stored-fish',index}))}:null;
 return {bags,hands,tackle,overflow:items.slice(offset)};
}
function put(p,item){
  switch(item.kind){
    case 'weapon':
      if(p.maxStrength<weaponStrength(item.rank))return false;
      {
        const conditions=spareConditions(p),condition=item.condition??weaponMax(item.rank);
        p.spareWeapons.push(item.rank);conditions.push(condition);
      }
      return true;
    case 'spell':
      if(!isMagic(p)||item.rank<=p.spell)p.spareSpells.push(item.rank);
      else{if(p.spell)p.spareSpells.push(p.spell);p.spell=item.rank;}
      return true;
    case 'armor':
      p.spareArmor.push(item.rank);
      return true;
    case 'helmet':{p.spareHelmets??=[];p.spareHelmets.push(item.rank);return true;}
    case 'shield':{
      p.spareShields??=[];const condition=item.condition??shieldMax(item.rank);
      p.spareShields.push({rank:item.rank,condition});return true;
    }
    case 'food':{p.foodQuality??=[];while(p.foodQuality.length<p.food)p.foodQuality.push(null);p.foodQuality.push(item.quality??null);p.food++;return true;}
    case 'fishing-rod':p.fishingRods=(p.fishingRods||0)+1;return true;
    case 'fishing-bait':p.fishingBait=(p.fishingBait||0)+1;return true;
    case 'tackle-bag':if(p.tackleBag)return false;p.tackleBag=true;return true;
    case 'stored-fish':if(!p.tackleBag||(p.fishingCatch||0)>=6)return false;p.fishingCatch=(p.fishingCatch||0)+1;return true;
    case 'pixie-dust':p.pixieDust=(p.pixieDust||0)+1;return true;
    case 'turn-token':p.turnTokens=(p.turnTokens||0)+1;return true;
    case 'scry-relic':p.scryRelics=(p.scryRelics||0)+1;return true;
    case 'mana-crystal':p.manaCrystals=(p.manaCrystals||0)+1;return true;
    case 'sigil':if(!validSigil(item.symbol))return false;(p.sigils??=[]).push(item.symbol);return true;
    case 'gem':p.gems=(p.gems||0)+1;return true;
    case 'ale':p.ale=(p.ale||0)+1;return true;
    case 'mushroom':p.mushrooms??=[];p.mushrooms.push({contents:item.contents,source:item.source??null,...(item.known===true?{known:true}:{})});return true;
    case 'torch':p.torches??=[];p.torches.push({fuel:Math.max(0,item.fuel??80)});return true;
    case 'flint':p.flint=(p.flint||0)+1;return true;
    case 'flask':p.flasks.push(item.known===true?{contents:item.contents,known:true,...(item.source?{source:item.source}:{})}:item.source?{contents:item.contents,source:item.source}:item.contents);return true;
    case 'key':p.keys++;return true;
    case 'bag':p.bags??=[];p.bags.push(bagSize(item.capacity));return true;
    case 'relic':p.gold+=item.qty??1;return true;
    default:return false;
  }
}
export function receiveBlock(p,item){
  if(item.kind==='bag'&&inventoryStats(p).bagUnits+bagUnitsFor(item.capacity)>PERSONAL_BAG_UNITS)return 'bag-limit';
  const next=structuredClone(p);
  if(!put(next,item))return item.kind==='weapon'?'strength':'unavailable';
  const load=inventoryStats(next);
  if(load.slots>load.slotLimit)return 'bag-full';
  if(load.weight>load.weightLimit+1e-9)return 'too-heavy';
  return null;
}
export function canReceive(p,item){return receiveBlock(p,item)===null;}

export function receive(p,item){
  if(!canReceive(p,item))return false;
  return put(p,item);
}
export function peekDrop(p,kind){
  if(kind==='sigil'||kind.startsWith('sigil:')){const symbol=kind==='sigil'?p.sigils?.[0]:kind.slice(6);return p.sigils?.includes(symbol)?{kind:'sigil',symbol}:null;}
  switch(kind){
    case 'fishing-rod':return p.fishingRods?{kind:'fishing-rod'}:null;
    case 'fishing-bait':return p.fishingBait?{kind:'fishing-bait'}:null;
    case 'tackle-bag':return p.tackleBag&&!p.fishingCatch?{kind:'tackle-bag'}:null;
    case 'stored-fish':return p.fishingCatch?{kind:'stored-fish',quality:'fine'}:null;
    case 'pixie-dust':return p.pixieDust?{kind:'pixie-dust'}:null;
    case 'turn-token':return p.turnTokens?{kind:'turn-token'}:null;
    case 'scry-relic':return p.scryRelics?{kind:'scry-relic'}:null;
    case 'mana-crystal':return p.manaCrystals?{kind:'mana-crystal'}:null;
    case 'food':return p.food?{kind:'food',...(p.foodQuality?.[0]?{quality:p.foodQuality[0]}:{})}:null;
    case 'ale':return p.ale?{kind:'ale'}:null;
    case 'gem':return p.gems?{kind:'gem'}:null;
    case 'mushroom':return p.mushrooms?.length?{kind:'mushroom',...p.mushrooms[0]}:null;
    case 'torch':return p.torches?.length?{kind:'torch',fuel:p.torches[0].fuel}:null;
    case 'equipped-torch':return p.activeTorch?{kind:'torch',fuel:p.activeTorch.fuel}:null;
    case 'flint':return p.flint?{kind:'flint'}:null;
    case 'flask':return p.flasks.length?{kind:'flask',...(typeof p.flasks[0]==='string'?{contents:p.flasks[0]}:p.flasks[0])}:null;
    case 'key':return p.keys?{kind:'key'}:null;
    case 'weapon':return p.spareWeapons.length?{kind:'weapon',rank:p.spareWeapons[0],...(p.spareWeaponIntegrity?.[0]!=null?{condition:p.spareWeaponIntegrity[0]}:{})}:null;
    case 'spell':return p.spareSpells.length?{kind:'spell',rank:p.spareSpells[0]}:null;
    case 'armor':return p.spareArmor.length?{kind:'armor',rank:p.spareArmor[0]}:null;
    case 'equipped-weapon':return p.weapon?{kind:'weapon',rank:p.weapon,condition:weaponCondition(p)}:null;
    case 'shield':return p.spareShields?.length?{kind:'shield',...p.spareShields[0]}:null;
    case 'equipped-shield':return p.shield?{kind:'shield',rank:p.shield,condition:shieldCondition(p)}:null;
    case 'equipped-spell':return p.spell?{kind:'spell',rank:p.spell}:null;
    case 'equipped-armor':return p.armor?{kind:'armor',rank:p.armor}:null;
    case 'helmet':return p.spareHelmets?.length?{kind:'helmet',rank:p.spareHelmets[0]}:null;
    case 'equipped-helmet':return p.helmet?{kind:'helmet',rank:p.helmet}:null;
    case 'relic':return p.gold?{kind:'relic',qty:1}:null;
    case 'bag':case 'small-bag':case 'large-bag':{
      const index=bagDropIndex(p,kind);if(index<0)return null;
      const test=structuredClone(p),[capacity]=test.bags.splice(index,1);
      const load=inventoryStats(test);
      return load.slots<=load.slotLimit?{kind:'bag',capacity:bagSize(capacity),contents:[]}:null;
    }
    default:return null;
  }
}
export function removeItem(p,kind){
  const item=peekDrop(p,kind);if(!item)return null;
  if(item.kind==='sigil'){p.sigils.splice(p.sigils.indexOf(item.symbol),1);return item;}
  switch(kind){
    case 'fishing-rod':p.fishingRods--;break;
    case 'fishing-bait':p.fishingBait--;break;
    case 'tackle-bag':p.tackleBag=false;break;
    case 'stored-fish':p.fishingCatch--;break;
    case 'pixie-dust':p.pixieDust--;break;
    case 'turn-token':p.turnTokens--;break;
    case 'scry-relic':p.scryRelics--;break;
    case 'mana-crystal':p.manaCrystals--;break;
    case 'food':p.food--;p.foodQuality?.shift();break;
    case 'gem':p.gems--;break;
    case 'ale':p.ale--;break;
    case 'mushroom':p.mushrooms.shift();break;
    case 'torch':p.torches.shift();break;
    case 'equipped-torch':p.activeTorch=null;break;
    case 'flint':p.flint--;break;
    case 'flask':p.flasks.shift();break;
    case 'key':p.keys--;break;
    case 'weapon':p.spareWeapons.shift();p.spareWeaponIntegrity?.shift();break;
    case 'spell':p.spareSpells.shift();break;
    case 'armor':p.spareArmor.shift();break;
    case 'equipped-weapon':p.weapon=0;p.weaponIntegrity=0;break;
    case 'shield':p.spareShields.shift();break;
    case 'equipped-shield':p.shield=0;p.shieldIntegrity=0;break;
    case 'equipped-spell':p.spell=0;break;
    case 'equipped-armor':p.armor=0;break;
    case 'helmet':p.spareHelmets.shift();break;
    case 'equipped-helmet':p.helmet=0;break;
    case 'relic':p.gold--;break;
    case 'bag':case 'small-bag':case 'large-bag':p.bags.splice(bagDropIndex(p,kind),1);break;
  }
  return item;
}
export const dropKinds=['fishing-rod','fishing-bait','tackle-bag','stored-fish','food','ale','sigil','turn-token','pixie-dust','scry-relic','mana-crystal','gem','mushroom','flask','torch','equipped-torch','flint','key','weapon','spell','armor','equipped-weapon','equipped-spell','equipped-armor','helmet','equipped-helmet','shield','equipped-shield','relic','bag'];
export const cargoWeight=n=>Math.round(n.cargo.reduce((sum,item)=>sum+itemWeight(item),0)*100)/100;
