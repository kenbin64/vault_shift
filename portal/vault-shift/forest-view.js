import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {carvedWoodMaterial} from './carved-human.js';
const mat=(color,rough=.85,metal=0)=>carvedWoodMaterial(color,rough,metal,rough>=.4);
const planks=new Map();
function plank(w,h,d){
 const key=[w,h,d].join(':');
 if(!planks.has(key))planks.set(key,new RoundedBoxGeometry(w,h,d,1,Math.min(w,h,d)*.18));
 return planks.get(key);
}
const mesh=(g,geo,color,x,y,z,rough,metal)=>{const m=new THREE.Mesh(geo,mat(color,rough,metal));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;};
const twig=new THREE.CylinderGeometry(.10,.17,1.05,11),leaves=new THREE.IcosahedronGeometry(.47,2),pine=new THREE.ConeGeometry(.52,1.12,11),stone=new THREE.DodecahedronGeometry(.13,0);
function tree(g,x,z,variation,scale){
 const a=new THREE.Group();a.position.set(x,.13,z);a.scale.setScalar(scale);g.add(a);
 mesh(a,twig,'#875332',0,.54,0);
 // Root flares are strictly visual and stay inside the original tree footprint.
 for(let i=0;i<3;i++){const angle=i*2*Math.PI/3;const root=mesh(a,stone,'#73472C',Math.cos(angle)*.10,.16,Math.sin(angle)*.10);root.scale.set(.84,.78,1.12);}

 if(variation%3===0){mesh(a,pine,'#214b38',0,1.15,0);mesh(a,pine,'#376e4f',0,1.54,0).scale.set(.76,.82,.76);}
 else {mesh(a,leaves,'#326044',0,1.22,0).scale.set(1.15,1.15,1);mesh(a,leaves,'#5d914a',.26,.97,-.12).scale.setScalar(.85);mesh(a,leaves,'#497b4a',-.23,1.02,.20).scale.setScalar(.82);}
}
function river(g,a,apothem,scale,bridge){
 const edge=new THREE.Group();edge.rotation.y=-a;g.add(edge);
 const x=apothem-.12,w=.64*scale,len=2.54*scale;
 const water=mesh(edge,plank(w,.095,len),'#208bb4',x,.17,0,.19,.25);
 water.material=water.material.clone();water.material.emissive.set('#104c67');water.material.emissiveIntensity=.20;
 for(let j=-2;j<=2;j++){
  const rock=mesh(edge,stone,'#657f78',x-w*.56,.23,j*.47*scale);rock.scale.set(1.5,.8,1.2);
  const ripple=mesh(edge,plank(.035,.012,.28*scale),'#8ed4e8',x+.08*Math.sin(j),.231,j*.46*scale,.35);ripple.rotation.y=.24;
 }
 if(bridge){
  for(let j=-3;j<=3;j++)mesh(edge,plank(.16*scale,.12,.76*scale),'#a67947',x+j*.16*scale,.31,0);
  for(const z of [-.46,.46]){mesh(edge,plank(1.25*scale,.10,.09),'#634321',x,.48,z*scale);for(const dx of [-.54,.54])mesh(edge,plank(.085,.44,.085),'#79522f',x+dx*scale,.43,z*scale);}
 }
}
export function riverBoat(){
 const g=new THREE.Group();const body=mesh(g,new THREE.CylinderGeometry(.49,.32,.18,10),'#70421f',0,.12,0);body.scale.set(.75,1,1.55);
 const deck=mesh(g,plank(.64,.09,1.17),'#b47c48',0,.24,0);
 for(const sign of [-1,1]){const gunwale=mesh(g,plank(.07,.18,1.35),'#75502d',sign*.32,.29,0);mesh(g,plank(.095,.07,.50),'#d5a068',sign*.43,.25,0).rotation.y=sign*.65;}
 return g;
}
export function forestClearing(t,radius,apothem,scale){
 if(t.terrain==='river'){
  const wet=new THREE.Group();const base=mesh(wet,new THREE.CylinderGeometry(radius,radius,.26,6),'#243e48',0,-.05,0);base.rotation.y=Math.PI/6;
  const water=mesh(wet,new THREE.CylinderGeometry(radius*.96,radius*.96,.11,6),'#168bb3',0,.11,0,.20,.25);water.rotation.y=Math.PI/6;
  for(let i=0;i<13;i++){const ripple=mesh(wet,plank(.08,.012,.30),'#83d7e8',(i%5-2)*.53*scale,.177,(Math.floor(i/5)-1)*.65*scale,.21);ripple.rotation.y=i*.22;}
  for(let i=0;i<6;i++){const a=i*Math.PI/3,x=Math.cos(a)*(apothem-.30),z=Math.sin(a)*(apothem-.30),d=t.forestEdges?.[i];
   if(d==='trail'||d==='bridge'){const dock=mesh(wet,plank(.72*scale,.13,.76*scale),'#96704a',x,.29,z);dock.rotation.y=-a;}
   else{for(let j=-1;j<=1;j++){const rock=mesh(wet,stone,'#60777a',x-Math.sin(a)*j*.47*scale,.27,z+Math.cos(a)*j*.47*scale);rock.scale.setScalar(1.45);}}
  }return wet;
 }

 const g=new THREE.Group(),soil=mesh(g,new THREE.CylinderGeometry(radius,radius,.28,6),'#4A6035',0,-.04,0);soil.rotation.y=Math.PI/6;
 const grass=mesh(g,new THREE.CylinderGeometry(radius*.95,radius*.95,.12,6),'#698C40',0,.10,0);grass.rotation.y=Math.PI/6;
 const clearing=mesh(g,new THREE.CylinderGeometry(.83*scale,.83*scale,.025,24),'#C4A46A',0,.177,0);
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3,kind=t.forestEdges?.[i]||'trees',x=Math.cos(a)*(apothem-.28),z=Math.sin(a)*(apothem-.28);
  if(kind==='river'||kind==='bridge')river(g,a,apothem,scale,kind==='bridge');
  if(kind==='trail'||kind==='bridge'){
   const trail=mesh(g,plank(apothem*.82,.025,.76*scale),'#C4A46A',x*.56,.177,z*.56);trail.rotation.y=-a;
   for(const side of [-1,1])tree(g,x-Math.sin(a)*side*.91*scale,z+Math.cos(a)*side*.91*scale,t.id+i,scale*.66);
  }else if(kind==='trees'){
   for(let k=-1;k<=1;k++){const xx=x-Math.sin(a)*k*.77*scale,zz=z+Math.cos(a)*k*.77*scale;tree(g,xx,zz,t.id+i+k,scale*(.68+.08*((t.id+i+7+k)%3)));mesh(g,leaves,'#426b35',xx,.42,zz).scale.set(1.1,.58,1.1);}
  }
 }
 if(t.terrain==='garden'){for(let j=0;j<5;j++){const bed=mesh(g,new THREE.CylinderGeometry(.28,.30,.12,9),'#6d543a',-.85*scale,.22,(j-2)*.30*scale);mesh(g,leaves,'#6fa34b',-.85*scale,.36,(j-2)*.30*scale).scale.setScalar(.50);}}
 if(t.forestDock){const sign=mesh(g,plank(.65,.38,.09),'#a67c4b',.67,.63,-.50);mesh(g,new THREE.CylinderGeometry(.055,.055,.60,8),'#745235',.67,.33,-.50);}
 if(t.queenFountain){
  const fountain=mesh(g,new THREE.CylinderGeometry(.68,.74,.32,18),'#ddd2ad',-.72*scale,.28,-.52*scale,.48,.16);
  const surface=mesh(g,new THREE.CylinderGeometry(.57,.57,.035,24),'#40c7ee',-.72*scale,.46,-.52*scale,.18,.24);
  const stem=mesh(g,new THREE.CylinderGeometry(.10,.22,.65,12),'#eee4c7',-.72*scale,.72,-.52*scale,.35,.12);
  const bowl=mesh(g,new THREE.CylinderGeometry(.30,.19,.14,16),'#bcefff',-.72*scale,1.08,-.52*scale,.13,.30);
  const light=new THREE.PointLight('#a3ffed',2.5,4);light.position.set(-.72*scale,1.25,-.52*scale);g.add(light);
 }
 return g;
}
