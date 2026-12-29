import * as THREE from 'three';
import {carvedFish,poseCarvedAnimal} from './carved-animals.js';
import {carvedWoodMaterial} from './carved-human.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
// A single reusable 3D viewport is moved between dialogs; board rendering remains independent.
let scene,camera,renderer,canvas,activeKey=0,frame;
const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,...extra});
function mesh(geo,m,x,y,z){const a=new THREE.Mesh(geo,m);a.position.set(x,y,z);scene.add(a);return a;}
function box(w,h,d,m,x,y,z){return mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z);}
function tree(x,z,i){const bark=mesh(new THREE.CylinderGeometry(.12,.28,3.5,8),mat('#735336'),x,1.75,z);for(let j=0;j<3;j++)mesh(new THREE.ConeGeometry(1.15-j*.19,1.9,8),mat(i%2?'#537348':'#2e5947'),x,2.2+j*.73,z);}
// Hand-carved lake diorama: shaped profiles, real shadows and painted grain.
// These ornaments do not change fish behavior, prices, legal actions or map state.
const carved=(c,r=.69)=>carvedWoodMaterial(c,r,0,false).clone();
function carvedBox(w,h,d,color,x,y,z,r=.06){const o=mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(r,w*.32,h*.32,d*.32)),carved(color),x,y,z);o.castShadow=o.receiveShadow=true;return o;}
function turned(points,color,x,y,z,sx=1,sy=1,sz=1){const p=points.map(([r,h])=>new THREE.Vector2(r,h)),g=new THREE.LatheGeometry(new THREE.SplineCurve(p).getPoints(32),32),m=mesh(g,carved(color),x,y,z);m.scale.set(sx,sy,sz);m.castShadow=m.receiveShadow=true;return m;}
function carvedTree(x,z,i,size=1){
 const h=2.6*size,wood=['#79502c','#865d39','#9a6b42'][i%3];turned([[.23,0],[.18,.12],[.13,.8],[.10,1.85],[.03,2.65]],wood,x,.02,z,size,size,size);
 const greens=['#244b34','#42673c','#385d43','#567044'];for(let j=0;j<4;j++){
  const w=(.89-j*.16)*size,y=(.58+j*.51)*size;
  turned([[0,0],[.68,.02],[.94,.08],[1,.17],[.68,.33],[.40,.62],[.16,.96],[0,1.16]],greens[(i+j)%greens.length],x,y,z,w,size*.91,w);
  // Thin cut ridges on the boughs catch light like gouge marks in painted wood.
  for(let k=0;k<5;k++){const angle=k*Math.PI*2/5+i*.6,pt=new THREE.Vector3(x+Math.cos(angle)*w*.76,y+.14*size,z+Math.sin(angle)*w*.76);const ridge=mesh(new THREE.SphereGeometry(1,16,10),carved(greens[(i+j+1)%4]),pt.x,pt.y,pt.z);ridge.scale.set(.055*size,.11*size,.14*size);ridge.rotation.y=-angle;ridge.castShadow=true;}
 }
}
function carvedRock(x,z,i,scale){const rock=mesh(new RoundedBoxGeometry(.65,.42,.52,4,.19),carved(['#827d67','#a29b79','#706b60'][i%3]),x,.19*scale,z);rock.scale.setScalar(scale);rock.rotation.y=i*.74;rock.castShadow=rock.receiveShadow=true;}
function reed(x,z,i){for(let k=0;k<3;k++){const h=.40+(i+k)%4*.08,leaf=mesh(new THREE.CapsuleGeometry(.025,h,5,10),carved(['#a4a056','#70835a','#c5ac64'][k]),x+(k-1)*.08,h*.42,z);leaf.rotation.z=(k-1)*.23;leaf.castShadow=true;}}
function carvedDeciduous(x,z,i,size=1){
 turned([[.22,0],[.18,.15],[.12,.86],[.08,1.73],[.02,2.23]],'#896341',x,.02,z,size,size,size);
 const colors=['#476642','#637a46','#355c42','#788655'];
 for(let j=0;j<5;j++){const angle=j*2.399+i*.22;const leaf=mesh(new THREE.SphereGeometry(1,32,20),carved(colors[(i+j)%4]),x+Math.cos(angle)*.40*size,(1.6+(j%3)*.20)*size,z+Math.sin(angle)*.40*size);leaf.scale.set(.60*size,.70*size,.58*size);leaf.castShadow=leaf.receiveShadow=true;}
}
function lakeSky(){const canvas=document.createElement('canvas');canvas.width=16;canvas.height=128;const c=canvas.getContext('2d'),g=c.createLinearGradient(0,0,0,128);g.addColorStop(0,'#182f40');g.addColorStop(.48,'#698f91');g.addColorStop(1,'#e1cba0');c.fillStyle=g;c.fillRect(0,0,16,128);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return texture;}
function populateLake(q){
 scene.background=lakeSky();scene.fog=new THREE.Fog('#78938b',20,43);camera.position.set(0,2.12,7.6);camera.lookAt(0,.42,-5.2);
 scene.add(new THREE.HemisphereLight('#f7dfab','#263f38',1.5));
 const key=new THREE.DirectionalLight('#fff0d8',2.85);key.position.set(-7,12,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-14;key.shadow.camera.right=14;key.shadow.camera.top=14;key.shadow.camera.bottom=-14;key.shadow.bias=-.0005;scene.add(key);const rim=new THREE.DirectionalLight('#a7c8c9',1.0);rim.position.set(7,4,-11);scene.add(rim);
 const ground=mesh(new THREE.BoxGeometry(60,.30,60),carved('#60764e'),0,-.22,0);ground.receiveShadow=true;
 const lake=mesh(new THREE.CylinderGeometry(1,1,.09,96),carved('#36708f',.55),0,.015,-5.0);lake.scale.set(8.1,1,10.6);lake.receiveShadow=true;
 // Sculpted banks, wooden shore boards and a little landing stage.
 for(let side of [-1,1])for(let i=0;i<11;i++){const z=3.6-i*1.65,x=side*(5.95+Math.sin(i*.51)*1.0);carvedRock(x,z,i,.9+(i%3)*.22);reed(x-side*.4,z+.32,i);}
 for(let i=0;i<8;i++){const x=(i-3.5)*.5;carvedBox(.47,.14,2.0,i%2?'#ad7743':'#956239',x,.19,5.2,.045);for(let z of [4.34,6.04]){const pin=mesh(new THREE.CylinderGeometry(.035,.035,.022,16),carved('#544236'),x,.27,z);pin.receiveShadow=true;}}
 for(let side of [-1,1]){carvedBox(.14,.40,.14,'#664329',side*2.0,.25,4.32,.02);carvedBox(.14,.4,.14,'#664329',side*2,.25,6.05,.02);}
 for(let i=0;i<22;i++){const side=i%2?1:-1,z=1.6-Math.floor(i/2)*2.05+Math.sin(i*1.75)*.62,x=side*(6.8+((i*7)%5)*.55);(i%5===2?carvedDeciduous:carvedTree)(x,z,i,.80+(i%5)*.15);}
 for(let i=0;i<5;i++){const h=mesh(new THREE.SphereGeometry(1,40,24),carved(['#677d66','#75856e','#57796a'][i%3]),(i-2)*7,-.1,-24-i%2*2);h.scale.set(6.2,2.8+(i%3)*.65,4.8);}for(let i=0;i<9;i++)(i%3===1?carvedDeciduous:carvedTree)((i-4)*2.1+Math.sin(i)*.43,-17.0-(i%2)*1.2,i+20,.9+(i%3)*.20);
 const rippleMat=carved('#8fb4ab',.58);for(let i=0;i<18;i++){let x=(i%6-2.5)*1.9,z=-1-Math.floor(i/6)*3.4;const r=mesh(new THREE.TorusGeometry(.44+(i%3)*.12,.013,8,48,Math.PI*1.25),rippleMat.clone(),x,.074,z);r.rotation.x=Math.PI/2;r.rotation.z=i*.81;r.scale.set(1,.36,1);}
 // Sculpted empty rowboat, an ornament at the boatman's landing.
 const boat=new THREE.Group();boat.position.set(-3.3,.15,1.0);boat.rotation.y=-.32;scene.add(boat);const hull=new THREE.Mesh(new RoundedBoxGeometry(.95,.27,2.05,5,.12),carved('#845030'));hull.position.y=.03;hull.castShadow=true;boat.add(hull);
 for(const side of [-1,1]){const rail=new THREE.Mesh(new RoundedBoxGeometry(.13,.20,1.94,3,.055),carved('#c29256'));rail.position.set(side*.44,.18,0);boat.add(rail);}for(let z of [-.56,.12,.61]){const seat=new THREE.Mesh(new RoundedBoxGeometry(.84,.10,.19,3,.03),carved('#a77949'));seat.position.set(0,.21,z);boat.add(seat);}
 const tip=new THREE.Vector3(.10,1.6,-.9),handle=new THREE.Vector3(1.08,.63,6.2);const shaft=mesh(new THREE.CylinderGeometry(.026,.070,tip.distanceTo(handle),24),carved('#ac743b'),0,0,0);shaft.position.copy(tip.clone().add(handle).multiplyScalar(.5));shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),tip.clone().sub(handle).normalize());shaft.visible=!!q.rod;shaft.castShadow=true;
 if(q.rod){const float=mesh(new THREE.SphereGeometry(.11,28,18),carved(q.phase==='bite'?'#e7a139':'#b23c30'),(q.zone-1)*1.7,.14,-1.6);float.scale.y=1.4;scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([tip,float.position]),new THREE.LineBasicMaterial({color:'#eadbb4'})));}
 if(q.phase==='caught'&&q.caught){const caught=carvedFish(q.caught.color);caught.position.set(.1,1.12,2.6);caught.rotation.y=-Math.PI/2+.18;caught.scale.setScalar(1.85);scene.add(caught);}
 else for(const [i,f] of (q.visibleFish??[]).entries()){const fish=carvedFish(f.color);fish.position.set(((f.zone??1)-1)*1.8+(i%2)*.48,.19,1.1-i*.68);fish.rotation.y=i%2?Math.PI/2:-Math.PI/2;fish.scale.setScalar(.72+(i%3)*.06);scene.add(fish);}
}
function populate(kind,q){
 if(kind==='fish'){populateLake(q);return;}
 scene.background=new THREE.Color(kind==='maze'||kind==='puzzle'?'#26303b':'#b6d1c7');scene.fog=new THREE.Fog(scene.background,10,36);
 scene.add(new THREE.HemisphereLight('#f8eac9','#445544',2.4));const sun=new THREE.DirectionalLight('#ffe1a2',2.2);sun.position.set(-6,8,4);scene.add(sun);
 camera.position.set(0,1.7,7);camera.lookAt(0,1.2,-7);
 const earth=mat('#58734e'),stone=mat('#73818c'),wood=mat('#805d37');
 if(kind==='maze'||kind==='puzzle'){box(14,.2,14,stone,0,-.1,0);for(let i=-3;i<=3;i++){box(.96,.32,1.6,mat(i%2?'#8b999d':'#646f77'),i,0.01,1);}
  if(kind==='maze'){const open=q.open??[true,false,false,false],preferred=q.facing??0,f=open[preferred]?preferred:open.findIndex(Boolean);for(let relative=0;relative<4;relative++){const d=(f+relative)%4,angle=relative*Math.PI/2;if(open[d])continue;const x=Math.sin(angle)*3.2,z=-Math.cos(angle)*3.2;const wall=new THREE.Group();wall.position.set(x,1.6,z);wall.rotation.y=-angle;for(let row=0;row<6;row++)for(let col=0;col<8;col++){const hue=['#68717a','#81868a','#5b656c','#92948c'][(row*7+col*3)%4];const brick=new THREE.Mesh(new THREE.BoxGeometry(.77,.49,.45),mat(hue));brick.position.set((col-3.5)*.80,(row-2.5)*.52,0);wall.add(brick);}scene.add(wall);} camera.position.set(0,1.6,0);camera.lookAt(0,1.4,-5);for(let i=0;i<6;i++)for(let side of [-1,1]){box(.39,3.2,1.0,stone,side*3.15,1.6,-3.7-i);box(.45,.12,.75,mat('#c1bbb0'),side*1.6,.05,-3.7-i);}box(6.4,.18,8,stone,0,-.14,-6);const arch=mesh(new THREE.TorusGeometry(2.5,.2,6,20,Math.PI),stone,0,1.2,-3.3);}
  else {for(let side of [-1,1])for(let z=-8;z<6;z+=2)box(.55,3.2,1.85,stone,side*4,1.6,z);box(8,3.3,.5,stone,0,1.65,-8);box(3,.75,1.6,wood,0,.4,0);const seal=mesh(new THREE.CylinderGeometry(.9,.9,.3,6),mat('#d7ac55',{metalness:.65}),0,.94,0);}
  const torch=new THREE.PointLight('#ffb145',13,13);torch.position.set(-2,2,-2);scene.add(torch);
 }else{box(60,.25,60,earth,0,-.14,0);for(let i=0;i<32;i++){const x=((i*37)%23)-11,z=-(i%6)*3-4;if(Math.abs(x)>3)tree(x,z,i);}
  if(kind==='darts'){box(.27,3.3,.26,wood,0,1.7,-1);for(let i=0;i<5;i++){const ring=mesh(new THREE.CircleGeometry(1.0-i*.18,48),mat(i%2?'#e3cf9b':'#523d29'),0,2.1,-.8+i*.015);}const dart=mesh(new THREE.CylinderGeometry(.025,.025,.65,8),mat('#c4cbd0'),.9,.95,5.7);dart.rotation.x=Math.PI/2;}else if(kind==='chance'){box(2.5,.8,1.7,wood,0,.4,2.1);if(q.coinFace){const coin=mesh(new THREE.CylinderGeometry(.48,.48,.09,36),mat('#dfaa46'),0,.94,2);coin.rotation.x=.72;mesh(new THREE.TorusGeometry(.38,.035,10,36),mat('#fff0a6'),0,1.02,2.04);return;}const die=box(.6,.6,.6,mat('#f7e6c2'),0,1.1,2);die.rotation.set(.25,.5,.1);for(let i=0;i<(q.roll??3);i++)mesh(new THREE.SphereGeometry(.047,8,8),mat('#121a23'),-.19+(i%2)*.38,1.45,1.82+Math.floor(i/2)*.15);}
  else {for(let i=0;i<5;i++)mesh(new THREE.SphereGeometry(.18,8,6),mat('#a49c76'),(i%2?-.17:.17)+(q.trail??1)-1,.04,4-i*1.2);}
 }
}
export function activityViewport(kind,q={}){const wrap=document.createElement('div');wrap.className='activity-viewport';wrap.setAttribute('aria-label','3D player-eye view');
 try{
  const key=++activeKey;if(frame)cancelAnimationFrame(frame);
  if(!renderer){canvas=document.createElement('canvas');canvas.setAttribute('aria-label','Perspective 3D activity scene');renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;camera=new THREE.PerspectiveCamera(63,2,.05,60);}
  if(scene){if(scene.background?.isTexture)scene.background.dispose();scene.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose();});}scene=new THREE.Scene();populate(kind,q);wrap.append(canvas);renderer.toneMapping=kind==='fish'?THREE.ACESFilmicToneMapping:THREE.NoToneMapping;renderer.toneMappingExposure=1.0;renderer.setSize(760,380,false);renderer.render(scene,camera);
  // Animate only fish hinges while their own viewport remains visible. No server action.
  if(kind==='fish'&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
   let last=0;const tick=now=>{if(key!==activeKey||!wrap.isConnected||!canvas.isConnected)return;
    if(now-last>=33){last=now;poseCarvedAnimal(scene,now,.65);renderer.render(scene,camera);}
    frame=requestAnimationFrame(tick);
   };frame=requestAnimationFrame(tick);
  }
 }catch(error){wrap.textContent='3D view unavailable on this device.';wrap.dataset.fallback='true';}
 return wrap;
}

