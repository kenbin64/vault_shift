import test from 'node:test';
import assert from 'node:assert/strict';
import {createCourtGuests,courtChoices,courtClaimed,courtPassage,courtNeedsMask,publicCourt,invite,finishCourtDance,resetCourtAttempts,duration} from '../court.js';
const setup=seed=>{const p={id:'p',mask:3,bot:false,xp:200},q={id:'q',mask:3,bot:false};return [{guests:createCourtGuests(seed),players:[p,q]},p,q];};
test('seeded male and female holders change across games, deterministic; public data contains no hidden flag',()=>{
 const seen=new Set();for(let seed=1;seed<=200;seed++){const [s,p]=setup(seed);assert.deepEqual(s.guests,createCourtGuests(seed));const holders=s.guests.filter(g=>g.jewelHolder);assert.equal(holders.length,2);assert.deepEqual(holders.map(g=>g.sex).sort(),['Female','Male']);holders.forEach(g=>seen.add(g.id));assert.deepEqual(s.guests.filter(g=>g.questionSuspicious).map(g=>g.sex).sort(),['Female','Female','Male','Male']);assert.ok(s.guests.every(g=>!g.jewelHolder||!g.questionSuspicious));assert.doesNotMatch(JSON.stringify(publicCourt(s,p)),/jewelHolder|jewelGiven|questionSuspicious|recognition|suspicion":/);}
 assert.equal(seen.size,8);
});
test('wrong accepted dance does not claim jewel and cannot repeat same invitation; full mask guarantees eventual find',()=>{
 for(let seed=1;seed<=200;seed++){const [s,p]=setup(seed);const holder=s.guests.findIndex(g=>g.jewelHolder);const order=s.guests.map((g,i)=>i).filter(i=>!s.guests[i].jewelHolder).concat(holder);
 for(const i of order){assert.equal(invite(s,p,i,0),true);assert.equal(finishCourtDance(s,p,duration-1),false);assert.equal(finishCourtDance(s,p,duration),true);assert.equal(!!p.jewel,i===holder);assert.equal(!!p.danced,i===holder);assert.equal(courtChoices(s,p).some(a=>a.to===i),false);}
 assert.equal(courtClaimed(s),true);assert.equal(courtChoices(s,p).length,0);}
});
test('two world jewels; each distinct guest can award one to a separate eligible player',()=>{
 const [s,p,q]=setup(7),holder=s.guests.findIndex(g=>g.jewelHolder),other=s.guests.findIndex((g,i)=>g.jewelHolder&&i!==holder);
 assert.equal(invite(s,p,holder,0),true);assert.equal(invite(s,q,holder,0),false);
 assert.equal(invite(s,q,other,0),true);assert.equal(finishCourtDance(s,p,duration),true);assert.equal(finishCourtDance(s,q,duration),true);
 assert.equal(p.jewel,true);assert.equal(q.jewel,true);assert.equal(q.danced,true);assert.equal(s.guests.filter(g=>g.jewelGiven).length,2);assert.equal(courtChoices(s,q).length,0);
});
test('all eight exhausted at cheap mask directs player to upgrade even if wrong dances accepted',()=>{
 for(let seed=1;seed<=100;seed++){const [s,p]=setup(seed);p.mask=1;
 for(let i=0;i<8&&!courtClaimed(s);i++){invite(s,p,i,0);if(p.dance)finishCourtDance(s,p,duration);}
 if(!courtClaimed(s)){assert.equal(courtNeedsMask(p),true);resetCourtAttempts(p);p.mask=3;assert.equal(courtNeedsMask(p),false);assert.equal(courtChoices(s,p).length,8);}}
});
test('invalid and repeated invitations do not mutate',()=>{const [s,p]=setup(5);const before=JSON.stringify(s);assert.equal(invite(s,p,12,0),false);assert.equal(finishCourtDance(s,p,duration),false);assert.equal(JSON.stringify(s),before);invite(s,p,0,0);const during=JSON.stringify(s);assert.equal(invite(s,p,1,0),false);assert.equal(JSON.stringify(s),during);});
test('recognition and suspicion vary independently; learned ornament clue points to true holder',()=>{const manners=new Set();let found=0;for(let seed=1;seed<=100;seed++){const [s,p]=setup(seed);p.mask=1;for(const g of publicCourt(s,p).guests)manners.add(g.manner);p.mask=3;const h=s.guests.find(x=>x.jewelHolder);for(let i=0;i<8;i++){if(s.guests[i].jewelHolder||s.guests[i].recognition<=.62)continue;invite(s,p,i,0);finishCourtDance(s,p,duration);assert.ok(p.ballMessage.includes(h.ornament));found++;}} assert.equal(manners.size,3);assert.ok(found>100);});

test('shared royal jewel unlocks onward passage for masked bystanders and removes stale upgrade requirement',()=>{
 const [s,p,q]=setup(7),holder=s.guests.findIndex(g=>g.jewelHolder);
 q.mask=1;q.courtAttempted=[0,1,2,3,4,5,6,7];
 assert.equal(courtPassage(s,q),false);assert.equal(courtNeedsMask(q,s),true);
 invite(s,p,holder,0);finishCourtDance(s,p,duration);
 assert.equal(courtPassage(s,q),true);assert.equal(courtNeedsMask(q,s),false);assert.equal(courtChoices(s,q).length,0);
 q.mask=0;assert.equal(courtPassage(s,q),false);assert.equal(courtNeedsMask(q,s),true);
});
