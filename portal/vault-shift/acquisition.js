import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {carvedWoodMaterial,GILT} from './carved-human.js';
const clamp=(n)=>Math.max(0,Math.min(1,n));
const ease=(n)=>{const t=clamp(n);return t*t*(3-2*t);};
// Every visual surface uses these same individual, disposable carved miniatures.
// These names and shapes are render-only; they contain no game rules or hidden loot.
const rounded=(w,h,d,r=.025)=>new RoundedBoxGeometry(w,h,d,3,r);
function kingProfile(){
 // Original crowned sovereign, in side profile: forehead, nose, lips, beard, neck.
 const s=new THREE.Shape();
 s.moveTo(-.071,-.088);s.lineTo(.073,-.088);s.quadraticCurveTo(.060,-.064,.027,-.048);
 s.lineTo(.023,-.030);s.quadraticCurveTo(.052,-.030,.056,-.018);
 s.lineTo(.048,-.010);s.lineTo(.065,-.004);s.lineTo(.047,.010);
 s.quadraticCurveTo(.046,.032,.024,.043);s.quadraticCurveTo(-.020,.063,-.044,.033);
 s.quadraticCurveTo(-.068,.004,-.039,-.035);s.lineTo(-.044,-.056);s.closePath();return s;
}
function crownProfile(){
 const s=new THREE.Shape();s.moveTo(-.051,.037);s.lineTo(-.058,.080);
 s.lineTo(-.031,.067);s.lineTo(-.015,.099);s.lineTo(.006,.070);s.lineTo(.032,.093);
 s.lineTo(.041,.067);s.lineTo(.060,.077);s.lineTo(.051,.041);s.closePath();return s;
}
export function disposeOwnedProps(root){
 root.traverse(o=>{if(o.isMesh&&o.userData.cinematicOwned){o.geometry.dispose();o.material.dispose();}});
}
export function prop(kind){
 const group=new THREE.Group();
 // Each prop owns its cloned material but shares the hand-painted wood grain texture.
 const material=(c,metallic=0)=>carvedWoodMaterial(c,metallic>0?.44:.76,metallic>0?Math.min(metallic,.43):0,true).clone();
 const add=(geo,color,x=0,y=0,z=0,metal=0,parent=group,name='')=>{
   const o=new THREE.Mesh(geo,material(color,metal));o.position.set(x,y,z);o.userData.cinematicOwned=true;o.castShadow=true;o.receiveShadow=true;o.name=name;parent.add(o);return o;
 };
 switch(kind){
 case 'blade':case 'weapon':{
   const blade=add(new THREE.BoxGeometry(.07,.53,.055),'#dbf0ff',0,.17,0,.7);
   add(new THREE.ConeGeometry(.045,.10,4),'#dbf0ff',0,.48,0,.7);
   add(new THREE.BoxGeometry(.25,.055,.065),'#edbb67',0,-.085,0,.5);
   add(new THREE.CylinderGeometry(.027,.031,.15,8),'#6e4439',0,-.185,0);blade.rotation.y=.2;break;}
 case 'scry-relic':case 'mana-crystal':case 'spell':add(new THREE.OctahedronGeometry(.17),'#a99afa',0,.18,0,.35);break;
 case 'jewel':case 'gem':add(new THREE.OctahedronGeometry(.15),'#df78d5',0,.16,0,.48);break;
 case 'relic':{
   const coin=add(new THREE.CylinderGeometry(.144,.144,.038,48),'#d9a535',0,.08,0,.82,group,'gold-coin');coin.rotation.x=Math.PI/2;
   for(const z of [-.020,.020])add(new THREE.TorusGeometry(.127,.007,8,48),'#f7d978',0,.08,z,.76,group,'raised-rim');
   // A relief cut from geometric outlines, never a texture or image hiding a surface.
   const relief=new THREE.Group();relief.name='king-profile';relief.position.set(0,.073,.019);group.add(relief);
   const raised=s=>new THREE.ExtrudeGeometry(s,{depth:.008,bevelEnabled:true,bevelThickness:.002,bevelSize:.002,bevelSegments:2,curveSegments:12});
   add(raised(kingProfile()),'#f7d778',0,0,0,.68,relief,'embossed-face');
   add(raised(crownProfile()),'#ffdf80',0,0,.001,.72,relief,'embossed-crown');
   const eye=add(new THREE.SphereGeometry(.004,8,6),'#936418',.024,.022,.012,.55,relief,'engraved-eye');eye.scale.y=.55;
   // Reverse face: a simple hand-cut heraldic star.
   for(let i=0;i<8;i++){const a=i*Math.PI/4;const star=add(rounded(.018,.051,.007,.004),'#f5cf6a',Math.sin(a)*.042,.08+Math.cos(a)*.042,-.022,.65);star.rotation.z=-a;}
   break;}
 case 'chest':{
   // A true barrel lid with a separately pivotable hinge assembly.
   add(rounded(.72,.46,.47,.025),'#734622',0,.24,0,0,group,'chest-body');
   for(const y of [.07,.16,.25,.34,.43])for(const z of [-.239,.239])add(rounded(.68,.012,.009,.004),'#4b2d18',0,y,z);
   for(const x of [-.26,.26])for(const z of [-.251,.251]){
     add(rounded(.077,.46,.022,.006),GILT,x,.24,z,.30);
     for(const y of [.08,.40])add(new THREE.SphereGeometry(.017,9,7),'#e7ba61',x,y,z*1.055,.63);
   }
   const lid=new THREE.Group();lid.name='Rounded_lid';lid.position.y=.48;group.add(lid);
   const barrel=new THREE.Shape();barrel.moveTo(-.248,0);barrel.lineTo(.248,0);
   barrel.quadraticCurveTo(.248,.223,0,.223);barrel.quadraticCurveTo(-.248,.223,-.248,0);barrel.closePath();
   const cover=add(new THREE.ExtrudeGeometry(barrel,{depth:.70,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:3,curveSegments:18}),'#aa7036',-.35,0,0,0,lid,'barrel-top');cover.rotation.y=Math.PI/2;
   for(const x of [-.26,.26])for(let i=0;i<13;i++){const a=i*Math.PI/12;const y=Math.sin(a)*.229,z=Math.cos(a)*.255;const strip=add(rounded(.075,.025,.068,.007),GILT,x,y,z,.30,lid,'lid-band');strip.rotation.x=a;}
   for(const x of [-.26,.26]){
     const pin=add(new THREE.CylinderGeometry(.024,.024,.09,12),'#d3a55b',x,.49,-.255,.65,group,'hinge-pin');pin.rotation.z=Math.PI/2;
   }
   add(rounded(.12,.14,.03,.012),GILT,0,.43,.258,.30,group,'lock-plate');
   add(new THREE.CylinderGeometry(.020,.020,.011,16),'#302417',0,.445,.28,0,group,'keyhole').rotation.x=Math.PI/2;
   add(rounded(.013,.025,.009,.004),'#302417',0,.426,.28);
   add(rounded(.045,.095,.029,.007),GILT,0,.016,.259,.30,lid,'latch');
   // Decorative corner studs and a raised gilded lozenge, not a new lock or item.
   for(const x of [-.32,.32])for(const y of [.065,.415])add(rounded(.038,.038,.018,.006),GILT,x,y,.253,.3);
   let emblem=add(new THREE.OctahedronGeometry(.045),GILT,0,.20,.251,.25);emblem.scale.z=.22;
   break;}
 case 'helmet':{const dome=add(new THREE.SphereGeometry(.16,24,12,0,Math.PI*2,0,Math.PI/2),'#bac5cd',0,.02,0,.55);add(new THREE.CylinderGeometry(.17,.17,.035,24),'#c6d4dd',0,.01,0,.5);break;}
 case 'lance':{add(new THREE.CylinderGeometry(.022,.03,.85,12),'#77513b',0,.14);add(new THREE.ConeGeometry(.07,.20,8),'#c8dbec',0,.64,0,.5);break;}
 case 'pixie-dust':{for(let i=0;i<7;i++){const a=i*2.4;add(new THREE.OctahedronGeometry(.045),'#ffd76d',Math.cos(a)*.11,.12+i*.035,Math.sin(a)*.10,.32);}break;}
 case 'fire-mail':case 'shield':case 'armor':{const dome=add(new THREE.SphereGeometry(.16,20,12),'#bcd5e6',0,.07,0,.55);dome.scale.set(.9,1.15,.40);break;}
 case 'ankh':add(new THREE.TorusGeometry(.065,.015,12,24),'#e9c366',0,.28,0,.55);add(new THREE.BoxGeometry(.04,.22,.035),'#e9c366',0,.13,0,.55);add(new THREE.BoxGeometry(.18,.04,.035),'#e9c366',0,.20,0,.55);break;
 case 'mask':{const mask=add(new THREE.SphereGeometry(.15,20,12),'#b48ad8',0,.13,0,.5);mask.scale.set(1.2,.6,.3);for(const x of [-.065,.065])add(new THREE.SphereGeometry(.037,12,8),'#282234',x,.15,.044);break;}
 case 'key':add(new THREE.TorusGeometry(.065,.018,12,20),'#ffd76b',0,.18,0,.65);add(new THREE.BoxGeometry(.035,.18,.038),'#ecb853',0,.04,0,.6);add(new THREE.BoxGeometry(.083,.033,.04),'#ecb853',.035,-.04,0,.6);break;
 case 'fishing-rod':{const shaft=add(new THREE.CylinderGeometry(.012,.025,.75,12),'#bc8451',0,.10);shaft.rotation.z=-.4;add(new THREE.TorusGeometry(.06,.018,8,20),'#b8b8b6',-.09,-.18,.03,.45);break;}
 case 'fishing-bait':{const worm=add(new THREE.CapsuleGeometry(.045,.22,4,12),'#d0b590',0,.08);worm.rotation.z=.8;break;}
 case 'turn-token':add(new THREE.CylinderGeometry(.14,.14,.04,24),'#c8a24c',0,.08,0,.5);add(new THREE.TorusGeometry(.086,.02,8,16),'#a3e9f8',0,.13);break;
 case 'sigil':add(new THREE.CylinderGeometry(.14,.14,.035,6),'#bc9761',0,.09,0,.4);add(new THREE.OctahedronGeometry(.075),'#61eed2',0,.13);break;
 case 'ale':add(new THREE.CylinderGeometry(.09,.07,.19),'#b27836',0,.1);add(new THREE.CylinderGeometry(.085,.085,.025),'#f0e5c0',0,.2);add(new THREE.TorusGeometry(.05,.018,8,16),'#8e5e2c',.105,.1);break;
 case 'flask':{const bottle=add(new THREE.SphereGeometry(.105,20,14),'#78b9d1',0,.12);bottle.scale.y=1.12;add(new THREE.CylinderGeometry(.033,.055,.11,16),'#84cfdf',0,.239);add(new THREE.CylinderGeometry(.044,.044,.022,20),'#c5d9d7',0,.297);add(new THREE.CylinderGeometry(.036,.036,.045,14),'#975f35',0,.326);add(new THREE.CylinderGeometry(.070,.071,.035,16),'#745338',0,.03);break;}
 case 'mushroom':add(new THREE.CylinderGeometry(.04,.059,.12,12),'#e5bfa2',0,.04);{const cap=add(new THREE.SphereGeometry(.11,16,10),'#de865c',0,.13);cap.scale.y=.55;}break;
 case 'torch':add(new THREE.CylinderGeometry(.031,.023,.25,12),'#8a4e32',0,.06);add(new THREE.ConeGeometry(.068,.15,12),'#ffa751',0,.22);break;
 case 'flint':add(new THREE.DodecahedronGeometry(.10),'#8596a9',0,.08);break;
 case 'stored-fish':{const body=add(new THREE.SphereGeometry(.13,16,10),'#78a9b9',0,.12,0,.3);body.scale.set(1.55,.55,.48);const tail=add(new THREE.ConeGeometry(.065,.16,3),'#628c9f',-.19,.12);tail.rotation.z=Math.PI/2;add(new THREE.SphereGeometry(.015,8,8),'#17202a',.14,.15,.055);break;}
 case 'food':{
   // A turned, painted wooden turkey drumstick with tapered meat and exposed bone.
   const shape=[[-.108,0],[-.097,.034],[-.060,.065],[-.022,.099],[.035,.119],[.097,.108],[.133,.073],[.147,.027],[.150,0]].map(([y,r])=>new THREE.Vector2(r,y));
   const meat=add(new THREE.LatheGeometry(shape,32),'#b76830',-.012,.124,0,0,group,'turkey-leg');meat.rotation.z=Math.PI/2;meat.scale.z=.84;
   const bone=add(new THREE.CylinderGeometry(.029,.033,.138,16),'#ead7b2',.145,.116,0,0,group,'exposed-bone');bone.rotation.z=Math.PI/2;
   for(const z of [-.034,.034]){const end=add(new THREE.SphereGeometry(.038,12,9),'#f0ddbc',.218,.116,z,0,group,'bone-knob');end.scale.set(1.23,.79,.92);}
   for(const x of [-.075,-.035,.004]){const grill=add(rounded(.008,.009,.070,.003),'#88471f',x,.229,0);grill.rotation.y=-.55;}
   break;}
 case 'tackle-bag':case 'starter-bag':case 'bag':{
   const body=add(new THREE.SphereGeometry(.13,20,16),'#a46a3e',0,.14,0,0,group,'pouch');body.scale.set(1.05,1.02,.83);
   add(new THREE.CylinderGeometry(.084,.051,.065,16),'#b5814f',0,.274,0);
   const tie=add(new THREE.TorusGeometry(.061,.009,8,24),'#e2bd80',0,.253,0);tie.rotation.x=Math.PI/2;
   for(const sign of [-1,1]){const end=add(new THREE.CapsuleGeometry(.007,.075,4,8),'#e2bd80',sign*.032,.224,.065);end.rotation.z=sign*.35;}
   for(const z of [-.090,.090])add(rounded(.025,.16,.016,.006),'#734625',0,.11,z);
   break;}
 default:add(new THREE.OctahedronGeometry(.13),'#eed18a',0,.08);group.userData.fallback=true;
 }
 return group;
}
export class AcquisitionScene{
 constructor(view,container,effects){
  this.view=view;this.container=container;this.effects=effects;this.queue=[];this.seen=new Set();
  this.reduced=matchMedia('(prefers-reduced-motion: reduce)');
  container.querySelector('button').onclick=()=>this.stop(true);
  document.addEventListener('keydown',e=>{if(this.current){this.queue=[];this.stop(true);}});
  // Let player input immediately dismiss the presentation, including their next turn.
  document.addEventListener('pointerdown',e=>{if(this.current&&!container.contains(e.target)){this.queue=[];this.stop(true);}},true);

 }
 update(events,room,speech){
  if(this.room!==room){this.stop(false);this.queue=[];this.room=room;this.seen.clear();for(const e of events||[])this.seen.add(e.id);return;}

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
  const actor=e.figure?this.view.actorModel(e.figure,false):this.view.spawn(e.role);
  if(e.figure&&e.scene!=='defeat')actor.traverse(o=>{if(['equipped-weapon','equipped-dragon-lance','equipped-quest-longsword','equipped-magic'].includes(o.name))o.visible=false;});
  scene.add(actor);scene.updateMatrixWorld(true);
  const hand=actor.getObjectByName('carved-hand')||actor.getObjectByName('Hand001')||actor.getObjectByName('Hand.001')||actor.getObjectByName('Hand');
  const pieces=[];actor.traverse(o=>{if(/^Sleeve/.test(o.name)||/^Hand/.test(o.name)||/^Shoulder/.test(o.name)||/^carved-(upper-arm|forearm|hand|thumb|finger)$/.test(o.name)||o.name==='gilt-sleeve-cuff')pieces.push(o);});
  const preferred=pieces.filter(o=>o.getWorldPosition(new THREE.Vector3()).x>.15);
  const grip=preferred.find(o=>o.name.startsWith('Hand')||o.name==='carved-hand')||hand;
  const arm=new THREE.Group();scene.add(arm);arm.position.set(grip?.getWorldPosition(new THREE.Vector3()).x<0?-.33:.33,1.16,0);
  const shoulder=preferred.find(o=>o.name==='carved-upper-arm');
  if(shoulder){const shoulderPoint=shoulder.getWorldPosition(new THREE.Vector3());arm.position.copy(shoulderPoint);arm.position.y+=.12;scene.updateMatrixWorld(true);}
  const restArmY=arm.position.y;
  for(const limb of preferred)arm.attach(limb);
  const held=e.scene==='defeat'?new THREE.Group():prop(e.kind);scene.add(held);if(held.userData.fallback)held.visible=false;
  let chest=null,lid=null;
  if(e.fromChest){
   chest=this.view.spawn('chest');chest.position.set(.72,.02,.52);scene.add(chest);scene.updateMatrixWorld(true);
   const top=chest.getObjectByName('Rounded_lid')||chest.getObjectByName('Rounded lid');
   if(top){lid=new THREE.Group();chest.add(lid);lid.position.set(0,.50,-.25);lid.attach(top);}
  }
  const camera=new THREE.PerspectiveCamera(37,1,.1,25);
  this.current={e,scene,camera,arm,restArmY,grip,held,chest,lid,start:now,revealed:false};
  this.container.hidden=false;this.container.dataset.phase='opening';
  if(e.fromChest)this.effects.play('chest');
  this.container.querySelector('strong').textContent=e.fromChest?'Opening the chest…':e.scene==='use'?e.name+' '+e.verb+' '+e.label:'A new discovery…';
  return true;
 }
 reveal(c){
  if(c.revealed)return;
  c.revealed=true;this.container.dataset.phase='acquired';
  const e=c.e;
  const outcome=e.healthDelta===null||e.healthDelta===undefined?'':e.healthDelta>0?' for '+e.healthDelta+' health':e.healthDelta<0?', losing '+(-e.healthDelta)+' health':', no health gained';
  this.container.querySelector('strong').textContent=e.name+' '+(e.scene==='defeat'?'defeats':e.scene==='use'?e.verb:'acquires')+' '+e.label+outcome+'!';
  this.effects.play(e.healthDelta<0?'hit':e.scene==='defeat'?'victory':'loot');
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
  c.arm.rotation.x=-.64*reach;c.arm.position.y=c.restArmY+.14*raise;
  c.arm.updateMatrixWorld(true);
  const hand=c.grip?.getWorldPosition(new THREE.Vector3())||new THREE.Vector3(.38,1.58,0);
  c.held.visible=!c.held.userData.fallback&&elapsed>=revealAt-70;
  c.held.position.copy(hand).add(new THREE.Vector3(.025,.02,.10));
  c.held.rotation.y=-.08;
  this.container.dataset.armAngle=c.arm.rotation.z.toFixed(3);
  this.container.dataset.chestAngle=(c.lid?.rotation.x||0).toFixed(3);
  this.container.dataset.itemModel=c.held.children.length&&!c.held.userData.fallback?c.e.kind:'';
  const rect=this.view.canvas.getBoundingClientRect(),aspect=rect.width/Math.max(1,rect.height);
  c.camera.aspect=Math.max(.22,aspect);
  c.camera.position.set(0,1.40,4.60+Math.max(0,1-aspect)*2.4+(reduced?0:.10*(1-raise)));
  c.camera.lookAt(.21,1.05,.0);c.camera.updateProjectionMatrix();
  renderer.render(c.scene,c.camera);
  return true;
 }
}
