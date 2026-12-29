export const FAIRY_WATER='fairy-water';
export const fairyWaterFlask=flask=>flask?.known===true&&flask.contents===FAIRY_WATER;
export const hasFairyWater=p=>(p.flasks??[]).some(fairyWaterFlask);
export const consumeFairyWater=p=>{
 const index=(p.flasks??[]).findIndex(fairyWaterFlask);
 if(index<0)return false;
 p.flasks.splice(index,1);
 return true;
};
export const ordinaryFlaskIndex=p=>(p.flasks??[]).findIndex(x=>!fairyWaterFlask(x));
export function consumeOrdinaryFlask(p){
 const i=ordinaryFlaskIndex(p);
 if(i<0)return null;
 const [flask]=p.flasks.splice(i,1);
 return typeof flask==='string'?{contents:flask}:flask;
}
export const fountainSupply=tile=>({kind:'flask',contents:tile.queenFountain?FAIRY_WATER:'water',...(tile.queenFountain?{known:true}:{})});
export function emitMagicCue(s,p,cue,privateCue=false,target=null,revision=s.revision+1){
 const events=s.visualCues??=[];
 events.push({id:revision+':'+events.length,revision,cue,level:p.level,pos:p.pos,actor:p.id,...(target?{target:target.id}:{}),...(privateCue?{private:true}:{})});
}
