import * as THREE from 'three';
const clamp=(n)=>Math.max(0,Math.min(1,n));
const ease=(n)=>{const t=clamp(n);return t*t*(3-2*t);};
export function prop(kind){
 const group=new THREE.Group();
 const material=(c,metallic=0)=>new THREE.MeshStandardMaterial({color:c,metalness:metallic,roughness:.33});
 const add=(geo,color,x=0,y=0,z=0,metal=0)=>{
   const o=new THREE.Mesh(geo,material(color,metal));o.position.set(x,y,z);o.userData.cinematicOwned=true;group.add(o);return o;
 };
 switch(kind){
 case 'weapon':{
   const blade=add(new THREE.BoxGeometry(.07,.53,.055),'#dbf0ff',0,.17,0,.7);
   add(new THREE.ConeGeometry(.045,.10,4),'#dbf0ff',0,.48,0,.7);
   add(new THREE.BoxGeometry(.25,.055,.065),'#edbb67',0,-.085,0,.5);
   add(new THREE.CylinderGeometry(.027,.031,.15,8),'#6e4439',0,-.185,0);blade.rotation.y=.2;break;}
 case 'spell':add(new THREE.OctahedronGeometry(.17),'#a99afa',0,.08,0,.35);break;
 case 'relic':{const coin=add(new THREE.CylinderGeometry(.14,.14,.037,24),'#f4cb69',0,.08,0,.65);coin.rotation.x=Math.PI/2;break;}
 case 'shield':case 'armor':{const dome=add(new THREE.SphereGeometry(.16,20,12),'#bcd5e6',0,.07,0,.55);dome.scale.set(.9,1.15,.40);break;}
 case 'key':add(new THREE.TorusGeometry(.065,.018,12,20),'#ffd76b',0,.18,0,.65);add(new THREE.BoxGeometry(.035,.18,.038),'#ecb853',0,.04,0,.6);add(new THREE.BoxGeometry(.083,.033,.04),'#ecb853',.035,-.04,0,.6);break;
 case 'fishing-rod':{const shaft=add(new THREE.CylinderGeometry(.012,.025,.75,12),'#bc8451',0,.10);shaft.rotation.z=-.4;add(new THREE.TorusGeometry(.06,.018,8,20),'#b8b8b6',-.09,-.18,.03,.45);break;}
 case 'fishing-bait':{const worm=add(new THREE.CapsuleGeometry(.045,.22,4,12),'#d0b590',0,.08);worm.rotation.z=.8;break;}
 case 'turn-token':add(new THREE.CylinderGeometry(.14,.14,.04,24),'#c8a24c',0,.08,0,.5);add(new THREE.TorusGeometry(.086,.02,8,16),'#a3e9f8',0,.13);break;
 case 'sigil':add(new THREE.CylinderGeometry(.14,.14,.035,6),'#bc9761',0,.09,0,.4);add(new THREE.OctahedronGeometry(.075),'#61eed2',0,.13);break;
 case 'ale':add(new THREE.CylinderGeometry(.09,.07,.19),'#b27836',0,.1);add(new THREE.CylinderGeometry(.085,.085,.025),'#f0e5c0',0,.2);add(new THREE.TorusGeometry(.05,.018,8,16),'#8e5e2c',.105,.1);break;
 case 'flask':add(new THREE.SphereGeometry(.105,18,13),'#78cfea',0,.05);add(new THREE.CylinderGeometry(.033,.055,.11,16),'#84cfdf',0,.17);add(new THREE.CylinderGeometry(.036,.036,.043,14),'#975f35',0,.237);break;
 case 'mushroom':add(new THREE.CylinderGeometry(.04,.059,.12,12),'#e5bfa2',0,.04);{const cap=add(new THREE.SphereGeometry(.11,16,10),'#de865c',0,.13);cap.scale.y=.55;}break;
 case 'torch':add(new THREE.CylinderGeometry(.031,.023,.25,12),'#8a4e32',0,.06);add(new THREE.ConeGeometry(.068,.15,12),'#ffa751',0,.22);break;
 case 'flint':add(new THREE.DodecahedronGeometry(.10),'#8596a9',0,.08);break;
 case 'food':{const loaf=add(new THREE.SphereGeometry(.13,16,12),'#d3914c',0,.065);loaf.scale.set(1.3,.76,.9);for(let i=-1;i<=1;i++){const score=add(new THREE.CapsuleGeometry(.006,.068,4,8),'#ffce78',i*.073,.16,0);score.rotation.x=Math.PI/2;score.rotation.z=-.25;}break;}
 case 'bag':{const body=add(new THREE.SphereGeometry(.13,16,12),'#a46a3e',0,.072);body.scale.y=1.15;add(new THREE.CylinderGeometry(.075,.045,.065,12),'#c18a56',0,.195,0);break;}
 default:add(new THREE.OctahedronGeometry(.13),'#eed18a',0,.08);
 }
 return group;
}
export class AcquisitionScene{
 constructor(view,container,effects){
  this.view=view;this.container=container;this.effects=effects;this.queue=[];this.seen=new Set();
  this.reduced=matchMedia('(prefers-reduced-motion: reduce)');
  container.querySelector('button').onclick=()=>this.stop(true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&this.current){e.preventDefault();this.stop(true);}});
 }
 update(events,room,speech){
  if(this.room!==room){this.stop(false);this.queue=[];this.room=room;this.seen.clear();}
  this.speech=!!speech;
  if(this.speech&&this.current){
    // A spectator's in-flight cinematic must never cover someone else's held dialogue.
    if(!this.current.revealed)this.queue.unshift(this.current.e);
    this.stop(true);
  }
  for(const e of events||[])if(!this.seen.has(e.id)){this.seen.add(e.id);this.queue.push(e);}
 }
 setup(e,now){
  if(!this.view.models.has(e.role))return false;
  const scene=new THREE.Scene();scene.background=new THREE.Color('#151631');
  scene.add(new THREE.HemisphereLight('#f5ecff','#4f476a',2.25));
  const key=new THREE.DirectionalLight('#ffd2a0',3.5);key.position.set(-3,4,5);scene.add(key);
  const rim=new THREE.PointLight('#847bfa',17,7,1.5);rim.position.set(1.5,2.1,-1);scene.add(rim);
  const floor=new THREE.Mesh(new THREE.CylinderGeometry(1.38,1.48,.12,64),new THREE.MeshStandardMaterial({color:'#3a375d',metalness:.31,roughness:.49}));floor.position.y=-.06;floor.userData.cinematicOwned=true;scene.add(floor);
  const actor=this.view.spawn(e.role);scene.add(actor);scene.updateMatrixWorld(true);
  const hand=actor.getObjectByName('Hand001')||actor.getObjectByName('Hand.001')||actor.getObjectByName('Hand');
  const pieces=[];actor.traverse(o=>{if(/^Sleeve/.test(o.name)||/^Hand/.test(o.name)||/^Shoulder/.test(o.name))pieces.push(o);});
  const preferred=pieces.filter(o=>o.getWorldPosition(new THREE.Vector3()).x>.15);
  const grip=preferred.find(o=>o.name.startsWith('Hand'))||hand;
  const arm=new THREE.Group();scene.add(arm);arm.position.set(grip?.getWorldPosition(new THREE.Vector3()).x<0?-.33:.33,1.16,0);
  for(const limb of preferred)arm.attach(limb);
  const held=e.scene==='defeat'?new THREE.Group():prop(e.kind);scene.add(held);
  let chest=null,lid=null;
  if(e.fromChest){
   chest=this.view.spawn('chest');chest.position.set(.72,.02,.52);scene.add(chest);scene.updateMatrixWorld(true);
   const top=chest.getObjectByName('Rounded_lid')||chest.getObjectByName('Rounded lid');
   if(top){lid=new THREE.Group();chest.add(lid);lid.position.set(0,.50,-.25);lid.attach(top);}
  }
  const camera=new THREE.PerspectiveCamera(37,1,.1,25);
  this.current={e,scene,camera,arm,grip,held,chest,lid,start:now,revealed:false};
  this.container.hidden=false;this.container.dataset.phase='opening';
  if(e.fromChest)this.effects.play('chest');
  this.container.querySelector('strong').textContent=e.fromChest?'Opening the chest…':'A new discovery…';
  this.container.querySelector('button').focus({preventScroll:true});
  return true;
 }
 reveal(c){
  if(c.revealed)return;
  c.revealed=true;this.container.dataset.phase='acquired';
  this.container.querySelector('strong').textContent=c.e.name+(c.e.scene==='defeat'?' defeats ':' acquires ')+c.e.label+'!';
  this.effects.play(c.e.scene==='defeat'?'victory':'loot');
 }
 stop(skip){
  const c=this.current;if(c){
   if(skip)this.effects.stop(['loot','victory','chest']);
   c.scene.traverse(o=>{if(o.userData.cinematicOwned){o.geometry?.dispose();o.material?.dispose();}});
   this.container.hidden=true;delete this.container.dataset.phase;if(this.container.contains(document.activeElement))this.view.canvas.focus({preventScroll:true});
  }
  this.current=null;
 }
 render(now,renderer){
  if(this.speech)return false;
  if(!this.current&&this.queue.length){if(!this.setup(this.queue[0],now))return false;this.queue.shift();}
  const c=this.current;if(!c)return false;
  const reduced=this.reduced.matches,elapsed=now-c.start;
  const revealAt=reduced?0:c.chest?980:370;
  if(elapsed>=revealAt)this.reveal(c);
  if(elapsed>=revealAt+(reduced?2100:2200)){this.stop(false);return false;}
  const raise=reduced?1:ease((elapsed-(c.chest?710:150))/600);
  const reach=c.chest&&!reduced?ease((elapsed-370)/245)*(1-ease((elapsed-655)/230)):0;
  if(c.lid)c.lid.rotation.x=-1.36*(reduced?1:ease(elapsed/640));
  c.arm.rotation.z=2.47*raise;
  c.arm.rotation.x=-.64*reach;c.arm.position.y=1.16+.14*raise;
  c.arm.updateMatrixWorld(true);
  const hand=c.grip?.getWorldPosition(new THREE.Vector3())||new THREE.Vector3(.38,1.58,0);
  c.held.visible=elapsed>=revealAt-70;
  c.held.position.copy(hand).add(new THREE.Vector3(.035,.12,.12));
  c.held.rotation.y=-.08;
  this.container.dataset.armAngle=c.arm.rotation.z.toFixed(3);
  this.container.dataset.chestAngle=(c.lid?.rotation.x||0).toFixed(3);
  this.container.dataset.itemModel=c.held.children.length?c.e.kind:'';
  const rect=this.view.canvas.getBoundingClientRect(),aspect=rect.width/Math.max(1,rect.height);
  c.camera.aspect=Math.max(.22,aspect);
  c.camera.position.set(0,1.40,4.60+Math.max(0,1-aspect)*2.4+(reduced?0:.10*(1-raise)));
  c.camera.lookAt(.21,1.05,.0);c.camera.updateProjectionMatrix();
  renderer.render(c.scene,c.camera);
  return true;
 }
}
