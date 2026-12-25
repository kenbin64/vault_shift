// A relative readiness score influences choices, never creates a new legal move.
export function readiness(n){
 const health=n.hp/Math.max(1,n.maxHp)
 const stamina=Math.min(1,n.energy/12)
 const force=Math.min(1,n.strength/8)
 return .36*health+.18*stamina+.22*force+.24*n.courage
}
export function completeStats(n){
 n.maxHp??=n.hp??8;n.hp??=n.maxHp
 n.strength??=4;n.maxStrength??=n.strength
 n.energy??=12;n.courage??=.5;n.aggression??=.35
 return n
}
export function willFight(n,opponent){
 const danger=Math.min(1,(opponent?.strength??10)/20)
 return n.hp>0&&readiness(n)+.16*n.aggression>=.39+.22*danger
}
export function supportPower(s,p,crew){
 const target=s.monsters.find(n=>n.level===p.level&&n.pos===p.pos&&n.disposition==='active')
 return crew.filter(n=>willFight(n,target)).length
}
export function guests(seed,names){
 return names.map((name,i)=>completeStats({name,id:'dancer-'+i,hp:7+i,strength:3+i,
  courage:.25+((seed+i*31)%60)/100,aggression:.05,energy:9+i%4}))
}
// Evaluate danger from the character's own position. A lost fight does not require death.
export function survivalChoice(n,{support,opposition,escape,canJoin,losses}){
 const vitality=readiness(n)
 const confidence=.32+vitality+.28*n.courage+.12*n.aggression+.32*support
 const threat=.5*opposition+.42*losses+.38*(1-n.hp/n.maxHp)
 if(threat<=confidence)return 'hold'
 if(canJoin&&(n.defectBias??0)>.52&&(!n.loyal||threat>confidence+.32))return 'defect'
 return escape?'flee':'yield'
}
export function reluctance(n){
 const caution=1-(n.social??n.curiosity??.5)
 return Math.round(100*(.32*caution+.38*n.aggression+.18*n.courage+.12*readiness(n)))
}
