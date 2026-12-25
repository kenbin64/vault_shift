// Derived coordinates are not persisted. M denotes the sequence index.
// The quarter turn is a rotation within XYZ; M is the independent fourth coordinate.
export function surface(kind, x, y) {
  if (![x, y].every(Number.isFinite)) throw new RangeError('Non-finite coordinate');
  if (kind === 'xy') return x * y;
  if (kind === 'xy2') return x * y * y;
  throw new RangeError('Unknown manifold');
}

export function quarterTurn(x, y, z, m) {
  if (![x, y, z].every(Number.isFinite) || !Number.isInteger(m) || m < 0) {
    throw new RangeError('Invalid MXYZ coordinate');
  }
  const turns = [[x,y],[-y,x],[-x,-y],[y,-x]];
  const [rx,ry] = turns[m % 4];
  return {m, x:rx || 0, y:ry || 0, z:z || 0};
}

// Similarity is dimensionless: relative difference, including negative/zero values.
// No fitted weights or learned embeddings.
export function affinity(a,b) {
  if (![a,b].every(Number.isFinite)) throw new RangeError('Missing numeric evidence');
  const scale = Math.max(Math.abs(a), Math.abs(b));
  return scale === 0 ? 1 : 1 / (1 + Math.abs(a/scale-b/scale));
}

export function fold(values,kind) {
  if (!values.length || !values.every(v=>Number.isFinite(v)&&v>=0&&v<=1)) {
    throw new RangeError('Expected at least one affinity in [0,1]');
  }
  let x = values[0];
  const states = [{stage:'Seed',input:x,relation:1,derived:x,coordinate:quarterTurn(x,1,x,0)}];
  for (let i=1; i<values.length; i++) {
    const y=values[i], z=surface(kind,x,y);
    states.push({stage:'Transform '+i,input:x,relation:y,derived:z,
      coordinate:quarterTurn(x,y,z,i)});
    x=z;
  }
  const m=states.length;
  states.push({stage:'Collapse to output',input:x,relation:1,derived:x,
    coordinate:quarterTurn(x,1,x,m)});
  return {score:x,states};
}

export function rank(candidates,kind) {
  return candidates.map(c=>({...c,...fold(c.affinities,kind)}))
    .sort((a,b)=>b.score-a.score || a.id.localeCompare(b.id));
}

export function baseline(candidates) {
  return candidates.map(c=>({...c,score:c.affinities.reduce((s,v)=>s+v,0)/c.affinities.length}))
    .sort((a,b)=>b.score-a.score || a.id.localeCompare(b.id));
}

export function lattice(kind,resolution=12) {
  if (!Number.isInteger(resolution)||resolution<2||resolution>64) throw new RangeError('Invalid resolution');
  const points=[];
  for(let i=0;i<=resolution;i++) for(let j=0;j<=resolution;j++){
    const x=2*i/resolution-1,y=2*j/resolution-1;
    points.push({i,j,x,y,z:surface(kind,x,y)});
  }
  return points;
}

