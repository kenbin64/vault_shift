import * as THREE from 'three';
const mats=new Map();
const mat=(color,metalness=0)=>{
 const name=color+metalness;if(!mats.has(name))mats.set(name,new THREE.MeshStandardMaterial({color,metalness,roughness:.82}));
 return mats.get(name);
};
const geom={trunk:new THREE.CylinderGeometry(.08,.14,.75,9),spruce:new THREE.ConeGeometry(.41,.8,12),leaf:new THREE.IcosahedronGeometry(.39,1),bed:new THREE.CylinderGeometry(.32,.35,.15,10),mushStalk:new THREE.CylinderGeometry(.035,.045,.18,12),mushCap:new THREE.SphereGeometry(.15,14,10),stone:new THREE.DodecahedronGeometry(.13,1),tuft:new THREE.ConeGeometry(.083,.16,5)};
function mesh(parent,g,c,x,y,z){const m=new THREE.Mesh(g,mat(c));m.position.set(x,y,z);parent.add(m);return m;}
function tree(parent,x,z,kind){
 const wood=kind==='pine'?'#3b2a28':'#654731';mesh(parent,geom.trunk,wood,x,.49,z);
 if(kind==='pine'){
  mesh(parent,geom.spruce,'#253f36',x,.9,z);mesh(parent,geom.spruce,'#3d6349',x,1.25,z).scale.set(.78,.8,.78);
 }else{
  mesh(parent,geom.leaf,'#477658',x,1.08,z);mesh(parent,geom.leaf,'#60995c',x-.24,.92,z+.19).scale.setScalar(.72);
  mesh(parent,geom.leaf,'#376747',x+.18,.85,z-.14).scale.setScalar(.74);
 }
}
function fungus(parent,x,z,scale,color){
 const group=new THREE.Group();group.position.set(x,.16,z);group.scale.setScalar(scale);parent.add(group);
 mesh(group,geom.mushStalk,'#e5dbb8',0,.09,0);const cap=mesh(group,geom.mushCap,color,0,.20,0);cap.scale.y=.55;
 for(const [a,b] of [[-.07,.03],[.06,-.04],[0,.09]])mesh(group,geom.stone,'#f3dfbd',a,.25,b).scale.setScalar(.14);
 return group;
}
export function courtyard(theme,id,scale){
 const g=new THREE.Group();
 const terrain=theme==='woodland'?'#394637':theme==='garden'?'#485b3a':'#486861';
 const soil=mesh(g,new THREE.CylinderGeometry(1.67*scale,1.67*scale,.025,6),terrain,0,.157,0);soil.rotation.y=Math.PI/6;
 const clumps=[[-.9,-.63],[.92,-.61],[-.77,.67],[.89,.73]];
 for(const [i,[x,z]] of clumps.entries()){
  const xx=x*scale,zz=z*scale;
  if(theme==='woodland'){tree(g,xx,zz,i%3?'pine':'broadleaf');mesh(g,geom.stone,'#514f47',xx+.22,.2,zz+.19);}
  if(theme==='garden'){
   mesh(g,geom.bed,'#665044',xx,.19,zz);mesh(g,geom.leaf,['#4c783b','#5c8e42','#47704b'][i%3],xx,.34,zz).scale.set(.60,.38,.66);
   fungus(g,xx+.13,zz+.19,.66,i%2?'#c97843':'#b24f4b');
  }
  if(theme==='waterside'){
   if(i%2)tree(g,xx,zz,'broadleaf');else for(let j=0;j<3;j++)mesh(g,geom.tuft,'#8e9f69',xx+j*.10,.30,zz+j*.04);
  }
 }
 return g;
}
export function collectibleMushroom(id,scale){return fungus(new THREE.Group(),-.72*scale,-.47*scale,1.35,id%2?'#bb6345':'#c47951');}

