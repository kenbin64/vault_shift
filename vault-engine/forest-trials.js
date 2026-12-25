import {FOREST_LEVEL} from './forest.js';
export const TRIAL_IDS=['imp','gnome','fairy'];
export const HARPNOTES=['D','F','G','A','C'];
const sum=a=>a.reduce((n,x)=>n+x,0);
export function installForestTrials(s){
 if(!s.forest)return;
 s.forest.trials=TRIAL_IDS.map((id,i)=>{
   const host=s.monsters.find(n=>n.level===FOREST_LEVEL&&n.species===id&&n.id!=='fairy-queen');
   if(!host)throw Error('Missing forest domain '+id);
   host.stationed=true;const tile=s.boards[FOREST_LEVEL][host.pos];tile.forestTrial=id;
   return {id,pos:host.pos,host:host.id,...(id==='imp'?{target:10+((s.seed>>>0)%3),darts:[2,3,4,5,6,7,8]}:id==='gnome'?{target:Array.from({length:3},(_,j)=>(s.seed+i+j*2)%3)}:{target:Array.from({length:4},(_,j)=>(s.seed+i+j*2+(j===3?1:0))%HARPNOTES.length)})};
 });
 for(const p of s.players){p.forestTrials={imp:{done:false,shots:[]},gnome:{done:false,caps:[0,0,0]},fairy:{done:false,notes:[]}};p.ankh=false;}
}
export const trialsComplete=p=>TRIAL_IDS.every(id=>p.forestTrials?.[id]?.done);
export function currentTrial(s,p){return p.level===FOREST_LEVEL?s.forest?.trials?.find(t=>t.pos===p.pos):null;}
export function trialActions(s,p){
 const t=currentTrial(s,p);if(!t||p.forestTrials[t.id].done)return [];
 const target=t.host;
 if(t.id==='imp')return t.darts.map(to=>({kind:'trial-dart',target,to}));
 if(t.id==='gnome')return [0,1,2].map(to=>({kind:'trial-gnome-turn',target,to}));
 return HARPNOTES.map((_,to)=>({kind:'trial-harp',target,to}));
}
export function publicTrial(s,p){
 const t=currentTrial(s,p);
 return {completed:TRIAL_IDS.filter(id=>p.forestTrials?.[id]?.done),ankh:!!p.ankh,trial:t?{...t,state:structuredClone(p.forestTrials[t.id]),notes:HARPNOTES}:null};
}
export function applyForestTrial(s,p,a){
 if(!a.kind.startsWith('trial-')||!['trial-dart','trial-gnome-turn','trial-harp'].includes(a.kind))return null;
 const t=currentTrial(s,p),v=p.forestTrials[t.id];let message='';
 if(t.id==='imp'){
  v.shots.push(a.to);
  if(v.shots.length===2){v.done=sum(v.shots)===t.target;message=v.done?'The Imp applauds your exact dart score!':'The Imp grins. Score '+sum(v.shots)+'; try again.';if(!v.done)v.shots=[];}
  else message='Imp dart: '+a.to+' points. One dart remains.';
 }else if(t.id==='gnome'){
  v.caps[a.to]=(v.caps[a.to]+1)%3;v.done=v.caps.every((x,i)=>x===t.target[i]);message=v.done?'The Gnome nods. The mushroom glyphs match!':'The Gnome examines the rotated cap.';
 }else{
  const expected=t.target[v.notes.length];
  if(a.to!==expected){v.notes=[];message='The Fairy gently resets the harp phrase. Listen and try again.';}
  else{v.notes.push(a.to);v.done=v.notes.length===t.target.length;message=v.done?'The Fairy sings in delight. Your harp melody matches!':'The Fairy hears the correct note.';}
 }
 return {message,completed:v.done,id:t.id};
}
export function botTrialAction(s,p,actions){
 const t=currentTrial(s,p);if(!t||p.forestTrials[t.id].done)return null;const v=p.forestTrials[t.id];
 if(t.id==='gnome'){const to=v.caps.findIndex((x,i)=>x!==t.target[i]);return actions.find(a=>a.kind==='trial-gnome-turn'&&a.to===to);}
 if(t.id==='fairy')return actions.find(a=>a.kind==='trial-harp'&&a.to===t.target[v.notes.length]);
 const possible=t.darts.find(x=>t.darts.includes(t.target-x));
 return actions.find(a=>a.kind==='trial-dart'&&a.to===(v.shots.length?t.target-v.shots[0]:possible));
}
