import {identifyResume} from './vault-engine/campaign-save.js';
import {makeRoom} from './room-memory.mjs'
// Standalone saves never leave the device. The multiplayer server uses its own
// storage; only a standalone host may export or restore the complete private state.
const prefix='vault-shift.offline-campaign.v1.';
const localPersistence={
 load(code){try{const raw=localStorage.getItem(prefix+code);if(!raw)return null;const doc=JSON.parse(raw);return doc.code===code&&doc.paused?doc:null;}catch{return null;}},
 save(code,room){localStorage.setItem(prefix+code,JSON.stringify(room));},
 remove(code){try{localStorage.removeItem(prefix+code);}catch{}}
};
const validCode=/^[0-9A-F]{10}$/;
export class LocalTable{
 constructor(url){
  const code=url.split('/').at(-1);
  const {room,clients}=makeRoom(code,localPersistence);this.room=room;this.clients=clients;
  let meta={code,connected:Date.now()};
  this.peer={serializeAttachment:a=>meta=structuredClone(a),deserializeAttachment:()=>structuredClone(meta),send:data=>queueMicrotask(()=>this.onmessage?.({data})),close:()=>this.close()};
  clients.add(this.peer);queueMicrotask(()=>this.onopen?.());
 }
 send(raw){this.room.webSocketMessage(this.peer,raw).catch(e=>this.onerror?.(e));}
 close(){if(!this.clients.delete(this.peer))return;this.room.webSocketClose(this.peer).catch(()=>{});this.onclose?.();}
 async exportOfflineCheckpoint(token){
  const room=await this.room.saved();if(!room?.paused||room.host!==this.peer.deserializeAttachment().id||await identifyResume(room,room.code,token)!==room.host)throw Error('Save and pause before downloading the private offline checkpoint.');
  return {format:'vault-shift-offline-campaign',version:1,code:room.code,token,room};
 }
 static async importOfflineCheckpoint(doc){
  if(doc?.format!=='vault-shift-offline-campaign'||doc.version!==1||!validCode.test(doc.code)||typeof doc.token!=='string'||!/^[0-9a-f]{64}$/.test(doc.token)||doc.room?.code!==doc.code||doc.room.paused!==true||doc.room.game?.phase!=='playing'||!Array.isArray(doc.room.game.players)||!Array.isArray(doc.room.roster)||doc.room.game.players.length<1||doc.room.game.players.length>4)throw Error('Not a valid private offline campaign file.');
  if(await identifyResume(doc.room,doc.code,doc.token)!==doc.room.host)throw Error('The private host key does not match this checkpoint.');
  localPersistence.save(doc.code,doc.room);
 }
 restoreOfflineCheckpoint(doc){LocalTable.importOfflineCheckpoint(doc);}
}
