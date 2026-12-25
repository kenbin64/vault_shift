import {makeRoom} from './room-memory.mjs'
// Local transport for one human and computer opponents. No network connection.
export class LocalTable{
 constructor(url){
  const code=url.split('/').at(-1)
  const {room,clients}=makeRoom(code)
  this.room=room;this.clients=clients
  let meta={code,connected:Date.now()}
  this.peer={
   serializeAttachment:a=>meta=structuredClone(a),deserializeAttachment:()=>structuredClone(meta),
   send:data=>queueMicrotask(()=>this.onmessage?.({data})),close:()=>this.close()
  }
  clients.add(this.peer)
  queueMicrotask(()=>this.onopen?.())
 }
 send(raw){
  this.room.webSocketMessage(this.peer,raw).catch(e=>this.onerror?.(e))
 }
 close(){
  if(!this.clients.delete(this.peer))return
  this.room.ctx.storage.deleteAlarm();this.onclose?.()
 }
}
