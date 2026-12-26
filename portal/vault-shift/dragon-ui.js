/** The Dragon is defeated by HP damage; the quest kit remains a prerequisite. */
export const isRedDragon=n=>n?.appearance==='dragon'||n?.name==='Red Dragon';
export function attackCaption(target,actor){
 const role=typeof actor==='string'?actor:actor?.role,magic=['mage','healer'].includes(role);
 if(isRedDragon(target))return magic?'Channel Dragon Lance ritual':'Strike Red Dragon with Lance';
 return (magic?(typeof actor==='object'&&actor.mana===0?'Dagger strike on ':'Cast spell on '):'Attack ')+(target?.name||'enemy');
}
export function dragonProgress(player,status){
 const shield=player.shield?player.shieldIntegrity??(5+player.shield*4):0,missing=[];
 if(!player.lance)missing.push('Dragon Lance');if(!player.fireMail)missing.push('fire-resistant armor');if(shield<=0)missing.push('usable shield');
 return {hp:status?.hp,maxHp:status?.maxHp,hits:status?.hits,shield,missing,ready:missing.length===0,complete:!!status?.defeated||status?.hp===0};
}
export function dragonSummary(player,status){
 const s=dragonProgress(player,status);
 if(s.complete)return 'Red Dragon defeated: 0/'+s.maxHp+' HP. Seek stairs to the castle.';
 return 'Red Dragon: '+(Number.isFinite(s.hp)?s.hp+'/'+s.maxHp+' HP':'HP unknown until encountered')+'. '+(s.ready?'Ready to use the Dragon Lance.':'Need '+s.missing.join(', ')+'.')+' | Shield: '+s.shield+(s.shield<=0?' (reforge or equip a spare)':'')+(player.fireMail?' | Fire armor: '+(player.fireMailCondition??36)+'/36':'')+(status&&Number.isInteger(status.fireBreath)?' | Dragon breath: '+(status.fireBreath?'ready':'recharging'):'');
}
