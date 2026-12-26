import http from 'node:http'
import path from 'node:path'
import {diskCampaigns} from './campaign-disk.mjs'
import {readFile} from 'node:fs/promises'
import {registerHooks} from 'node:module'
import {WebSocketServer} from 'ws'
// Substitute only the host base class. The room retains all game and identity checks.
registerHooks({resolve(id,ctx,next){
 if(id==='cloudflare:workers')return {shortCircuit:true,url:'data:text/javascript,export class DurableObject {constructor(ctx,env){this.ctx=ctx;this.env=env}}'}
 return next(id,ctx)
}})
export const {makeRoom}=await import('./room-memory.mjs')
const rooms=new Map(),host='127.0.0.1:'+String(process.env.VAULT_PORT||7938);const persistence=diskCampaigns(process.env.VAULT_SAVE_DIR||path.join(import.meta.dirname,'campaign-saves'))
const mime={html:'text/html',js:'text/javascript',css:'text/css',jpg:'image/jpeg',png:'image/png',glb:'model/gltf-binary',ogg:'audio/ogg',webp:'image/webp',svg:'image/svg+xml',json:'application/json',wav:'audio/wav'}
const server=http.createServer(async(req,res)=>{
 const path=req.url.split('?')[0]
 if(path==='/')return res.writeHead(302,{Location:'/vault-shift/play'}).end()
 const file=path==='/vault-shift/play'?'play.html':path.slice(13)
 const type=mime[file.split('.').pop()]
 if(req.headers.host!==host||!path.startsWith('/vault-shift/')||!type||!/^[a-zA-Z0-9_./-]+$/.test(file)||file.includes('..'))return res.writeHead(404).end()
 try{const bytes=await readFile(new URL('./portal/vault-shift/'+file,import.meta.url));res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'}).end(bytes)}
 catch{res.writeHead(404).end()}
})
const ws=new WebSocketServer({noServer:true,maxPayload:32768})
server.on('upgrade',(req,sock,head)=>{
 const code=req.url.match(/^\/vault-shift\/socket\/([A-F0-9]{10})$/)?.[1]
 if(!code||req.headers.host!==host||req.headers.origin!=='http://'+host||rooms.get(code)?.clients.size>=8||(!rooms.has(code)&&rooms.size>=32))return sock.destroy()
 ws.handleUpgrade(req,sock,head,s=>{
  if(!rooms.has(code))rooms.set(code,makeRoom(code,persistence))
  const entry=rooms.get(code),{room,clients}=entry
  let meta={code,connected:Date.now()}
  s.serializeAttachment=x=>{meta=structuredClone(x)}
  s.deserializeAttachment=()=>structuredClone(meta)
  clients.add(s);entry.arm()
  s.on('message',(buf,binary)=>binary?s.close(1003):room.webSocketMessage(s,buf.toString()).catch(console.error))
  s.on('error',()=>s.terminate())
  s.on('close',()=>{clients.delete(s);room.webSocketClose(s).catch(console.error).finally(()=>{if(!clients.size&&rooms.get(code)===entry)rooms.delete(code);})})
  s.send(JSON.stringify({type:'hello'}))
 })
})
if(import.meta.main)server.listen(Number(process.env.VAULT_PORT||7938),'127.0.0.1',()=>console.log('http://'+host+'/vault-shift/play'))








