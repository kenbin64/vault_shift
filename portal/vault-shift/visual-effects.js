import * as T from 'three';

// Presentation-only cues: the authoritative turn decides whether a spell worked.
// Never infer magic from inventory, hidden positions, HP, or public log text.
export const VISUAL_CUES=Object.freeze(['dragon-fire','pixie-flight','fairy-invisibility','mushroom-heal']);
const kinds=new Set(VISUAL_CUES), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const palettes={
 'dragon-fire':['#fff6cb','#ffbc45','#ff7433','#ed431d'],
 'pixie-flight':['#fff8c1','#fce467','#b6fff2','#70eadf'],
 'fairy-invisibility':['#eaffff','#a2eaff','#a79cff','#79f3e7'],
 'mushroom-heal':['#efffba','#b5fb80','#75e89d','#fff2a6'],
};
const duration={'dragon-fire':1350,'pixie-flight':1600,'fairy-invisibility':1550,'mushroom-heal':1450};
const seedFor=id=>{let h=2166136261;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const randomFor=id=>{let x=seedFor(id)||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};};
const validId=v=>typeof v==='string'&&v.length>=1&&v.length<=80;
export function validVisualCue(e,revision){
 return !!e&&typeof e==='object'&&kinds.has(e.cue)&&Number.isSafeInteger(e.revision)&&e.revision>=0&&e.revision===revision&&
 typeof e.id==='string'&&/^\d+:\d{1,6}$/.test(e.id)&&Number(e.id.split(':')[0])===revision&&
 Number.isInteger(e.level)&&e.level>=0&&e.level<=32&&Number.isInteger(e.pos)&&e.pos>=0&&e.pos<25&&validId(e.actor)&&
 (e.private===undefined||typeof e.private==='boolean')&&
 (e.cue==='dragon-fire'?validId(e.target)&&e.target!==e.actor:e.target===undefined)&&
 (e.cue!=='fairy-invisibility'||e.private===true);
}

// Accept only current, newly committed events from an already-connected room.
// Authorization is server-side; the client further requires the discovered,
// currently displayed hex and visible actors. A resume snapshot is baseline only.
export class VisualCueBridge {
 constructor(stage){this.stage=stage;this.room=null;this.revision=null;this.acceptingRevision=false;this.seen=new Set();}
 reset(){this.stage.clear();this.room=null;this.revision=null;this.acceptingRevision=false;this.seen.clear();}
 receive({room,revision,cues,viewer,level,pos,discovered,getActor}){
  if(typeof room!=='string'||!room||!Number.isSafeInteger(revision)){this.reset();return 0;}
  if(room!==this.room||this.revision===null){this.reset();this.room=room;this.revision=revision;return 0;}
  if(revision<this.revision)return 0;
  if(revision>this.revision){this.revision=revision;this.acceptingRevision=true;this.seen.clear();}
  if(!this.acceptingRevision)return 0;
  // Limit hostile/malformed batches and don't reanimate cues that were hidden.
  let shown=0;
  for(const event of (Array.isArray(cues)?cues.slice(0,32):[])){
   if(!validVisualCue(event,revision)||this.seen.has(event.id)||this.seen.size>=128)continue;
   this.seen.add(event.id);
   if(!discovered||event.level!==level||event.pos!==pos||(event.private&&event.actor!==viewer)||typeof getActor!=='function')continue;
   if(!getActor(event.actor)||(event.target&&!getActor(event.target)))continue;
   if(this.stage.play(event,getActor))shown++;
  }
  return shown;
 }
}
const vertex=`
 attribute vec3 aColor;attribute float aSize;attribute float aAlpha;
 uniform float viewportHeight;varying vec3 vColor;varying float vAlpha;
 void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(aSize*viewportHeight*projectionMatrix[1][1]/max(.25,-mv.z),1.,64.);
 vColor=aColor;vAlpha=aAlpha;}`;
const fragment=`
 uniform float shape;varying vec3 vColor;varying float vAlpha;
 void main(){vec2 p=(gl_PointCoord-.5)*2.;float r=length(p),angle=atan(p.y,p.x);
 float glow=(1.-smoothstep(.02,1.,r))*.23;
 float starLimit=.2+.72*pow(abs(cos(angle*2.)),12.);
 float star=(1.-smoothstep(starLimit-.09,starLimit+.06,r));
 float plus=(1.-smoothstep(.10,.18,min(abs(p.x),abs(p.y))))*(1.-smoothstep(.61,.77,max(abs(p.x),abs(p.y))));
 float flame=(1.-smoothstep(.08,1.,length(vec2(p.x*.99,p.y*.84))))*(.55+.45*(1.-r));
 float mask=shape<.5?flame:shape>1.5?max(star*.7,plus):star;
 float alpha=clamp((glow+mask)*vAlpha,0.,1.);if(alpha<.003)discard;
 gl_FragColor=vec4(mix(vColor,vec3(1.),pow(max(0.,1.-r),4.)*.44),alpha);}`;
