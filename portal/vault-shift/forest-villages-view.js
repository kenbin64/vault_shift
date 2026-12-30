import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {carvedWoodMaterial,GILT} from './carved-human.js';
const material=(c,r=.61)=>carvedWoodMaterial(c,r,c===GILT?.24:0,false);
function mesh(g,geo,c,x,y,z,r=.61){const m=new T.Mesh(geo,material(c,r));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;}
function box(g,c,x,y,z,w,h,d){return mesh(g,new RoundedBoxGeometry(w,h,d,4,Math.min(w,h,d)*.21),c,x,y,z);}
function orb(g,c,x,y,z,sx,sy,sz){const o=mesh(g,new T.SphereGeometry(1,28,18),c,x,y,z);o.scale.set(sx,sy,sz);return o;}
function turn(g,c,x,y,z,pts,scale=1){const geo=new T.LatheGeometry(new T.SplineCurve(pts.map(([r,h])=>new T.Vector2(r,h))).getPoints(32),36),m=mesh(g,geo,c,x,y,z);m.scale.setScalar(scale);return m;}
function roof(g,color,x,y,z,w,h,d){const s=new T.Shape();s.moveTo(-w*.57,0);s.quadraticCurveTo(-w*.36,h*.26,0,h);s.quadraticCurveTo(w*.36,h*.26,w*.57,0);s.lineTo(-w*.57,0);const geo=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.045,bevelThickness:.045,bevelSegments:4,curveSegments:16});geo.translate(0,0,-d/2);return mesh(g,geo,color,x,y,z);}
const plaqueTextures=new Map();
function sign(g,text,x,y,z,width=1.1){let texture=plaqueTextures.get(text);if(!texture){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=160;const c=canvas.getContext('2d');c.fillStyle='#3f2c23';c.fillRect(0,0,512,160);c.strokeStyle='#e4bd73';c.lineWidth=10;c.strokeRect(9,9,494,142);c.fillStyle='#f4ddb0';c.font='bold 50px Georgia';c.textAlign='center';c.textBaseline='middle';while(c.measureText(text).width>472)c.font=c.font.replace(/\d+px/,String(parseInt(c.font.match(/\d+/)[0])-1)+'px');c.fillText(text,256,80);texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;plaqueTextures.set(text,texture);}const plaque=new T.Mesh(new T.PlaneGeometry(width,width*.288),new T.MeshStandardMaterial({map:texture,roughness:.76}));plaque.position.set(x,y,z);g.add(plaque);return plaque;}
function cottage(g,x,z,roofColor,wood,scale=1){const h=new T.Group();h.position.set(x,.18,z);h.scale.setScalar(scale);g.add(h);
 box(h,'#69503B',0,.09,0,1.1,.18,.87);box(h,wood,0,.56,0,1.0,.85,.79);roof(h,roofColor,0,.96,0,1.20,.62,.99);
 box(h,'#64412C',0,.37,.408,.32,.60,.08);orb(h,'#64412C',0,.667,.409,.16,.15,.044);box(h,'#B9985C',0,.70,.465,.36,.055,.055);orb(h,GILT,.096,.38,.463,.025,.025,.026);
 for(const side of [-1,1]){box(h,'#4D3428',side*.35,.60,.42,.21,.23,.065);box(h,'#F6CB72',side*.35,.60,.459,.155,.17,.02);box(h,'#77522E',side*.35,.60,.477,.03,.18,.022);box(h,'#77522E',side*.35,.60,.477,.15,.027,.022);box(h,'#835536',side*.47,.58,.415,.055,.77,.048);}
 box(h,'#947247',0,.95,.44,1.10,.065,.10);box(h,'#8C6841',0,.13,.45,1.14,.06,.07);box(h,'#80694A',-.36,1.37,-.15,.18,.39,.18);box(h,'#B88B55',-.36,1.59,-.15,.25,.065,.25);return h;
}
function market(g,x,z){const a=new T.Group();a.position.set(x,.18,z);g.add(a);box(a,'#88613A',0,.28,0,1.32,.49,.69);box(a,'#C69458',0,.54,0,1.42,.095,.75);
 for(const side of [-1,1]){box(a,'#705033',side*.61,.84,-.29,.095,1.65,.095);box(a,'#A77B45',side*.61,.79,.30,.08,1.53,.08);}
 roof(a,'#A04136',0,1.41,0,1.48,.34,.86);for(let i=0;i<5;i++){box(a,i%2?'#E7C486':'#A9463B',(i-2)*.25,1.37,.45,.23,.17,.035);orb(a,i%2?'#E8BE6C':'#A9463B',(i-2)*.25,1.28,.45,.116,.045,.022);}
 for(let i=0;i<3;i++){orb(a,['#C88B37','#A64D38','#6F8A43'][i],-.44+i*.24,.66,.22,.093,.11,.09);}
 for(let i=0;i<2;i++){turn(a,'#997651',.25+i*.22,.59,.15,[[.10,0],[.13,.06],[.11,.24],[.055,.30],[.07,.33]],.65);box(a,GILT,.25+i*.22,.82,.15,.09,.045,.09);}
 sign(a,'GNOME MARKET',0,1.12,.47,1.34);return a;
}
function darts(g,x,z){const a=new T.Group();a.position.set(x,.18,z);g.add(a);box(a,'#8E683A',0,.63,0,.12,1.25,.14);for(let i=0;i<5;i++){const d=.36-i*.061,r=mesh(a,new T.CylinderGeometry(d,d,.045,40),i%2?'#D8B77D':'#654133',0,1.1,.09+i*.024);r.rotation.x=Math.PI/2;}box(a,'#B8925C',0,.12,.19,.65,.16,.45);sign(a,'GAMES',0,1.65,.10,.77);}
function mushroomHouse(g,x,z,col,scale=1){const h=new T.Group();h.position.set(x,.18,z);h.scale.setScalar(scale);g.add(h);turn(h,'#E1C395',0,0,0,[[.34,0],[.44,.06],[.42,.23],[.34,.64],[.30,.83],[.22,.94]]);turn(h,col,0,.78,0,[[.32,0],[.73,.01],[.72,.10],[.61,.27],[.39,.48],[.14,.59],[0,.63]]);turn(h,'#BD9B64',0,.77,0,[[.34,0],[.69,.015],[.71,.04],[.64,.063]]);box(h,'#705438',0,.26,.40,.27,.46,.055);orb(h,'#705438',0,.49,.401,.135,.13,.035);orb(h,GILT,.075,.27,.442,.02,.023,.02);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;orb(h,'#EBD8B1',Math.cos(a)*.47,.99,Math.sin(a)*.47,.083,.035,.085);}
 const win=mesh(h,new T.CylinderGeometry(.105,.105,.035,28),'#F5C879',-.22,.60,.335);win.rotation.x=Math.PI/2;return h;}
