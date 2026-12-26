import * as THREE from 'three';
import {prop} from './acquisition.js';
const labels={'fishing-rod':['Fishing rod','Reusable equipment for the river'],'fishing-bait':['Fishing bait','One piece consumed per cast'],food:['Food','Restores health and strength'],flask:['Flask','Contents unknown'],mushroom:['Mushroom','Effects unknown'],chest:['Chest','Inspect contents'],bag:['Bag','Extra carrying space'],weapon:['Weapon','Combat equipment'],spell:['Spell','Magical equipment'],relic:['Relic','Currency']};
export class Inspection {
 constructor(parent, select, allowed){
  this.allowed=allowed;this.button=document.createElement('button');this.button.type='button';this.button.id='item-inspection';this.button.hidden=true;
  this.label=document.createElement('strong');this.detail=document.createElement('small');this.canvas=document.createElement('canvas');
  this.canvas.setAttribute('aria-hidden','true');this.button.append(this.canvas,this.label,this.detail);parent.append(this.button);
  this.button.onpointerenter=()=>clearTimeout(this.timer);this.button.onpointerleave=()=>this.leave();
  this.button.onfocus=()=>clearTimeout(this.timer);this.button.onblur=()=>this.leave();
  this.button.onclick=()=>{if(this.target&&allowed()){const target=this.target;this.hide();select(target,this.button);}};
  this.reduced=matchMedia('(prefers-reduced-motion: reduce)');
 }
 show(target,models){
  if(!target?.item||!this.allowed())return this.leave();
  clearTimeout(this.timer);
  if(this.target?.item===target.item&&this.target?.cell===target.cell&&!this.button.hidden){this.target=target;return;}
  try{
   if(!this.renderer){
    this.renderer=new THREE.WebGLRenderer({canvas:this.canvas,alpha:true,antialias:true});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));this.renderer.setSize(250,200,false);
    this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(34,1.25,.05,30);
    this.camera.position.set(0,.25,4.1);this.camera.lookAt(0,0,0);
    this.scene.add(new THREE.HemisphereLight('#fff1d8','#5c4780',2));
    const light=new THREE.DirectionalLight('#ffe5b6',3);light.position.set(2,3,4);this.scene.add(light);
    const rim=new THREE.DirectionalLight('#8ba8ff',2);rim.position.set(-3,2,-3);this.scene.add(rim);
    this.pivot=new THREE.Group();this.scene.add(this.pivot);
   }
   this.clearModel();
   const object=target.item==='chest'&&models.has('chest')?models.get('chest').clone(true):prop(target.item);
   this.object=object;this.pivot.add(object);
   const bounds=new THREE.Box3().setFromObject(object), size=bounds.getSize(new THREE.Vector3()), center=bounds.getCenter(new THREE.Vector3());
   const scale=1.65/Math.max(size.x,size.y,size.z,0.01);object.scale.multiplyScalar(scale);object.position.addScaledVector(center,-scale);
   const [title,detail]=labels[target.item]||[target.tooltip||target.item,'Inspect item'];
   this.label.textContent=title;this.detail.textContent=detail;this.button.setAttribute('aria-label','Inspect '+title);
   this.target=target;this.start=performance.now();this.button.hidden=false;this.render(this.start);
  }catch{this.hide();}
 }
 clearModel(){
  if(this.object){this.object.traverse(o=>{if(o.isMesh&&o.userData.cinematicOwned){o.geometry.dispose();o.material.dispose();}});this.object.removeFromParent();this.object=null;}
 }
 render(now){
  if(this.button.hidden)return;if(!this.allowed()){this.hide();return;}
  this.pivot.rotation.set(-.14,.35+(this.reduced.matches?0:(now-this.start)*.00045),-.15);
  this.renderer.render(this.scene,this.camera);
 }
 leave(delay=650){clearTimeout(this.timer);this.timer=setTimeout(()=>this.hide(),delay);}
 hide(){clearTimeout(this.timer);this.button.hidden=true;this.target=null;}
}

