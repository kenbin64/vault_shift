import {VisualEffects,VisualCueBridge} from './visual-effects.js';
import {realmFurnishings,throneDecor} from './realm-furnishings.js';
import {canConverse} from './context-actions.js';
import {woodenFigure,woodenNpc,equipmentVisualKey} from './wooden-adventurer.js';
import {npcAppearance} from './character-profile.js';
import {carvedWoodMaterial} from './carved-human.js';
import {carvedSnake,carvedCrocodile,poseCarvedAnimal} from './carved-animals.js';
import {RACE_ROLES} from './races.js';
import {avatarKey} from './player-colors.js';
import {rockWall,graniteWall} from './wall-materials.js';
import {forestClearing,riverBoat} from './forest-view.js';
import {ballroom} from './ballroom.js';
import {courtyard,collectibleMushroom} from './courtyards.js';
import {prop,disposeOwnedProps} from './acquisition.js';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

import {APOTHEM,ROOM_SCALE,actorSlot,DIRECTIONS,edge,world,chamberNeighbor,exteriorSides} from './hex.js';
const radius=APOTHEM/Math.cos(Math.PI/6);
export function grandRoom(board,focus){
 const name=t=>t?.grandChamber||(t?.queenFountain?'Fairy Queen fountain':t?.sideChallenge?'Puzzle courtyard':t?.runeGate?'Rune chamber':null);
 const candidate=board.find(t=>t?.id===focus&&t.discovered&&name(t))||board.find(t=>t?.discovered&&t.grandChamber)||board.find(t=>t?.discovered&&t.queenFountain);
 if(!candidate)return null;const label=name(candidate);return {id:candidate.id,name:label,scale:label==='Masquerade Ball'?2:label==='Puzzle courtyard'||label==='Rune chamber'?1.6:2.25};
}
const layoutSignature=(board,focus)=>board.map(t=>t?.void?'void':t?.discovered?'d'+t.mask+':'+(t.grandChamber||t.forestVillage||'')+':'+Number(t.ambientLight>.5)+':'+Number(!!t.torch)+':'+Number(!!t.torch?.lit):t?.frontier?'f'+(t.homeExit?'home-exit':'')+(t.sigilSeal&&!t.sigilSeal.open?t.sigilSeal.symbol:''):t?'x':'void').join(',')+'|grand:'+(grandRoom(board,focus)?.id??'');
const ASSETS=['tile-floor','stone-wall','pillar','chest','stairs','portal','warrior','rogue','mage','healer','goblin','boss','king','sentinel','dragon'];
const loader=new GLTFLoader();
const cell=id=>{const {x,z}=world(id);return new THREE.Vector3(x,0,z);};
const polygon=(r,y)=>Array.from({length:6},(_,i)=>{const a=(i+.5)*Math.PI/3;return new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r);});
function hexSlab(r,depth,color){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,depth,6),color==='#172637'?material(color):carvedWoodMaterial(color,.82).clone());m.receiveShadow=true;return m;}
function chamberFloor(level,castle,illumination=.75){const g=new THREE.Group(),base=hexSlab(radius,.24,'#303e52');base.position.y=-.04;g.add(base);const paving=hexSlab(radius*.93,.12,level===0?'#856649':castle?'#B29679':'#706050');paving.position.y=.08;paving.material.color.multiplyScalar(.40+.60*illumination);g.add(paving);for(let i=0;i<6;i++){const a=(i+.5)*Math.PI/3;const joint=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,.142,0),new THREE.Vector3(Math.cos(a)*radius*.92,.142,Math.sin(a)*radius*.92)]),new THREE.LineBasicMaterial({color:'#232c3a',transparent:true,opacity:.65}));g.add(joint);}return g;}
function material(color,metal=0){return new THREE.MeshStandardMaterial({color,metalness:metal,roughness:.58});}
function markLine(color){
  const points=polygon(radius*.95,.24);
  const line=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color,transparent:true,opacity:.9}));
  return line;
}
function labelSprite(label,color,player=false){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=72;const ctx=canvas.getContext('2d');
  ctx.fillStyle=player?color:'rgba(9,13,22,.86)';ctx.roundRect(0,0,256,72,16);ctx.fill();
  ctx.strokeStyle=color;ctx.lineWidth=4;ctx.roundRect(2,2,252,68,16);ctx.stroke();
  const n=parseInt(color.slice(1),16),light=((n>>16)*.299+((n>>8)&255)*.587+(n&255)*.114);ctx.fillStyle=player&&light>140?'#111827':'#f4f0e5';ctx.font='bold 24px Segoe UI';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(label.slice(0,19),128,36,236);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:false,transparent:true}));
  sprite.scale.set(2.4,.675,1);return sprite;
}