function lantern(g,x,z){const a=new T.Group();a.position.set(x,.18,z);g.add(a);box(a,'#76522D',0,.59,0,.064,1.18,.064);box(a,GILT,0,1.12,0,.22,.065,.22);orb(a,'#F7D787',0,1.25,0,.12,.14,.12);roof(a,'#45667A',0,1.36,0,.28,.17,.26);}
function throne(g,x,z){const a=new T.Group();a.position.set(x,.18,z);g.add(a);box(a,'#9D7550',0,.12,0,1.24,.20,1.06);box(a,GILT,0,.24,0,1.10,.065,.91);box(a,'#8F4B49',0,.46,0,.78,.25,.66);box(a,'#704331',0,1.05,-.27,.89,1.28,.14);box(a,'#A94858',0,1.04,-.175,.68,1.12,.11);orb(a,'#704331',0,1.71,-.26,.45,.23,.09);orb(a,GILT,0,1.72,-.18,.39,.17,.044);
 for(const side of [-1,1]){turn(a,GILT,side*.44,.35,-.24,[[.045,0],[.075,.08],[.06,.28],[.065,1.04],[.09,1.12],[.04,1.23]]);box(a,'#9D6B3C',side*.43,.63,.05,.14,.13,.70);orb(a,GILT,side*.43,.65,.37,.091,.075,.08);}
 for(let j=0;j<5;j++)orb(a,GILT,(j-2)*.13,1.73+(2-Math.abs(j-2))*.045,-.13,.05,.085,.04);orb(a,'#CF7277',0,1.91,-.135,.062,.067,.035);sign(a,'ROYAL COURT',0,.29,.55,1.05);return a;}
export function forestVillageScenery(t,scale){const g=new T.Group();g.scale.setScalar(scale);const kind=t.forestVillage||(t.queenFountain?'fairy-court':null);if(t.privateHome){cottage(g,0,-1.35,'#A95039','#CDAA75',1.30);return g;}if(!kind)return g;
 if(kind==='gnome-market'||kind==='gnome-games'){cottage(g,-1.38,-1.46,'#A95039','#C0A06C',.83);cottage(g,1.38,-1.46,'#5B7043','#AD8054',.81);if(kind==='gnome-market')market(g,-1.65,.93);else darts(g,-1.65,.93);}
 else if(kind==='pixie-village'||kind==='pixie-lane'){mushroomHouse(g,-1.42,-1.40,'#A74A6E',.83);mushroomHouse(g,1.39,-1.38,'#506F9E',.88);mushroomHouse(g,-1.68,.75,'#995671',.60);lantern(g,1.67,.85);lantern(g,-1.0,.34);}
 else if(kind==='fairy-court'){throne(g,1.18,-1.24).scale.setScalar(.86);for(const side of [-1,1]){lantern(g,side*1.45,.65);for(let j=0;j<3;j++)orb(g,['#B9C98A','#A5B870','#D3D8A3'][j],side*1.37,.43+j*.16,-.50,.22,.16,.21);} }
 return g;
}
