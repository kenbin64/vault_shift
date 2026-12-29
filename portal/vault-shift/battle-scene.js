import * as T from 'three';
import {poseCarvedAnimal} from './carved-animals.js';
import {battlePreview,battleChoices,battleOutcome,diceSummary} from './battle-ui-core.js';
const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
const own=(strike,id)=>strike.source.id===id||strike.target.id===id;
// A small, separate head-on scene. The real runtime factories reconstruct the
// server-authorized look. The original board camera and model transforms are untouched.
export class BattleCamera {
 constructor(view){this.view=view;this.renderer=null;this.frame=null;this.run=0;}
 init(){
  if(this.renderer)return;
  this.renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  this.renderer.setSize(560,250,false);this.renderer.outputColorSpace=T.SRGBColorSpace;
  this.renderer.toneMapping=T.ACESFilmicToneMapping;
  this.renderer.domElement.setAttribute('aria-label','Head-on runtime battle camera');
  this.renderer.domElement.setAttribute('role','img');
  this.scene=new T.Scene();
  this.scene.add(new T.HemisphereLight('#fff0cf','#364c74',2.6));
  const key=new T.DirectionalLight('#ffe8c2',3.1);key.position.set(-4,5,5);this.scene.add(key);
  const rim=new T.DirectionalLight('#8ba7cf',1.6);rim.position.set(3,3,-3);this.scene.add(rim);
  this.camera=new T.PerspectiveCamera(34,560/250,.1,50);
  this.camera.position.set(0,1.75,5.0);this.camera.lookAt(0,1.0,0);
  const floor=new T.Mesh(new T.CylinderGeometry(3.4,3.4,.12,6),new T.MeshStandardMaterial({color:'#74563b',roughness:.88}));
  floor.position.y=-.06;this.scene.add(floor);
 }
 prepare(strike){
  if(this.actors)for(const root of this.actors)this.scene.remove(root);
  const left=strike.source.player?strike.source:strike.target,right=strike.source.player?strike.target:strike.source;
  this.attacker=strike.source===left?0:1;
  this.actors=[left,right].map((row,i)=>{
   const root=new T.Group(),figure=this.view.battleFigure(row),box=new T.Box3().setFromObject(figure),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
   figure.position.sub(center);figure.position.y+=size.y/2;
   root.add(figure);const scale=(row.appearance==='dragon'?2.15:1.62)/Math.max(.1,size.x,size.y,size.z);
   root.scale.setScalar(scale);root.position.set(i?1.3:-1.3,0,0);root.rotation.y=i?-.65:.65;
   this.scene.add(root);return root;
  });
 }
 pose(t,strike){
  const motion=Math.sin(Math.PI*Math.min(1,t*1.8)),recoil=strike.roll.hit&&strike.applied>0?Math.sin(Math.PI*Math.max(0,Math.min(1,(t-.25)*2.3))):0;
  for(let i=0;i<2;i++){const x=i?1.3:-1.3,attack=i===this.attacker;
   this.actors[i].position.x=x+(i?-1:1)*(attack?motion*.62:-recoil*.20);
   this.actors[i].rotation.z=attack?(i?1:-1)*motion*.15:(i?-1:1)*recoil*.12;
   poseCarvedAnimal(this.actors[i],t*950,attack?.9:.25);}
  this.renderer.render(this.scene,this.camera);
 }
 preview(host,look){
  this.stop();
  try{this.init();host.replaceChildren(this.renderer.domElement);this.prepare(look);this.renderer.render(this.scene,this.camera);}
  catch(error){host.replaceChildren(el('p','Battle camera unavailable; click dice to continue.'));console.warn('Battle camera:',error.message);}
 }
 play(host,strikes,highlight){
  const run=++this.run;cancelAnimationFrame(this.frame);
  try{
   this.init();host.replaceChildren(this.renderer.domElement);const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
   let index=0,start=0;this.prepare(strikes[0]);highlight(0);this.pose(0,strikes[0]);
   if(reduced)return;
   const tick=time=>{
    if(this.run!==run||!host.isConnected)return;
    if(!start)start=time;
    const progress=Math.min(1,(time-start)/950);this.pose(progress,strikes[index]);
    if(progress===1){if(++index===strikes.length)return;start=time;this.prepare(strikes[index]);highlight(index);}
    this.frame=requestAnimationFrame(tick);
   };this.frame=requestAnimationFrame(tick);
  }catch(error){host.replaceChildren(el('p','Battle camera unavailable; verified roll and health results are below.'));console.warn('Battle camera:',error.message);}
 }
 stop(){this.run++;cancelAnimationFrame(this.frame);}
}
function healthMeter(strike){
 const box=el('div',undefined,'battle-health'),max=Math.max(1,strike.target.maxHp||strike.before||1);
 box.append(el('span',strike.target.name+' - '+strike.before+' to '+strike.after+' / '+max+' HP'));
 const meter=el('meter');meter.min=0;meter.max=max;meter.value=Math.max(0,strike.after);meter.setAttribute('aria-label',strike.target.name+' health');box.append(meter);
 if(strike.detail.resetHp!==null&&strike.detail.resetHp!==undefined)box.append(el('small','Defeated; '+(strike.detail.defeat==='jail'?'jailed':strike.detail.defeat==='rack'?'placed in the rack':'returned to the area entrance')+'. Current health after recovery: '+strike.detail.resetHp+' HP.'));
 return box;
}
export class BattleScene {
 constructor(view,{openModal=d=>d.showModal(),getLegal=()=>[],getViewer=()=>null,describe=a=>a.kind,choose=()=>{}}={}){
  this.camera=new BattleCamera(view);this.getLegal=getLegal;this.getViewer=getViewer;this.describe=describe;this.choose=choose;this.opener=openModal;
  this.dialog=el('dialog');this.dialog.id='battle-report-dialog';this.dialog.setAttribute('aria-labelledby','battle-report-title');document.body.append(this.dialog);
  this.dialog.addEventListener('close',()=>{if(this.camera.renderer?.domElement&&this.dialog.contains(this.camera.renderer.domElement))this.camera.stop();});
  this.button=el('button','Battle report');this.button.type='button';this.button.id='battle-report-open';this.button.hidden=true;this.button.onclick=()=>this.show();
  this.latest=null;this.key='';this.panels=new Set();
 }
 preview(game,viewer,action){
  const look=battlePreview(game,viewer,action);if(!look)return null;
  const panel=el('section',undefined,'battle-scene'),stage=el('div',undefined,'battle-camera-stage');
  panel.append(el('strong',look.source.name+' vs '+look.target.name),stage);
  requestAnimationFrame(()=>{if(panel.isConnected)this.camera.preview(stage,look);});return panel;
 }
 content(report,close){
  if(!report?.strikes?.length)return null;
  const panel=el('section',undefined,'battle-scene'),stage=el('div',undefined,'battle-camera-stage'),list=el('ol',undefined,'battle-strikes');
  panel.append(stage);
  const replay=el('button','Replay battle');replay.type='button';panel.append(replay);
  const rows=report.strikes.map((strike,index)=>{
   const row=el('li',undefined,'battle-strike'),heading=el('strong',(index+1)+'. '+strike.source.name+' attacks '+strike.target.name);
   const r=strike.roll,damage=battleOutcome(strike)+' - '+strike.applied+' damage';
   row.append(heading,el('span',r.name+' - '+diceSummary(strike)),el('span',damage,'battle-damage'));
   const blocks=[['Armor',strike.detail.armor],['Shield',strike.detail.shield],['Ward',strike.detail.ward],['Fire protection',strike.detail.fireBlocked]].filter(([,n])=>n>0);
   if(blocks.length)row.append(el('small',blocks.map(([name,n])=>name+' blocked '+n).join(' - ')));
   row.append(healthMeter(strike));list.append(row);return row;
  });
  panel.append(list);const actions=el('div',undefined,'battle-followups');panel.append(actions);
  const entry={panel,report,actions,close};this.panels.add(entry);this.refresh();
  const highlight=index=>rows.forEach((r,i)=>r.classList.toggle('active',i===index));
  replay.onclick=()=>this.camera.play(stage,report.strikes,highlight);
  // Wait until the modal contains the canvas, allowing the first committed state to paint.
  requestAnimationFrame(()=>{if(panel.isConnected)this.camera.play(stage,report.strikes,highlight);});
  return panel;
 }
 refresh(){
  for(const entry of this.panels){
   if(!entry.panel.isConnected&&entry.actions.childNodes.length){this.panels.delete(entry);continue;}
   const options=battleChoices(this.getLegal(),entry.report,this.getViewer());
   entry.actions.replaceChildren(el('small',options.length?'Choose a legal next action, or return to the board.':'Return to the board. No battle follow-up is currently available.'));
   for(const a of options){const b=el('button',this.describe(a));b.type='button';b.onclick=()=>{
     const fresh=battleChoices(this.getLegal(),entry.report,this.getViewer()).find(x=>['kind','target','give','to','dir','want'].every(k=>a[k]===x[k]));
     if(!fresh)return;entry.close();this.choose(fresh);
    };entry.actions.append(b);}
  }
 }
 show(){
  if(!this.latest||this.dialog.open)return;
  const title=el('h2','Battle report');title.id='battle-report-title';
  const close=el('button','Return to board');close.type='button';close.onclick=()=>this.dialog.close();
  this.dialog.replaceChildren(title,this.content(this.latest,()=>this.dialog.close()),close);
  this.opener(this.dialog);close.focus();
 }
 update(report,room){
  if(!room){this.reset();return;}
  const viewer=this.getViewer(),key=room+':'+(report?.serial??'none');
  if(report&&key!==this.key){
   this.latest=report;this.key=key;this.button.hidden=false;
   if(!document.querySelector('dialog[open]'))this.show();
  }else if(!report&&this.latest&&!this.latest.strikes.every(e=>own(e,viewer))){
   this.latest=null;this.button.hidden=true;if(this.dialog.open)this.dialog.close();
  }
  this.refresh();
 }
 reset(){this.camera.stop();if(this.dialog.open)this.dialog.close();this.latest=null;this.key='';this.button.hidden=true;this.panels.clear();}
}