export class DungeonView{
  constructor(canvas,onPick){
    this.canvas=canvas;this.onPick=onPick;this.models=new Map();this.tiles=[];this.actors=new Map();this.state=null;this.level=-1;
    this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#101627');this.scene.fog=new THREE.Fog('#101627',39,95);
    this.visualEffects=new VisualEffects(this.scene,{reduced:()=>!!this.reducedMotion?.matches,coarse:()=>matchMedia('(pointer: coarse)').matches||innerWidth<720});this.visualCueBridge=new VisualCueBridge(this.visualEffects);this.visualFocus=null;
    this.camera=new THREE.PerspectiveCamera(39,1,.1,150);
    this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.12;this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.controls=new OrbitControls(this.camera,canvas);this.controls.enableDamping=true;this.controls.maxPolarAngle=Math.PI*.45;
    this.controls.minDistance=7;this.controls.maxDistance=98;this.cameraGoal=null;this.manualCapture=false;this.reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');this.controls.addEventListener('start',()=>{this.cameraGoal=null;this.openingPair=null;this.slideParty=null;});this.reset();
    const ambient=new THREE.HemisphereLight('#bcc9ea','#6b4f37',1.5);this.scene.add(ambient);
    const key=new THREE.DirectionalLight('#ffe1ae',2.7);key.position.set(-15,22,10);key.castShadow=true;
    key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-25,right:25,top:25,bottom:-25});key.shadow.normalBias=.045;key.shadow.radius=3.2;this.scene.add(key);
    // Warm carved rim light from behind and above: the bright painted edge that lifts each
    // figurine and prop off the dark vault, the signature look of hand-painted wood carvings.
    const carveRim=new THREE.DirectionalLight('#ffcf8a',1.7);carveRim.position.set(9,16,-13);this.scene.add(carveRim);
    // Cool fill from the far side keeps the shadow side from going flat without fighting the warm paint.
    const rim=new THREE.DirectionalLight('#6f9bff',.85);rim.position.set(14,7,-15);this.scene.add(rim);
    for(const [x,z] of [[-7,-6],[7,6]]){const lamp=new THREE.PointLight('#ffae52',36,11,2);lamp.position.set(x,3.5,z);this.scene.add(lamp);} const floor=new THREE.Mesh(new THREE.PlaneGeometry(160,160),material('#151d30'));floor.rotation.x=-Math.PI/2;floor.position.y=-.40;floor.receiveShadow=true;this.scene.add(floor);
    this.board=new THREE.Group();this.scene.add(this.board);
    this.props=new THREE.Group();this.scene.add(this.props);
    this.boundaries=new THREE.Group();this.scene.add(this.boundaries);
    // The clue is a private tabletop sign, not a marker painted on a distant hex.
    this.clueArrow=new THREE.Group();
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.10,.9,12),carvedWoodMaterial('#82502e'));
    pole.position.y=.55;
    const base=new THREE.Mesh(new THREE.CylinderGeometry(.22,.26,.12,16),carvedWoodMaterial('#785033'));
    base.position.y=.12;
    const shaft=new THREE.Mesh(new THREE.BoxGeometry(.27,.12,.95),carvedWoodMaterial('#d7a44e'));
    shaft.position.set(0,1.0,-.12);
    const point=new THREE.Shape();
    point.moveTo(-.38,.25);point.lineTo(.38,.25);point.lineTo(0,.88);point.closePath();
    const head=new THREE.Mesh(new THREE.ExtrudeGeometry(point,{depth:.11,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2}),carvedWoodMaterial('#f4c66e'));
    head.rotation.x=Math.PI/2;head.position.y=1.05;
    this.clueArrow.add(pole,base,shaft,head);
    this.clueArrow.visible=false;this.scene.add(this.clueArrow);
    this.characters=new THREE.Group();this.scene.add(this.characters);
    this.ray=new THREE.Raycaster();this.pointer=new THREE.Vector2();
    canvas.addEventListener('pointerdown',e=>{if(e.isPrimary!==false)this.down={x:e.clientX,y:e.clientY,id:e.pointerId,touch:e.pointerType==='touch'};});
    canvas.addEventListener('pointercancel',()=>{this.down=null;});
    this.npcButtons=new Map();
    canvas.addEventListener('pointerup',e=>this.click(e));
    this.tip=document.createElement('div');this.tip.id='scene-tooltip';this.tip.hidden=true;this.tip.setAttribute('role','tooltip');document.body.append(this.tip);
    canvas.addEventListener('pointermove',e=>{if(e.buttons){this.tip.hidden=true;return;}const hit=this.hit(e);if(document.getElementById('scene-context')?.hidden){if(hit?.item)this.inspection?.show(hit,this.models);else this.inspection?.leave();}this.showTip(e,hit?.item?null:hit);});
    canvas.addEventListener('pointerleave',()=>{this.tip.hidden=true;if(document.getElementById('scene-context')?.hidden)this.inspection?.leave();});
    new ResizeObserver(()=>this.resize()).observe(canvas);this.resize();this.animate=this.animate.bind(this);requestAnimationFrame(this.animate);
  }
  async load(){
    await Promise.all(ASSETS.map(async id=>{
      const gltf=await loader.loadAsync('./assets/'+id+'.glb'),root=gltf.scene,box=new THREE.Box3().setFromObject(root);
      root.position.y-=box.min.y;
            root.traverse(o=>{
        if(!o.isMesh)return;
        o.castShadow=id!=='tile-floor';o.receiveShadow=true;
        if(id==='tile-floor'||id==='stone-wall'){
          const tintMaterials=(m)=>{const copy=m.clone();copy.color.multiplyScalar(id==='tile-floor'?.52:.64);return copy;};
          o.material=Array.isArray(o.material)?o.material.map(tintMaterials):tintMaterials(o.material);
        }
      });
      this.models.set(id,root);
    }));
  }
  portraits(){
    if(this.iconCache)return this.iconCache;
    const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
    renderer.setSize(112,112,false);renderer.outputColorSpace=THREE.SRGBColorSpace;
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,1,.1,100);
    renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
    scene.add(new THREE.HemisphereLight('#fff2d7','#3e5574',2.5));const lamp=new THREE.DirectionalLight('#ffe7b9',3);lamp.position.set(2,4,5);scene.add(lamp);
    const rimIcon=new THREE.DirectionalLight('#ffd49a',1.5);rimIcon.position.set(-2,4,-4);scene.add(rimIcon);
    const icons={};
    const shot=(id,g)=>{const box=new THREE.Box3().setFromObject(g),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());g.position.sub(center);scene.add(g);camera.position.set(2,1.5,4).normalize().multiplyScalar(Math.max(size.x,size.y,size.z)*3.0);camera.lookAt(0,0,0);renderer.render(scene,camera);icons[id]=renderer.domElement.toDataURL();scene.remove(g);disposeOwnedProps(g);};
    for(const id of ['warrior','rogue','mage','healer','goblin','sentinel','boss','king','dragon','chest'])shot(id,this.spawn(id));
    for(const [race,roles] of Object.entries(RACE_ROLES))for(const role of roles){const model=woodenFigure({race,role});shot(avatarKey({race,role}),model);}
    for(const species of ['orc','gnome','imp','fairy','beast','thief','crocodile','snake']){const model=this.spawn('goblin');this.styleSpecies(model,species);shot(species,model);}
    const mesh=(geometry,color)=>new THREE.Mesh(geometry,material(color,.25));
    const compose=(id,parts)=>{const g=new THREE.Group();for(const [o,x,y,z,rot] of parts){o.position.set(x,y,z);if(rot)o.rotation.z=rot;g.add(o);}shot(id,g);};
    shot('relic',prop('relic'));
    shot('weapon',prop('weapon'));
    compose('spell',[[mesh(new THREE.OctahedronGeometry(.65),'#8c87ff'),0,0,0,.25]]);shot('gem',prop('gem'));
    compose('shield',[[mesh(new THREE.SphereGeometry(.55,24,16),'#b7ccd7'),0,0,0],[mesh(new THREE.SphereGeometry(.18,16,12),'#dfbd64'),0,0,.5]]);
    compose('armor',[[mesh(new THREE.BoxGeometry(.88,.96,.3),'#b2bfd3'),0,0,0],[mesh(new THREE.SphereGeometry(.28,16,12),'#d4e0f2'),-.54,.25,0],[mesh(new THREE.SphereGeometry(.28,16,12),'#d4e0f2'),.54,.25,0]]);
    compose('torch',[[mesh(new THREE.CylinderGeometry(.08,.11,.78,10),'#815d36'),0,-.10,0],[mesh(new THREE.SphereGeometry(.16,12,8),'#f5aa4e'),0,.38,0]]);
    compose('flint',[[mesh(new THREE.DodecahedronGeometry(.32),'#747b8a'),0,0,0]]);
    compose('runes',[[mesh(new THREE.CylinderGeometry(.44,.5,.18,6),'#7357b5'),0,0,0],[mesh(new THREE.OctahedronGeometry(.24),'#e4d2ff'),0,.18,0]]);
    compose('water',[[mesh(new THREE.CylinderGeometry(.43,.49,.15,24),'#3398cf'),0,0,0]]);
    compose('mushroom',[[mesh(new THREE.SphereGeometry(.48,18,12),'#9a67d3'),0,.34,0],[mesh(new THREE.CylinderGeometry(.12,.17,.55,12),'#e2d8bb'),0,-.20,0]]);
    shot('food',prop('food'));
    compose('turn-token',[[mesh(new THREE.CylinderGeometry(.42,.42,.13,24),'#c8a24c'),0,0,0],[mesh(new THREE.TorusGeometry(.27,.047,8,24),'#a3e9f8'),0,.11,0],[mesh(new THREE.ConeGeometry(.10,.22,5),'#76dcfa'),0,.23,0]]);
    compose('sigil',[[mesh(new THREE.CylinderGeometry(.42,.42,.11,6),'#bc9761'),0,0,0],[mesh(new THREE.OctahedronGeometry(.24),'#61eed2'),0,.13,0]]);
    compose('ale',[[mesh(new THREE.CylinderGeometry(.35,.28,.68),'#b27836'),0,0,0],[mesh(new THREE.CylinderGeometry(.34,.34,.10),'#f0e5c0'),0,.34,0],[mesh(new THREE.TorusGeometry(.19,.065,8,24),'#8e5e2c'),.38,.02,0]]);
    shot('flask',prop('flask'));
    shot('key',prop('key'));
    shot('fishing-rod',prop('fishing-rod'));
    shot('fishing-bait',prop('fishing-bait'));
    shot('bag',prop('bag'));
    for(const id of ['helmet','mana-crystal','scry-relic','pixie-dust','stored-fish','tackle-bag','lance','blade','fire-mail'])shot(id,prop(id));
    renderer.dispose();this.iconCache=icons;return icons;
  }
  spawn(id){if(id==='chest')return prop('chest');const root=this.models.get(id);if(!root)throw new Error('Missing asset '+id);return clone(root);}
  cell(id){
    const original=cell(id),grand=this.grandLayout;if(!grand||grand.id===id)return original;
    const center=cell(grand.id),delta=original.clone().sub(center);if(delta.lengthSq()>0)original.add(delta.normalize().multiplyScalar((grand.scale-1)*APOTHEM+.10));
    return original;
  }
  chamberScale(id){return this.grandLayout?.id===id?this.grandLayout.scale:1;}
  focus(id,fresh=false){
    const target=this.cell(id);target.y=.58;
    const offset=fresh?(this.chamberScale(id)>1?new THREE.Vector3(11.5,14,13).multiplyScalar(ROOM_SCALE):new THREE.Vector3(6,8,7).multiplyScalar(ROOM_SCALE)):this.camera.position.clone().sub(this.controls.target);
    const position=target.clone().add(offset);
    if(this.level<0){this.controls.target.copy(target);this.camera.position.copy(position);this.controls.update();return;}
    this.cameraGoal={target:target.clone(),position};
  }
  characterFocus(id){
    const target=this.cell(id);target.y=.58;
    const position=target.clone().add(new THREE.Vector3(4.25,6.5,4.6).multiplyScalar(ROOM_SCALE));
    if(this.level<0){this.controls.target.copy(target);this.camera.position.copy(position);this.controls.update();return;}
    this.cameraGoal={target:target.clone(),position};
  }
  anchorParty(ids){
    this.slideParty=new Map(ids.flatMap(id=>{
      const actor=this.actors.get(id);
      return actor?[[id,actor.group.position.clone().sub(this.controls.target)]]:[];
    }));
  }
  fitOpening(first,second){
    const centers=[this.cell(first),this.cell(second)];
    const target=centers[0].clone().lerp(centers[1],.38);target.y=.58;
    const direction=new THREE.Vector3(5,8,7).normalize(),probe=this.camera.clone();
    let distance=7.5*ROOM_SCALE,fit=false;
    for(let i=0;i<22;i++){
      probe.position.copy(target).addScaledVector(direction,distance);probe.lookAt(target);probe.updateMatrixWorld(true);
      fit=centers.every(center=>polygon(radius*1.02,0).every(vertex=>[.10,1.35].every(y=>{
        const q=vertex.clone().add(center);q.y=y;q.project(probe);
        return Math.abs(q.x)<=.78&&Math.abs(q.y)<=.71&&q.z>=-1&&q.z<=1;
      })));
      if(fit)break;distance*=1.09;
    }
    this.cameraGoal=null;this.controls.target.copy(target);this.camera.position.copy(probe.position);this.controls.update();
  }
  reset(){this.cameraGoal=null;this.camera.position.set(20,27,26).multiplyScalar(ROOM_SCALE);this.controls.target.set(0,0,0);this.controls.update();}
  resize(){const r=this.canvas.getBoundingClientRect();this.camera.aspect=Math.max(1,r.width)/Math.max(1,r.height);this.camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(39/2))/Math.max(.40,Math.min(1,this.camera.aspect))));this.camera.updateProjectionMatrix();this.renderer.setSize(Math.max(1,r.width),Math.max(1,r.height),false);if(this.openingPair)this.fitOpening(...this.openingPair);}
  disposeLabels(group){group.traverse(o=>{if(o.isSprite){o.material.map?.dispose();o.material.dispose();}});}
  build(state,level,focus){
    this.disposeLabels(this.board);
    this.dance=null;this.board.clear();this.tiles=[];
    if(this.level!==level){this.slideParty=null;this.disposeLabels(this.props);this.disposeLabels(this.characters);disposeOwnedProps(this.props);this.props.clear();this.characters.clear();this.actors.clear();}
    this.level=level;
    const inForest=state.forest?.level===level||state.homeTerritoryLevel===level;this.scene.background.set(inForest?'#203e33':'#101627');this.scene.fog.color.set(inForest?'#203e33':'#101627');
    this.grandLayout=grandRoom(state.boards[level],focus);
    this.layoutKey=layoutSignature(state.boards[level],focus);
    for(const t of state.boards[level]){
      if(!t||t.void)continue;
      const g=new THREE.Group();g.position.copy(this.cell(t.id));g.userData.tile=t.id;
      if(!t.discovered){
        const shadow=hexSlab(radius*.96,.12,'#172637');
        shadow.position.y=.05;shadow.visible=!!t.frontier;g.add(shadow);
        if(t.frontier){
          const question=labelSprite(t.homeExit?'ENTER HEX':t.sigilSeal&&!t.sigilSeal.open?'SEALED '+t.sigilSeal.symbol.toUpperCase():'UNKNOWN',t.sigilSeal&&!t.sigilSeal.open?'#e9ca75':'#83c7b4');question.position.y=.55;question.scale.set(1.8,.50,1);g.add(question);
        }
        this.board.add(g);
        const marker=markLine('#69dfb4');marker.position.copy(this.cell(t.id));if(t.id===this.grandLayout?.id)marker.scale.set(this.grandLayout.scale,1,this.grandLayout.scale);marker.visible=false;this.board.add(marker);
        marker.userData.tile=t.id;this.tiles[t.id]={group:g,marker,target:0,rotation:0,wallSections:[],exterior:[],previewFloor:shadow};
        continue;
      }
      if(t.forest)g.add(forestClearing(t,radius,APOTHEM,ROOM_SCALE));
      else g.add(chamberFloor(level,level>=state.castleStart,t.ambientLight??t.illumination??.75));
      // The central Sixfold Lock is an open ritual chamber, not a flat tile.
      // Corner uprights are decorative only: no obstruction or hidden room data.
      if(level===0&&t.id===12){
        for(const v of polygon(radius*.78,0)){
          const post=this.spawn('pillar');post.position.set(v.x,.10,v.z);post.scale.set(.43,.52,.43);g.add(post);
        }
      }
      if(t.habitatTheme&&!t.forest)g.add(courtyard(t.habitatTheme,t.id,ROOM_SCALE));
      if(!t.forest&&!t.grandChamber&&!t.runeGate&&!t.sideChallenge&&!t.habitatTheme&&!t.void&&level<6)g.add(realmFurnishings(level,t.id,ROOM_SCALE));
      if(t.id===this.grandLayout?.id)g.scale.set(this.grandLayout.scale,1,this.grandLayout.scale);
      if(t.grandChamber&&t.id===this.grandLayout?.id){
        const ceremonial=t.grandChamber!=='Dragon lair';
        if(t.grandChamber==='Masquerade Ball'){this.dance=ballroom(g);}
        else if(ceremonial){
          const carpet=new THREE.Mesh(new THREE.BoxGeometry(.68,.035,2.2),material('#8e203a'));carpet.position.set(0,.19,0);g.add(carpet);
          for(const x of [-.48,.48]){const trim=new THREE.Mesh(new THREE.BoxGeometry(.025,.045,2.25),material('#d8b34d',.5));trim.position.set(x,.20,0);g.add(trim);}
          const platform=new THREE.Mesh(new THREE.CylinderGeometry(.58,.66,.24,12),material('#b49a5e',.25));platform.position.set(0,.22,-.78);g.add(platform);
          if(t.grandChamber==='Throne room'){g.add(throneDecor());const seat=new THREE.Mesh(new THREE.BoxGeometry(.58,.38,.58),material('#8f2442'));seat.position.set(0,.54,-1.02);g.add(seat);const back=new THREE.Mesh(new THREE.BoxGeometry(.66,1.0,.12),material('#d4ae59',.5));back.position.set(0,.90,-1.28);g.add(back);}
        }else{
          for(let j=0;j<5;j++){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.13+j*.017),material('#57403b'));rock.position.set(-.92+j*.42,.21,-.88+((j%2)*.13));g.add(rock);}
          const fire=new THREE.PointLight('#ff963b',3.1,5,2);fire.position.set(0,.6,-.45);g.add(fire);
        }
      }
      if(t.runeGate){const altar=new THREE.Group();for(let i=0;i<3;i++){const pillar=new THREE.Mesh(new THREE.CylinderGeometry(.17,.20,.50,6),material('#7154ae'));pillar.position.set((i-1)*.40,.35,-.68);altar.add(pillar);const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.14),new THREE.MeshStandardMaterial({color:'#d1a6ff',emissive:'#9d55ff',emissiveIntensity:.8}));gem.position.set((i-1)*.40,.70,-.68);altar.add(gem);}g.add(altar);}
      if(t.waterFeature&&!t.queenFountain){
        const water=new THREE.Group(),rim=new THREE.Mesh(new THREE.CylinderGeometry(.43,.50,.15,20),material('#526d7a'));rim.position.y=.20;water.add(rim);
        const surface=new THREE.Mesh(new THREE.CylinderGeometry(.37,.37,.035,24),new THREE.MeshStandardMaterial({color:'#42bede',metalness:.24,roughness:.13,transparent:true,opacity:.86,emissive:'#17708b',emissiveIntensity:.25}));surface.position.y=.29;water.add(surface);
        if(t.waterFeature==='fountain'){const stem=new THREE.Mesh(new THREE.CylinderGeometry(.095,.17,.49,12),material('#70848f'));stem.position.y=.46;water.add(stem);const bowl=new THREE.Mesh(new THREE.SphereGeometry(.20,16,10),material('#62cbeb'));bowl.scale.y=.50;bowl.position.y=.73;water.add(bowl);}
        water.position.set(.64*ROOM_SCALE,.10,-.44*ROOM_SCALE);g.add(water);
      }
      if(t.torch){const torch=new THREE.Mesh(new THREE.CylinderGeometry(.09,.12,.55,10),material('#7f5835'));torch.position.set(-1,.36,-.65);g.add(torch);if(t.torch.lit&&t.torch.fuel>0){const flame=new THREE.Mesh(new THREE.SphereGeometry(.14,12,10),new THREE.MeshStandardMaterial({color:'#ffbf51',emissive:'#ff922b',emissiveIntensity:1.6}));flame.scale.y=1.6;flame.position.set(-1,.75,-.65);g.add(flame);}}
      const wallSections=[];
      const boundary=new THREE.Group();boundary.position.copy(g.position);boundary.scale.copy(g.scale);
      boundary.userData.exteriorWall=true;
      const exterior=t.forest?[]:exteriorSides(state.boards[level],t.id);
      for(const dir of exterior)boundary.add(this.wallSection(dir,t.id));
      if(exterior.length)this.board.add(boundary);
      for(const dir of DIRECTIONS){
        if(t.forest||t.mask&dir.bit)continue;
        const section=this.wallSection(dir,t.id);g.add(section);wallSections.push({section,dir});
      }
      g.rotation.y=-t.rotation*Math.PI/3;this.board.add(g);
      const marker=markLine('#ffe38a');marker.position.copy(this.cell(t.id));if(t.id===this.grandLayout?.id)marker.scale.set(this.grandLayout.scale,1,this.grandLayout.scale);marker.visible=false;this.board.add(marker);
      marker.userData.tile=t.id;this.tiles[t.id]={group:g,marker,target:g.rotation.y,rotation:t.rotation,wallSections,exterior};
    }
  }
  wallSection(dir,tile=0){
    const group=new THREE.Group(),a=dir.angle,x=Math.cos(a)*(APOTHEM-.12),z=Math.sin(a)*(APOTHEM-.12);
    const width=2*APOTHEM/Math.sqrt(3)-.08,seed=17+tile*37+this.level*131+DIRECTIONS.indexOf(dir)*7;const castle=this.level>=3&&this.level<6;const wall=castle?graniteWall(width,seed):rockWall(width,seed);wall.position.set(x,.10,z);wall.rotation.y=-a-Math.PI/2;group.add(wall);
    for(const sign of [-1,1]){
      const stone=new THREE.Mesh(new THREE.CylinderGeometry(.16,.20,.78,12),material(this.level>=3&&this.level<6?'#bcbab0':'#55545b'));
      stone.position.set(x-Math.sin(a)*sign*1.14*ROOM_SCALE,.46,z+Math.cos(a)*sign*1.14*ROOM_SCALE);stone.castShadow=true;group.add(stone);
    }
    return group;
  }
  updateProps(state,focus){
    this.previewItem(null);this.disposeLabels(this.props);disposeOwnedProps(this.props);this.props.clear();
    for(const t of state.boards[this.level]){
      if(!t?.discovered||t.id!==focus)continue;
      const center=this.cell(t.id);
      // Only render publicly available items in the currently displayed hex.
      const coins=(t.gold||0)+(t.stash||[]).filter(x=>x.kind==='relic'&&!x.earned).reduce((sum,x)=>sum+(x.qty||1),0);
      if(coins){
        const pile=new THREE.Group();
        for(let i=0;i<Math.min(coins,5);i++){
          const coin=prop('relic');coin.scale.setScalar(1.30);coin.rotation.x=-Math.PI/2;
          coin.position.set((i%3)*.25,.19+Math.floor(i/3)*.075,Math.floor(i/3)*.19);
          pile.add(coin);
        }
        pile.position.copy(center).add(new THREE.Vector3(-.72*ROOM_SCALE,0,.22*ROOM_SCALE));
        pile.userData={item:'relic',cell:t.id,tooltip:coins+' gold coin(s)'};this.props.add(pile);
      }
      if(t.starterBagAvailable){
        const bag=prop('bag');bag.scale.setScalar(2.4);
        bag.position.copy(center).add(new THREE.Vector3(.15*ROOM_SCALE,.13,.8*ROOM_SCALE));
        bag.userData={item:'starter-bag',cell:t.id,tooltip:'Small starter bag'};this.props.add(bag);
      }
      if(t.key){
        const key=prop('key');key.scale.setScalar(1.9);
        key.rotation.x=-Math.PI/2;
        key.position.copy(center).add(new THREE.Vector3(-.26*ROOM_SCALE,.22,-.38*ROOM_SCALE));
        key.userData={item:'key',cell:t.id,tooltip:'Jail key'};this.props.add(key);
      }
      const chestCount=t.chestCount??0;
      for(let index=0;index<chestCount;index++){const chest=this.spawn('chest');chest.scale.setScalar(.74);chest.position.copy(center).add(new THREE.Vector3((.6+(index%2)*.70)*ROOM_SCALE,.08,(-.55+Math.floor(index/2)*.78)*ROOM_SCALE));chest.userData={item:'chest',cell:t.id,tooltip:'Treasure chest'};this.props.add(chest);
        const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.17,0),new THREE.MeshStandardMaterial({color:t.lootLocked?'#ec5d50':'#ffc452',emissive:t.lootLocked?'#842519':'#ca7100',emissiveIntensity:.38,roughness:.23,metalness:.65}));gem.position.copy(center).add(new THREE.Vector3((.6+(index%2)*.70)*ROOM_SCALE,.84,(-.55+Math.floor(index/2)*.78)*ROOM_SCALE));this.props.add(gem);}
      if(t.sideChallenge){const sign=new THREE.Group();const base=new THREE.Mesh(new THREE.CylinderGeometry(.33,.42,.15,6),material('#c69b45'));base.position.y=.08;sign.add(base);const emblem=new THREE.Mesh(t.sideChallenge==='pyramid'?new THREE.ConeGeometry(.36,.62,4):new THREE.OctahedronGeometry(.25,0),material('#ebbe60'));emblem.position.y=.52;sign.add(emblem);const name=labelSprite(({eye:'EYE OF HORUS',pyramid:'PYRAMID',mosaic:'HEX MOSAIC',memory:'HEX MEMORY',totem:'THREE TOTEMS'})[t.sideChallenge]||'CHALLENGE','#ffe0a2');name.position.y=1.15;name.scale.set(2.15,.48,1);sign.add(name);sign.position.copy(center).add(new THREE.Vector3(.72*ROOM_SCALE,.08,.55*ROOM_SCALE));sign.userData={item:'side-challenge',cell:t.id,tooltip:'Optional challenge'};this.props.add(sign);}
        if(t.keyedPassage){const gate=new THREE.Group(),frame=new THREE.Mesh(new THREE.BoxGeometry(.57,.94,.14),material('#514239'));frame.position.y=.47;gate.add(frame);const face=new THREE.Mesh(new THREE.BoxGeometry(.43,.79,.16),material(t.keyedPassage.open?'#567454':'#866847'));face.position.y=.44;face.rotation.y=t.keyedPassage.open?1.2:0;gate.add(face);const lock=new THREE.Mesh(new THREE.SphereGeometry(.07,12,8),material('#e3bd5f',.5));lock.position.set(.12,.48,.12);gate.add(lock);gate.position.copy(center).add(new THREE.Vector3(-.85,.08,.1));gate.userData={cell:t.id,item:'keyed-passage',tooltip:t.keyedPassage.open?'Opened side passage':'Locked side passage'};this.props.add(gate);}
        if(t.questChest){const quest=this.spawn('chest');quest.scale.setScalar(1.35);quest.position.copy(center).add(new THREE.Vector3((-.85)*ROOM_SCALE,.08,(-.45)*ROOM_SCALE));quest.userData={item:'quest',cell:t.id,tooltip:'Unique quest chest'};this.props.add(quest);}
      if(t.flask||t.stash?.some(x=>x.kind==='flask'&&!x.earned)){const flask=prop('flask');flask.scale.setScalar(1.9);flask.position.copy(center).add(new THREE.Vector3(-.62*ROOM_SCALE,.14,-.63*ROOM_SCALE));flask.userData={item:'flask',cell:t.id,tooltip:'Unidentified flask'};this.props.add(flask);}
      if(t.bags?.length||t.stash?.some(x=>!x.earned&&!['flask','food','mushroom','gem','mana-crystal','scry-relic'].includes(x.kind))){const bag=prop('bag');bag.scale.setScalar(2.2);bag.position.copy(center).add(new THREE.Vector3(.15*ROOM_SCALE,.14,.8*ROOM_SCALE));bag.userData={item:'bag',cell:t.id,tooltip:'Loot bag'};this.props.add(bag);}
      if(t.spell){const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.24,0),new THREE.MeshStandardMaterial({color:'#a49cf5',emissive:'#7139d5',emissiveIntensity:.65}));gem.position.copy(center).add(new THREE.Vector3((.3)*ROOM_SCALE,.38,(.6)*ROOM_SCALE));gem.userData={item:'spell',cell:t.id,tooltip:'Magic upgrade'};this.props.add(gem);}
      if(t.weapon){const sword=prop('weapon');sword.scale.setScalar(1.6);sword.position.copy(center).add(new THREE.Vector3(.8*ROOM_SCALE,.55,.45*ROOM_SCALE));sword.rotation.z=.55;sword.userData={item:'weapon',cell:t.id,tooltip:'Weapon'};this.props.add(sword);}
      if(t.prisoner){
        const cage=new THREE.Group(),cellmate=woodenNpc({id:t.prisoner,visualKind:'prisoner'},'civilian');cellmate.scale.setScalar(.45);cage.add(cellmate);
        for(const x of [-.42,-.14,.14,.42])for(const z of [-.45,.45]){
          const bar=new THREE.Mesh(new THREE.CylinderGeometry(.026,.026,1.2,8),material('#62666e',.7));bar.position.set(x,.6,z);cage.add(bar);
        }
        const roof=new THREE.Mesh(new THREE.BoxGeometry(.9,.08,.96),material('#555c64',.6));roof.position.y=1.24;cage.add(roof);
        const label=labelSprite('PRISONER','#dcbf89');label.position.y=1.68;label.scale.set(1.7,.48,1);cage.add(label);cage.position.copy(center).add(new THREE.Vector3((-.8)*ROOM_SCALE,.12,(-.55)*ROOM_SCALE));cage.userData={actor:t.prisoner,npc:true,tooltip:'Captive prisoner'};this.props.add(cage);
      }
      if(t.armor){const shield=new THREE.Mesh(new THREE.SphereGeometry(.30,18,14),material('#c6a15c',.7));shield.scale.set(1,.26,1.26);shield.position.copy(center).add(new THREE.Vector3((.65)*ROOM_SCALE,.24,(.78)*ROOM_SCALE));shield.userData={item:'armor',cell:t.id,tooltip:'Armor'};this.props.add(shield);}
      if(t.stash?.some(x=>['mana-crystal','scry-relic'].includes(x.kind))){const magic=new THREE.Mesh(new THREE.OctahedronGeometry(.22),material('#65d9ff',.45));magic.position.copy(center).add(new THREE.Vector3(-.6,.22,.4));magic.userData={item:'bag',cell:t.id,tooltip:'Magical item'};this.props.add(magic);}
      if(t.stash?.some(x=>x.kind==='gem')){const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.20),material('#df78d5',.5));gem.position.copy(center).add(new THREE.Vector3(.6,.22,.36));gem.userData={item:'bag',cell:t.id,tooltip:'Forest barter gem'};this.props.add(gem);}
      if(t.stash?.some(x=>x.kind==='mushroom')){const item=collectibleMushroom(t.id,ROOM_SCALE);item.position.add(center);item.userData={item:'mushroom',cell:t.id,tooltip:'Unidentified mushroom'};this.props.add(item);}
      if(t.food||t.stash?.some(x=>x.kind==="food"&&!x.earned)){const food=prop('food');food.scale.setScalar(1.8);food.rotation.y=-.3;food.position.copy(center).add(new THREE.Vector3(-.72*ROOM_SCALE,.14,.62*ROOM_SCALE));food.userData={item:'food',cell:t.id,tooltip:'Roast turkey leg'};this.props.add(food);}
      for(const kind of (t.id===this.stairCell?this.stairActions:[])){
        const up=kind==='ascend',stairs=this.spawn('stairs');stairs.scale.setScalar(.8);
        stairs.position.copy(center).add(new THREE.Vector3((up?-.75:.75)*ROOM_SCALE,.08,-.58*ROOM_SCALE));
        stairs.userData={stairs:kind,tooltip:up?'Up a level':'Down a level'};this.props.add(stairs);
      }
      if(t.trap?.spent){const pit=new THREE.Mesh(new THREE.CircleGeometry(.56,16),new THREE.MeshBasicMaterial({color:'#100912'}));pit.rotation.x=-Math.PI/2;pit.position.copy(center).add(new THREE.Vector3((.78)*ROOM_SCALE,.14,(.72)*ROOM_SCALE));this.props.add(pit);const rim=new THREE.Mesh(new THREE.TorusGeometry(.58,.045,6,20),material('#7d452b',.2));rim.rotation.x=Math.PI/2;rim.position.copy(pit.position);this.props.add(rim);}
      if(t.portal){const gate=this.spawn('portal');gate.scale.setScalar(.92);if(t.openingPortal)gate.userData={item:'opening-portal',cell:t.id,tooltip:'Merchant portal'};gate.position.copy(center).add(new THREE.Vector3(0,.08,-.75*ROOM_SCALE));if(Number.isInteger(t.openingExit)){const to=world(t.openingExit),from=world(t.id),dx=to.x-from.x,dz=to.z-from.z,l=Math.hypot(dx,dz);gate.position.copy(center).add(new THREE.Vector3(dx/l*APOTHEM*.67,.08,dz/l*APOTHEM*.67));gate.rotation.y=Math.atan2(dx,dz);}this.props.add(gate);}
    }
    for(const npc of state.prisoners.filter(n=>n.status==='free'&&n.level===this.level&&n.pos===focus&&!n.travelingCourier)){
      const person=woodenNpc(npc,npc.courtClass==='noble'?'mage':'civilian');person.scale.setScalar(npc.courtClass==='noble'?.79:.68);person.position.copy(this.cell(npc.pos)).add(new THREE.Vector3((-.55)*ROOM_SCALE,.09,(-.2)*ROOM_SCALE));person.userData={actor:npc.id,npc:true,tooltip:npc.name||npc.role};this.props.add(person);
    }
    for(const merchant of state.merchants.filter(m=>m.level===this.level&&m.pos===focus&&!m.travelingCourier)){
      const trader=woodenNpc({...merchant,visualKind:merchant.visualKind||'merchant'},merchant.visualKind==='gnome'?'civilian':'mage',merchant.visualKind==='gnome'?'Dwarf':'Human');trader.scale.setScalar(.84);trader.position.copy(this.cell(merchant.pos)).add(new THREE.Vector3((.7)*ROOM_SCALE,.09,(-.14)*ROOM_SCALE));trader.userData={actor:merchant.id,npc:true,tooltip:merchant.name||'Mage Merchant'};this.props.add(trader);
    }
  }
  styleSpecies(root,species,individual=false){
    if(species==='snake'||species==='crocodile'){
      root.clear();root.add(species==='snake'?carvedSnake():carvedCrocodile());return;
    }
    const colors={orc:'#72944f',gnome:'#b99465',imp:'#b96076',fairy:'#a8d9ef',beast:'#8c7662',thief:'#465166',crocodile:'#507548',snake:'#64743d',goblin:'#749248'};
    if(!colors[species])return;
    if(!individual)root.traverse(o=>{if(o.isMesh){const tint=m=>{const c=m.clone();if(c.color)c.color.lerp(new THREE.Color(colors[species]),.55);return c;};o.material=Array.isArray(o.material)?o.material.map(tint):tint(o.material);}});
    const add=(geo,color,x,y,z,rotation=0)=>{const piece=new THREE.Mesh(geo,material(color));piece.position.set(x,y,z);piece.rotation.z=rotation;piece.castShadow=true;root.add(piece);return piece;};
    if(species==='orc'){
      for(const sign of [-1,1])add(new THREE.ConeGeometry(.07,.24,10),'#f4e4bb',sign*.19,1.37,.28,sign*.18);
      add(new THREE.BoxGeometry(.83,.18,.28),'#485439',0,.87,.03);
    }
    if(species==='gnome'){
      add(new THREE.ConeGeometry(.32,.52,18),'#8e4234',0,1.86,.02,-.12);
      add(new THREE.ConeGeometry(.17,.38,12),'#d6d0bd',0,1.22,.25,Math.PI);
    }
    if(species==='imp'){
      for(const sign of [-1,1])add(new THREE.ConeGeometry(.075,.34,12),'#6d3038',sign*.23,1.72,0,sign*-.35);
      const tail=add(new THREE.TorusGeometry(.3,.045,8,24,Math.PI*1.2),'#a34e5c',0,.48,-.34);tail.rotation.y=Math.PI/2;
    }
    if(species==='fairy'){
      for(const sign of [-1,1]){const wing=new THREE.Mesh(new THREE.SphereGeometry(.36,12,8),new THREE.MeshStandardMaterial({color:'#c4eaff',emissive:'#6bc9f3',emissiveIntensity:.65,transparent:true,opacity:.72,side:THREE.DoubleSide}));wing.scale.set(.9,1.5,.15);wing.position.set(sign*.44,.94,-.19);wing.rotation.z=sign*.55;root.add(wing);}
      const orb=new THREE.Mesh(new THREE.SphereGeometry(.1,10,8),new THREE.MeshBasicMaterial({color:'#ccf8ff'}));orb.position.set(0,1.65,.12);root.add(orb);const light=new THREE.PointLight('#b3eaff',2.5,4,2);light.position.set(0,1.4,0);root.add(light);
    }
    if(species==='thief'){add(new THREE.ConeGeometry(.35,.42,16),'#262e42',0,1.72,0);add(new THREE.BoxGeometry(.36,.09,.05),'#182030',0,1.44,.28);add(new THREE.SphereGeometry(.20,12,10),'#735336',.37,.58,-.12);}
    if(species==='beast'){
      root.clear();
      const torso=add(new THREE.SphereGeometry(.42,18,14),'#8c7662',0,.50,0);torso.scale.set(.8,.75,1.35);
      add(new THREE.SphereGeometry(.26,16,12),'#a58f76',0,.64,.58);
      add(new THREE.SphereGeometry(.16,14,10),'#725f51',0,.54,.83);
      for(const sign of [-1,1]){add(new THREE.ConeGeometry(.10,.27,10),'#635144',sign*.15,.89,.56,sign*.25);for(const z of [-.34,.30])add(new THREE.CylinderGeometry(.085,.11,.32,12),'#725e4d',sign*.23,.16,z);}
    }
  }
  stylePlayer(root,row){
    if(row.race==='Dwarf'){root.scale.set(1.17,.82,1.17);root.traverse(o=>{if(o.isMesh&&/sword|blade|hilt/i.test(o.name))o.visible=false;});const axe=new THREE.Group(),haft=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.82,8),material('#775032')),head=new THREE.Mesh(new THREE.BoxGeometry(.35,.26,.10),material('#b7c9d5',.7));head.position.set(.10,.32,0);axe.add(haft,head);axe.position.set(.38,.65,.06);axe.rotation.z=-.28;root.add(axe);}
    if(row.race==='Halfling')root.scale.setScalar(.70);if(row.race==='Elf')root.scale.set(.93,1.09,.93);
  }
  actorModel(row,monster=false){
    const asset=monster?(row.appearance==='dragon'?'dragon':row.id==='boss'?'king':row.type):row.role;
    const species=row.species,individual=monster&&['orc','gnome','imp','fairy','thief','goblin'].includes(species)&&row.id!=='boss';
    let root;
    if(!monster)root=woodenFigure(row,{detail:'medium'});
    else if(row.id==='boss'){root=woodenNpc({...row,visualKind:'king'},'civilian');}
    else if(['gnome','imp','fairy'].includes(species)){root=woodenNpc({...row,visualKind:row.visualKind||(row.id==='fairy-queen'?'fairy-queen':species)},'civilian',species==='gnome'?'Dwarf':'Elf');}
    else if(individual){const n=npcAppearance(row),race=species==='gnome'?'Dwarf':['fairy','imp','goblin'].includes(species)?'Elf':'Human',role=species==='fairy'||species==='gnome'?'civilian':species==='thief'?'rogue':'warrior';
      const skin={orc:'#78984F',imp:'#B96076',fairy:'#C5C4E1',goblin:'#8EA663'}[species];if(skin)n.appearance.skin=skin;root=woodenFigure({...n,race,role},{base:false,npc:true});
    }else root=this.spawn(asset);
    if(monster&&species&&!['gnome','imp','fairy'].includes(species))this.styleSpecies(root,species,individual);
    if(row.id==='fairy-queen'){const crown=new THREE.Mesh(new THREE.TorusGeometry(.18,.041,9,20),material('#fbd06b',.75));crown.rotation.x=Math.PI/2;crown.position.y=new THREE.Box3().setFromObject(root).max.y-.035;root.add(crown);}
    if(row.appearance==='dragon')root.traverse(o=>{
      if(!o.isMesh)return;
      const red=m=>{const mat=m.clone();mat.color?.set('#b51f26');mat.emissive?.set('#340509');return mat};
      o.material=Array.isArray(o.material)?o.material.map(red):red(o.material);
    });
    const factor=monster?(row.appearance==='dragon'?.97:row.type==='boss'?1.22:.91):1.10;root.scale.multiplyScalar(factor*(row.species==='gnome'?.72:row.species==='imp'||row.species==='fairy'?.62:row.species==='orc'?1.18:1));return root;
  }
  // The battle camera reconstructs the exact authoritative cosmetic and equipped look.
  // It uses the same model factory as the live board, without touching the board scene.
  battleFigure(row){
    if(row.player)return this.actorModel(row,false);
    if(row.npcType==='guard')return woodenNpc(row,'warrior');
    if(row.npcType==='prisoner')return woodenNpc({...row,visualKind:row.visualKind||'prisoner'},'civilian');
    return this.actorModel(row,true);
  }
  actor(row,monster=false){
    const group=new THREE.Group(),root=this.actorModel(row,monster);group.add(root);
    const color=row.id==='boss'?'#f7d274':monster?'#f07675':row.color;
    const ring=new THREE.Mesh(new THREE.RingGeometry(.36,.44,32),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));
    ring.rotation.x=-Math.PI/2;ring.position.y=.015;group.add(ring);if(!monster||row.id==='boss'){const tag=labelSprite(row.id==='boss'?'KING':row.name||'Adventurer',color,true);tag.position.y=row.id==='boss'?2.95:2.25;tag.scale.set(1.75,.47,1);tag.name='player-banner';group.add(tag);}
    group.userData={actor:row.id,npc:monster,tooltip:row.name||row.type};this.characters.add(group);
    return {group,ring,equipmentKey:equipmentVisualKey(row),target:new THREE.Vector3(),yaw:group.rotation.y,hp:row.hp,name:row.name,species:row.species};
  }
  updateActors(state,focus){
    const rows=[...state.players.filter(p=>p.level===this.level&&p.pos===focus&&Number.isInteger(p.pos)).map(p=>({...p,monster:false})),
      ...state.monsters.filter(m=>m.level===this.level&&m.pos===focus&&!m.travelingCourier&&!['killed','vanquished'].includes(m.disposition)&&(m.hp>0||m.disposition==='subdued'||m.disposition==='spared')).map(m=>({...m,monster:true}))];
    const used=new Set(rows.map(r=>r.id));
    for(const [id,item] of this.actors)if(!used.has(id)){this.disposeLabels(item.group);this.characters.remove(item.group);this.actors.delete(id);}
    const counts=new Map(),totals=new Map();for(const r of rows)if(r.id!=='boss')totals.set(r.pos,(totals.get(r.pos)||0)+1);
    for(const r of rows){
      const k=r.pos,n=counts.get(k)||0;if(r.id!=='boss')counts.set(k,n+1);
      let item=this.actors.get(r.id),fresh=false;if(!item){item=this.actor(r,r.monster);this.actors.set(r.id,item);fresh=true;}
      if(!r.monster&&item.equipmentKey!==equipmentVisualKey(r)){const old=item.group.children[0],model=woodenFigure(r,{detail:'medium'});model.scale.multiplyScalar(1.10);item.group.remove(old);item.group.add(model);item.group.children.splice(item.group.children.indexOf(model),1);item.group.children.unshift(model);item.equipmentKey=equipmentVisualKey(r);}
      const spot=actorSlot(n,totals.get(k)||1,this.chamberScale(k));const offset=new THREE.Vector3(spot.x,.09,spot.z+.12);
       if(r.id!=='boss'&&state.boards[r.level][r.pos].grandChamber==='Throne room'){
         const slots=[[-.82,.64],[.82,.64],[-1.13,-.38],[1.13,-.38],[-.35,1.25],[.35,1.25],[-1.35,.85],[1.35,.85]],slot=slots[n%slots.length],scale=this.chamberScale(r.pos);
         offset.set(slot[0]*scale,.09,slot[1]*scale).applyAxisAngle(new THREE.Vector3(0,1,0),-state.boards[r.level][r.pos].rotation*Math.PI/3);
       }
      const aboard=!r.monster&&r.riverVoyage&&state.boards[r.level][r.pos].terrain==='river';
      if(aboard&&!item.boat){item.boat=riverBoat();item.group.add(item.boat);}
      if(item.boat)item.boat.visible=!!aboard;item.group.children[0].position.y=aboard?.27:0;
      if(r.id==='boss'){
         // The living King has a reserved stage mark in front of the throne.
         // The throne rotates with its hex, so rotate the mark by the same angle.
         const y=-state.boards[r.level][r.pos].rotation*Math.PI/3,scale=this.chamberScale(r.pos);
         offset.set(0,.35,-.58*scale).applyAxisAngle(new THREE.Vector3(0,1,0),y);
         item.yaw=y;
       }
       item.target.copy(this.cell(r.pos)).add(offset);if(r.appearance==='dragon')item.group.children[0].scale.setScalar(this.chamberScale(r.pos)>1?1.6:.97);
      if(fresh){item.group.position.copy(item.target);if(state.boards[r.level][r.pos].privateHome){const doorstep=new THREE.Vector3(0,0,-.8*ROOM_SCALE).applyAxisAngle(new THREE.Vector3(0,1,0),-state.boards[r.level][r.pos].rotation*Math.PI/3);item.group.position.add(doorstep);}}
      item.ring.material.color.set(r.id==='boss'?'#f7d274':r.monster?(r.disposition==='allied'?'#70dfad':r.disposition==='deserted'?'#a3afc4':r.hp>0?'#ee736c':'#f0c775'):r.color);
      item.ring.scale.setScalar(!r.monster&&state.players[state.turn].id===r.id?1.28:1);
    }
  }
  updateBoundaries(state,level,legal,focus){
    for(const item of this.boundaries.children){item.traverse(o=>{if(o.isSprite){o.material.map.dispose();o.material.dispose();}});}
    this.boundaries.clear();
    if(!Number.isInteger(focus))return;
    for(const dir of DIRECTIONS){
      const to=chamberNeighbor(state.boards[level],focus,dir);if(to===null)continue;
      const guard=state.guards.find(g=>g.hp>0&&!g.travelingCourier&&!['allied','deserted'].includes(g.disposition)&&g.level===level&&(g.a===focus&&g.b===to||g.b===focus&&g.a===to));
      const move=legal.some(a=>['move','embark-river','merchant-return'].includes(a.kind)&&a.to===to);
      if(!guard||(move&&guard.disposition!=='bribed'))continue;
      const group=new THREE.Group();
      group.position.copy(this.cell(focus)).add(this.cell(to).sub(this.cell(focus)).multiplyScalar(.46));
      if(guard){
        group.userData.guard=guard.id;group.userData.npc=true;
        const model=woodenNpc(guard,'warrior');model.scale.setScalar(.70);model.position.y=.08;group.add(model);
        if(guard.disposition==='bribed'){group.position.x+=.36;group.userData.tooltip='Guard: passage allowed';}
        else group.userData.tooltip=guard.rankTitle||'Doorway guard';
      }
      this.boundaries.add(group);
    }
  }
  showSpeech(value){
    const node=document.getElementById('character-speech');
    if(!value||typeof value.text!=='string'){this.speech=null;node.hidden=true;node.textContent='';return;}
    if(this.speech?.revision===value.revision)return;
    this.speech={...value};node.textContent=value.text;node.hidden=true;
  }
  positionSpeech(now){
    const node=document.getElementById('character-speech'),speech=this.speech,copy=document.getElementById('dialogue-copy');
    // Full dialogue belongs to the paged dock, not an overlapping speech balloon.
    if(copy?.closest('dialog')||document.body.classList.contains('in-game')||document.body.classList.contains('board-playing')){node.hidden=true;if(copy)copy.hidden=false;return;}
    if(!speech){node.hidden=true;if(copy)copy.hidden=false;return;}
    const object=this.actors.get(speech.speaker)?.group||[...this.props.children,...this.boundaries.children].find(o=>o.userData.actor===speech.speaker||o.userData.guard===speech.speaker);
    if(!object){node.hidden=true;if(copy)copy.hidden=false;return;}
    const position=object.getWorldPosition(new THREE.Vector3());
    position.y+=this.actors.has(speech.speaker)?2.25:1.9;position.project(this.camera);
    if(position.z>1||position.z< -1){node.hidden=true;if(copy)copy.hidden=false;return;}
    node.hidden=false;if(copy)copy.hidden=true;
    const w=this.canvas.clientWidth,h=this.canvas.clientHeight,half=Math.min(node.offsetWidth/2+5,w/2);
    node.style.left=Math.min(w-half,Math.max(half,(position.x+1)*w/2))+'px';
    node.style.top=Math.min(h-7,Math.max(node.offsetHeight+12,(1-position.y)*h/2))+'px';
  }
  faceInteraction(from,to){
    const find=id=>{
      const a=this.actors.get(id);if(a)return {object:a.group,position:a.target,actor:a};
      const object=[...this.props.children,...this.boundaries.children].find(o=>o.userData.actor===id||o.userData.guard===id);
      return object?{object,position:object.position}:null;
    };
    const a=find(from),b=find(to);if(!a||!b)return false;
    const rotate=(src,dst)=>{
      const d=dst.position.clone().sub(src.position);if(Math.hypot(d.x,d.z)<.05)return;
      const yaw=Math.atan2(d.x,d.z);
      if(src.actor)src.actor.yaw=yaw;else src.object.rotation.y=yaw;
    };
    rotate(a,b);rotate(b,a);return true;
  }
  // The current map already omits undiscovered content. Never derive visual
  // effects from hidden actor data, future positions or combat logs.
  receiveVisualCues(cues,room,revision,viewer){
    const getActor=id=>{const a=this.actors.get(id)?.group;return a&&a.parent===this.characters&&a.visible?a:null;};
    return this.visualCueBridge.receive({cues,room,revision,viewer,level:this.level,pos:this.visualFocus,
      discovered:!!this.state?.boards?.[this.level]?.[this.visualFocus]?.discovered,getActor});
  }
  clearVisualCues(){this.visualCueBridge.reset();}
  update(state,level,selected,legal,focus,showMoves=false,characterView=false,showOpening=true){
    if(this.level!==level||this.visualFocus!==focus)this.visualEffects.clear();this.visualFocus=focus;
    const firstBoard=this.level<0;
    this.state=state;this.contextLegal=legal;
    const layoutKey=layoutSignature(state.boards[level],focus);
    if(level!==this.level||layoutKey!==this.layoutKey){const oldGrand=this.grandLayout?.id;this.build(state,level,focus);if(Number.isInteger(focus)&&(this.grandLayout?.id===focus||oldGrand!==this.grandLayout?.id)){if(characterView)this.characterFocus(focus);else this.focus(focus,true);}}
    const homeExit=state.boards[level].find(t=>t?.homeExit);
    if(homeExit&&Number.isInteger(focus)&&!characterView&&this.openingPair?.[1]!==homeExit.id){this.openingPair=[focus,homeExit.id];this.fitOpening(focus,homeExit.id);}
    if(this.openingPair&&(!homeExit&&level!==0||focus!==this.openingPair[0]))this.openingPair=null;
    if(firstBoard&&showOpening&&(level===0||level===state.forest?.level)&&Number.isInteger(focus)&&Number.isInteger(state.openingHex)){
      this.openingPair=[focus,state.openingHex];this.fitOpening(...this.openingPair);
    }
    for(const t of state.boards[level]){
      if(!t||t.void)continue;
      const m=this.tiles[t.id];if(m.rotation!==t.rotation){m.rotation=t.rotation;
        const desired=-t.rotation*Math.PI/3;let delta=desired-m.group.rotation.y;
        while(delta>Math.PI)delta-=2*Math.PI;while(delta< -Math.PI)delta+=2*Math.PI;m.target=m.group.rotation.y+delta;}
      const move=legal.some(a=>t.homeExit&&a.kind==='leave-home'||(['move','dash','embark-river','merchant-return'].includes(a.kind))&&a.to===t.id);
      for(const {section,dir} of m.wallSections){
        const rotated=DIRECTIONS[(DIRECTIONS.indexOf(dir)+t.rotation)%DIRECTIONS.length];
        section.visible=!m.exterior.includes(rotated);
      }
      const canRotate=legal.some(a=>a.kind==='rotate'&&a.to===t.id);
      if(m.previewFloor)m.previewFloor.visible=!!(t.frontier||canRotate);
      m.marker.visible=(t.discovered||t.frontier||canRotate)&&(selected===t.id||move||(showMoves&&canRotate));
      m.marker.material.opacity=move?(showMoves?.98:.8):.78;
      m.marker.material.color.set(selected===t.id?'#ffdd85':'#69dfb4');
    }
    this.stairCell=focus;this.stairActions=legal.filter(a=>a.kind==='stairs'||a.kind==='ascend').map(a=>a.kind);
    this.updateProps(state,focus);this.updateActors(state,focus);this.updateBoundaries(state,level,legal,focus);
    for(const event of state.interactionEvents||[])this.faceInteraction(event.from,event.to);
    const clue=state.paidDirection;
    this.clueArrow.visible=clue?.level===level&&clue.from===focus;
    if(this.clueArrow.visible){
      const here=this.cell(clue.from),dir=this.cell(clue.to).sub(here).normalize(),yaw=Math.atan2(dir.x,dir.z);
      this.clueArrow.position.copy(here).addScaledVector(dir,1.05*ROOM_SCALE);this.clueArrow.position.y=.12;
      this.clueArrow.rotation.y=yaw;
      const signature=clue.level+':'+clue.from+':'+clue.to+':'+(clue.source||'');
      if(signature!==this.clueDirectionSignature){
        const actor=this.actors.get(clue.source);
        if(actor)actor.yaw=yaw;
        else{const source=[...this.props.children,...this.boundaries.children].find(o=>o.userData.actor===clue.source||o.userData.guard===clue.source);if(source)source.rotation.y=yaw;}
      }
      this.clueDirectionSignature=signature;
    }else this.clueDirectionSignature=null;
  }
  click(e){
    const down=this.down;this.down=null;
    if(!down||down.id!==e.pointerId||(!down.touch&&e.button!==0)||Math.hypot(e.clientX-down.x,e.clientY-down.y)>(down.touch?13:6))return;
    const hit=this.hit(e);this.tip.hidden=true;if(hit){const {tooltip,...target}=hit;this.onPick(target,e);}else this.onPick(null,e);
  }
  hit(e){
    if(!this.state)return null;
    const r=this.canvas.getBoundingClientRect();this.pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
    this.ray.setFromCamera(this.pointer,this.camera);
    const hits=this.ray.intersectObjects([this.boundaries,this.characters,this.props,this.board],true);
    for(const hit of hits){let o=hit.object;
      let eligible=true;
      for(let ancestor=o;ancestor;ancestor=ancestor.parent){
        if(!ancestor.visible){eligible=false;break;}
        if(ancestor.userData.exteriorWall)return null;
      }
      if(!eligible)continue;
      while(o){
      if(o.userData.stairs)return {stairs:o.userData.stairs,tooltip:o.userData.tooltip};
      if(o.userData.guard)return {guard:o.userData.guard,tooltip:o.userData.tooltip};
      if(Number.isInteger(o.userData.wall))return {wall:o.userData.wall,tooltip:'Rotate chamber'};
      if(o.userData.actor)return {actor:o.userData.actor,tooltip:o.userData.tooltip};
      if(o.userData.item)return {item:o.userData.item,cell:o.userData.cell,scope:'room',tooltip:o.userData.tooltip,objectId:o.id};
      if(Number.isInteger(o.userData.tile))return {tile:o.userData.tile};
      o=o.parent;
    }}
    return null;
  }
  previewItem(target){
    const next=target&&(this.props.children.find(o=>o.id===target.objectId)||this.props.children.find(o=>o.userData.item===target.item&&o.userData.cell===target.cell));
    if(next===this.highlightedItem)return;
    if(this.highlightedItem){
      const before=this.highlightedItem.userData.itemPreview;
      if(before){this.highlightedItem.position.y=before.y;this.highlightedItem.scale.copy(before.scale);}
    }
    this.highlightedItem=next||null;
    if(next){
      next.userData.itemPreview={y:next.position.y,scale:next.scale.clone()};
      next.position.y+=.35;next.scale.multiplyScalar(1.22);
    }
  }
  nearbyNpcAt(e){
    const rect=this.canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
    const nearby=(this.npcHitAreas||[]).filter(a=>x>=a.left-8&&x<=a.right+8&&y>=a.top-8&&y<=a.bottom+8);
    nearby.sort((a,b)=>Math.hypot(x-a.cx,y-a.cy)-Math.hypot(x-b.cx,y-b.cy));
    return nearby[0]?.target||null;
  }
  npcObjects(){
    return [...this.actors.values()].map(x=>x.group).concat(this.props.children,this.boundaries.children)
      .filter(o=>o.visible&&(o.userData.actor||o.userData.guard));
  }
  actorAnchor(id){
    const object=[...this.actors.values()].map(x=>x.group).concat(this.props.children,this.boundaries.children)
      .find(o=>o.userData.actor===id||o.userData.guard===id);
    if(!object)return null;
    const world=object.getWorldPosition(new THREE.Vector3());
    world.y+=object.userData.guard?1.25:object.userData.tooltip==='Captive prisoner'?1.5:1.75;
    const z=world.clone().project(this.camera),r=this.canvas.getBoundingClientRect();
    if(z.z<=-1||z.z>=1||Math.abs(z.x)>.96||Math.abs(z.y)>.91)return null;
    return {clientX:r.left+(1+z.x)*r.width/2,clientY:r.top+(1-z.y)*r.height/2};
  }
  updateNpcTargets(){
    const surface=document.getElementById('scene-npc-targets');
    if(!surface||!this.state)return;
    const rect=this.canvas.getBoundingClientRect(),seen=new Set(),locations=[];
    const now=performance.now(),refresh=!this.npcHitAt||now-this.npcHitAt>65;
    if(refresh){this.npcHitAreas=[];this.npcHitAt=now;}
    for(const o of this.npcObjects()){
      const data=o.userData,key=data.actor||data.guard,point=this.actorAnchor(key);
      if(!point||seen.has(key)||!canConverse(this.state,key,this.contextLegal,this.viewerId))continue;
      seen.add(key);
      let button=this.npcButtons.get(key);
      if(!button){
        button=document.createElement('button');button.type='button';button.className='npc-pick';
        button.dataset.npc=key;button.dataset.mode='dialogue';button.textContent='💬';surface.append(button);this.npcButtons.set(key,button);
      }
      const name=data.tooltip||'Character',target=data.guard?{guard:key}:{actor:key};
      if(refresh){
        const bounds=new THREE.Box3().setFromObject(o),xs=[],ys=[];
        for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
          const vertex=new THREE.Vector3(x,y,z).project(this.camera);
          xs.push((vertex.x+1)*rect.width/2);ys.push((1-vertex.y)*rect.height/2);
        }
        if(xs.every(Number.isFinite)&&ys.every(Number.isFinite)){
          const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
          this.npcHitAreas.push({left,right,top,bottom,cx:(left+right)/2,cy:(top+bottom)/2,target:{...target,tooltip:name}});
        }
      }
      button.title='Speak to '+name;button.setAttribute('aria-label','Speak to '+name);
      button.onclick=()=>this.onPick({...target,mode:'dialogue'},this.actorAnchor(key),button);
      let x=point.clientX-rect.left,y=point.clientY-rect.top;
      for(let n=0;n<4&&locations.some(p=>Math.hypot(p.x-x,p.y-y)<26);n++)y+=28;
      locations.push({x,y});
      button.style.transform='translate('+Math.round(x-14)+'px,'+Math.round(y-14)+'px)';
    }
    for(const [key,button] of this.npcButtons)if(!seen.has(key)){button.remove();this.npcButtons.delete(key);}
  }
  showTip(e,hit){
    if(!hit?.tooltip){this.tip.hidden=true;return;}
    this.tip.textContent=hit.tooltip;this.tip.hidden=false;
    this.tip.style.left=Math.min(e.clientX+12,innerWidth-this.tip.offsetWidth-8)+'px';
    this.tip.style.top=Math.min(e.clientY+12,innerHeight-this.tip.offsetHeight-8)+'px';
  }
  animate(now){

    requestAnimationFrame(this.animate);
    if(this.manualCapture||document.hidden||now-(this.lastFrame||0)<16)return;
    const dt=Math.min(100,Math.max(1,now-(this.lastFrame||now-16.67)));this.lastFrame=now;
    this.renderFrame(now,dt);
  }
  renderFrame(now,dt=1000/30){
    const responsiveness=(tau)=>1-Math.exp(-dt/tau);
    if(this.cameraGoal){const g=this.cameraGoal;const ease=responsiveness(this.reducedMotion.matches?85:185);this.controls.target.lerp(g.target,ease);this.camera.position.lerp(g.position,ease);if(this.controls.target.distanceToSquared(g.target)<.00002&&this.camera.position.distanceToSquared(g.position)<.00002){this.controls.target.copy(g.target);this.camera.position.copy(g.position);this.cameraGoal=null;}}
    for(const t of this.tiles.filter(Boolean))t.group.rotation.y+= (t.target-t.group.rotation.y)*responsiveness(155);
    const anchored=this.slideParty;
    for(const [id,a] of this.actors){const offset=anchored?.get(id);
      if(offset)a.group.position.copy(this.controls.target).add(offset);
      else a.group.position.lerp(a.target,responsiveness(170));
      if(!this.reducedMotion.matches&&['snake','crocodile'].includes(a.species)){
        const moving=Math.hypot(a.target.x-a.group.position.x,a.target.z-a.group.position.z)>.07;
        poseCarvedAnimal(a.group,now,moving?1:.35);
      }
      if(a.species==='fairy'){const moving=Math.hypot(a.target.x-a.group.position.x,a.target.z-a.group.position.z)>.07;const hover=moving?0:.39+.11*Math.sin(now*.004);a.group.position.y=a.target.y+hover;a.ring.position.y=.015-hover;}let delta=a.yaw-a.group.rotation.y;delta=Math.atan2(Math.sin(delta),Math.cos(delta));a.group.rotation.y+=delta*responsiveness(130);}
    if(this.dance&&this.state)this.dance(now,this.state,this.actors,this.cell(24));
    if(anchored&&!this.cameraGoal)this.slideParty=null;
    this.visualEffects.update(now,this.canvas.clientHeight);
    this.controls.update();if(!this.acquisitionScene?.render(now,this.renderer))this.renderer.render(this.scene,this.camera);this.positionSpeech(now);this.updateNpcTargets();this.inspection?.render(now);
  }
}



