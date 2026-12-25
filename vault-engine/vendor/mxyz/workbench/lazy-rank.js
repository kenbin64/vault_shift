import {affinity,surface,quarterTurn} from '../geometry.js';

const EPS=1e-12;

export function branchRank(candidates,relations,lens='xy',maxEvaluations=Infinity){
  if(!['xy','xy2'].includes(lens)||!relations.length||relations.length>8)throw new Error('Invalid ranking configuration.');
  if(!candidates.length)return {status:'unresolved',reason:'No comparable candidates.',evaluations:0};
  if(!Number.isFinite(maxEvaluations)&&maxEvaluations!==Infinity)throw new Error('Invalid evaluation budget.');
  if(maxEvaluations<1)throw new Error('Evaluation budget must be positive.');
  let evaluations=0,bestScore=-1,winners=[],pruned=0;
  const depthCounts=Array(relations.length).fill(0);
  const capacity=candidates.length*relations.length;
  const get=(candidate,i)=>{
    if(evaluations>=maxEvaluations)throw new RangeError('budget');
    const score=relations[i].evaluate(candidate);
    if(!Number.isFinite(score)||score<0||score>1)throw new Error('Invalid relationship affinity.');
    evaluations++;depthCounts[i]++;
    return score;
  };
  try{
    // The first relationship gives an upper bound on every complete score.
    const frontier=candidates.map(c=>({candidate:c,score:get(c,0)}))
      .sort((a,b)=>b.score-a.score||String(a.candidate.id).localeCompare(String(b.candidate.id)));
    for(const [index,item] of frontier.entries()){
      if(item.score<bestScore-EPS){pruned+=frontier.length-index;break;}
      let score=item.score,partial=[score],complete=true;
      for(let i=1;i<relations.length;i++){
        if(score<bestScore-EPS){pruned++;complete=false;break;}
        const y=get(item.candidate,i);
        score=surface(lens,score,y);partial.push(y);
      }
      if(!complete)continue;
      if(score>bestScore){bestScore=score;winners=winners.filter(w=>bestScore-w.score<=EPS);}
      if(bestScore-score<=EPS)winners.push({id:item.candidate.id,name:item.candidate.name,score,affinities:partial});
    }
  }catch(e){
    if(e instanceof RangeError&&e.message==='budget')return {status:'unresolved',reason:'Budget exhausted before a winner was certified.',evaluations,capacity,depthCounts,pruned};
    throw e;
  }
  const sorted=winners.sort((a,b)=>b.score-a.score||String(a.id).localeCompare(String(b.id)));
  const best=sorted[0];let x=best.affinities[0];
  const states=[{stage:relations[0].label,affinity:x,score:x,coordinate:quarterTurn(x,1,x,0)}];
  for(let i=1;i<best.affinities.length;i++){
    const y=best.affinities[i],z=surface(lens,x,y);
    states.push({stage:relations[i].label,affinity:y,score:z,coordinate:quarterTurn(x,y,z,i)});
    x=z;
  }
  return {status:'certified',winners:sorted,bestScore,evaluations,capacity,depthCounts,pruned,states,
    proof:'All affinities are in [0,1]. Every subsequent product can only preserve or decrease the partial score. Pruning preserves candidates within 1e-12 of the exact maximum; those candidates are reported as ties.'};
}

export function ratioAffinity(power,weight,otherPower,otherWeight){
  if(weight<=0||otherWeight<=0)throw new RangeError('Ratio requires positive denominators.');
  return affinity(power/weight,otherPower/otherWeight);
}

