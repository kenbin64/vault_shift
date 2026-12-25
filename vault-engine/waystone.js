export function equipmentTrial(seed,level){
 const varied=((seed>>>level)^Math.imul(level+3,0x45d9f3b))>>>0;
 const n=2+varied%4,step=2+(varied>>>8)%5;
 const options=(values,answer)=>{
  const shift=(varied>>>13)%values.length,out=values.slice(shift).concat(values.slice(0,shift));
  return {choices:out.map(String),answer:out.indexOf(answer)};
 };
 if(level===0){const target=n+3*step;return {title:'The gate counterweight',clue:'Each step adds the same weight. Complete the counterweight sequence.',pattern:[n,n+step,n+2*step,'?'].join(' · '),...options([target-1,target,target+2],target)};}
 if(level===1){const target=n*8;return {title:'The echo barrels',clue:'Each echo doubles the previous count.',pattern:[n,n*2,n*4,'?'].join(' · '),...options([target,target-n,target+n],target)};}
 if(level===2){const symbols=['Sun','Moon','Wave','Leaf'];const k=varied%4,a=symbols[k],b=symbols[(k+1)%4],c=symbols[(k+2)%4];return {title:'The catacomb tiles',clue:'The three tiles repeat in precisely the same order.',pattern:[a,b,c,a,'?'].join(' · '),...options([c,a,b],b)};}
 if(level===3){const target=n+step;return {title:'The mirrored lift',clue:'Read the same weights forward and backward from the middle.',pattern:[n,target,n+step*2,'?',n].join(' · '),...options([target+1,n,target],target)};}
 const target=n+3*step;return {title:'The guardian’s scales',clue:'Two pans must balance. Fill the missing weight.',pattern:(n+step)+' + '+(3*step)+' = '+step+' + ?',...options([target,target-step,target+step],target)};
}

