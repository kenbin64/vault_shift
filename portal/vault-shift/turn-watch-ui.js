import {activityViewport} from './activity-viewport.js';
import {renderTotem} from './totem-puzzle-ui.js';
import * as T from 'three';
import {woodenFigure,woodenNpc} from './wooden-adventurer.js';
let ui,renderer,scene,camera,group,hero,revision=-1,signature='',timer,raf,manual=false,wasLocal=true;
const el=(tag,text)=>{const x=document.createElement(tag);if(text)x.textContent=text;return x;};
function mesh(g,c,x,y,z){const m=new T.Mesh(g,new T.MeshStandardMaterial({color:c}));m.position.set(x,y,z);return m;}
function setup(){
 const location=document.querySelector('.view');if(!location)return;
 const show=el('button','My board');show.id='watch-toggle';show.type='button';
 const wrap=el('section');wrap.id='turn-watch';wrap.hidden=true;const title=el('h3'),note=el('p'),canvas=el('div');canvas.className='turn-watch-canvas';
 wrap.append(title,canvas,note,show);location.append(wrap);
 const reopen=el('button','Watch current turn');reopen.id='watch-reopen';reopen.hidden=true;location.append(reopen);
 show.onclick=()=>{manual=true;wrap.hidden=true;reopen.hidden=false;};reopen.onclick=()=>{manual=false;wrap.hidden=false;reopen.hidden=true;};
 const activity=el('div');activity.className='turn-watch-activity';activity.hidden=true;wrap.insertBefore(activity,note);const common=el('p');common.className='turn-watch-common';common.hidden=true;wrap.insertBefore(common,note);ui={wrap,title,note,canvas,reopen,activity,common};
}
function draw(frame,animate=false){
 if(!frame?.hero)return;const key=JSON.stringify(frame);if(key===signature&&!animate)return;signature=key;
 const visible=frame.commonLoot||[];ui.common.hidden=!visible.length;ui.common.textContent=visible.length?'Public items: '+visible.map(i=>(i.qty>1?i.qty+' ':'')+(i.rank?'rank '+i.rank+' ':'')+(i.kind==='flask'?'unidentified flask':i.kind==='relic'?'gold':i.kind)).join(' · '):'';
 ui.activity.replaceChildren();ui.activity.hidden=!frame.activity;ui.canvas.hidden=!!frame.activity;
 if(frame.activity){
  const a=frame.activity;ui.activity.append(el('strong',a.title||'Activity'));if(a.scoreboard?.length)ui.activity.append(el('p',a.scoreboard.map(x=>x.name+': '+x.score).join(' | ')));
  // A snapshot retains this player's actual visible state without taking over another dialog's shared canvas.
  const preview=document.createElement('div');
  if(a.kind==='totem')renderTotem(preview,a,[],()=>{},true);else preview.append(activityViewport(a.kind,a));
  const live=preview.querySelector('canvas');
  if(live){const still=document.createElement('canvas');still.width=live.width;still.height=live.height;still.getContext('2d').drawImage(live,0,0);still.setAttribute('aria-label','Live activity snapshot');ui.activity.append(still);}
  else ui.activity.append(el('p','Viewing current activity.'));
  return;
 }
 try {
 if(!renderer){renderer=new T.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(720,370,false);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;ui.canvas.append(renderer.domElement);scene=new T.Scene();camera=new T.PerspectiveCamera(38,720/370,.1,80);camera.position.set(5,4.1,6.7);camera.lookAt(0,.75,0);scene.add(new T.HemisphereLight('#fff4df','#677085',2.1));const sun=new T.DirectionalLight('#ffdc9d',3);sun.position.set(3,7,4);sun.castShadow=true;sun.shadow.mapSize.set(512,512);sun.shadow.camera.left=-5;sun.shadow.camera.right=5;sun.shadow.camera.top=5;sun.shadow.camera.bottom=-5;scene.add(sun);}
 if(group){group.traverse(o=>{if(o.userData.watchTerrain){o.geometry?.dispose();o.material?.dispose();}});scene.remove(group);}
 group=new T.Group();scene.add(group);const forest=frame.zone==='forest',castle=frame.zone==='castle';scene.background=new T.Color(forest?'#344d3f':castle?'#3d414c':'#262a36');
 function terrain(g,c,x,y,z){const obj=mesh(g,c,x,y,z);obj.userData.watchTerrain=true;obj.castShadow=true;obj.receiveShadow=true;group.add(obj);return obj;}
 const base=terrain(new T.CylinderGeometry(3.2,3.2,.26,6),forest?'#587846':castle?'#86828a':'#62594f',0,-.12,0);base.rotation.y=Math.PI/6;
 const edges=frame.visual?.boundary||Array(6).fill(forest?'trees':'wall');
 for(let i=0;i<6;i++){
  const theta=(i+.5)*Math.PI/3,x=Math.cos(theta)*2.5,z=Math.sin(theta)*2.5,edge=edges[i];
  if(edge==='path'||edge==='bridge'||edge==='door'){
   const path=terrain(new T.BoxGeometry(2.5,.018,.70),forest?'#b09b6b':'#ab9d85',x*.50,.019,z*.50);path.rotation.y=-theta;
   if(edge==='bridge')for(let n=0;n<5;n++){const plank=terrain(new T.BoxGeometry(.17,.08,.92),'#8f6843',x*(.73+n*.07),.06,z*(.73+n*.07));plank.rotation.y=-theta;}
   continue;
  }
  if(edge==='river'){const stream=terrain(new T.BoxGeometry(2.0,.028,.65),'#468c9b',x*.94,.03,z*.94);stream.rotation.y=-theta+Math.PI/2;continue;}
  if(i===0||i===5)continue; // front walls are cut away solely for the tabletop camera.
  if(forest){
   terrain(new T.CylinderGeometry(.096,.18,1.42,9),'#6d492d',x,.71,z);
   for(let tier=0;tier<3;tier++){terrain(new T.ConeGeometry(.77-tier*.15,1.0,12),['#2d6441','#397a4d','#4b8b56'][tier],x,1.32+tier*.43,z);}
   for(let n=0;n<3;n++)terrain(new T.DodecahedronGeometry(.14+n*.025,0),'#65735c',x*.78+.16*n,.08,z*.82);
  }else{
   for(let r=0;r<3;r++)for(let col=0;col<4;col++){
    const shift=(col-1.5)*.44+(r%2?.1:0),block=terrain(new T.BoxGeometry(.45,.35,.29),castle?['#aaa4a3','#98929a','#b8ad9e'][(col+r)%3]:['#5c5350','#756960','#514b48'][(col+r)%3],x+Math.sin(theta)*shift,.18+.36*r,z-Math.cos(theta)*shift);block.rotation.y=-theta+Math.PI/2;
   }
   if(castle)for(const shift of [-.60,.60]){const cap=terrain(new T.BoxGeometry(.44,.28,.34),'#b8b1af',x+Math.sin(theta)*shift,1.24,z-Math.cos(theta)*shift);cap.rotation.y=-theta+Math.PI/2;}
  }
 }
 if(frame.water){terrain(new T.CylinderGeometry(.73,.73,.11,28),'#89847b',1.3,.02,-1.05);terrain(new T.CylinderGeometry(.61,.61,.04,28),'#57aec0',1.3,.09,-1.05);if(frame.visual?.fountain)terrain(new T.CylinderGeometry(.12,.33,.6,16),'#b7b1a2',1.3,.38,-1.05);}
 if(frame.visual?.chest){terrain(new T.BoxGeometry(.55,.29,.38),'#825024',1.4,.15,.86);terrain(new T.BoxGeometry(.59,.12,.42),'#b17b37',1.4,.34,.86);terrain(new T.BoxGeometry(.12,.11,.025),'#eed18b',1.4,.25,1.075);}
 // Public provisions are physical loose objects, not a generic treasure chest.
 (frame.commonLoot||[]).slice(0,6).forEach((item,i)=>{const x=.85+(i%3)*.42,z=.85+Math.floor(i/3)*.35;if(item.kind==='flask'){terrain(new T.SphereGeometry(.13,10,8),'#78b9d4',x,.15,z);terrain(new T.CylinderGeometry(.045,.06,.1,8),'#b9d7da',x,.28,z);}else if(item.kind==='food'){terrain(new T.DodecahedronGeometry(.14,0),'#c98c45',x,.13,z);}else if(item.kind==='relic'){terrain(new T.CylinderGeometry(.14,.14,.045,12),'#e7bb55',x,.035,z);}else if(item.kind==='gem'){terrain(new T.OctahedronGeometry(.15,0),'#c88ae2',x,.15,z);}else{terrain(new T.SphereGeometry(.13,10,8),'#a68a67',x,.13,z);}});
 hero=woodenFigure(frame.hero);hero.scale.setScalar(1.28);hero.position.set(-.65,0,.45);hero.rotation.y=.36;group.add(hero);
 frame.otherActors.forEach((a,i)=>{const f=a.player?woodenFigure(a):woodenNpc(a,a.role,a.race);f.scale.setScalar(.95);const theta=(i/Math.max(1,frame.otherActors.length))*Math.PI*1.4-.7;f.position.set(1.6*Math.cos(theta),0,-1+1.12*Math.sin(theta));f.rotation.y=-theta;group.add(f);});
 cancelAnimationFrame(raf);if(animate){const start=performance.now();const tick=now=>{const t=Math.min(1,(now-start)/800),curve=Math.sin(t*Math.PI);hero.rotation.z=curve*.08;hero.position.y=curve*.12;if(animate==='Rotating the hex')group.rotation.y=curve*.55;else if(animate==='Moving to another hex'){hero.position.x=-.65-(1-t)*.9;hero.rotation.z=Math.sin(t*8*Math.PI)*.09;}else if(animate==='Combat'){hero.position.z=.45-curve*.65;hero.rotation.z=-curve*.18;}else if(animate==='Conversation'){hero.rotation.y=.36+curve*.45;hero.rotation.z=curve*.04;}else if(animate==='Collecting an item')hero.position.y=curve*.12;renderer.render(scene,camera);if(t<1)raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);}else renderer.render(scene,camera);
 }catch(e){ui.canvas.textContent=frame.hero.name+' · '+frame.zone;}
}
export function renderTurnWatch(game,you){
 if(!ui)setup();if(!ui)return;const watch=game?.turnWatch,local=game?.players?.[game.turn]?.id===you;
 if(!watch?.current||game.phase!=='playing'||local){ui.wrap.hidden=true;ui.reopen.hidden=true;wasLocal=true;clearTimeout(timer);return;}
 if(wasLocal){manual=false;wasLocal=false;}
 ui.reopen.hidden=!manual;ui.wrap.hidden=manual;
 if(manual)return;
 clearTimeout(timer);
 const current=()=>{ui.wrap.classList.remove('reward-flash');ui.title.textContent=watch.current.hero.name+"'s turn";ui.note.textContent='Watching only the active hex. Other routes and past discoveries stay private.';draw(watch.current);};
 if(watch.last?.serial!==revision){revision=watch.last?.serial;const last=watch.last;if(last?.scene){ui.title.textContent=last.scene.hero.name+' · '+last.action;ui.note.textContent='Last action in this hex';
 if(last.dice){const chip=el('span',String(last.dice.d20));chip.className='watch-dice';chip.style.background=last.scene.hero.color||'#dcbd73';ui.note.append(' · d20 ',chip,' '+(last.dice.hit?'Succeeded':'Missed')+(Number.isFinite(last.dice.damage)?' / '+last.dice.damage+' damage':''));}
 ui.wrap.classList.remove('reward-flash');draw(last.scene,last.action);timer=setTimeout(current,1000);return;}}
 current();
}
