import {readiness} from './character.js';
export const dancers=['Violet','Orion','Celeste','Florian','Iris','Leander']
export const masks=[{price:2,name:'Velvet'},{price:5,name:'Silver'},{price:9,name:'Imperial'}]
export function acceptance(tier,i){
 return [28,40,34,48,30,43][i]+[0,20,42][tier-1]
}
export function invite(s,p,i,now){
 p.invitations=(p.invitations||0)+1
 const guest=s.guests?.[i]
 const condition=guest?Math.round((readiness(guest)-.75)*30):0
 // A guest compares interest with personal reserve. Repeating a request cannot reroll a refusal.
 const interest=acceptance(p.mask,i)+condition
 const reserve=24+Math.round(40*(1-guest.courage))+Math.max(0,8-guest.energy)
 if(guest.hp<=0||interest<reserve){
  p.declinedGuests??=[]
  if(!p.declinedGuests.includes(i))p.declinedGuests.push(i)
  p.ballMessage=dancers[i]+' declines with a bow. '+(p.declinedGuests.length===6?'Return to the seller for a finer mask.':'Invite a different guest or upgrade your mask.')
  p.lastDeclined=i
 }else{
  if(guest)guest.energy=Math.max(0,guest.energy-2)
  p.dance={partner:i,start:now}
  p.ballMessage=dancers[i]+' accepts. Circle together until the music ends.'
 }
}
export const duration=6000
export const cycle=3200
export function aligned(ms){return Math.abs(ms%cycle-cycle/2)<=320}
