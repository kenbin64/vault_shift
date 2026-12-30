/** Realm soundtrack is presentation only; never modifies a game turn or consumes tokens. */
export function musicScene(game,viewer,speech,guardQuote){
 const p=game?.players?.find(x=>x.id===viewer);
 if(!p)return 'title';
 const local=n=>n.hp>0&&n.level===p.level&&n.pos===p.pos;
 const inMelee=!p.jailTurns&&(p.guardEncounter?.phase==='fight'||guardQuote?.phase==='fight'||
   game.monsters?.some(n=>local(n)&&(p.monsterThreats?.includes(n.id)||n.type==='boss'&&n.disposition!=='subdued')));
 if(inMelee)return 'battle';
 if(speech?.canDismiss&&speech.speaker==='fairy-queen')return 'fairy';
 return p.level===game.forest?.level||p.level===game.homeTerritoryLevel?'forest':p.level<3?'dungeon':'castle';
}
export class RealmMusic {
 constructor(tracks,chuckle){this.tracks=tracks;this.chuckle=chuckle;this.scene=null;this.chuckling=false;this.fade=null;this.chuckleTimer=null;for(const audio of Object.values(tracks)){audio.loop=true;audio.volume=0;}chuckle.volume=.31;}
 startChuckle(){if(!this.chuckling)return;this.chuckle.currentTime=0;this.chuckle.play().catch(()=>{});}
 sync(scene,music,effects,paused=false){
  const target=music&&!paused?scene:null,wantsChuckle=scene==='fairy'&&effects&&!paused;
  if(wantsChuckle!==this.chuckling){this.chuckling=wantsChuckle;clearInterval(this.chuckleTimer);if(wantsChuckle){this.startChuckle();this.chuckleTimer=setInterval(()=>this.startChuckle(),11000);}else{this.chuckle.pause();this.chuckle.currentTime=0;}}
  if(target===this.scene){const audio=this.tracks[target];if(audio?.paused)audio.play().catch(()=>{});return;}
  this.scene=target;clearInterval(this.fade);const incoming=this.tracks[target],from=Object.entries(this.tracks).map(([key,audio])=>({key,audio,volume:audio.volume}));
  if(incoming){incoming.play().catch(()=>{});}
  let tick=0;this.fade=setInterval(()=>{tick++;const fraction=Math.min(1,tick/8);for(const {key,audio,volume} of from){const goal=key===target?(key==='fairy'?.29:.38):0;audio.volume=volume+(goal-volume)*fraction;if(fraction===1&&key!==target)audio.pause();}if(fraction===1)clearInterval(this.fade);},35);
 }
}