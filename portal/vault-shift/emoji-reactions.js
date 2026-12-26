const generic=[
 ['thumbs-down','\uD83D\uDC4E','No'],['shrug','\uD83E\uDD37','Unsure'],
 ['thumbs-up','👍','Well played'],['applause','👏','Bravo'],['laugh','😄','Amused'],
 ['surprised','😮','Surprised'],['thinking','🤔','Thinking'],['oops','😅','Oops'],
 ['sad','😢','Disappointed'],['heart','❤️','Support'],['wave','👋','Hello'],
 ['party','🎉','Celebration'],['fire','🔥','Amazing'],['shake','🤝','Agreed']
];
const themes={
 Human:[['human-crown','👑','Royal ambition'],['human-star','⭐','Great work']],
 Elf:[['elf-leaf','🍃','Elven approval'],['elf-sparkle','✨','Elven magic']],
 Dwarf:[['dwarf-hammer','🔨','Dwarven approval'],['dwarf-mountain','⛰️','Mountain strength']],
 Wizard:[['wizard-orb','🔮','Wizard wisdom'],['wizard-wand','🪄','Wizard magic']],
 Halfling:[['halfling-mushroom','🍄','Halfling cheer'],['halfling-tea','☕','Time for tea']]
};
const all=[...generic,...Object.values(themes).flat()];
const dictionary=new Map(all.map(([id,glyph,label])=>[id,Object.freeze({id,glyph,label})]));
export const REACTION_COOLDOWN_MS=1500;
export const reactionOptions=race=>[...generic,...(themes[race]||[])].map(([id])=>dictionary.get(id));
export const reactionDefinition=id=>typeof id==='string'?dictionary.get(id):undefined;
export const validReaction=(race,id)=>reactionOptions(race).some(x=>x.id===id);
