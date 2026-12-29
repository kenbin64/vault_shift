import * as T from 'three';
import {carvedWoodMaterial} from './carved-human.js';
// These are scenery, never clickable loot or an unseen encounter.
const box=new T.BoxGeometry(1,1,1),round=new T.CylinderGeometry(1,1,1,10),sphere=new T.DodecahedronGeometry(1,0);
const mats=new Map();
function block(g,geom,color,x,y,z,w,h,d){
 if(!mats.has(color))mats.set(color,carvedWoodMaterial(color,.78));
 const mesh=new T.Mesh(geom,mats.get(color));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.receiveShadow=true;g.add(mesh);
 return mesh;
}
export function realmFurnishings(level,id,scale){
 const g=new T.Group();g.name='realm-furnishings';
 const at=(x,z)=>{const p=new T.Group();p.position.set(x*scale,.15,z*scale);g.add(p);return p;};
 if(level>=3){
  const bench=at(-1.20,-.95);
  block(bench,box,'#8D6138',0,.37,0,.78,.12,.33);
  for(const x of [-.29,.29])block(bench,box,'#593E27',x,.18,0,.10,.34,.25);
  const banner=at(1.08,-1.08);
  block(banner,round,'#79512C',0,.77,0,.045,1.4,.045);
  block(banner,box,['#943436','#2D527B','#536E43'][level-3],.24,1.03,0,.48,.57,.05);
  block(banner,box,'#E0B45F',.24,1.29,.035,.48,.045,.018);
  if(id%3===0){
   const shelf=at(-1.1,.9);
   for(const x of [-.27,.27])block(shelf,box,'#634B30',x,.62,0,.06,1.16,.24);
   for(const y of [.12,.49,.86,1.19])block(shelf,box,'#8A6B47',0,y,0,.59,.06,.27);
   for(let i=0;i<4;i++)block(shelf,box,['#862D37','#355D70','#B28A4B','#536A47'][i],(i-1.5)*.11,.30,0,.085,.28,.19);
  }else if(id%3===1){
   const table=at(-1.2,.85);
   block(table,box,'#6C4D2A',0,.47,0,.72,.10,.47);
   for(const x of [-.28,.28])for(const z of [-.16,.16])block(table,box,'#57452B',x,.22,z,.065,.44,.065);
   block(table,round,'#D4B988',0,.62,0,.10,.22,.10);
  }
  const plinth=at(1.2,.82);
  block(plinth,box,'#A49A83',0,.13,0,.42,.26,.42);
  block(plinth,round,'#BCAE87',0,.37,0,.21,.25,.21);
  block(plinth,sphere,'#C1A25A',0,.58,0,.16,.16,.16);
 }else{
  const rubble=at(-1.15,-.91);
  for(let i=0;i<4;i++)block(rubble,sphere,['#75614F','#675A50','#897060'][i%3],(i%2)*.23,.11+(i%3)*.045,Math.floor(i/2)*.24,.17+i*.024,.13,.21).rotation.y=id+i;
  const barrel=at(1.15,-.94);
  block(barrel,round,'#705135',0,.25,0,.27,.5,.27);
  for(const y of [.09,.41])block(barrel,round,'#585253',0,y,0,.278,.065,.278);
  block(barrel,round,'#96744C',0,.51,0,.25,.055,.25);
  const pillar=at(-1.11,.92);
  block(pillar,box,'#73665B',0,.09,0,.42,.18,.42);
  block(pillar,round,'#8D7B6D',0,.36,0,.15,.52,.15);
  block(pillar,box,'#77685B',0,.63,0,.31,.12,.31);
 }
 return g;
}
// Large court furnishings frame the dais; the living King remains a real pawn.
export function throneDecor(){
 const g=new T.Group();g.name='throne-decor';
 for(const x of [-1.36,1.36]){
  block(g,box,'#8D704C',x,.24,-1.02,.52,.31,.52);
  block(g,round,'#C4AD7F',x,.93,-1.02,.19,1.32,.19);
  block(g,box,'#9F804F',x,1.61,-1.02,.39,.18,.39);
  block(g,box,'#832C3F',x,1.23,-1.31,.56,.84,.06);
  block(g,box,'#DFB95F',x,1.63,-1.27,.56,.045,.025);
  block(g,sphere,'#D5AE5F',x,1.23,-1.27,.095,.14,.032);
 }
 return g;
}
