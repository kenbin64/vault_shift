import {VaultRoom} from './vault-room.js'
// Adapter is intentionally injected: browser standalone uses private localStorage;
// the local socket server uses a non-public filesystem directory. Cloudflare uses its DO storage.
export function makeRoom(code,persistence=null){
 const clients=new Set(),data=new Map();let timer,alarmTime=null;
 const initial=persistence?.load(code);if(initial?.paused&&initial.code===code)data.set('room',structuredClone(initial));
 const storage={
  get:key=>structuredClone(data.get(key)),
  put(key,value){if(key==='room'&&value.paused)persistence?.save(code,value);data.set(key,structuredClone(value));},
  delete(key){if(key==='room')persistence?.remove(code);data.delete(key);},
  getAlarm:()=>alarmTime,
  deleteAlarm(){clearTimeout(timer);timer=null;alarmTime=null;},
  setAlarm(time){clearTimeout(timer);alarmTime=time;timer=setTimeout(()=>{timer=null;alarmTime=null;room.alarm().catch(console.error)},Math.max(1,time-Date.now()));}
 };
 const room=new VaultRoom({storage,getWebSockets:()=>[...clients]}, {});
 return {clients,room,arm(){if(!timer)storage.setAlarm(Date.now()+60000)}};
}
