// Modular, reusable wooden tabletop figurines made from shared meshes. The same factory
// draws the picker, in-game character and portraits. Cosmetic data does not affect moves.
import * as T from 'three';
import {buildCarvedHuman,carvedHexBase,visualProfile,carvedWoodMaterial,tone,GILT} from './carved-human.js';
import {normalizeAppearance,appearanceKey,npcAppearance,starterHat,lowerStyle} from './character-profile.js';
const geometry=new Map(),materials=new Map();
const geo=(name,make)=>{if(!geometry.has(name))geometry.set(name,make());return geometry.get(name);};
const sphere=()=>geo('sphere',()=>new T.SphereGeometry(1,20,14));
const cyl=()=>geo('cylinder',()=>new T.CylinderGeometry(1,1,1,24));
const cone=()=>geo('cone',()=>new T.ConeGeometry(1,1,20));
const box=()=>geo('box',()=>new T.BoxGeometry(1,1,1));
const ring=()=>geo('ring',()=>new T.TorusGeometry(1,.105,10,28));
const material=(color,metal=0)=>{const k=color+'|'+metal;if(!materials.has(k))materials.set(k,carvedWoodMaterial(color,metal?.42:.76,metal,!metal));return materials.get(k);};
// Only equipped ranks count; cosmetic roles never supply weapons or armor.
const rank=(row,key)=>key==='shield'&&row.shieldIntegrity===0?0:Math.max(0,Number(row[key])||0);
// Older save rows may omit selection. Only an earned legacy quest weapon or an
// explicit equipped selection appears; newly acquired but stowed gear never does.
export const visibleQuestWeapon=row=>row.questWeapon!==undefined?row.questWeapon:row.lance&&row.level===2?'lance':row.blade?'blade':row.lance?'lance':null;
export const visibleFireMail=row=>row.fireMailEquipped===true||row.fireMailEquipped===undefined&&!!row.fireMail;
export const equipmentVisualKey=row=>[...['armor','helmet','mask','weapon','shield','spell'].map(k=>rank(row,k)),visibleQuestWeapon(row)||'',Number(visibleFireMail(row))].join(':');
export class WoodenAdventurer {
 constructor(row,{base=true,npc=false,style='carved',detail='high'}={}){
  this.row=row;this.a=normalizeAppearance(row.appearance,row.race);this.root=new T.Group();this.root.name='wooden-adventurer';this.root.userData={race:row.race,role:row.role,appearance:{...this.a},playerColor:row.color||null};this.body=new T.Group();this.root.add(this.body);this.isNpc=npc;
  const rac=row.race||'Human',female=row.sex==='Female',male=row.sex==='Male';
  this.body.scale.set((rac==='Dwarf'?1.18:rac==='Elf'?.89:rac==='Halfling'?.82:1)*(female?.91:male?1.04:1),rac==='Dwarf'?.84:rac==='Elf'?1.07:rac==='Halfling'?.74:1,1);
  const carved=style==='carved'&&(!npc||!!row.visualKind);
  if(carved){
    const profile=visualProfile(rac,row.visualKind);
    this.body.scale.set(profile.width*(female?.91:male?1.04:1),profile.height,profile.width);
    buildCarvedHuman(this.body,this.a,{...row,questWeapon:visibleQuestWeapon(row)},detail);
    // Preserve the v120 selectable styles for real players.
    if(!npc){this.buildHair();this.buildBeard();this.buildStarterHat();}
  }else{this.buildBody();this.buildFace();this.buildHair();this.buildClothing();this.buildStarterHat();}
  this.buildKit();
  if(base&&carved)carvedHexBase(this.root,npc?'#A97646':row.color||'#FFC000',npc);
  else if(base){const disc=this.piece(this.root,cyl(),row.color||'#FFC000',0,.06,0,.44,.12,.44);disc.name='player-colored-base';this.piece(this.root,cyl(),'#30251F',0,.016,0,.45,.032,.45);}
 }
 piece(parent,g,c,x,y,z,sx,sy,sz,metal=0){const m=new T.Mesh(g,material(c,metal));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
 oval(parent,color,x,y,z,sx,sy,sz){return this.piece(parent,sphere(),color,x,y,z,sx,sy,sz);}
 buildBody(){const b=this.body,a=this.a;
  for(const sign of [-1,1]){this.oval(b,a.body,sign*.15,.36,0,.15,.26,.145);this.oval(b,this.row.race==='Halfling'?a.skin:'#4B3327',sign*.15,.16,.05,.15,.085,.20);}
  // Subtle waist and hip shaping for the feminine wooden-toy body, not a combat modifier.
  const feminine=this.row.sex==='Female';
  const profile=feminine?[[.19,0],[.30,.06],[.27,.18],[.22,.30],[.265,.46],[.245,.59],[.11,.68]]:[[.18,0],[.27,.04],[.30,.19],[.28,.43],[.24,.61],[.11,.68]];
  const trunk=geo(feminine?'peg-torso-feminine':'peg-torso',()=>new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),24));
  const torso=this.piece(b,trunk,a.body,0,.48,0,1,1,.80);torso.name='colored-body';torso.userData.silhouette=feminine?'feminine':'standard';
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
  this.buildBeard();
 }
 buildBeard(){const b=this.body,a=this.a;
  if(a.beard){
   const style=a.beardStyle||'full',group=new T.Group();group.name='beard';group.userData.style=style;b.add(group);
   if(style==='moustache'){for(const side of [-1,1]){const part=this.oval(group,a.hair,side*.046,1.378,.239,.06,.026,.022);part.rotation.z=side*.18;}}
   else if(style==='goatee'){this.oval(group,a.hair,0,1.302,.203,.074,.085,.052);this.oval(group,a.hair,0,1.378,.24,.076,.020,.020);}
   else if(style==='short'){this.oval(group,a.hair,0,1.318,.175,.156,.087,.075);this.oval(group,a.hair,0,1.378,.24,.10,.022,.022);}
   else if(style==='braided'){this.oval(group,a.hair,0,1.31,.166,.168,.105,.09);for(const side of [-1,1]){for(let i=0;i<3;i++)this.oval(group,a.hair,side*.07,1.26-i*.06,.205,.052,.058,.048);this.piece(group,cyl(),'#D9AE65',side*.07,1.11,.205,.045,.025,.045);}}
   else{this.oval(group,a.hair,0,1.31,.166,.177,.135,.108);this.oval(group,a.hair,0,1.378,.24,.12,.024,.024);}
  }
 }
 buildHair(){
  const b=this.body,a=this.a,style=a.hairStyle;if(style==='bald')return;
  const g=new T.Group();g.name='hair-'+style;b.add(g);
  if(style==='part-bald'){for(const side of [-1,1])this.oval(g,a.hair,side*.207,1.50,-.046,.066,.174,.176);this.oval(g,a.hair,0,1.48,-.145,.226,.142,.108);return;}
  if(style==='short-afro'||style==='long-afro'){
   const long=style==='long-afro',radius=long?.305:.244,curl=long?.086:.058;
   // Rounded wood-toy silhouette with a textured crown and an open face.
   this.oval(g,a.hair,0,1.64,-.045,radius,long?.235:.145,radius*.85).name='afro-crown';
   for(let band=0;band<3;band++){
    const rings=long?[12,10,6]:[10,8,4],height=1.60+band*(long?.09:.064),width=radius*(1-band*.26);
    for(let i=0;i<rings[band];i++){const theta=(i+band*.5)*Math.PI*2/rings[band];this.oval(g,a.hair,Math.cos(theta)*width,height,-.035+Math.sin(theta)*width*.84,curl,curl,curl).name='afro-curl';}
   }
   if(long)for(let i=0;i<9;i++){const theta=Math.PI+i*Math.PI/8;this.oval(g,a.hair,Math.cos(theta)*.27,1.46,-.045+Math.sin(theta)*.22,.087,.105,.085).name='afro-curl';}
   return;
  }
  this.oval(g,tone(a.hair,.76),0,1.63,-.023,.253,.123,.228).name='hair-crown';
  // Separate sweeping locks cast real shadows, including on the shortest hair setting.
  for(let i=0;i<6;i++){
   const x=(i-2.5)*.068,lock=this.oval(g,tone(a.hair,.82+(i%3)*.18),x,1.663+(i%2)*.013,.139,.051,.113,.054);
   lock.rotation.z=.72-i*.06;lock.name='carved-hair-lock';
  }
  this.oval(g,a.hair,0,1.52,-.125,.24,.218,.123);
  if(style==='swept')for(let i=0;i<4;i++){const m=this.oval(g,a.hair,-.115+i*.075,1.613+.024*i,.135,.092,.094,.067);m.rotation.z=.35;}
  if(style==='long'||style==='straight')for(const side of [-1,1]){
   this.oval(g,a.hair,side*.202,1.30,-.10,.074,.26,.112);
   if(style==='straight')this.piece(g,box(),a.hair,side*.185,1.35,-.11,.086,.37,.10);
  }
  if(style==='bun')this.oval(g,a.hair,0,1.70,-.17,.12,.13,.12);
  if(style==='curly')for(let i=0;i<10;i++){const theta=i*Math.PI*2/10;this.oval(g,a.hair,Math.cos(theta)*.19,1.65+(i%2)*.03,Math.sin(theta)*.16,.087,.09,.087);}
  if(style==='bouffant'){this.oval(g,a.hair,0,1.744,-.07,.253,.161,.208);for(const side of [-1,1])this.oval(g,a.hair,side*.182,1.65,.027,.085,.12,.135);}
  if(style==='spiky')for(let i=0;i<5;i++){const tuft=this.piece(g,cone(),a.hair,-.16+i*.08,1.74+(i%2)*.04,.018,.066,.22,.07);tuft.rotation.z=(2-i)*.13;}
 }
 buildClothing(){const b=this.body,r=this.row.race,a=this.a;
  const beltRadius=this.row.sex==='Female'?.30:.32;
  this.piece(b,cyl(),a.beltColor||'#5E3D2A',0,.67,0,beltRadius,.085,beltRadius*.82).name='cosmetic-leather-belt';
  this.piece(b,box(),a.buckleColor||'#D9AE65',0,.67,beltRadius*.82+.014,.10,.08,.035,.45).name='cosmetic-belt-buckle';
  if(r==='Elf'){const tunic=this.piece(b,cone(),a.body,0,.56,0,.32,.33,.25);tunic.rotation.z=Math.PI;const trim=this.piece(b,box(),'#E1C17D',0,.96,.234,.045,.36,.032);trim.rotation.z=-.44;this.oval(b,'#DDBB60',.12,1.035,.214,.065,.043,.025);}
  if(r==='Halfling'){for(const sign of [-1,1]){this.oval(b,'#E8D9B1',sign*.28,.92,.018,.112,.15,.116);this.piece(b,box(),a.body,sign*.075,.91,.205,.11,.36,.055);}this.piece(b,box(),'#E1D2AB',0,.95,.212,.09,.37,.045);}
  if(r==='Wizard'||['mage','healer'].includes(this.row.role)){const robe=this.piece(b,cone(),a.body,0,.51,0,.32,.55,.25);robe.rotation.z=Math.PI;this.piece(b,box(),'#E4C375',0,.81,.243,.035,.31,.025);}
  // These wooden props define the toy silhouette only, without equipment effects.
  if(r==='Wizard'){
    if(!rank(this.row,'spell')){const staff=this.piece(b,cyl(),'#805B3B',.35,.80,.06,.038,1.34,.038);staff.name='cosmetic-wizard-staff';staff.rotation.z=-.10;}
  }
  if(lowerStyle(a,r,this.row.sex)==='skirt'){
   const form=geo('wooden-skirt',()=>new T.LatheGeometry([[.32,0],[.33,.04],[.29,.17],[.24,.30],[.20,.42]].map(([x,y])=>new T.Vector2(x,y)),24));
   this.piece(b,form,a.body,0,.22,0,1,1,.82).name='cosmetic-skirt';
  }
  if(r==='Halfling'){if(!rank(this.row,'weapon')){const stick=this.piece(b,cyl(),'#9B714A',.35,.57,.08,.028,.86,.028);stick.name='cosmetic-walking-stick';stick.rotation.z=-.12;}}

 }
 buildStarterHat(){
  const row=this.row,b=this.body,a=this.a,royal=this.isNpc&&/Royal (castle|throne) guard/.test(row.rankTitle||'');
  if(rank(row,'helmet')||royal)return; // Protection replaces cosmetic headwear, it never stacks.
  if(this.isNpc&&row.race!=='Wizard'&&!a.hatStyle)return;
  const {style,color}=starterHat(a,row.race,row.role);
  if(style==='none')return;
  const hat=new T.Group();hat.name='cosmetic-'+(style==='wizard'?'wizard-hat':style+'-hat');b.add(hat);if(['bouffant','spiky'].includes(a.hairStyle))hat.position.y=.11;else if(a.hairStyle==='short-afro')hat.position.y=.07;else if(a.hairStyle==='long-afro')hat.position.y=.17;
  if(style==='wizard'){
   this.piece(hat,cyl(),GILT,0,1.68,0,.365,.026,.36);this.piece(hat,cyl(),color,0,1.71,0,.35,.06,.35);const crown=this.piece(hat,cone(),color,0,1.91,0,.238,.43,.238);crown.rotation.z=.16;this.piece(hat,cyl(),GILT,0,1.766,0,.235,.060,.225);
   this.oval(hat,GILT,-.04,1.91,.20,.045,.061,.027).name='cosmetic-gilt-hat-medallion';
  }else if(style==='hood'){
   this.oval(hat,tone(color,.65),0,1.57,-.12,.29,.24,.20);this.oval(hat,color,0,1.72,-.02,.26,.12,.23);
   for(const side of [-1,1]){const hem=this.oval(hat,GILT,side*.238,1.56,.055,.048,.181,.055);hem.rotation.z=-side*.28;}
  }else if(style==='leaf'){
   this.oval(hat,GILT,0,1.66,-.04,.269,.037,.24);this.oval(hat,color,0,1.70,-.04,.26,.10,.23);const point=this.piece(hat,cone(),color,0,1.79,-.09,.16,.24,.15);point.rotation.x=-.55;this.oval(hat,'#D0AE66',.16,1.73,.14,.038,.059,.018);
  }else if(style==='brimmed'){
   this.piece(hat,cyl(),GILT,0,1.678,0,.35,.025,.33);this.piece(hat,cyl(),color,0,1.71,0,.34,.05,.32);this.oval(hat,color,0,1.77,0,.23,.13,.22);this.piece(hat,cyl(),GILT,0,1.74,0,.23,.037,.22);
  }else{
   this.oval(hat,tone(color,.76),0,1.70,-.035,.278,.040,.244);this.oval(hat,color,0,1.77,-.035,.275,.112,.242);this.oval(hat,GILT,0,1.71,.202,.244,.022,.037);this.oval(hat,tone(color,.88),0,1.707,.224,.172,.026,.103);
  }
 }
 buildKit(){const b=this.body,r=this.row.race,role=this.row.role,armorRank=rank(this.row,'armor'),royal=this.isNpc&&/Royal (castle|throne) guard/.test(this.row.rankTitle||''),guardDuty=this.isNpc&&/guard/i.test(this.row.rankTitle||'')&&this.row.damage>0;
  if(armorRank||visibleFireMail(this.row)){const color=visibleFireMail(this.row)?'#B96136':armorRank===1?'#85613E':armorRank===2?'#8C969D':armorRank===3?'#ADB7BE':'#C58757';const group=new T.Group();group.name=visibleFireMail(this.row)?'equipped-fire-mail':'equipped-armor';b.add(group);
    this.oval(group,color,0,.92,.192,.226,.24,.085).material=material(color,armorRank>1?.40:0);
    for(const sign of [-1,1])this.oval(group,color,sign*.26,1.047,.012,.133,.098,.137).material=material(color,armorRank>1?.40:0);
    if(visibleFireMail(this.row)){this.oval(group,'#E3AC57',0,.92,.265,.075,.105,.018).name='fire-mail-medallion';for(const side of [-1,1])this.oval(group,'#BF492E',side*.26,1.05,.08,.091,.055,.083).name='fire-mail-trim';}
    // Torso armor and headgear are independent earned equipment.
  }
  if(rank(this.row,'helmet')||royal){const helmet=this.oval(b,'#AAB6BF',0,1.62,-.035,.283,.137,.25);helmet.name='equipped-helmet';helmet.material=material('#AAB6BF',.40);}
  if(rank(this.row,'mask')){const tint=['','#8355a6','#c9cdd6','#e4be63'][Math.min(3,rank(this.row,'mask'))];const m=new T.Group();m.name='masquerade-mask';b.add(m);for(const side of [-1,1]){const trim=this.oval(m,tint,side*.11,1.49,.22,.115,.068,.025);trim.material=material(tint,.25);this.oval(m,'#20202c',side*.11,1.49,.243,.058,.032,.018);}this.piece(m,box(),tint,0,1.485,.23,.055,.045,.025);}
  if(rank(this.row,'shield')){const sh=this.oval(b,'#AAB6BF',-.38,.74,.12,.18,.24,.06);sh.name='equipped-shield';sh.material=material('#AAB6BF',.45);}
  if(royal){const badge=this.piece(b,box(),'#E9C765',.10,1.02,.29,.075,.085,.025,.5);badge.name='npc-royal-insignia';}
  const quest=visibleQuestWeapon(this.row);if(!guardDuty&&!quest&&!rank(this.row,'weapon')&&!rank(this.row,'spell'))return;
  const kit=new T.Group();kit.name=guardDuty?'npc-duty-weapon':'equipped-weapon';kit.position.set(.34,.67,.07);kit.rotation.z=-.15;b.add(kit);
  if(quest==='lance'){
   // The actual carved right hand is centered at (.355,.674,.045). The shaft
   // crosses that grip, its long metal point projects forward in the attack direction.
   kit.name='equipped-dragon-lance';kit.position.set(.355,.674,.045);kit.rotation.set(1.16,0,-.05);
   this.piece(kit,cyl(),'#704627',0,.23,0,.038,1.90,.038).name='lance-wood-shaft';
   this.piece(kit,cyl(),'#C7A15E',0,0,0,.050,.24,.050,.3).name='lance-grip';
   this.piece(kit,cyl(),'#C7A15E',0,1.14,0,.065,.15,.065,.4).name='lance-gilt-collar';
   this.piece(kit,cone(),'#BFCBD0',0,1.39,0,.13,.48,.10,.62).name='lance-steel-point';
   this.piece(kit,cyl(),'#A8B2B9',0,-.76,0,.048,.12,.048,.4).name='lance-butt-cap';
  }else if(quest==='blade'){
   kit.name='equipped-quest-longsword';kit.position.set(.355,.674,.045);kit.rotation.z=-.18;
   this.piece(kit,box(),'#C5D2D8',0,.36,0,.11,.82,.052,.56).name='longsword-blade';
   this.piece(kit,box(),'#E0B45C',0,-.06,0,.28,.052,.074,.4).name='longsword-crossguard';
   this.piece(kit,cyl(),'#6B422B',0,-.15,0,.041,.18,.041).name='longsword-grip';
   this.oval(kit,'#D9AB54',0,-.25,0,.061,.048,.056).name='longsword-pommel';
  }else if(r==='Dwarf'&&rank(this.row,'weapon')){this.piece(kit,cyl(),'#805B3B',0,.02,0,.038,.70,.038);this.piece(kit,box(),'#ADB7BE',.10,.31,0,.28,.20,.08,.4);}
  else if(rank(this.row,'spell')&&['mage','healer'].includes(role)){kit.name='equipped-magic';this.piece(kit,cyl(),'#845A3B',0,.20,0,.037,.87,.037);this.oval(kit,'#64CED5',0,.67,0,.085,.094,.085);}
  else{this.piece(kit,box(),'#B9C5C9',0,.21,0,.075,r==='Halfling'?.35:.52,.045,.45);this.piece(kit,box(),'#C6A165',0,-.04,0,.18,.035,.055,.30);this.piece(kit,cyl(),'#5E3D2A',0,-.115,0,.035,.15,.035);}
 }
}
export const woodenFigure=(row,opt)=>new WoodenAdventurer(row,opt).root;
export function woodenNpc(row,role='warrior',race='Human',detail='medium'){
 const kind=row.visualKind||(['imp','gnome','fairy'].includes(row.species)?row.species:row.courtClass==='noble'?'noble':row.courtClass==='knave'?'knave':row.rankTitle?'guard':/^merchant-|^forest-merchant$/.test(row.id||'')?'merchant':/prisoner/.test(row.id||'')?'prisoner':null);
 const n=npcAppearance(row);
 return woodenFigure({...n,race,role,visualKind:kind},{base:false,npc:true,detail});
}
let portraitRenderer,portraitScene,portraitCamera;
const cache=new Map();
export function characterPortrait(row,angle=.42){
 const key=appearanceKey(row)+'|'+equipmentVisualKey(row)+'|'+angle;if(cache.has(key))return cache.get(key);
 if(!portraitRenderer){portraitRenderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});portraitRenderer.setSize(512,512,false);portraitRenderer.outputColorSpace=T.SRGBColorSpace;portraitRenderer.toneMapping=T.ACESFilmicToneMapping;portraitRenderer.toneMappingExposure=1.07;portraitScene=new T.Scene();portraitScene.add(new T.HemisphereLight('#fff4dc','#74624d',1.55));const lamp=new T.DirectionalLight('#fff0d6',3.6);lamp.position.set(-3,5,4);portraitScene.add(lamp);const rimP=new T.DirectionalLight('#ffce7f',2);rimP.position.set(-3,4,-4);portraitScene.add(rimP);portraitCamera=new T.PerspectiveCamera(33,1,.1,40);}
 const model=woodenFigure(row),box=new T.Box3().setFromObject(model),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());model.position.sub(center);portraitScene.add(model);const d=Math.max(size.x,size.y,size.z)*1.78;portraitCamera.position.set(Math.sin(angle)*d,d*.17,Math.cos(angle)*d);portraitCamera.lookAt(0,0,0);portraitRenderer.render(portraitScene,portraitCamera);const data=portraitRenderer.domElement.toDataURL();portraitScene.remove(model);if(cache.size>=48)cache.delete(cache.keys().next().value);cache.set(key,data);return data;
}