function pointSystem(count,cue){
 const geometry=new T.BufferGeometry();for(const [name,n] of [['position',3],['aColor',3],['aSize',1],['aAlpha',1]]){
  const a=new T.BufferAttribute(new Float32Array(count*n),n);a.setUsage(T.DynamicDrawUsage);geometry.setAttribute(name,a);
 }
 const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,depthTest:true,blending:T.AdditiveBlending,toneMapped:false,uniforms:{viewportHeight:{value:720},shape:{value:cue==='dragon-fire'?0:cue==='mushroom-heal'?2:1}}});
 const points=new T.Points(geometry,material);points.frustumCulled=false;points.renderOrder=20;points.name='vault-visual-particles';return points;
}
function ringSystem(cue){
 const ring=new T.Mesh(new T.RingGeometry(.89,1,48),new T.MeshBasicMaterial({color:palettes[cue][2],transparent:true,opacity:0,depthWrite:false,depthTest:true,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false}));
 ring.rotation.x=-Math.PI/2;ring.renderOrder=19;ring.name='vault-visual-ring';return ring;
}
const tempColor=new T.Color();
class ParticleEffect{
 constructor(stage,event,getActor,count,reduced){
  this.event=event;this.getActor=getActor;this.count=count;this.reduced=reduced;this.start=null;this.ms=reduced?Math.min(850,duration[event.cue]):duration[event.cue];
  const random=randomFor(event.id+event.cue),colors=palettes[event.cue];
  this.seeds=Array.from({length:count},(_,i)=>({phase:i/count,angle:random()*Math.PI*2,spread:random(),length:random(),size:random(),color:colors[Math.floor(random()*colors.length)]}));
  this.group=new T.Group();this.group.name='vault-visual-'+event.cue;this.group.userData.visualOnly=true;
  this.points=pointSystem(count,event.cue);this.ring=ringSystem(event.cue);this.group.add(this.points,this.ring);stage.add(this.group);
  this.from=new T.Vector3();this.to=new T.Vector3();this.origin=new T.Vector3();this.direction=new T.Vector3();this.side=new T.Vector3();this.up=new T.Vector3(0,1,0);
  this.p=this.points.geometry.attributes.position.array;this.c=this.points.geometry.attributes.aColor.array;this.s=this.points.geometry.attributes.aSize.array;this.a=this.points.geometry.attributes.aAlpha.array;
  this.sourceHeight=1.5;this.targetHeight=.95;this.sourceReach=.2;
  if(event.cue==='dragon-fire'){
   const source=getActor(event.actor);const box=new T.Box3().setFromObject(source);const size=box.getSize(new T.Vector3());
   if(Number.isFinite(size.y)&&size.y>.15){this.sourceHeight=clamp(size.y*.68,.7,2.4);this.sourceReach=clamp(Math.max(size.x,size.z)*.18,.18,.65);}
  }
 }
 dispose(){this.group.removeFromParent();for(const mesh of [this.points,this.ring]){mesh.geometry.dispose();mesh.material.dispose();}}
 update(now,viewport){
  const actor=this.getActor(this.event.actor),target=this.event.target?this.getActor(this.event.target):null;
  if(!actor||(this.event.target&&!target)||actor.visible===false||target?.visible===false)return false;
  if(this.start===null){this.start=now;actor.getWorldPosition(this.origin);}
  const t=clamp((now-this.start)/this.ms,0,1);if(t>=1)return false;
  actor.getWorldPosition(this.from);if(target)target.getWorldPosition(this.to);
  const fade=Math.min(1,t*8)*Math.min(1,(1-t)*4);const phase=this.reduced?.45:t;
  if(this.event.cue==='dragon-fire')this.fire(phase,fade);else this.magic(phase,fade);
  this.points.material.uniforms.viewportHeight.value=clamp(viewport||720,200,1600);
  for(const attr of Object.values(this.points.geometry.attributes))attr.needsUpdate=true;
  return true;
 }
 write(i,x,y,z,size,alpha){const j=i*3;this.p[j]=x;this.p[j+1]=y;this.p[j+2]=z;
  tempColor.set(this.seeds[i].color);tempColor.toArray(this.c,j);this.s[i]=size;this.a[i]=clamp(alpha,0,1);}
 fire(t,fade){
  this.from.y+=this.sourceHeight;this.to.y+=this.targetHeight;this.direction.copy(this.to).sub(this.from);
  const len=Math.max(.2,this.direction.length());this.direction.normalize();this.from.addScaledVector(this.direction,Math.min(this.sourceReach,len*.2));
  this.side.crossVectors(this.direction,this.up).normalize();if(this.side.lengthSq()<.01)this.side.set(1,0,0);
  const spreadBase=this.reduced?.33:.61;
  for(let i=0;i<this.count;i++){
   const q=this.seeds[i],progress=clamp((t*1.75-q.phase*.63)*1.2,0,1.12),travel=Math.min(1,progress);
   const drift=(.09+travel*spreadBase)*q.spread;const swirl=q.angle+t*6;
   const cx=this.from.x+(this.to.x-this.from.x)*travel,cy=this.from.y+(this.to.y-this.from.y)*travel,cz=this.from.z+(this.to.z-this.from.z)*travel;
   const alive=progress>0?Math.min(1,progress*10)*Math.max(.18,1-Math.max(0,progress-.86)*2):0;
   this.write(i,cx+this.side.x*Math.cos(swirl)*drift,cy+Math.sin(swirl)*drift+.13*travel,cz+this.side.z*Math.cos(swirl)*drift,
    (.12+q.size*.19)*(1+travel*.65),fade*alive*(.65+.35*q.length));
  }
  this.ring.position.set(this.to.x,this.to.y-.92,this.to.z);this.ring.scale.setScalar(.22+t*1.15);this.ring.material.opacity=fade*Math.max(0,t-.35)*.38;
 }
 magic(t,fade){
  const cue=this.event.cue;
  for(let i=0;i<this.count;i++){
   const q=this.seeds[i],life=(t*.93+q.phase)%1;let a=q.angle+t*5,r=.35+q.spread*.65,y;
   if(cue==='pixie-flight'){a=q.angle+t*8+life*2; r=.28+life*.82;y=.18+life*1.9;}
   else if(cue==='fairy-invisibility'){r=.38+q.spread*.46;y=.12+life*2.1;a=q.angle+t*3;}
   else {r=.25+q.spread*.66+life*.18;y=.17+life*1.7;a=q.angle+t*4;}
   if(this.reduced){r=.5+q.spread*.48;y=.3+q.length*1.4;a=q.angle;}
   // During a real server-authorized movement, sparkles bridge from old to new
   // rendered position only. This does not move or alter the underlying figurine.
   const trail=cue==='pixie-flight'&&!this.reduced?life*.68:0;
   const x=this.from.x+(this.origin.x-this.from.x)*trail,z=this.from.z+(this.origin.z-this.from.z)*trail;
   const pulse=.42+.58*Math.abs(Math.sin(q.angle+t*10));
   this.write(i,x+Math.cos(a)*r,this.from.y+y,z+Math.sin(a)*r,.075+q.size*.145,fade*pulse*(cue==='fairy-invisibility'?.83:1));
  }
  this.ring.position.copy(this.from);this.ring.position.y+=cue==='fairy-invisibility'?.15+t*1.7:.08;
  this.ring.scale.setScalar(cue==='fairy-invisibility'?.58+.22*Math.sin(t*Math.PI):.32+t*1.05);this.ring.material.opacity=fade*.58;
 }
}

// One points draw and one ring draw per active effect; no textures, lights,
// external downloads, extra renderer, timers, or model visibility changes.
export class VisualEffects {
 constructor(scene,{reduced=()=>false,coarse=()=>false}={}){this.scene=scene;this.reduced=reduced;this.coarse=coarse;this.active=[];this.layer=new T.Group();this.layer.name='vault-visual-effects';scene.add(this.layer);}
 play(event,getActor){
  if(!kinds.has(event?.cue)||typeof getActor!=='function'||!getActor(event.actor)||(event.target&&!getActor(event.target)))return false;
  const reduced=!!this.reduced(),small=!!this.coarse(),limit=small||reduced?2:3;
  while(this.active.length>=limit)this.active.shift().dispose();
  this.active.push(new ParticleEffect(this.layer,event,getActor,reduced?20:small?44:84,reduced));return true;
 }
 update(now,viewportHeight){for(let i=this.active.length-1;i>=0;i--)if(!this.active[i].update(now,viewportHeight)){this.active[i].dispose();this.active.splice(i,1);}}
 clear(){for(const effect of this.active)effect.dispose();this.active.length=0;}
 dispose(){this.clear();this.layer.removeFromParent();}
}
