// Original carved-wood fighter prototype. Reuses the existing character profile and
// is purely visual: it never changes inventory, combat, abilities or campaign data.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {lowerStyle} from './character-profile.js';

const meshes=new Map(),materials=new Map();
// These proportions are render-only; game statistics remain in the rules engine.
export const raceProfiles=Object.freeze({
 Human:{width:1,height:1},Dwarf:{width:1.25,height:.78},
 Elf:{width:.85,height:1.08},Wizard:{width:.95,height:1},
 Halfling:{width:.80,height:.68}
});
const npcProfiles=Object.freeze({
 imp:{width:.75,height:.67},gnome:{width:1.05,height:.70},
 fairy:{width:.62,height:.79},guard:{width:1.12,height:1.02},
 prisoner:{width:.91,height:.95},knave:{width:.92,height:.98},
 noble:{width:.90,height:1.05},king:{width:1.15,height:1.02},
 merchant:{width:1.08,height:.98}
});
export const visualProfile=(race,kind)=>npcProfiles[kind]||raceProfiles[race]||raceProfiles.Human;

const geo=(key,make)=>{
 if(!meshes.has(key))meshes.set(key,make());
 return meshes.get(key);
};
const bevelBox=(detail='high')=>geo('bevel-'+detail,()=>new RoundedBoxGeometry(1,1,1,detail==='high'?4:detail==='medium'?2:1,.12));
const oval=detail=>geo('oval-'+detail,()=>new T.SphereGeometry(1,detail==='high'?24:detail==='medium'?18:12,detail==='high'?16:detail==='medium'?12:8));
const hex=()=>geo('hex-base',()=>new T.LatheGeometry([
 new T.Vector2(0,0),new T.Vector2(.93,0),new T.Vector2(1,.13),
 new T.Vector2(1,.87),new T.Vector2(.90,1),new T.Vector2(0,1)
],6));
let grain;
function woodGrain(){
 if(grain||typeof document==='undefined')return grain;
 const c=document.createElement('canvas');c.width=c.height=256;
 const ctx=c.getContext('2d');ctx.fillStyle='#f4f1e9';ctx.fillRect(0,0,256,256);
 // Analytic, repeatable grain; a single small shared texture rather than per-model images.
 for(let n=0;n<150;n++){
  const x=n*1.79,phase=n*1.618;
  ctx.beginPath();ctx.strokeStyle=n%5===0?'rgba(60,43,25,.14)':'rgba(75,55,34,.06)';
  ctx.lineWidth=n%7===0?1.2:.55;
  for(let y=0;y<=256;y+=4){
   const k=x+Math.sin(y*.029+phase)*2.4+Math.sin(y*.011+phase*.4)*5.0;
   if(!y)ctx.moveTo(k,y);else ctx.lineTo(k,y);
  }
  ctx.stroke();
 }
 grain=new T.CanvasTexture(c);grain.colorSpace=T.SRGBColorSpace;grain.anisotropy=2;
 return grain;
}
function wood(color,pattern=true,metal=0){
 const k=color+'|'+pattern+'|'+metal;
 if(!materials.has(k))materials.set(k,new T.MeshStandardMaterial({
  color,map:pattern?woodGrain():null,roughness:metal?.45:.72,metalness:metal
 }));
 return materials.get(k);
}
export function carvedWoodMaterial(color,roughness=.78,metalness=0,faceted=false){
 const key='scenery|'+color+'|'+roughness+'|'+metalness+'|'+faceted;
 if(!materials.has(key)){
  const m=wood(color,roughness>=.4,metalness).clone();
  m.roughness=roughness;m.flatShading=faceted;materials.set(key,m);
 }
 return materials.get(key);
}
function piece(parent,geometry,color,x,y,z,sx,sy,sz,pattern=true,metal=0){
 const m=new T.Mesh(geometry,wood(color,pattern,metal));m.position.set(x,y,z);
 m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function tone(color,amount){return '#'+new T.Color(color).multiplyScalar(amount).getHexString();}
function tunic(detail){
 return geo('tunic-'+detail,()=>{
  const outline=new T.Shape();
  outline.moveTo(-.24,0);outline.lineTo(.24,0);outline.lineTo(.205,.27);
  outline.lineTo(.25,.54);outline.lineTo(.17,.63);outline.lineTo(-.17,.63);
  outline.lineTo(-.25,.54);outline.lineTo(-.205,.27);outline.closePath();
  const g=new T.ExtrudeGeometry(outline,{depth:.27,bevelEnabled:true,bevelThickness:.045,bevelSize:.035,bevelSegments:detail==='high'?3:detail==='medium'?2:1,steps:1});
  g.translate(0,0,-.135);return g;
 });
}
function sculptedHead(detail){
 return geo('sculpted-head-'+detail,()=>{
  const shape=new T.Shape();
  shape.moveTo(-.105,-.186);shape.quadraticCurveTo(-.166,-.176,-.186,-.119);
  shape.quadraticCurveTo(-.214,-.048,-.211,.056);
  shape.quadraticCurveTo(-.201,.150,-.145,.188);
  shape.quadraticCurveTo(-.080,.214,0,.214);
  shape.quadraticCurveTo(.080,.214,.145,.188);
  shape.quadraticCurveTo(.201,.150,.211,.056);
  shape.quadraticCurveTo(.214,-.048,.186,-.119);
  shape.quadraticCurveTo(.166,-.176,.105,-.186);
  shape.quadraticCurveTo(0,-.207,-.105,-.186);shape.closePath();
  const g=new T.ExtrudeGeometry(shape,{depth:.28,bevelEnabled:true,bevelThickness:.070,bevelSize:.044,bevelSegments:detail==='high'?5:detail==='medium'?3:1,curveSegments:detail==='high'?6:detail==='medium'?4:2,steps:1});
  g.translate(0,0,-.14);return g;
 });
}
function smile(){
 return geo('smile',()=>new T.TubeGeometry(new T.CatmullRomCurve3([
  new T.Vector3(-.064,0,0),new T.Vector3(-.028,-.020,.006),
  new T.Vector3(.027,-.023,.007),new T.Vector3(.064,-.005,0)
 ]),12,.006,5,false));
}
export function carvedHexBase(root,color,npc=false){
 const stand=piece(root,hex(),'#3D2920',0,.004,0,.47,.035,.47);
 const disc=piece(root,hex(),color,0,.032,0,.455,.102,.455);
 disc.name=npc?'npc-natural-base':'player-colored-base';stand.name='base-wood-trim';return disc;
}
export function buildCarvedHuman(body,a,row,detail='high'){
 const race=row.race||'Human',kind=row.visualKind||race.toLowerCase(),pointed=['elf','imp','fairy'].includes(kind);
 const isPlayer=!row.visualKind;
 const b=bevelBox(detail),o=oval(detail),p=(g,c,x,y,z,sx,sy,sz,pattern=true,metal=0)=>piece(body,g,c,x,y,z,sx,sy,sz,pattern,metal);
 const block=(c,x,y,z,sx,sy,sz,pattern=true,metal=0)=>p(b,c,x,y,z,sx,sy,sz,pattern,metal);
 const soft=geo('soft-'+detail,()=>new RoundedBoxGeometry(1,1,1,detail==='high'?4:detail==='medium'?2:1,.26));
 const orb=(c,x,y,z,sx,sy,sz,pattern=true)=>p(o,c,x,y,z,sx,sy,sz,pattern);
 const seam=tone(a.body,.64),trim='#C9A677',dark='#614329',boots='#4B3025';
 // Solid carved legs and boot shapes, not loosely stacked spheres.
 for(const side of [-1,1]){
  block(seam,side*.145,.37,0,.226,.40,.235).name='trouser-leg';
  block(boots,side*.145,.18,.047,.255,.146,.33).name='boot';
  block('#6B4933',side*.145,.278,.022,.245,.10,.253).name='boot-cuff';
  block(trim,side*.145,.301,.155,.083,.035,.015).name='boot-detail';
 }
 p(tunic(detail),a.body,0,.51,0,1,1,1).name='colored-body';
 // Raised hem, neckline, and sewn sleeve cuffs in the same carved wood language.
 block(trim,0,.53,.168,.430,.055,.047).name='tunic-hem';
 for(const side of [-1,1]){
  const upper=p(soft,a.body,side*.296,.965,.012,.200,.285,.222);upper.rotation.z=-side*.23;
  const forearm=p(soft,trim,side*.341,.797,.028,.170,.155,.184);forearm.rotation.z=-side*.16;
  const hand=p(soft,a.skin,side*.355,.674,.045,.160,.170,.169);hand.rotation.z=-side*.13;hand.name='carved-hand';
  orb(a.skin,side*.299,.690,.118,.040,.054,.043);
  const collar=block(trim,side*.073,1.094,.181,.053,.151,.034);collar.rotation.z=side*.65;
 }
 // A real wraparound leather belt: the rounded ring of the torso profile is enclosed.
 block(a.beltColor||dark,0,.715,0,.468,.09,.368).name='wraparound-belt';
 block(a.buckleColor||'#D9AE65',0,.715,.196,.13,.105,.038,false,.3).name='gold-buckle';
 block('#69452D',0,.715,.220,.079,.055,.016,false);
 // Head and face use separate carved parts rather than a bare spherical peg.
 p(sculptedHead(detail),a.skin,0,1.455,-.001,1,1,1).name='head';
 block(tone(a.skin,.93),0,1.204,-.015,.177,.123,.172).name='neck';
 for(const side of [-1,1]){
  if(pointed){
   const ear=p(geo('ear',()=>new T.ConeGeometry(1,1,8)),a.skin,side*.285,1.495,-.025,.066,.30,.057);
   ear.rotation.z=-side*1.03;ear.name='pointed-ear';
   const inset=p(geo('ear-inset',()=>new T.ConeGeometry(1,1,6)),tone(a.skin,.75),side*.286,1.492,.021,.034,.15,.023);
   inset.rotation.z=-side*1.03;
  }else{
   orb(a.skin,side*.254,1.455,-.009,.056,.083,.055).name='rounded-ear';
   orb(tone(a.skin,.75),side*.267,1.453,.018,.022,.045,.026);
  }
  const eyeShape={round:[.055,.041],almond:[.060,.032],narrow:[.060,.023],wide:[.062,.048],sleepy:[.055,.026]}[a.eyeStyle];
  const [ew,eh]=eyeShape;
  orb('#584332',side*.099,1.491,.206,ew+.008,eh+.006,.022,false);
  orb('#F1DFC4',side*.099,1.491,.228,ew,eh,.016,false).name='eye-'+a.eyeStyle;
  orb(a.eyes,side*.099,1.490,.242,.027,Math.min(.033,eh),.009,false).name='iris';
  orb('#26201C',side*.095,1.491,.251,.014,Math.min(.023,eh),.006,false);
  orb('#FFF5D7',side*.089,1.502,.256,.006,.008,.004,false);
  const brow=block(a.hair,side*.101,1.558,.224,.124,.031,.035);brow.rotation.z=side*.12;
 }
 const nose=p(geo('nose',()=>new T.ConeGeometry(1,1,4)),tone(a.skin,.92),0,1.430,.255,.043,.095,.049);
 nose.rotation.x=Math.PI/2;nose.rotation.y=Math.PI/4;nose.name='carved-nose';
 p(smile(),'#70472E',0,1.347,.215,1,1,1,false).name='smile';
 if(a.glasses){
  const torus=geo('frame',()=>new T.TorusGeometry(1,.105,8,24));
  for(const side of [-1,1])p(torus,'#402B20',side*.10,1.492,.265,.078,.060,.064,false).name='glasses';
  block('#402B20',0,1.49,.263,.065,.016,.020,false);
 }
 if(!isPlayer&&a.beard){
  const longBeard=['dwarf','gnome','king'].includes(kind);
  for(let i=0;i<5;i++)orb(a.hair,(i-2)*.055,1.298-(longBeard?.075:0),.179,.061,longBeard?.175:.097,.068);
  for(const side of [-1,1])orb(a.hair,side*.051,1.384,.226,.064,.022,.034);
 }
 if(!isPlayer&&a.hairStyle!=='bald'&&kind!=='guard'){
  p(soft,a.hair,0,1.625,-.073,.534,.153,.420).name='hair-crown';
  for(const side of [-1,1]){
   const lock=p(soft,a.hair,side*.223,a.hairStyle==='long'?1.43:1.552,-.082,.12,a.hairStyle==='long'?.44:.22,.265);lock.rotation.z=side*.15;
  }
  const strands=a.hairStyle==='swept'?5:3;
  for(let i=0;i<strands;i++){const x=(i-(strands-1)/2)*.083;const lock=block(tone(a.hair,.92+i*.045),x,1.622-(i%2)*.013,.154,.106,.115,.095);lock.rotation.z=-.36;}
  if(a.hairStyle==='bun')orb(a.hair,0,1.66,-.23,.13,.13,.13);
  if(kind==='halfling')for(let i=0;i<10;i++){
    const theta=i*Math.PI*2/10;orb(tone(a.hair,.85+(i%4)*.09),Math.sin(theta)*.205,1.625+Math.sin(i*1.4)*.045,Math.cos(theta)*.18,.092,.092,.086);
  }
 }
 // Wardrobe and character-specific carved accessories, not stat-bearing gear.
 const cyl=(c,x,y,z,sx,sy,sz,metal=0)=>p(geo('cyl-'+detail,()=>new T.CylinderGeometry(1,1,1,detail==='high'?24:10)),c,x,y,z,sx,sy,sz,true,metal);
 const cone=(c,x,y,z,sx,sy,sz)=>p(geo('cone-'+detail,()=>new T.ConeGeometry(1,1,detail==='high'?20:8)),c,x,y,z,sx,sy,sz);
 const capColor=tone(a.body,.66),gold='#D4AD62';
 const clothCap=()=>{if(isPlayer)return;const cap=orb(capColor,0,1.724,-.021,.289,.107,.248);cap.rotation.z=.12;cap.name='cosmetic-fighter-cap';orb(capColor,0,1.663,.152,.274,.032,.16).rotation.z=.07;};
 const robe=(color,bottom=.34)=>{
   // The full robe replaces visible trousers and boots, avoiding geometry poking through.
   for(const part of body.children)if(['trouser-leg','boot','boot-cuff','boot-detail'].includes(part.name))part.visible=false;
   const skirt=p(geo('skirt-'+bottom+'-'+detail,()=>new T.CylinderGeometry(.19,bottom,.58,detail==='high'?28:10)),color,0,.41,0,1,1,.83);skirt.name='carved-robe';
   cyl(trim,0,.137,0,bottom*.96,.042,bottom*.80);
   
 };
 const hood=()=>{orb(tone(a.body,.6),0,1.65,-.13,.30,.20,.23);for(const side of [-1,1]){const edge=orb(a.body,side*.248,1.53,-.045,.07,.224,.12);edge.rotation.z=-side*.18;}};
 const crown=()=>{
  cyl(gold,0,1.703,0,.275,.085,.24,.35).name='royal-crown';
  for(let i=0;i<7;i++){const theta=i*2*Math.PI/7;cone(gold,Math.sin(theta)*.245,1.805,Math.cos(theta)*.216,.063,.18,.063).rotation.z=Math.sin(theta)*-.2;}
  orb('#AA292C',0,1.75,.237,.045,.050,.022,false);
 };
 if(kind==='wizard'||(['mage','healer'].includes(row.role)&&['human','elf'].includes(kind))){
  robe(a.body);
  if(!isPlayer){
   cyl(capColor,0,1.70,0,.40,.055,.35).name='cosmetic-wizard-hat';
   const hat=cone(a.body,-.045,1.92,-.022,.24,.46,.215);hat.rotation.z=.17;
   cyl(gold,0,1.765,0,.229,.052,.202);
  }
  // A plain decorative walking staff has no combat attributes.
  if(!row.spell){const staff=cyl('#8E6238',.43,.86,.07,.027,1.37,.027);staff.rotation.z=-.09;staff.name='cosmetic-wizard-staff';orb('#A68154',.48,1.55,.08,.058,.072,.058);}
 }else if(kind==='elf'){
  for(const side of [-1,1]){const leaf=p(soft,tone(a.body,.73),side*.17,1.073,.17,.26,.13,.085);leaf.rotation.z=side*.39;}
  block(gold,.05,.945,.22,.045,.25,.035).rotation.z=-.53;
  orb(gold,.16,1.04,.23,.046,.037,.02,false);
 }else if(kind==='dwarf'){
  clothCap();for(const side of [-1,1])block('#A98450',side*.23,.91,.15,.115,.15,.06).rotation.z=-side*.22;
 }else if(kind==='halfling'){
  for(const side of [-1,1]){block('#94513C',side*.105,.92,.185,.15,.36,.052);block(trim,side*.055,.91,.222,.025,.31,.02);orb(gold,side*.09,.82,.229,.02,.02,.012,false);}
  if(!row.weapon){const stick=cyl('#9B714A',.41,.54,.08,.025,.83,.025);stick.name='cosmetic-walking-stick';stick.rotation.z=-.11;}
 }else if(kind==='imp'){
  for(const side of [-1,1]){const horn=cone('#6C4329',side*.17,1.79,-.04,.074,.23,.074);horn.rotation.z=-side*.42;}
  const tail=p(geo('imp-tail',()=>new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0,0,0),new T.Vector3(.28,0,-.1),new T.Vector3(.52,.25,-.09),new T.Vector3(.50,.48,-.01)]),16,.045,8,false)),a.skin,0,.58,-.18,1,1,1);tail.name='imp-tail';cone(a.skin,.50,1.11,-.19,.087,.17,.06);
  for(const side of [-1,1])orb('#6E7438',side*.17,1.11,.18,.14,.09,.055).rotation.z=side*.23;
 }else if(kind==='gnome'){
  cone(capColor,-.025,1.88,-.03,.25,.41,.24).rotation.z=.13;
  cyl(gold,0,1.71,0,.236,.046,.219);
  block('#8D673D',.14,.66,.21,.16,.16,.07).name='gnome-tool-pouch';
 }else if(kind==='fairy'){
  robe('#66834B',.28);
  const wings=new T.Group();wings.name='fairy-wings';body.add(wings);
  for(const side of [-1,1]){
   const upper=piece(wings,o,'#E8C582',side*.37,1.20,-.23,.22,.39,.036);upper.rotation.z=-side*.52;
   const lower=piece(wings,o,'#C9AB71',side*.30,.80,-.26,.18,.25,.033);lower.rotation.z=side*.5;
   piece(wings,o,'#FBEAC4',side*.37,1.20,-.19,.07,.29,.01).rotation.z=-side*.52;
  }
  for(let i=0;i<5;i++)orb('#E8D59B',-.17+Math.cos(i*1.26)*.056,1.66+Math.sin(i*1.26)*.056,.211,.025,.03,.02);
  orb('#D8A343',-.17,1.66,.235,.026,.026,.013,false);
 }else if(kind==='guard'){
  orb('#93969A',0,1.61,-.04,.288,.18,.26).name='npc-duty-helmet';
  block('#BBC1BD',0,1.536,.236,.049,.19,.038,false,.55);
  for(const side of [-1,1])block('#8F9293',side*.23,.98,.12,.137,.19,.14,false,.4);
  block('#787B7D',0,.94,.183,.39,.32,.055,false,.38);
  for(let y=0;y<4;y++)for(let x=0;x<4;x++)orb('#9D9B92',-.135+x*.087,.82+y*.079,.22,.035,.032,.018,false);
 }else if(kind==='prisoner'){
  block('#8B6944',-.12,.57,.19,.12,.12,.021).rotation.z=.12;
  block('#907B56',.32,.91,.082,.13,.10,.026).rotation.z=-.2;
  cyl('#BCAA79',0,.715,0,.242,.034,.19);
 }else if(kind==='knave'){
  clothCap();block('#E1D2B0',0,.69,.195,.31,.35,.046).name='servant-apron';
  for(let j=0;j<3;j++)block('#EADFC3',.24,.72+j*.064,.27,.37,.061,.24);
 }else if(kind==='noble'){
  robe(a.body,.37);if(a.hairStyle==='bun')orb(a.hair,0,1.72,-.15,.15,.16,.13);
  cyl(gold,0,.71,0,.245,.044,.193);orb(gold,0,1.10,.214,.041,.048,.023,false);
  for(const side of [-1,1])orb(gold,side*.261,1.408,.03,.021,.039,.019,false);
 }else if(kind==='king'){
  robe('#3F4772',.38);crown();
  block('#B33E35',0,.85,-.20,.50,.78,.10);orb('#DFD1A5',0,1.08,-.14,.32,.115,.18);
  cyl(gold,.46,.81,.055,.034,1.34,.034,.35);orb('#A33D39',.46,1.51,.055,.073,.083,.073,false);
 }else if(kind==='merchant'){
  hood();block('#725037',0,.90,-.30,.50,.59,.33).name='merchant-backpack';
  block('#A47C4C',0,1.145,-.29,.53,.145,.36);
  for(const side of [-1,1]){block('#A6804F',side*.15,.93,.19,.063,.39,.028);block('#735035',side*.235,.67,.17,.16,.16,.08);}
 }else clothCap();
 if(isPlayer&&lowerStyle(a,race,row.sex)==='skirt'&&race!=='Wizard'&&!['mage','healer'].includes(row.role)){
  for(const part of body.children)if(part.name==='trouser-leg')part.visible=false;
  p(geo('player-skirt-'+detail,()=>new T.CylinderGeometry(.19,.33,.45,detail==='high'?28:12)),a.body,0,.44,0,1,1,.82).name='cosmetic-skirt';
 }
}
