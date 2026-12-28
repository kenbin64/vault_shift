import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {carvedWoodMaterial} from './carved-human.js';
// Each section is genuine reusable 3D geometry, not a flat wall texture.
// Geometry is shared; each wall uses a single instanced draw call per stone family.
const rockGeo=new THREE.DodecahedronGeometry(1,0),blockGeo=new RoundedBoxGeometry(1,1,1,1,.08);
const material=(color,roughness)=>carvedWoodMaterial(color,roughness,0,true);
const rockMat=material('#ffffff',.99),graniteMat=material('#ffffff',.76),mortarMat=material('#292e36',.96),graniteMortar=material('#77766b',.88);
const tm=new THREE.Object3D();
function seedRandom(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
function backing(group,width,height,depth,mat){const m=new THREE.Mesh(blockGeo,mat);m.scale.set(width,height,depth);m.position.y=height/2;m.castShadow=m.receiveShadow=true;group.add(m);}
function stones(group,geo,mat,rows){
 const mesh=new THREE.InstancedMesh(geo,mat,rows.length);mesh.castShadow=mesh.receiveShadow=true;
 for(let i=0;i<rows.length;i++){const o=rows[i];tm.position.set(o.x,o.y,o.z||0);tm.rotation.set(o.rx||0,o.ry||0,o.rz||0);tm.scale.set(o.w,o.h,o.d);tm.updateMatrix();mesh.setMatrixAt(i,tm.matrix);mesh.setColorAt(i,new THREE.Color(o.color));}
 mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;group.add(mesh);
}
export function rockWall(width,seed=1){
 const group=new THREE.Group(),rand=seedRandom(seed),palette=['#625348','#716052','#827062','#514A43','#887565','#4F4941'];
 group.userData.wallTheme='dungeon-rock';backing(group,width,1.16,.32,mortarMat);
 const rows=[];for(let level=0;level<3;level++){const count=level===1?6:5,span=width/count;
 for(let i=0;i<count;i++){const cx=-width/2+span*(i+.5);rows.push({x:cx+(rand()-.5)*.10,y:.22+level*.365+(rand()-.5)*.06,z:(rand()-.5)*.15,w:span*.58,h:.24+rand()*.07,d:.26+rand()*.12,rx:(rand()-.5)*.48,ry:(rand()-.5)*.65,rz:(rand()-.5)*.38,color:palette[Math.floor(rand()*palette.length)]});}}
 // Jagged upper contour, irregular chipped faces.
 for(let i=0;i<5;i++){const span=width/5;rows.push({x:-width/2+span*(i+.5),y:1.18+rand()*.065,z:(rand()-.5)*.05,w:span*.49,h:.12+rand()*.08,d:.24+rand()*.07,rx:rand()*.3,rz:(rand()-.5)*.22,color:palette[Math.floor(rand()*palette.length)]});}
 stones(group,rockGeo,rockMat,rows);return group;
}
export function graniteWall(width,seed=2){
 const group=new THREE.Group(),rand=seedRandom(seed),palette=['#c5c3b7','#b7b8b4','#a8aaac','#d0cdc2','#adacab'];
 group.userData.wallTheme='castle-granite-crenellations';backing(group,width,.91,.31,graniteMortar);
 const rows=[];for(let level=0;level<3;level++){const count=level===1?5:4,span=width/count;for(let i=0;i<count;i++)rows.push({x:-width/2+span*(i+.5),y:.155+level*.30,w:span-.035,h:.272,d:.42,color:palette[Math.floor(rand()*palette.length)]});}
 rows.push({x:0,y:.94,w:width,h:.10,d:.52,color:'#d3d0c3'});
 const count=4,span=width/count;for(let i=0;i<count;i++)rows.push({x:-width/2+span*(i+.5),y:1.14,w:span*.62,h:.36,d:.45,color:palette[Math.floor(rand()*palette.length)]});
 stones(group,blockGeo,graniteMat,rows);return group;
}
