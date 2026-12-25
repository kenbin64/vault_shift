import {VaultRoom} from './vault-room.js'
const rooms=new Map()
export function makeRoom(code){
 const clients=new Set(),data=new Map()
 let timer
 const storage={
  get:key=>structuredClone(data.get(key)),put:(key,value)=>data.set(key,structuredClone(value)),
  delete:key=>data.delete(key),deleteAlarm(){clearTimeout(timer);timer=null;if(!clients.size)rooms.delete(code)},
  setAlarm(time){clearTimeout(timer);timer=setTimeout(()=>room.alarm().catch(console.error),Math.max(1,time-Date.now()))}
 }
 const room=new VaultRoom({storage,getWebSockets:()=>[...clients]}, {})
 return {clients,room,arm(){if(!timer)storage.setAlarm(Date.now()+60000)}}
}
