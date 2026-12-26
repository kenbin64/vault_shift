import * as THREE from 'three';
// A single reusable 3D viewport is moved between dialogs; board rendering remains independent.
let scene,camera,renderer,canvas,activeKey;
const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,...extra});
function mesh(geo,m,x,y,z){const a=new THREE.Mesh(geo,m);a.position.set(x,y,z);scene.add(a);return a;}
function box(w,h,d,m,x,y,z){return mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z);}
function tree(x,z,i){const bark=mesh(new THREE.CylinderGeometry(.12,.28,3.5,8),mat('#735336'),x,1.75,z);for(let j=0;j<3;j++)mesh(new THREE.ConeGeometry(1.15-j*.19,1.9,8),mat(i%2?'#537348':'#2e5947'),x,2.2+j*.73,z);}
function populate(kind,q){
 scene.background=new THREE.Color(kind==='maze'||kind==='puzzle'?'#26303b':'#b6d1c7');scene.fog=new THREE.Fog(scene.background,10,36);
 scene.add(new THREE.HemisphereLight('#f8eac9','#445544',2.4));const sun=new THREE.DirectionalLight('#ffe1a2',2.2);sun.position.set(-6,8,4);scene.add(sun);
 camera.position.set(0,1.7,7);camera.lookAt(0,1.2,-7);
 const earth=mat('#58734e'),stone=mat('#73818c'),wood=mat('#805d37');
 if(kind==='maze'||kind==='puzzle'){box(14,.2,14,stone,0,-.1,0);for(let i=-3;i<=3;i++){box(.96,.32,1.6,mat(i%2?'#8b999d':'#646f77'),i,0.01,1);}
  if(kind==='maze'){const open=q.open??[true,false,false,false],preferred=q.facing??0,f=open[preferred]?preferred:open.findIndex(Boolean);for(let relative=0;relative<4;relative++){const d=(f+relative)%4,angle=relative*Math.PI/2;if(open[d])continue;const x=Math.sin(angle)*3.2,z=-Math.cos(angle)*3.2;const wall=new THREE.Group();wall.position.set(x,1.6,z);wall.rotation.y=-angle;for(let row=0;row<6;row++)for(let col=0;col<8;col++){const hue=['#68717a','#81868a','#5b656c','#92948c'][(row*7+col*3)%4];const brick=new THREE.Mesh(new THREE.BoxGeometry(.77,.49,.45),mat(hue));brick.position.set((col-3.5)*.80,(row-2.5)*.52,0);wall.add(brick);}scene.add(wall);} camera.position.set(0,1.6,0);camera.lookAt(0,1.4,-5);for(let i=0;i<6;i++)for(let side of [-1,1]){box(.39,3.2,1.0,stone,side*3.15,1.6,-3.7-i);box(.45,.12,.75,mat('#c1bbb0'),side*1.6,.05,-3.7-i);}box(6.4,.18,8,stone,0,-.14,-6);const arch=mesh(new THREE.TorusGeometry(2.5,.2,6,20,Math.PI),stone,0,1.2,-3.3);}
  else {for(let side of [-1,1])for(let z=-8;z<6;z+=2)box(.55,3.2,1.85,stone,side*4,1.6,z);box(8,3.3,.5,stone,0,1.65,-8);box(3,.75,1.6,wood,0,.4,0);const seal=mesh(new THREE.CylinderGeometry(.9,.9,.3,6),mat('#d7ac55',{metalness:.65}),0,.94,0);}
  const torch=new THREE.PointLight('#ffb145',13,13);torch.position.set(-2,2,-2);scene.add(torch);
 }else{box(60,.25,60,earth,0,-.14,0);for(let i=0;i<32;i++){const x=((i*37)%23)-11,z=-(i%6)*3-4;if(Math.abs(x)>3)tree(x,z,i);}
  if(kind==='fish'){const water=mat('#2d849e',{roughness:.24,metalness:.25});box(17,.1,24,water,0,.04,-8);box(17,.3,5,earth,0,.15,6);for(let i=0;i<14;i++){let x=(i%7-3)*2.4,z=-2-Math.floor(i/7)*4;const ripple=mesh(new THREE.TorusGeometry(.28,.021,8,28),mat('#cce9e5'),x,.115,z);ripple.rotation.x=Math.PI/2;}
   const tip=new THREE.Vector3(.15,2.3,-2),handle=new THREE.Vector3(1.0,.65,6.6),shaft=mesh(new THREE.CylinderGeometry(.025,.075,tip.distanceTo(handle),10),wood,0,0,0);shaft.position.copy(tip.clone().add(handle).multiplyScalar(.5));shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),tip.clone().sub(handle).normalize());
   shaft.visible=!!q.rod;if(q.rod){const float=mesh(new THREE.SphereGeometry(.1,16,10),mat(q.phase==='bite'?'#f98a32':'#bd3f3f'),(q.zone-1)*2.1,.13,-3);scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([tip,float.position]),new THREE.LineBasicMaterial({color:'#f3eacd'})));}
   if(q.phase==='caught'&&q.caught){const catchMesh=mesh(new THREE.SphereGeometry(.25,16,10),mat(q.caught.color),.15,1.35,-1.5);catchMesh.scale.set(.65,1.9,.55);}for(const [i,fish] of (q.visibleFish??[]).entries()){const f=mesh(new THREE.SphereGeometry(.25,12,8),mat(fish.color),((fish.zone??1)-1)*2.1+(i%2)*.8,.18,-5-(i%4));f.scale.set(2.2,.45,.66);}
  }else if(kind==='darts'){box(.27,3.3,.26,wood,0,1.7,-1);for(let i=0;i<5;i++){const ring=mesh(new THREE.CircleGeometry(1.0-i*.18,48),mat(i%2?'#e3cf9b':'#523d29'),0,2.1,-.8+i*.015);}const dart=mesh(new THREE.CylinderGeometry(.025,.025,.65,8),mat('#c4cbd0'),.9,.95,5.7);dart.rotation.x=Math.PI/2;}else if(kind==='chance'){box(2.5,.8,1.7,wood,0,.4,2.1);if(q.coinFace){const coin=mesh(new THREE.CylinderGeometry(.48,.48,.09,36),mat('#dfaa46'),0,.94,2);coin.rotation.x=.72;mesh(new THREE.TorusGeometry(.38,.035,10,36),mat('#fff0a6'),0,1.02,2.04);return;}const die=box(.6,.6,.6,mat('#f7e6c2'),0,1.1,2);die.rotation.set(.25,.5,.1);for(let i=0;i<(q.roll??3);i++)mesh(new THREE.SphereGeometry(.047,8,8),mat('#121a23'),-.19+(i%2)*.38,1.45,1.82+Math.floor(i/2)*.15);}
  else {for(let i=0;i<5;i++)mesh(new THREE.SphereGeometry(.18,8,6),mat('#a49c76'),(i%2?-.17:.17)+(q.trail??1)-1,.04,4-i*1.2);}
 }
}
export function activityViewport(kind,q={}){const wrap=document.createElement('div');wrap.className='activity-viewport';wrap.setAttribute('aria-label','3D player-eye view');
 try{
  if(!renderer){canvas=document.createElement('canvas');canvas.setAttribute('aria-label','Perspective 3D activity scene');renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));camera=new THREE.PerspectiveCamera(63,2,.05,60);}
  if(scene)scene.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose();});scene=new THREE.Scene();populate(kind,q);wrap.append(canvas);renderer.setSize(760,380,false);renderer.render(scene,camera);
 }catch(error){wrap.textContent='3D view unavailable on this device.';wrap.dataset.fallback='true';}
 return wrap;
}

