// Modular, reusable wooden tabletop figurines made from shared meshes. The same factory
// draws the picker, in-game character and portraits. Cosmetic data does not affect moves.
import * as T from 'three';
import {normalizeAppearance,appearanceKey,npcAppearance} from './character-profile.js';
const geometry=new Map(),materials=new Map();
const geo=(name,make)=>{if(!geometry.has(name))geometry.set(name,make());return geometry.get(name);};
const sphere=()=>geo('sphere',()=>new T.SphereGeometry(1,20,14));
const cyl=()=>geo('cylinder',()=>new T.CylinderGeometry(1,1,1,24));
const cone=()=>geo('cone',()=>new T.ConeGeometry(1,1,20));
const box=()=>geo('box',()=>new T.BoxGeometry(1,1,1));
const ring=()=>geo('ring',()=>new T.TorusGeometry(1,.105,10,28));
const material=(color,metal=0)=>{const k=color+'|'+metal;if(!materials.has(k))materials.set(k,new T.MeshStandardMaterial({color,roughness:metal?.42:.74,metalness:metal}));return materials.get(k);};
// Only equipped ranks count; cosmetic roles never supply weapons or armor.
const rank=(row,key)=>key==='shield'&&row.shieldIntegrity===0?0:Math.max(0,Number(row[key])||0);
export const equipmentVisualKey=row=>['armor','helmet','mask','weapon','shield','spell'].map(k=>rank(row,k)).join(':');
export class WoodenAdventurer {
 constructor(row,{base=true,npc=false}={}){
  this.row=row;this.a=normalizeAppearance(row.appearance,row.race);this.root=new T.Group();this.root.name='wooden-adventurer';this.root.userData={race:row.race,role:row.role,appearance:{...this.a},playerColor:row.color||null};this.body=new T.Group();this.root.add(this.body);this.isNpc=npc;
  const rac=row.race||'Human',female=row.sex==='Female',male=row.sex==='Male';
  this.body.scale.set((rac==='Dwarf'?1.18:rac==='Elf'?.89:rac==='Halfling'?.82:1)*(female?.91:male?1.04:1),rac==='Dwarf'?.84:rac==='Elf'?1.07:rac==='Halfling'?.74:1,1);
  this.buildBody();this.buildFace();this.buildHair();this.buildClothing();this.buildKit();
  if(base){const disc=this.piece(this.root,cyl(),row.color||'#FFC000',0,.06,0,.44,.12,.44);disc.name='player-colored-base';this.piece(this.root,cyl(),'#30251F',0,.016,0,.45,.032,.45);}
 }
 piece(parent,g,c,x,y,z,sx,sy,sz,metal=0){const m=new T.Mesh(g,material(c,metal));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
 oval(parent,color,x,y,z,sx,sy,sz){return this.piece(parent,sphere(),color,x,y,z,sx,sy,sz);}
 buildBody(){const b=this.body,a=this.a;
  for(const sign of [-1,1]){this.oval(b,a.body,sign*.15,.36,0,.15,.26,.145);this.oval(b,this.row.race==='Halfling'?a.skin:'#4B3327',sign*.15,.16,.05,.15,.085,.20);}
  const trunk=geo('peg-torso',()=>new T.LatheGeometry([new T.Vector2(.18,0),new T.Vector2(.27,.04),new T.Vector2(.30,.19),new T.Vector2(.28,.43),new T.Vector2(.24,.61),new T.Vector2(.11,.68)],24));
  const torso=this.piece(b,trunk,a.body,0,.48,0,1,1,.80);torso.name='colored-body';
  for(const sign of [-1,1]){const arm=this.oval(b,a.body,sign*.285,.88,.01,.125,.25,.12);arm.rotation.z=-sign*.22;this.oval(b,a.skin,sign*.33,.66,.025,.102,.115,.10);}
  this.piece(b,cyl(),a.skin,0,1.18,0,.115,.16,.115);
 }
 buildFace(){const b=this.body,a=this.a,elf=this.row.race==='Elf';const head=this.oval(b,a.skin,0,1.43,0,.255,.295,.23);head.name='head';
  for(const sign of [-1,1]){
   if(elf){const ear=this.piece(b,cone(),a.skin,sign*.254,1.48,-.008,.066,.25,.085);ear.rotation.z=-sign*1.08;ear.name='pointed-elf-ear';}
   else this.oval(b,a.skin,sign*.235,1.44,-.005,.065,.094,.065).name='rounded-ear';
   const shape={round:[.063,.046,0],almond:[.070,.032,.23],narrow:[.068,.022,.12],wide:[.070,.055,0],sleepy:[.065,.027,-.13]}[a.eyeStyle];
   const eye=this.oval(b,'#F4E9D4',sign*.092,1.476,.209,shape[0],shape[1],.021);eye.rotation.z=sign*shape[2];eye.name='eye-'+a.eyeStyle;
   this.oval(b,a.eyes,sign*.092,1.476,.227,.026,Math.min(.030,shape[1]*.72),.010).name='iris';
   this.oval(b,'#212124',sign*.092,1.476,.235,.012,Math.min(.019,shape[1]*.46),.007);
   const brow=this.oval(b,a.hair,sign*.093,1.546,.203,.065,.015,.020);brow.rotation.z=sign*-.08;
   if(a.glasses){const lens=this.piece(b,ring(),'#302927',sign*.092,1.477,.246,.066,.060,.063,.2);lens.name='glasses';}
  }
  if(a.glasses)this.piece(b,box(),'#302927',0,1.482,.245,.055,.016,.024,.2);
  this.oval(b,a.skin,0,1.419,.235,.034,.047,.042);
  this.oval(b,'#784833',0,1.353,.216,.067,.012,.016);
  if(a.beard){const beard=this.oval(b,a.hair,0,1.31,.166,.177,.135,.108);beard.name='beard';this.oval(b,a.hair,0,1.378,.24,.12,.024,.024);}
 }
 buildHair(){const b=this.body,a=this.a;if(a.hairStyle==='bald')return;
  this.oval(b,a.hair,0,1.63,-.023,.253,.123,.228).name='hair-crown';
  this.oval(b,a.hair,0,1.52,-.125,.24,.218,.123);
  if(a.hairStyle==='swept')for(let i=0;i<4;i++){const m=this.oval(b,a.hair,-.115+i*.075,1.613+.024*i,.135,.092,.094,.067);m.rotation.z=.35;}
  if(a.hairStyle==='long')for(const sign of [-1,1])this.oval(b,a.hair,sign*.202,1.30,-.10,.074,.26,.112);
  if(a.hairStyle==='bun')this.oval(b,a.hair,0,1.70,-.17,.12,.13,.12);
 }
 buildClothing(){const b=this.body,r=this.row.race,a=this.a;
  this.piece(b,cyl(),'#5E3D2A',0,.67,0,.284,.085,.235);
  this.piece(b,box(),'#D9AE65',0,.67,.239,.10,.08,.035,.45);
  if(r==='Elf'){const tunic=this.piece(b,cone(),a.body,0,.56,0,.32,.33,.25);tunic.rotation.z=Math.PI;const trim=this.piece(b,box(),'#E1C17D',0,.96,.234,.045,.36,.032);trim.rotation.z=-.44;this.oval(b,'#DDBB60',.12,1.035,.214,.065,.043,.025);}
  if(r==='Halfling'){for(const sign of [-1,1]){this.oval(b,'#E8D9B1',sign*.28,.92,.018,.112,.15,.116);this.piece(b,box(),a.body,sign*.075,.91,.205,.11,.36,.055);}this.piece(b,box(),'#E1D2AB',0,.95,.212,.09,.37,.045);}
  if(r==='Wizard'||['mage','healer'].includes(this.row.role)){const robe=this.piece(b,cone(),a.body,0,.51,0,.32,.55,.25);robe.rotation.z=Math.PI;this.piece(b,box(),'#E4C375',0,.81,.243,.035,.31,.025);}
  // These wooden props define the toy silhouette only, without equipment effects.
  if(r==='Wizard'){this.piece(b,cyl(),a.body,0,1.69,0,.35,.06,.35).name='cosmetic-wizard-hat';const cap=this.piece(b,cone(),a.body,0,1.88,0,.238,.37,.238);cap.rotation.z=.10;this.piece(b,cyl(),'#BF9C61',0,1.744,0,.222,.056,.222);
    if(!rank(this.row,'spell')){const staff=this.piece(b,cyl(),'#805B3B',.35,.80,.06,.038,1.34,.038);staff.name='cosmetic-wizard-staff';staff.rotation.z=-.10;}
  }
  if(r==='Halfling'){if(this.row.sex==='Female'){const skirt=this.piece(b,cone(),a.body,0,.51,0,.34,.42,.26);skirt.rotation.z=Math.PI;skirt.name='hobbit-skirt';}if(!rank(this.row,'weapon')){const stick=this.piece(b,cyl(),'#9B714A',.35,.57,.08,.028,.86,.028);stick.name='cosmetic-walking-stick';stick.rotation.z=-.12;}}

 }
 buildKit(){const b=this.body,r=this.row.race,role=this.row.role,armorRank=rank(this.row,'armor'),royal=this.isNpc&&/Royal (castle|throne) guard/.test(this.row.rankTitle||''),guardDuty=this.isNpc&&/guard/i.test(this.row.rankTitle||'')&&this.row.damage>0;
  if(armorRank){const color=armorRank===1?'#85613E':armorRank===2?'#8C969D':armorRank===3?'#ADB7BE':'#C58757';const group=new T.Group();group.name='equipped-armor';b.add(group);
    this.oval(group,color,0,.92,.192,.226,.24,.085).material=material(color,armorRank>1?.40:0);
    for(const sign of [-1,1])this.oval(group,color,sign*.26,1.047,.012,.133,.098,.137).material=material(color,armorRank>1?.40:0);
    // Torso armor and headgear are independent earned equipment.
  }
  if(rank(this.row,'helmet')||royal){const helmet=this.oval(b,'#AAB6BF',0,1.62,-.035,.283,.137,.25);helmet.name='equipped-helmet';helmet.material=material('#AAB6BF',.40);}
  if(rank(this.row,'mask')){const tint=['','#8355a6','#c9cdd6','#e4be63'][Math.min(3,rank(this.row,'mask'))];const m=new T.Group();m.name='masquerade-mask';b.add(m);for(const side of [-1,1]){const trim=this.oval(m,tint,side*.11,1.49,.22,.115,.068,.025);trim.material=material(tint,.25);this.oval(m,'#20202c',side*.11,1.49,.243,.058,.032,.018);}this.piece(m,box(),tint,0,1.485,.23,.055,.045,.025);}
  if(rank(this.row,'shield')){const sh=this.oval(b,'#AAB6BF',-.38,.74,.12,.18,.24,.06);sh.name='equipped-shield';sh.material=material('#AAB6BF',.45);}
  if(royal){const badge=this.piece(b,box(),'#E9C765',.10,1.02,.29,.075,.085,.025,.5);badge.name='npc-royal-insignia';}
  if(!guardDuty&&!rank(this.row,'weapon')&&!rank(this.row,'spell'))return;
  const kit=new T.Group();kit.name=guardDuty?'npc-duty-weapon':'equipped-weapon';kit.position.set(.34,.67,.07);kit.rotation.z=-.15;b.add(kit);
  if(r==='Dwarf'&&rank(this.row,'weapon')){this.piece(kit,cyl(),'#805B3B',0,.02,0,.038,.70,.038);this.piece(kit,box(),'#ADB7BE',.10,.31,0,.28,.20,.08,.4);}
  else if(rank(this.row,'spell')&&['mage','healer'].includes(role)){kit.name='equipped-magic';this.piece(kit,cyl(),'#845A3B',0,.20,0,.037,.87,.037);this.oval(kit,'#64CED5',0,.67,0,.085,.094,.085);}
  else{this.piece(kit,box(),'#B9C5C9',0,.21,0,.075,r==='Halfling'?.35:.52,.045,.45);this.piece(kit,box(),'#C6A165',0,-.04,0,.18,.035,.055,.30);this.piece(kit,cyl(),'#5E3D2A',0,-.115,0,.035,.15,.035);}
 }
}
export const woodenFigure=(row,opt)=>new WoodenAdventurer(row,opt).root;
export function woodenNpc(row,role='warrior',race='Human'){return woodenFigure({...npcAppearance(row),race,role},{base:false,npc:true});}
let portraitRenderer,portraitScene,portraitCamera;
const cache=new Map();
export function characterPortrait(row,angle=.42){
 const key=appearanceKey(row)+'|'+equipmentVisualKey(row)+'|'+angle;if(cache.has(key))return cache.get(key);
 if(!portraitRenderer){portraitRenderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});portraitRenderer.setSize(256,256,false);portraitRenderer.outputColorSpace=T.SRGBColorSpace;portraitRenderer.toneMapping=T.ACESFilmicToneMapping;portraitScene=new T.Scene();portraitScene.add(new T.HemisphereLight('#fff4dc','#5e678a',2.5));const lamp=new T.DirectionalLight('#ffe9cf',3);lamp.position.set(3,5,4);portraitScene.add(lamp);portraitCamera=new T.PerspectiveCamera(33,1,.1,40);}
 const model=woodenFigure(row),box=new T.Box3().setFromObject(model),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());model.position.sub(center);portraitScene.add(model);const d=Math.max(size.x,size.y,size.z)*1.90;portraitCamera.position.set(Math.sin(angle)*d,d*.17,Math.cos(angle)*d);portraitCamera.lookAt(0,0,0);portraitRenderer.render(portraitScene,portraitCamera);const data=portraitRenderer.domElement.toDataURL();portraitScene.remove(model);if(cache.size>=48)cache.delete(cache.keys().next().value);cache.set(key,data);return data;
}
