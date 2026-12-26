import * as THREE from 'three';
const glyph={Sun:'☀',Moon:'☾',Tree:'♠',Wave:'≈',Star:'★',Flame:'♨',Eye:'◉',Leaf:'❧',Crown:'♛',Ankh:'☥',Spiral:'◎',Diamond:'◆',Mountain:'▲',Rain:'⋮',Bird:'✦',Key:'⚿'};
const colors=['#845e30','#476b53','#46677a'];
const el=(tag,text,cls)=>{const n=document.createElement(tag);n.textContent=text??'';if(cls)n.className=cls;return n};
let renderer;
function faceMaterial(name,color,resources){
 const c=document.createElement('canvas');c.width=256;c.height=192;
 const ctx=c.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,256,192);
 ctx.strokeStyle='#d7b979';ctx.lineWidth=5;ctx.strokeRect(8,8,240,176);ctx.strokeStyle='#34261c';ctx.strokeRect(17,17,222,158);
 ctx.fillStyle='#f5dc9c';ctx.font='bold 88px Georgia, serif';ctx.textAlign='center';ctx.fillText(glyph[name]||name[0],128,110);
 ctx.font='bold 25px Georgia, serif';ctx.fillText(name.toUpperCase(),128,152);
 const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;const m=new THREE.MeshStandardMaterial({map:texture,roughness:.87});resources.push(texture,m);return m;
}
/** Render a procedural 3D chamber at standing eye height. No animation loop or retained scene; reuse one WebGL canvas. */
function renderHall(totems,host){
 const resources=[];
 try{
  renderer??=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(1);renderer.setSize(860,350,false);
  renderer.domElement.setAttribute('aria-label','Three dimensional carved stone totems, player-eye view');renderer.domElement.setAttribute('role','img');
  const scene=new THREE.Scene();scene.background=new THREE.Color('#18242c');scene.fog=new THREE.Fog('#18242c',9,26);
  const camera=new THREE.PerspectiveCamera(36,860/350,.1,40);camera.position.set(.5,2.9,10.8);camera.lookAt(0,2.65,0);
  scene.add(new THREE.HemisphereLight('#d6e8fc','#423922',2.1));
  const light=new THREE.DirectionalLight('#ffe2aa',3);light.position.set(-3,8,6);scene.add(light);
  const stone=new THREE.MeshStandardMaterial({color:'#72614b',roughness:1}),dark=new THREE.MeshStandardMaterial({color:'#363d3d',roughness:1});resources.push(stone,dark);
  const box=(x,y,z,w,h,d,m)=>{const g=new THREE.BoxGeometry(w,h,d);resources.push(g);const v=new THREE.Mesh(g,m);v.position.set(x,y,z);scene.add(v);return v;};
  box(0,-.1,0,18,.2,14,dark);box(0,3,-3.2,18,6,.35,stone);
  for(let i=-4;i<=4;i++)box(i*2,3,-2.95,.09,6,.12,dark);
  for(let n=0;n<totems.length;n++){
   const x=(n-1)*2.7,t=totems[n],height=t.rings.length;
   box(x,.2,0,2,.4,1.75,stone);box(x,.45,0,1.7,.15,1.45,dark);
   // Arrays are top-to-bottom. Four faces are ordered as viewed while physically turning clockwise.
   t.rings.forEach((r,i)=>{const y=.93+(height-1-i)*.82;
    const mats=[faceMaterial(r.faces[1],colors[n],resources),faceMaterial(r.faces[3],colors[n],resources),stone,stone,faceMaterial(r.faces[0],colors[n],resources),faceMaterial(r.faces[2],colors[n],resources)];
    box(x,y,0,1.36,.76,1.2,mats);
   });
   box(x,1+(height-.15)*.82,0,1.65,.25,1.44,stone);
  }
  renderer.render(scene,camera);host.append(renderer.domElement);
 }catch(error){host.append(el('p','3D preview unavailable. Use the engraved design and ring controls below.','totem-fallback'));}
 finally{for(const r of resources)r.dispose();}
}
export function renderTotem(dialog,q,actions,perform,blocked){
 dialog.classList.add('totem-active');dialog.append(el('p','Restore each carved column from top to bottom. Match its tablet by rotating a ring or swapping two adjacent rings. Every move uses one turn.','side-hint'));
 const hall=el('div','','totem-hall');dialog.append(hall);renderHall(q.totems,hall);
 const cards=el('div','','totem-cards');dialog.append(cards);
 for(const [n,t] of q.totems.entries()){
  const card=el('section','','totem-card');card.append(el('h3','Totem '+(n+1)),el('div','Tablet: '+t.design.map(g=>glyph[g]+' '+g).join(' / '),'totem-tablet'));
  t.rings.forEach((r,i)=>{
   const row=el('div','','totem-ring');row.append(el('span',(i+1)+'. '+glyph[r.faces[0]]+' '+r.faces[0],'totem-current'));
   for(const [kind,label] of [['side-totem-turn','Rotate ↻'],['side-totem-swap','Swap ↓']]){
    if(kind==='side-totem-swap'&&i===t.rings.length-1)continue;
    const action=actions.find(a=>a.kind===kind&&a.to===n&&a.give===i),b=el('button',label,'totem-action');
    b.type='button';b.disabled=blocked||!action;b.dataset.totem=n;b.dataset.ring=i;b.dataset.move=kind;b.setAttribute('aria-label',label+' totem '+(n+1)+' ring '+(i+1));b.onclick=()=>{if(!blocked&&action)perform(action)};row.append(b);
   }
   card.append(row);
  });cards.append(card);
 }
 dialog.append(el('small','Return to the board at any time; your work remains in the chamber.','side-hint'));
}
