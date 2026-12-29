import {canReceive,receive,removeItem} from './inventory.js'
export const armorNames=['Unarmored','Leather','Chain mail','Scale mail','Plate']
const prices=[0,3,7,13,22]
export function armorActions(s,p){
 if(p.bot||p.level===0||p.pos!==12&&!s.merchants.some(n=>n.level===p.level&&n.pos===p.pos))return []
 const actions=[]
 const unlocked=s.monsters.some(m=>m.level===3&&m.miniBoss&&m.defeated)?4:s.dragonPuzzle.solved?3:2
 const credit=rank=>Math.floor(prices[rank]/2)
 if(p.armor)actions.push({kind:'sell-armor',give:'equipped-armor',price:credit(p.armor),label:armorNames[p.armor]})
 if(p.spareArmor.length)actions.push({kind:'sell-armor',give:'armor',price:credit(p.spareArmor[0]),label:armorNames[p.spareArmor[0]]})
 for(let rank=Math.max(p.armor,...p.spareArmor)+1;rank<=Math.min(unlocked,p.race==='Halfling'?1:4);rank++){
  const price=prices[rank],item={kind:'armor',rank},label=armorNames[rank]
  if(p.gold>=price&&canReceive(p,item))actions.push({kind:'buy-armor',to:rank,price,label})
  if(p.armor){
   const cost=price-credit(p.armor)
   if(p.gold>=cost&&canReceive({...p,armor:0},item))actions.push({kind:'trade-armor',to:rank,price:cost,label})
  }
 }
 return actions
}
export function dealArmor(p,a){
 if(a.kind==='sell-armor'){removeItem(p,a.give);p.gold+=a.price;return}
 if(a.kind==='trade-armor')p.armor=0
 p.gold-=a.price
 if(!receive(p,{kind:'armor',rank:a.to}))throw Error('Cannot carry armor')
}
