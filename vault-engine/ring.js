import {DIRECTIONS} from './public/hex.js'
import {grantQuestWeapon,grantQuestShield} from './equipment-state.js'
export const hub=12
// Six binary switches. The scramble is built from legal taps so it always has an inverse.
export const toggle=(mask,i)=>mask^(1<<i)^(1<<((i+1)%6))^(1<<((i+5)%6))
export function solve(mask){
 const seen=new Set([mask]),queue=[[mask,[]]]
 for(const [value,path] of queue){
  if(!value)return path
  for(let i=0;i<6;i++){const next=toggle(value,i);if(!seen.has(next)){seen.add(next);queue.push([next,[...path,i]])}}
 }
 throw Error('Unreachable ring')
}
export function makeLock(random){
 const rooms=['blade','blade','fall','fairy','reset','jail']
 for(let i=5;i;i--){const j=Math.floor(random()*(i+1));[rooms[i],rooms[j]]=[rooms[j],rooms[i]]}
 return {rooms,turns:rooms.map(()=>1+Math.floor(random()*5)),lights:toggle(toggle(0,Math.floor(random()*6)),Math.floor(random()*6))||63}
}
export function lockActions(s,p){
 const h=p.hex
 if(p.level===1&&!p.blade&&!h.returned&&p.pos===hub)
  return DIRECTIONS.flatMap((_,to)=>[{kind:'search-wall',to}])
 if(p.level!==0||p.pos!==hub)return []
 if(h.wish)return ['gold','health','key','secret'].map(target=>({kind:'fairy-wish',target}))
 if(h.turns.some(Boolean))return DIRECTIONS.map((_,to)=>({kind:'turn-lock',to}))
 return DIRECTIONS.flatMap((_,to)=>h.opened.includes(to)?[]:[{kind:'open-hex',to}])
}
function grant(p){
 grantQuestWeapon(p,'blade');grantQuestShield(p,2)
}
function sacrifice(p){
 for(const key of ['gold','keys','food','turnTokens','scryRelics','manaCrystals','flint','spell','armor','helmet','shield','shieldIntegrity','weapon','relics','weaponIntegrity'])p[key]=0
 for(const key of ['spareWeapons','spareSpells','spareArmor','spareHelmets','spareShields','foodQuality','mushrooms','flasks','torches','bags'])p[key]=[]
 p.questWeapon=null;p.questShieldPending=0;p.starterBag=0;p.spareWeaponConditions=[];p.spareShieldConditions=[];p.activeTorch=null;p.mushroomBuff=null
}
export function resolveLock(s,p,a,{log,travelParty,capturePlayer}){
 const h=p.hex,i=a.to
 const say=text=>{h.message=text;log(s,p.name+' • '+text)}
 if(a.kind==='turn-lock'){
  h.turns[i]=(h.turns[i]+1)%6
  if(!h.turns.some(Boolean)){if(!h.rewarded){p.xp+=3;h.rewarded=true;}s.hexOpen=true;say('All six channels meet. Choose a door.')}
 }else if(a.kind==='search-wall'){
  h.lights=toggle(h.lights,i)
  if(!h.lights){h.returned=true;travelParty(s,p,0,hub);say('A hidden stair leads back to the six doors.')}
  else say('Extinguish every light to reveal the passage.')
 }else if(a.kind==='fairy-wish'){
  h.wish=false
  if(a.target==='secret'){s.tradeOffers=s.tradeOffers.filter(t=>t.from!==p.id&&t.to!==p.id);sacrifice(p);grant(p);say('The enchanted fountain took every possession and gave you the longsword and shield.')}
  if(a.target==='gold'){p.gold+=12;say('The enchanted fountain grants twelve gold.')}
  if(a.target==='health'){p.maxHp+=4;p.hp=p.maxHp;say('The fairy grants four extra health.')}
  if(a.target==='key'){p.keys++;say('The enchanted fountain grants a jail key.')}
 }else if(a.kind==='open-hex'){
  h.opened.push(i)
  const room=s.lock.rooms[i]
  h.results[i]=room
  if(room==='blade'){grant(p);say('longsword and shield found. The stairs are open.')}
  if(room==='fall'){travelParty(s,p,1,hub);say(p.blade?'The floor gives way!':'False floor! Search the six entrance walls for a hidden stair.')}
  if(room==='fairy'){h.wish=true;say('The Queen’s enchanted fountain speaks. Make one wish.')}
  if(room==='jail'){capturePlayer(s,p,true,false);say('Jailed for three turns. A key can free you.')}
  if(room==='reset'){h.turns=[...s.lock.turns];say('Back at the entrance. Reconnect the ring.')}
 }else return false
 s.ap--
 return true
}
