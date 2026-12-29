import {inActivityParty,questMembership,questKey,questAnchor} from './quest-parties.js';
import {fishHash} from './river-fishing.js';
// Optional encounters use independent, seeded state. The journal belongs to the participating player.
const chance=(s,key)=>fishHash(s.seed,key)/4294967296;
export const ACTIVITY_ACTIONS=new Set(['activity-hunt-search','activity-hunt-follow','activity-chance-roll','activity-chance-coin','activity-dart-throw','activity-maze-step','activity-claim']);
const catalog={hunt:{title:'Woodland tracking',reward:{kind:'food',quality:'fine'}},chance:{title:'Lucky stones',reward:{kind:'mushroom',contents:'common',known:true}},maze:{title:'Stone labyrinth',reward:{kind:'relic',qty:1}},darts:{title:'Woodland darts',reward:{kind:'mushroom',contents:'common',known:true}}};
export function installActivities(s){
 if(s.activities)return;
 s.activities=[];
 const village=s.forest?.villages?.gnome;
 if(village){const level=s.forest.level;s.activities.push({kind:'darts',title:'Gnome Village Darts',level,pos:village.market,id:'gnome-darts:'+village.market,sessions:{}});
  if(village.home!==village.market)s.activities.push({kind:'chance',title:'Market Lucky Stones',level,pos:village.home,id:'gnome-lucky:'+village.home,sessions:{}});
 }
 const place=(kind,levels)=>{for(const level of levels){if(!s.boards[level])continue;
  const rooms=s.boards[level].filter(t=>!t.void&&!t.openingZone&&![0,12,24].includes(t.id)&&!t.sideChallenge&&!t.grandChamber&&!t.runeGate&&!t.gauntletTrial&&!t.forestTrial&&!t.queenFountain&&!t.forestGate&&!t.forestDock&&!t.maskSeller&&!t.trap&&!t.prisoner&&t.terrain!=='river'&&!s.fishing?.sites.some(q=>q.level===level&&q.pos===t.id)&&!s.activities.some(q=>q.level===level&&q.pos===t.id)&&!s.monsters.some(n=>n.level===level&&n.pos===t.id));
  if(!rooms.length)continue;const room=rooms[fishHash(s.seed,'activity:'+kind)%rooms.length];
  s.activities.push({kind,level,pos:room.id,id:kind+':'+level+':'+room.id,sessions:{}});return;
 }};
 if(s.forest){place('hunt',[s.forest.level]);if(!s.activities.some(q=>q.kind==='chance'))place('chance',[s.forest.level,1]);}
 else place('chance',[1]);
 place('maze',[2,3,1]);if(!s.activities.some(q=>q.kind==='darts'))place('darts',s.forest?[s.forest.level,3,1]:[3,1]);
}
const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
// Seeded depth-first maze; all nine cells are reachable, and each edge has its reciprocal.
export function makeMaze(seed,key){const edges=Array.from({length:9},()=>Array(4).fill(false)),seen=new Set([0]);function visit(i){const order=[0,1,2,3].sort((a,b)=>fishHash(seed,key+':'+i+':'+a)-fishHash(seed,key+':'+i+':'+b));for(const d of order){const [dx,dy]=dirs[d],x=i%3+dx,y=Math.floor(i/3)+dy,n=y*3+x;if(x<0||x>2||y<0||y>2||seen.has(n))continue;seen.add(n);edges[i][d]=true;edges[n][(d+2)%4]=true;visit(n);}}visit(0);return edges;}
const here=(s,p)=>{const a=questAnchor(s,p,'activity');return a&&s.activities?.find(q=>q.level===a.level&&q.pos===a.pos);};
const fresh=()=>({phase:'ready',position:0,facing:1,attempts:0,message:'Choose an action to begin.'});
const session=(s,q,p)=>inActivityParty(s,p,q)?(q.partySession??fresh()):(q.sessions[p.id]??fresh());
const unavailable=(s,q,p)=>questMembership(s,p.id)!==questKey('activity',q)&&s.players.some(x=>questMembership(s,x.id)===questKey('activity',q));
const finished=(q,a,p,group)=>!!q.claimedPlayers?.[p.id]||(group&&a.phase==='won'&&!a.contributors?.includes(p.id));

