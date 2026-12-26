const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild')
const base=path.resolve('portal/vault-shift'),read=f=>fs.readFileSync(path.join(base,f),'utf8')
const uri=(name,type)=>'data:'+type+';base64,'+fs.readFileSync(path.join(base,name)).toString('base64')
const assets={}
for(const f of fs.readdirSync(path.join(base,'assets'),{recursive:true})){
 const key='./assets/'+f.replaceAll('\\','/')
 if(f.endsWith('.glb')||f.endsWith('.ogg')||f.endsWith('.wav'))assets[key]=uri(key,f.endsWith('.glb')?'model/gltf-binary':f.endsWith('.ogg')?'audio/ogg':'audio/wav')
}
async function build(){
 const result=await esbuild.build({entryPoints:[path.join(base,'app.js')],write:false,bundle:true,format:'iife',minify:true,
  alias:{'three/addons':path.join(base,'three/examples/jsm'),three:path.join(base,'three/build/three.module.js')},
  plugins:[{name:'local-table',setup(b){
   b.onResolve({filter:/^cloudflare:workers$/},()=>({path:'table',namespace:'table'}))
   b.onLoad({filter:/.*/,namespace:'table'},()=>({contents:'export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}'}))
   b.onLoad({filter:/[\\/]app\.js$/},()=>({contents:"import {LocalTable} from '../../offline.mjs';"+read('app.js').replace('new WebSocket(', 'new LocalTable(').replace('Ready. Create or join an adventure.','Ready for offline play.')}))
   b.onLoad({filter:/[\\/]view\.js$/},()=>({contents:read('view.js').replace("loader.loadAsync('./assets/'+id+'.glb')","loader.loadAsync(embedded['./assets/'+id+'.glb'])")}))
   b.onLoad({filter:/[\\/]sound\.js$/},()=>({contents:read('sound.js').replace("fetch('./assets/sfx/'+clips[name][0])","fetch(embedded['./assets/sfx/'+clips[name][0]])")}))
  }}]})
 const script='const embedded='+JSON.stringify(assets)+';document.getElementById("game-theme").src=embedded["./assets/vault-theme.ogg"];'+result.outputFiles[0].text
 const html=read('play.html').replace(/<script type="importmap">.*?<\/script>/s,'').replace('src="./assets/vault-theme.ogg"','').replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+read('style.css')+' #host,#join,#room-input{display:none!important}</style>').replace('<script type="module" src="./app.js"></script>',()=>'<script>'+script.replace(/<\/script/gi,'<\\/script')+'</script>')
 new Function(script)
 fs.writeFileSync('Vault-Shift-v119.html',html)
 console.log('Offline assets',Object.keys(assets).length,html.length)
}
build().catch(e=>{console.error(e.message);process.exitCode=1})







