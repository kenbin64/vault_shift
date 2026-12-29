// Carved wooden toy animals. Their joints, paint and motion are render-only.
// Forward is +Z and the pivot hierarchy is independent of game position and HP.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {carvedWoodMaterial,tone,GILT} from './carved-human.js';

function add(parent,geometry,color,x,y,z,name=''){
 const mesh=new T.Mesh(geometry,carvedWoodMaterial(color,.57,0,false).clone());
 mesh.position.set(x,y,z);mesh.name=name;
 mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
 return mesh;
}
function oval(parent,color,x,y,z,sx,sy,sz,name=''){
 const mesh=add(parent,new T.SphereGeometry(1,32,20),color,x,y,z,name);
 mesh.scale.set(sx,sy,sz);return mesh;
}
function block(parent,color,x,y,z,w,h,d,name=''){
 const r=Math.min(w,h,d)*.22;
 return add(parent,new RoundedBoxGeometry(w,h,d,4,r),color,x,y,z,name);
}
function pivot(parent,name,x,y,z,axis,phase,amplitude){
 const joint=new T.Group();joint.name='carved-joint-'+name;
 joint.position.set(x,y,z);
 joint.userData.carvedJoint={axis,phase,amplitude};parent.add(joint);
 return joint;
}
function eye(head,x,y,z){
 oval(head,'#C69242',x,y,z,.055,.045,.040);
 oval(head,'#F4D780',x,y+.004,z+.024,.037,.034,.019);
 oval(head,'#211C13',x,y+.005,z+.038,.012,.026,.011);
}
function animalRoot(kind){
 const root=new T.Group();root.name='carved-animal-'+kind;
 return root;
}
// The darker hinge pins are visible between separate rounded painted sections.
function hingedBody(root,colors,length,width,height,count,baseY,startZ,amplitude){
 let parent=root;
 for(let i=0;i<count;i++){
  const t=i/(count-1),radius=width*(1-.65*t),depth=length/count;
  const joint=pivot(parent,'segment-'+i,0,i?0:baseY,i?-depth:startZ,'y',i*.80,amplitude);
  if(i)oval(joint,'#59422A',0,0,.015,radius*.66,height*.62,.035,'wooden-hinge-pin');
  // Turned wooden links with a narrow throat and broad curved shoulders;
  // adjacent links nearly meet so they read as an articulated carving, not beads.
  const rad=[[-.93,.75],[-.82,.88],[-.55,1],[-.28,.99],[-.08,.76],[.02,.57]].map(([z,r])=>new T.Vector2(r,z));
  const geo=new T.LatheGeometry(new T.SplineCurve(rad).getPoints(24),32);geo.rotateX(Math.PI/2);
  const segment=add(joint,geo,colors[i%colors.length],0,0,0,'turned-painted-segment');segment.scale.set(radius,height*(1-.54*t),depth);
  oval(joint,tone(colors[i%colors.length],1.30),0,-height*.31,-depth*.46,radius*.73,height*.43*(1-.45*t),depth*.42,'painted-belly');
  for(const side of [-1,1]){const mark=oval(joint,tone(colors[i%colors.length],.72),side*radius*.55,height*(1-.54*t)*.78,-depth*.43,radius*.15,height*.055,depth*.18,'carved-scale-mark');mark.rotation.y=side*.33;}

  parent=joint;
 }
 return parent;
}
export function carvedSnake(){
 const root=animalRoot('snake'),head=pivot(root,'head',0,.18,.59,'y',0,.075);
 oval(head,'#688D3E',0,.04,.075,.16,.115,.21,'snake-head');
 oval(head,'#C5A45D',0,-.022,.13,.128,.055,.16,'snake-lower-jaw');
 for(const side of [-1,1]){oval(head,'#426B36',side*.095,.105,.15,.065,.028,.088,'carved-brow');eye(head,side*.107,.09,.18);oval(head,'#3D3224',side*.047,.065,.264,.014,.008,.012,'nostril');const tongue=block(head,'#8B4437',side*.009,-.015,.303,.012,.010,.084,'forked-tongue');tongue.rotation.y=side*.16;}
 hingedBody(root,['#48733B','#557F3E','#4D773C'],1.20,.14,.095,8,.15,.39,.17);
 poseCarvedAnimal(root,0,.7);return root;
}
export function carvedCrocodile(){
 const root=animalRoot('crocodile');
 const head=pivot(root,'head',0,.24,.43,'y',.1,.06);
 oval(head,'#51723D',0,.035,.16,.205,.125,.30,'croc-sculpted-head');
 oval(head,'#6C873E',0,.028,.34,.175,.082,.26,'tapering-sculpted-snout');
 oval(head,'#3F3A23',0,-.035,.28,.167,.023,.255,'mouth-groove');
 const jaw=pivot(head,'jaw',0,-.068,-.02,'x',.25,.10);
 oval(jaw,'#C2A568',0,-.026,.29,.166,.055,.255,'rounded-lower-jaw');
 for(const side of [-1,1]){
  oval(head,'#416537',side*.133,.135,.08,.082,.06,.115,'sculpted-eye-brow');eye(head,side*.138,.143,.087);oval(head,'#293921',side*.055,.096,.49,.016,.010,.022,'carved-nostril');
  // Two carved grooves and pointed ivory paint details read as a toy grin.
  for(let i=0;i<5;i++)oval(jaw,'#D9D0A1',side*.154,.018,.04+i*.078,.015,.021,.021);
 }
 for(const side of [-1,1])for(const z of [-.26,.26]){
  const leg=pivot(root,'leg-'+side+'-'+z,side*.23,.15,z,'y',z+side,.12);
  oval(leg,'#547544',side*.09,0,0,.16,.075,.12,'croc-leg');
  block(leg,'#84924B',side*.20,-.035,.055,.20,.075,.22,'croc-foot');
  for(let i=0;i<3;i++)oval(leg,'#E0C78F',side*.20+(i-1)*.052,-.024,.15,.021,.019,.035,'painted-toe');
 }
 const torso=oval(root,'#486E3C',0,.26,-.04,.35,.22,.56,'croc-carved-torso');
 oval(root,'#AA9853',0,.15,-.02,.27,.125,.49,'croc-belly');
 for(let i=0;i<6;i++)for(const side of [-1,1]){
  const ridge=add(root,new RoundedBoxGeometry(.14,.11,.16,3,.025),i%2?'#66883D':'#779644',side*.081,.455,-.42+i*.142,'carved-back-scute');ridge.rotation.y=side*.09;ridge.scale.set(.80,.68,1.05);
 }
 hingedBody(root,['#3C6541','#648B40'],.88,.23,.17,6,.21,-.45,.13);
 poseCarvedAnimal(root,0,.55);return root;
}
// Rounded, hand-carved fish sculpture. The body is a continuous turned form,
// with individually relieved scales and beveled, scalloped fins, not cones.
function fishFin(parent,color,points,x,y,z,name){
 const sh=new T.Shape();sh.moveTo(...points[0]);for(let i=1;i<points.length;i++)sh.quadraticCurveTo(...points[i]);sh.closePath();
 const geometry=new T.ExtrudeGeometry(sh,{depth:.022,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:4,curveSegments:18,steps:1});
 geometry.translate(0,0,-.011);geometry.rotateY(-Math.PI/2);
 return add(parent,geometry,color,x,y,z,name);
}
function fishScales(root,color){
 // One instanced relief surface per shade, with deterministic geometry and no image sprites.
 const g=new T.SphereGeometry(1,18,12),o=new T.Object3D();
 for(let shade=0;shade<2;shade++){
  const placements=[];for(const sign of [-1,1])for(let row=0;row<3;row++)for(let col=0;col<5;col++){
   if((row+col)%2!==shade)continue;const z=.165-col*.075-(row%2)*.027,y=(row-1)*.078+.012;
   const width=.188*Math.sqrt(Math.max(.19,1-((z-.045)/.355)**2-(y/.235)**2));placements.push({sign,x:sign*(width+.004),y,z});
  }
  const inst=new T.InstancedMesh(g.clone(),carvedWoodMaterial(tone(color,shade?1.16:.80),.58,0,false).clone(),placements.length);inst.name='carved-overlapping-scales';
  placements.forEach(({sign,x,y,z},i)=>{o.position.set(x,y,z);o.rotation.set(0,sign*((z-.04)*1.15),0);o.scale.set(.014,.043,.044);o.updateMatrix();inst.setMatrixAt(i,o.matrix);});inst.castShadow=true;inst.receiveShadow=true;root.add(inst);
 }g.dispose();
}
export function carvedFish(color='#589CA0'){
 const root=animalRoot('fish');
 const profile=[[-.31,.035],[-.27,.079],[-.19,.130],[-.09,.17],[.02,.187],[.13,.18],[.23,.145],[.32,.11],[.38,.07],[.425,.013]].map(([z,r])=>new T.Vector2(r,z));
 const curve=new T.SplineCurve(profile);const geo=new T.LatheGeometry(curve.getPoints(48),48);geo.rotateX(Math.PI/2);
 const body=add(root,geo,color,0,0,0,'sculpted-fish-body');body.scale.y=1.28;
 oval(root,tone(color,1.7),0,-.115,.055,.147,.115,.265,'painted-golden-belly');
 fishScales(root,color);
 for(const sign of [-1,1]){
  oval(root,'#A97435',sign*.138,.073,.258,.044,.055,.060,'carved-eye-rim');
  oval(root,'#F3D9A1',sign*.164,.075,.258,.033,.040,.046,'painted-eye');
  oval(root,'#211609',sign*.186,.078,.264,.014,.022,.026,'glass-dark-pupil');
  oval(root,'#FFF2D5',sign*.196,.09,.274,.009,.010,.010,'eye-highlight');
  const gill=new T.CatmullRomCurve3([new T.Vector3(sign*.16,.12,.215),new T.Vector3(sign*.175,.035,.175),new T.Vector3(sign*.15,-.09,.20)]);
  add(root,new T.TubeGeometry(gill,18,.009,8,false),tone(color,.50),0,0,0,'carved-gill-line');
  const sideFin=fishFin(root,tone(color,1.35),[[0,0],[-.08,.055,-.18,.035],[-.22,-.04,-.18,-.075],[-.06,-.11,0,0]],sign*.142,-.055,.10,'beveled-pectoral-fin');sideFin.rotation.z=sign*.68;
 }
 oval(root,tone(color,.48),0,-.037,.414,.054,.012,.019,'carved-mouth');
 fishFin(root,tone(color,1.1),[[.16,0],[.065,.13,-.035,.22],[-.13,.16,-.23,0],[-.03,-.018,.16,0]],0,.179,.0,'sculpted-dorsal-fin');
 const tail=pivot(root,'tail',0,0,-.29,'y',0,.18);
 oval(tail,'#765228',0,0,.002,.070,.081,.022,'wooden-hinge-pin');
 oval(tail,tone(color,.79),0,0,-.075,.085,.108,.10,'tapered-tail-section');
 const fluke=pivot(tail,'fluke',0,0,-.14,'y',.6,.28);
 fishFin(fluke,tone(color,1.28),[[.025,0],[-.08,.09,-.22,.23],[-.32,.24,-.24,.09],[-.18,.025,-.12,0],[-.18,-.025,-.24,-.09],[-.32,-.24,-.22,-.23],[-.08,-.09,.025,0]],0,0,0,'beveled-carved-tail-fluke');
 for(const sign of [-1,1])for(let j=0;j<3;j++){
  const curve=new T.CatmullRomCurve3([new T.Vector3(.015,0,-.04),new T.Vector3(.016,sign*(.055+j*.024),-.15),new T.Vector3(.015,sign*(.10+j*.04),-.218)]);
  add(fluke,new T.TubeGeometry(curve,12,.005,6,false),tone(color,.75),0,0,0,'chiseled-fin-line');
 }
 poseCarvedAnimal(root,0,.55);return root;
}
// Only the local angles of identified toy hinges change. No random numbers,
// timers, position updates, game messages or state mutations occur here.
export function poseCarvedAnimal(root,milliseconds,strength=1){
 root.traverse(object=>{
  const joint=object.userData?.carvedJoint;if(!joint)return;
  object.rotation[joint.axis]=Math.sin(milliseconds*.004+joint.phase)*joint.amplitude*strength;
 });
}
