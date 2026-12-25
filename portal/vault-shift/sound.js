const clips={loot:['loot.ogg',.68],chest:['chest.ogg',.45],hit:['hit.ogg',.35],magic:['magic.ogg',.39],rotate:['rotate.ogg',.40],victory:['surrender.ogg',.58],surrender:['surrender.ogg',.42],passage:['passage.ogg',.45]};
export class GameEffects {
 constructor(button){
  this.button=button;this.enabled=localStorage.getItem('vault.shift.effects')!=='off';
  this.buffers=new Map();this.voices=new Map();this.seen=new Set();
  button.onclick=()=>{this.enabled=!this.enabled;localStorage.setItem('vault.shift.effects',this.enabled?'on':'off');this.display();if(this.enabled)this.unlock();else this.stop();};
  const gesture=()=>{if(this.enabled)this.unlock();};
  document.addEventListener('pointerdown',gesture,{passive:true});document.addEventListener('keydown',gesture);
  this.display();
 }
 display(){this.button.textContent=this.enabled?'Sound effects on':'Sound effects off';this.button.setAttribute('aria-pressed',String(this.enabled));}
 unlock(){
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
  try{
   if(!this.context){this.context=new Audio();for(const name of Object.keys(clips))this.load(name);}
   if(this.context.state==='suspended')this.context.resume().catch(()=>{});
  }catch{}
 }
 load(name){
  if(!this.buffers.has(name)) this.buffers.set(name,fetch('./assets/sfx/'+clips[name][0]).then(r=>{if(!r.ok)throw Error('Missing audio cue');return r.arrayBuffer();}).then(data=>this.context.decodeAudioData(data)).catch(()=>null));
  return this.buffers.get(name);
 }
 stop(names){
  this.stopGeneration=(this.stopGeneration||0)+1;
  for(const [name,o] of this.voices)if(!names||names.includes(name)){try{o.stop();}catch{}this.voices.delete(name);}
 }
 async play(name){
  if(!this.enabled||!clips[name]||!this.context)return;
  const generation=this.stopGeneration||0;
  const buffer=await this.load(name),c=this.context;
  if(!buffer||!this.enabled||c.state!=='running'||generation!==(this.stopGeneration||0))return;
  if(name==='loot'||name==='victory')this.stop(['chest']);
  if((this.voices.has('loot')||this.voices.has('victory'))&&!['loot','victory'].includes(name))return;
  const now=c.currentTime;
  if(!['loot','victory','chest'].includes(name)&&now-(this.lastAmbient??-10)<.22)return;
  if(!['loot','victory','chest'].includes(name))this.lastAmbient=now;
  if(this.voices.size>2)return;
  const o=c.createBufferSource(),g=c.createGain();o.buffer=buffer;g.gain.value=clips[name][1];o.connect(g).connect(c.destination);
  if(this.voices.has(name)){try{this.voices.get(name).stop();}catch{}}
  this.voices.set(name,o);o.onended=()=>{if(this.voices.get(name)===o)this.voices.delete(name);};
  o.start();this.lastStarted={name,start:now,duration:buffer.duration};
 }
 updates(events,room,claim){
  if(room!==this.room){this.room=room;this.seen.clear();this.stop();}
  for(const e of events||[]){
   if(this.seen.has(e.id))continue;this.seen.add(e.id);
   if(this.seen.size>160)this.seen.delete(this.seen.values().next().value);
   if(!claim)this.play(e.cue);
  }
 }
}

