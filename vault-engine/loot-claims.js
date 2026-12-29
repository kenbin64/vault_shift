/** Shared-loot coordination: no inventory mutation until one authoritative award. */
export const CLAIM_TTL_MS=30000;
export const ROLL_TTL_MS=30000;
export function compatibleLoot(p,item){
 if(item.kind==='weapon')return !['mage','healer'].includes(p.role);
 if(item.kind==='spell')return ['mage','healer'].includes(p.role);
 if(['armor','helmet','shield'].includes(item.kind)&&p.race==='Halfling')return (item.rank||1)<=1;
 return true;
}
export function newClaim({id,from,key,item,players,deadline}){
 return {id,from,key,item,players:[...players],deadline,responses:{},phase:'claim'};
}
export function respond(claim,id,response,waterAvailable){
 if(claim.phase==='roll'||!claim.players.includes(id)||Object.hasOwn(claim.responses,id)||!['claim','pass','fairy-water'].includes(response))throw Error('Invalid or already answered loot claim.');
 if(response==='fairy-water'&&!waterAvailable)throw Error('Known Fairy fountain water is required.');
 claim.responses[id]=response;
}
export function allAnswered(claim){return claim.players.every(id=>Object.hasOwn(claim.responses,id));}
export function planClaim(claim,eligible,waterAvailable){
 const priority=claim.players.filter(id=>eligible(id)&&claim.responses[id]==='fairy-water'&&waterAvailable(id));
 const ordinary=claim.players.filter(id=>eligible(id)&&['claim','fairy-water'].includes(claim.responses[id]));
 if(ordinary.length<2)return {winner:ordinary[0]??null,fairy:false,rolls:[]};
 if(priority.length)return {winner:priority[0],fairy:true,rolls:[]};
 return {rollers:ordinary};
}
export function beginRolls(claim,rollers,deadline){
 if(claim.phase==='roll'||rollers.length<2)throw Error('There is no unresolved dice dispute.');
 claim.phase='roll';claim.rollers=[...rollers];claim.rolls={};claim.deadline=deadline;
}
export function rollClaim(claim,id,die){
 if(claim.phase!=='roll'||!claim.rollers.includes(id)||Object.hasOwn(claim.rolls,id)||claim.responses[id]==='pass')throw Error('No available loot die for this adventurer.');
 const value=die();
 if(!Number.isInteger(value)||value<1||value>20)throw Error('Invalid authoritative D20 result.');
 claim.rolls[id]=value;
 return value;
}
export function settleRolls(claim,eligible,expired=false){
 const contenders=claim.rollers.filter(id=>eligible(id)&&claim.responses[id]!=='pass');
 const rolls=contenders.filter(id=>Object.hasOwn(claim.rolls,id)).map(id=>({id,value:claim.rolls[id]}));
 if(contenders.length<2)return {winner:contenders[0]??null,fairy:false,rolls};
 if(!expired&&rolls.length<contenders.length)return null;
 const winner=rolls.length?rolls.reduce((best,row)=>row.value>best.value?row:best,rolls[0]).id:null;
 return {winner,fairy:false,rolls};
}
export function claimView(claim,viewer,waterAvailable){
 if(!claim)return null;
 if(!claim.players.includes(viewer))return {waiting:true};
 if(claim.phase==='roll'){
  const active=claim.rollers.filter(id=>claim.responses[id]!=='pass'),ownRoll=claim.rolls[viewer];
  return {id:claim.id,item:claim.item,phase:'roll',canRoll:active.includes(viewer)&&ownRoll===undefined,ownRoll,rollCount:active.filter(id=>Object.hasOwn(claim.rolls,id)).length,rollTotal:active.length,deadline:claim.deadline};
 }
 return {id:claim.id,item:claim.item,phase:'claim',answered:Object.hasOwn(claim.responses,viewer),canUseWater:waterAvailable,deadline:claim.deadline};
}