export function activityActions(s,p,{canReceive=()=>true}={}){
 const q=here(s,p);if(!q||p.bot||p.jailTurns)return [];const a=session(s,q,p),out=[],group=inActivityParty(s,p,q);if(unavailable(s,q,p)||finished(q,a,p,group))return [];
 if(a.phase==='won'){if(canReceive(p,catalog[q.kind].reward))out.push({kind:'activity-claim'});return out;}
 if(a.phase==='done')return out;
 if(q.kind==='hunt'){
  if(a.phase==='ready'&&a.attempts<2)out.push({kind:'activity-hunt-search'});
  if(a.phase==='tracked')for(let to=0;to<3;to++)out.push({kind:'activity-hunt-follow',to});
 }else if(q.kind==='chance')out.push({kind:'activity-chance-roll'},{kind:'activity-chance-coin',to:0},{kind:'activity-chance-coin',to:1});
 else if(q.kind==='darts'){for(let to=0;to<3;to++)out.push({kind:'activity-dart-throw',to});}
 else makeMaze(s.seed,q.id)[a.position].forEach((open,to)=>{if(open)out.push({kind:'activity-maze-step',to});});
 return out;
}
export function applyActivity(s,p,action,io){
 if(!activityActions(s,p,io).some(a=>a.kind===action.kind&&a.to===action.to))throw Error('Invalid activity move.');
 const q=here(s,p),a=session(s,q,p),group=inActivityParty(s,p,q);if(group)q.partySession=a;else q.sessions[p.id]=a;if(action.kind!=='activity-claim'){a.contributors??=[];if(!a.contributors.includes(p.id))a.contributors.push(p.id);}
 const r={message:'',item:null};
 if(action.kind==='activity-claim'){const item=catalog[q.kind].reward;if(!io.receive(p,item))throw Error('No space for reward.');(q.claimedPlayers??={})[p.id]=true;if(!group){a.phase='done';a.message='Your earned reward has been collected.';}r.item=item;}
 else if(q.kind==='hunt'){
  if(action.kind==='activity-hunt-search'){a.attempts++;const trait=chance(s,q.id+':'+(group?'party':p.id)+':quarry:'+a.attempts);a.trail=Math.floor(chance(s,q.id+':'+(group?'party':p.id)+':trail:'+a.attempts)*3);a.caution=trait;a.phase='tracked';a.message='Fresh tracks lead toward '+['the reeds','the cedar','the clearing'][a.trail]+'. Choose which trail to follow.';}
  else{const willing=a.caution<.8&&action.to===a.trail,success=willing&&chance(s,q.id+':'+(group?'party':p.id)+':follow:'+a.attempts)<.72;
   a.phase=success?'won':a.attempts<2?'ready':'done';a.message=success?'The woodland hunt yielded provisions.':willing?'The quarry slipped away.':'The animal chose to flee.';}
 }else if(q.kind==='chance'){
  const seed=q.id+':'+(group?'party':p.id),coin=action.kind==='activity-chance-coin';
  if(coin){a.coinFace=chance(s,seed+':coin')<.5?'Heads':'Tails';a.coinCall=action.to===0?'Heads':'Tails';a.phase=a.coinFace===a.coinCall?'won':'done';a.message=a.coinFace+'! You called '+a.coinCall+'.';}
  else{a.roll=1+Math.floor(chance(s,seed+':roll')*6);a.phase=a.roll>=5?'won':'done';a.message='You rolled '+a.roll+'.';}
  a.outcome=a.phase==='won'?'win':'loss';
  if(a.outcome==='win'){const prize=catalog[q.kind].reward;if(io.receive(p,prize)){(q.claimedPlayers??={})[p.id]=true;if(!group)a.phase='done';r.item=prize;a.message+=' A small gift is yours!';}else a.message+=' You won! Your gift is reserved until you have room.';}
  else a.message+=' Better luck next time.';
 }
 else if(q.kind==='darts'){a.attempts++;const probability=[.93,.70,.45][action.to],points=[3,6,10][action.to],hit=chance(s,q.id+':'+(group?'party':p.id)+':dart:'+a.attempts)<probability;a.score=(a.score??0)+(hit?points:0);a.message=hit?'Dart scored '+points+'.':'Dart missed.';if(a.attempts>=3){a.phase=a.score>=12?'won':'done';a.message+=' Final score: '+a.score+'.';}}
 else {const [dx,dy]=dirs[action.to];a.position+=dy*3+dx;a.facing=action.to;a.attempts++;if(a.position===8){a.phase='won';a.message='You found the labyrinth exit.';}else a.message='Find the exit by exploring the open passages.';}
 r.message=a.message;return r;
}
export function publicActivity(s,p){
 const q=here(s,p);if(!q)return null;const a=session(s,q,p),group=inActivityParty(s,p,q),done=finished(q,a,p,group);
 return {id:q.id,kind:q.kind,title:q.title||catalog[q.kind].title,phase:done?'done':a.phase,message:done&&!q.claimedPlayers?.[p.id]?'This quest reward is already collected or you did not contribute.':a.message,roll:a.roll,coinFace:a.coinFace,coinCall:a.coinCall,outcome:a.outcome,score:a.score??0,attempts:a.attempts,scoreboard:q.kind==='darts'&&questMembership(s,p.id)===questKey('activity',q)?s.players.filter(x=>questMembership(s,x.id)===questKey('activity',q)).map(x=>({name:x.name,score:session(s,q,x).score??0})):[],position:a.position,facing:a.facing,trail:a.phase==='tracked'?a.trail:null,
  ...(q.kind==='maze'?{open:makeMaze(s.seed,q.id)[a.position]}:{}),...(!done&&a.phase==='won'?{reward:{...catalog[q.kind].reward}}:{})};
}
