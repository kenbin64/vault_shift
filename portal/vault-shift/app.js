import {openModal,activeModal,releaseModalPriority} from './modal-stack.js';
import {installPrivateMap,updatePrivateMap,visitedMapLevels} from './private-map.js';
import {RealmMusic,musicScene} from './realm-music.js';
import {finishStartup,failStartup} from './startup-splash.js';
import {DialoguePager} from './dialogue-pager.js';
import {ReactionHud} from './reaction-ui.js';
import {renderTurnWatch} from './turn-watch-ui.js';
import {DicePrompt, annotatedAction, diceResult, graphic as lootDiceGraphic} from './dice-prompt.js';
import {BattleScene} from './battle-scene.js';
import {setupCampaignControls,renderCampaign,receiveResumeKey} from './campaign-ui.js';
import {showQuestInvitation} from './quest-party-ui.js';
import {showActivity} from './activity-ui.js';
import {showRiverFishing} from './river-fishing-ui.js';
import {previewCharacter,setupCharacterPicker,currentAppearance,currentCharacter,characterCanStart,markCharacterStarted,resetCharacterWizard,rememberResumedAppearance} from './character-picker.js';
import {characterPortrait} from './wooden-adventurer.js';
import {PLAYER_COLORS,COLOR_NAMES,avatarKey} from './player-colors.js';
import {RACE_ROLES} from './races.js';
import {showForestTrial} from './forest-trial-ui.js';
import {attackCaption,isRedDragon,dragonSummary} from './dragon-ui.js';
import {showSideChallenge,openSideChallenge} from './side-challenge-ui.js';
import {showArmorer,showDice,companyMenu,courtActions,showRing,showStone,showKit,gateChoices} from './ring-ui.js';
import {GameEffects} from './sound.js';
import {renderActionDrilldown} from './action-drilldown.js';
import {renderStock,renderQuoteControls,renderAllyRequest} from './merchant-ui.js';
import {Inspection} from './inspection.js';
import {AcquisitionScene} from './acquisition.js';
import {contextActions,contextualPersonActions,dialogueAction,canConverse} from './context-actions.js';
import {interactionCategory} from './interaction.js';
import {setupLocker,locker,refreshLocker,details,lootNotice,showRevealedItems,counts} from './locker.js';
import {DungeonView} from './view.js';
import {canFocusPlayer,canUseCharacterView,resolveFocusPlayer,resolveTurnFocus} from './player-focus.js';
import {DIRECTIONS,coordinates,edge,heading,chamberNeighbor} from './hex.js';
const $=id=>document.getElementById(id);
const dialoguePager=new DialoguePager($('dialogue-copy'),$('dialogue-prev'),$('dialogue-next'),$('dialogue-page'));
const view=new DungeonView($('scene'),pick);
const reactionHud=new ReactionHud(send,view);
const effects=new GameEffects($('effects-toggle'));
const acquisitions=new AcquisitionScene(view,$('acquisition-scene'),effects);view.acquisitionScene=acquisitions;
let rewardNotice,prizeSignature='',rewardTimer;
function flashReward(events,code){const cue=(events||[]).filter(e=>e.cue==='loot'||e.cue==='victory').at(-1);if(!cue)return;const key=code+':'+cue.id;if(key===prizeSignature)return;prizeSignature=key;if(!rewardNotice){rewardNotice=document.createElement('div');rewardNotice.id='reward-fanfare';rewardNotice.setAttribute('role','status');document.querySelector('.view').append(rewardNotice);}rewardNotice.textContent='â˜… Reward earned! â˜…';rewardNotice.hidden=false;clearTimeout(rewardTimer);rewardNotice.classList.remove('reward-flash');void rewardNotice.offsetWidth;rewardNotice.classList.add('reward-flash');rewardTimer=setTimeout(()=>rewardNotice.hidden=true,2200);}
let rotateMode=false,turnTokenArmed=false,focusPlayerId=null,characterViewActive=false,focusCameraPending=false,focusCameraFresh=true;
let drawerUI=null,lastOfferSignature='',contextDialog=null;
let newCharacterPending=null;
let followup=null, menuOwner=null, menuTarget=null, matchEvents=[], activeSpeech=null, guardQuote=null, closedGuardQuote=null, bribePrompt=false;
let socket,ready=false,connected=false,game=null,room=null,you=null,legal=[],level=0,selected=null,interaction=null,pending=false,autoStarted=false,showMoves=false,lastClueCount=0;
const battleScene=new BattleScene(view,{openModal,getLegal:()=>mayAct()?legal:[],getViewer:()=>you,describe:a=>describe(a),choose:a=>act(a)});
const dicePrompt=new DicePrompt(()=>{renderActions();renderInteractionDeck();renderGuardChoices();},(report,close)=>battleScene.content(report,close),()=>battleScene.camera.stop());
const inspection=new Inspection($('scene').parentElement,(target)=>pick(target),()=>!!game&&!activeSpeech&&!pending&&$('scene-context').hidden&&$('acquisition-scene').hidden);view.inspection=inspection;
const params=new URLSearchParams(location.search);
let floorNames=['Sixfold Lock','Warden','Red Dragon','Gate hall','Masquerade','Throne room','Enchanted Forest'];
const roleLabels={warrior:'Warrior',rogue:'Light-footed rogue',mage:'Magic user',healer:'Healer'};
const el=(tag,text,cls)=>{const node=document.createElement(tag);node.textContent=text;if(cls)node.className=cls;return node;};
const descriptions={warrior:'Warrior Â· direct martial combat',rogue:'Light-footed rogue Â· stealth, light blade',mage:'Magic user Â· ranged spell',healer:'Healer Â· restorative magic'};
function raceOptions(){const old=$('role').value,roles=RACE_ROLES[$('race').value]||RACE_ROLES.Human;$('role').replaceChildren(...roles.map(role=>{const o=el('option',descriptions[role]);o.value=role;return o;}));$('role').value=roles.includes(old)?old:roles[0];}
$('race').onchange=()=>{raceOptions();previewCharacter();};$('role').onchange=previewCharacter;$('player-color').onchange=previewCharacter;PLAYER_COLORS.forEach((color,i)=>{const o=el('option',COLOR_NAMES[i]);o.value=color;$('player-color').append(o);});raceOptions();setupCharacterPicker(raceOptions);
const cellName=i=>{const {r,c}=coordinates(i),t=game?.boards?.[level]?.[i];return t?.discovered&&t.villageTitle?t.villageTitle:'R'+(r+1)+' C'+(c+1);};
function status(s,error=false){$('status').textContent=s;$('status').classList.toggle('error',error);}
function send(data){
  if(data.type==='create'||data.type==='join'||data.type==='resume'){
    if(!ready){status('Dungeon assets are not ready.',true);return;}
    if(data.type==='join'||data.type==='resume'){data.code=data.code.toUpperCase();if(!/^[0-9A-F]{10}$/.test(data.code)){$('lobby-status').textContent='Enter the ten-character invitation code.';return;}}
    connect(data);return;
  }
  if(!connected||!ready){status('Game connection or assets are not ready.',true);return;}
  socket.send(JSON.stringify(data));
}
function setFocusPlayer(id){
  if(!game||!canFocusPlayer(game,you,id))return;
  const target=resolveFocusPlayer(game,you,id);if(!target||target.id!==id)return;
  focusPlayerId=target.id;characterViewActive=false;level=target.level;selected={tile:target.pos};interaction=null;
  focusCameraPending=true;focusCameraFresh=true;render();
}
function syncPlayerFocus(previousTurnId,previousPlayers){
  const active=game?.players?.[game.turn];if(!active)return;
  const turnChanged=previousTurnId!==active.id;
  let reset=turnChanged||!focusPlayerId;
  if(reset){focusPlayerId=active.id;characterViewActive=false;}
  if(characterViewActive&&(game.phase!=='playing'||active.id!==you)){characterViewActive=false;focusPlayerId=active.id;reset=true;}
  let target=resolveTurnFocus(game,you,previousTurnId,focusPlayerId);
  if(!target)return;
  if(target.id!==focusPlayerId){focusPlayerId=active.id;characterViewActive=false;target=resolveFocusPlayer(game,you,focusPlayerId);reset=true;}
  const previous=previousPlayers.find(player=>player.id===target.id);
  const moved=!previous||previous.level!==target.level||previous.pos!==target.pos;
  if(reset||moved){
    if(previous&&target.id===you&&previous.level===target.level&&view.level===target.level){
      const traveling=previousPlayers.filter(old=>old.level===previous.level&&old.pos===previous.pos&&game.players.some(next=>next.id===old.id&&next.level===target.level&&next.pos===target.pos)).map(old=>old.id);
      view.anchorParty(traveling);
    }
    level=target.level;selected={tile:target.pos};interaction=null;focusCameraPending=true;focusCameraFresh=reset||!previous;
  }
}
function lobbyAction(solo){
  if(!characterCanStart()){$('lobby-status').textContent='Create a new character or load an unused draft before starting a new campaign.';return;}
  newCharacterPending=currentCharacter();
  const name=$('name').value.trim();
  if(!name){$('lobby-status').textContent='Enter your adventurer name.';return;}
  send({type:'create',name,role:$('role').value,race:$('race').value,sex:$('sex').value,color:$('player-color').value,appearance:currentAppearance(),mode:$('mode').value,max:Number($('max').value),solo,lobbyReady:true});
}
function maybeDemo(){
  if(params.get('demo')==='1'&&ready&&!autoStarted){
    autoStarted=true;$('max').value='2';lobbyAction(true);
  }
}
function connect(initial){
  if(socket)socket.close();
  const code=['join','resume'].includes(initial.type)?initial.code:Array.from(crypto.getRandomValues(new Uint8Array(5)),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
  const next=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/vault-shift/socket/'+code);
  socket=next;connected=false;$('lobby-status').textContent='Connecting to the roomâ€¦';
  socket.onopen=()=>{if(socket!==next)return;connected=true;$('network').textContent='SOCKET READY';next.send(JSON.stringify(initial));};
  socket.onmessage=e=>{
    if(socket!==next)return;
    const m=JSON.parse(e.data);
    if(m.type==='quest-invite'){showQuestInvitation(m,()=>{if(!m.token)return;awaitingQuestInvite=true;send({type:'quest-membership',invite:m.token});});return;}
    if(m.type==='social-question'){reactionHud.receiveQuestion(m);if(!$('social-question-panel').hidden)drawerUI?.open('header');return;}
    if(m.type==='social-answer'){reactionHud.receiveAnswer(m);return;}
    if(m.type==='social-error'){reactionHud.error(m);return;}
    if(m.type==='social-closed'){reactionHud.closeQuestion(m);return;}
    if(m.type==='reaction'){reactionHud.receive(m);return;}
    if(m.type==='reaction-error'){reactionHud.error(m);return;}
    if(m.type==='resume-key'){receiveResumeKey(m);campaignView();return;}
    if(m.type==='state'){
      pending=false;
      if(game?.revision!==m.game?.revision||room?.code!==m.room?.code)closeContext();
      const previousRemoteQuest=game?.remoteQuest;const previous=game?.players.find(p=>p.id===you);
      const previousTurnId=game?.players?.[game.turn]?.id;
      const previousAllies=game?.alliedIds||[];
      const previousPlayers=game?.players||[];
      const changed=game?.revision!==m.game?.revision||room?.code!==m.room?.code;if(changed)turnTokenArmed=false;room=m.room;game=m.game;if(game)game.clockOffset=(m.serverTime||Date.now())-Date.now();you=m.you;legal=m.legal||[];matchEvents=m.events||[];activeSpeech=m.speech||null;tradePrompt=m.tradePrompt||null;lootClaimPrompt=m.lootClaimPrompt||null;guardQuote=m.guardQuote||null;
      // Co-located players are already in the viewer's hex. Reconstruct only this known
      // local position for drawing/trading without exposing remote inactive coordinates.
      if(game){
        const self=game.players.find(p=>p.id===you);
        if(self)for(const other of game.players)if(other.coLocated&&other.pos===null){other.pos=self.pos;other.level=self.level;}
      }
      if(game?.phase==='playing'&&initial.type==='resume'&&!previous){const self=game.players.find(p=>p.id===you);if(self)rememberResumedAppearance(self,room.code);}
      if(game?.phase==='playing'&&newCharacterPending&&room?.code&&game.players.some(p=>p.id===you)){markCharacterStarted(newCharacterPending,room.code);newCharacterPending=null;}
      if(!guardQuote||activeSpeech?.speaker===guardQuote.target&&activeSpeech.canDismiss){closedGuardQuote=null;bribePrompt=false;}
      dicePrompt.state(diceContext(), diceResult(game,you));
      battleScene.update(game?.battleReport,room?.code);
      if(game)syncPlayerFocus(previousTurnId,previousPlayers);
      else{focusPlayerId=null;characterViewActive=false;focusCameraPending=false;}
      render();view.receiveVisualCues(m.visualCues,room?.code,game?.revision,you);if((awaitingQuestInvite||game?.remoteQuest&&!previousRemoteQuest)&&game){const type=game.remoteQuest||(game.activity?.party?.joined?'activity':game.riverFishing?.party?.joined?'fish':game.sideChallenge?.party?.joined?'puzzle':null);if(type){awaitingQuestInvite=false;const button=$(type==='fish'?'river-fishing-open':type==='puzzle'?'side-challenge-open':'activity-open');if(button&&!button.hidden)button.click();}}for(const answer of m.consultations||[])reactionHud.receiveConsultation(answer,game);view.showSpeech(m.speech??null);effects.updates(m.sounds,room?.code,!!m.acquired?.length);flashReward(m.sounds,room?.code);acquisitions.update(m.acquired,room?.code,m.speech);
      if(!game||room?.code!==followup?.code)followup=null;
      if(followup&&!activeSpeech&&game.players[game.turn]?.id===you){
        const {speaker}=followup;followup=null;
        if(legal.some(a=>a.target===speaker)&&$('acquisition-scene').hidden)pick({actor:speaker});
      }
      if(game&&previous&&view.models.size)lootNotice(previous,game.players.find(p=>p.id===you),view.portraits(),game,you);
      if(game){
        const currentAllies=game.alliedIds||[],joined=currentAllies.filter(id=>!previousAllies.includes(id)),left=previousAllies.filter(id=>!currentAllies.includes(id));
        const notice=$('alliance-notice');
        if(joined.length){notice.hidden=false;notice.classList.remove('separated');notice.textContent='Alliance formed with '+joined.map(id=>game.players.find(p=>p.id===id)?.name||'adventurer').join(', ')+'. Reunite in the same hex to share explored rooms.';}
        else if(left.length){notice.hidden=false;notice.classList.add('separated');notice.textContent='Alliance ended with '+left.map(id=>previousPlayers.find(p=>p.id===id)?.name||'adventurer').join(', ')+'. '+(currentAllies.length?'Only your and remaining alliesâ€™ explored rooms are visible.':'Only rooms you personally explored are visible.');}
        else if(!previous)notice.hidden=true;
      }else $('alliance-notice').hidden=true;
    }else if(m.type==='error'){dicePrompt.error(m.message);awaitingQuestInvite=false;pending=false;$('dialogue-done').disabled=false;status(m.message,true);$('lobby-status').textContent=m.message;$('waiting-status').textContent=m.message;renderActions();renderGuardChoices();renderProposals();campaignView();}
    else if(m.type==='left'){view.clearVisualCues();resetCharacterWizard();battleScene.reset();dicePrompt.reset();newCharacterPending=null;closeContext();view.showSpeech(null);acquisitions.update([],null,false);matchEvents=[];activeSpeech=null;guardQuote=null;closedGuardQuote=null;effects.updates([],null,false);room=null;game=null;legal=[];you=null;pending=false;lootClaimPrompt=null;$('alliance-notice').hidden=true;render();if(m.reason)$('lobby-status').textContent=m.reason;}
  };
  socket.onclose=()=>{if(socket!==next)return;view.clearVisualCues();connected=false;battleScene.reset();dicePrompt.reset();pending=false;$('network').textContent='DISCONNECTED';status('Disconnected. Open Campaign or return to a saved campaign to reconnect.',true);campaignView();};
  socket.onerror=()=>{if(socket===next){$('lobby-status').textContent='Could not connect to the room. Try again.';status('Could not connect to game host.',true);}};
}
function rosterCards(players){
 return players.map(p=>{
   const card=el('div','','player');card.dataset.playerId=p.id;card.style.setProperty('--player-color',p.color||'#f5ca76');card.style.borderLeftColor=p.color||'#f5ca76';
   if(game?.players[game.turn].id===p.id)card.classList.add('active');
   const images=view.models.size?view.portraits():{};
   const portrait=el('img','','portrait');portrait.alt=(p.race||'Human')+' '+p.role;portrait.src=characterPortrait(p);card.append(portrait);
   const main=el('div','','player-main');main.append(el('strong',p.name+(p.id===you?' (you)':'')),el('small',(p.race||'Human')+' '+roleLabels[p.role]+(p.bot?' Â· AI':'')));
   if(game){const hp=el('div','','hp');const bar=el('div','');bar.style.width=100*p.hp/p.maxHp+'%';hp.append(bar);main.append(hp,el('small',p.hp+'/'+p.maxHp+' HP'));
     if(p.id===you){const items=el('button','Items','locker-button');items.title='Wallet and items';items.onclick=e=>{e.stopPropagation();locker(p,images,game,you);};card.append(items);card.classList.add('own-card');}
      card.title=canFocusPlayer(game,you,p.id)?'Double-click to focus this playerâ€™s hex':'This playerâ€™s location is private unless active or allied';card.ondblclick=()=>setFocusPlayer(p.id);}
   card.append(main);return card;
 });
}
function renderGuardChoices(){
 const panel=$('guard-choices');panel.replaceChildren();
 const quote=guardQuote?.target!==closedGuardQuote?guardQuote:null;
 const p=game?.players.find(x=>x.id===you);
 const showing=!!(quote&&p&&game.phase==='playing'&&(!activeSpeech||activeSpeech.canDismiss&&activeSpeech.speaker===quote.target));
 panel.hidden=!showing;$('dialogue-resolve').hidden=!activeSpeech&&!showing;
 $('dialogue-done').textContent=showing?'I hear thee Â· decide next turn':'So be it Â· conclude conversation';
 if(!showing)return;
 const fight=legal.find(a=>a.kind==='guard-attack'&&a.target===quote.target), offers=legal.filter(a=>a.kind==='guard-offer'&&a.target===quote.target);
 const check=label=>{const b=el('button',label);b.type='button';panel.append(b);return b;};
 if(quote.price==null)panel.append(el('small','A payment offer is no longer available for this guard.'));
 if(quote.phase!=='bribe'){const b=check(quote.phase==='fight'?'Continue fighting':'Fight doorway guard');b.disabled=!!activeSpeech||pending||!fight;b.onclick=()=>fight&&act(fight);}
 if(quote.phase==='challenge'){const clue=legal.find(a=>a.kind==='buy-information'&&a.target===quote.target),h=check('Buy information (1 relic)');h.disabled=!!activeSpeech||pending||!clue;h.title='Pay only if a useful private clue is delivered. Does not buy passage.';h.onclick=()=>clue&&act(clue);}
 if(quote.phase!=='fight'&&quote.counter!=null){
   const a=offers.find(x=>x.give===quote.counter),b=check('Accept counter: '+quote.counter+(quote.counter===1?' relic':' relics'));
   b.disabled=pending||!!activeSpeech||!a;b.onclick=()=>a&&act({...a,acceptCounter:true});
   if(!activeSpeech&&p.gold<quote.counter)panel.append(el('small','You do not have enough relics to accept the counter-offer.'));
 }
 for(const a of legal.filter(a=>a.kind==='guard-supply'&&a.target===quote.target)){const b=check('Offer '+a.give+' for passage');b.disabled=pending||!!activeSpeech;b.onclick=()=>act(a);}
 if(quote.warned)panel.append(el('small','The guard warned you: offering again risks arrest.'));
 if(quote.phase!=='fight'&&quote.price!=null&&!p.arrestGuard){
   if(!bribePrompt){const offer=check(quote.counter!=null?'Counter':quote.phase==='bribe'?'Counter':'Offer a bribe');offer.disabled=pending;offer.onclick=()=>{bribePrompt=true;renderGuardChoices();};}
   else{
     panel.append(el('small','You have '+p.gold+' relic(s). The guard may refuse.'));
     if(offers.length){
       const amount=el('select','');amount.setAttribute('aria-label','Bribe amount');
       for(const a of offers){const o=el('option',a.give+(a.give===1?' relic':' relics'));o.value=String(a.give);amount.append(o);}
       panel.append(amount);const offer=check('Confirm bribe offer');offer.disabled=pending;offer.onclick=()=>{const selected=offers.find(a=>String(a.give)===amount.value);if(selected)act(selected);};
     }
   }
 }
 if(p.arrestGuard===quote.target||quote.phase==='fight'){
   const a=legal.find(x=>x.kind==='submit-jail'&&x.target===quote.target),s=check('Surrender and go to jail');
   s.disabled=!!activeSpeech||pending||!a;s.onclick=()=>a&&act(a);
 }
 if(quote.phase!=='fight'&&!p.arrestGuard){
   const a=legal.find(x=>x.kind==='guard-withdraw'&&x.target===quote.target),stop=check(quote.phase==='bribe'?'Deny':'Walk away');
   stop.disabled=!!activeSpeech||pending||!a;stop.onclick=()=>a&&act(a);
 }
 if(quote.phase==='fight')for(const a of legal.filter(a=>(['combat-recover','guard-cast-relic'].includes(a.kind)&&a.target===quote.target)||a.kind.startsWith('equip-'))){const b=check(describe(a));b.disabled=pending||!!activeSpeech;b.onclick=()=>act(a);}
 if(quote.phase==='fight') panel.append(el('small','You chose to fight. Keep fighting or surrender before defeat.'));
 if(quote.phase==='bribe'&&!p.arrestGuard) panel.append(el('small','You made an offer. Fighting this guard is no longer an option.'));
 if(p.arrestGuard===quote.target)panel.append(el('small','The guard ordered your arrest. Escape through an available exit or submit.'));
 if(activeSpeech)panel.append(el('small','Speaking took this turn. Dismiss to decide on your next turn.'));
 else if(bribePrompt&&!p.gold)panel.append(el('small','You have no relics to offer.'));
}
function campaignView(){renderCampaign({room,game,you,connected,pending,offline:typeof socket?.exportOfflineCheckpoint==='function'});}
let openingShown=null,recoveryShown=null;
/** Purpose: create or reset a dedicated opening guide control. Arguments: id (string), guide (DOM button). Return: DOM button. */
function openingControl(id,guide){
 let b=$(id);if(!b){b=el('button','');b.id=id;b.type='button';}if(b.parentElement!==guide.parentElement)guide.after(b);
 b.hidden=true;b.onclick=null;return b;
}
/** Purpose: expose exact currently authorized portal and recovery choices. Arguments: button (DOM button), action (legal action), label (string). Return: void. */
function showOpeningControl(button,action,label){if(!action)return;button.hidden=false;button.textContent=label;button.onclick=()=>act(action);}

function renderOpening(){
 const dialog=$('opening-intro'),hint=$('opening-hint'),stage=game?.opening?.stage;
 const p=game?.players?.find(x=>x.id===you),skip=legal.find(a=>a.kind==='skip-intro');
 hint.hidden=!p||!game.opening||stage==='explore'&&p.forageBagFound;
 hint.textContent=stage==='home'?(game.opening.recovering?'Rest in thy cottage to restore health, strength and energy.':legal.some(a=>a.kind==='leave-home')?'The path is open. Click the next green hex to leave home.':'Click thy home hex to rotate it and open the trail.'):stage==='start'?'Rotate the clearing, then move to the merchant.':stage==='merchant'?'Speak to the merchant before leaving.':stage==='equipped'?'Before leaving, gather the large bag, food, water, a healing potion and spare supplies in the safe clearings. Return to the first merchant and pay one mushroom or gold piece.':stage==='cache'?'Your personal supply cache is in the foraging clearing. Collect your weapon or spell and provisions.':stage==='forage'?'First find the small bag in the foraging clearing. You can carry only two items by hand until you get it.':'';
 const guide=$('opening-action');guide.hidden=true;guide.onclick=null;
 const heal=openingControl('opening-heal',guide),home=openingControl('opening-return-home',guide),alternate=openingControl('opening-portal-alternate',guide);
 if(stage==='home'&&p&&!pending&&!activeSpeech){const action=legal.find(a=>a.kind==='rest-home')||legal.find(a=>a.kind==='leave-home')||legal.find(a=>a.kind==='rotate');if(action){guide.hidden=false;guide.textContent=action.kind==='rest-home'?'Rest at thy cottage':action.kind==='rotate'?'Turn thy home hex':'Enter next hex';guide.onclick=()=>act(action);}}
 const hub=game?.opening?.layout==='hub';if(p&&p.level===6&&(hub?[12,13,14,7,8,18]:[12,13,14,18,19]).includes(p.pos)&&!pending&&!activeSpeech){
  const towardForage=hub?{12:13,13:14,7:13,8:13,18:13}:{12:13,13:14,18:19,19:14},towardMerchant=hub?{12:13,14:13,7:13,8:13,18:13}:{12:13,18:19,19:14,14:13};
  const go=to=>legal.find(a=>a.kind==='move'&&a.to===to),find=kind=>legal.find(a=>a.kind===kind);
  let action,label;
  if(stage==='start'){action=go(13)||find('rotate');label=action?.kind==='rotate'?'Rotate first clearing':'Walk to merchant';}
  else if(stage==='merchant'){action=find('talk-merchant');label='Speak to merchant';}
  else if(stage==='forage'||stage==='cache'){
   action=p.pos===14?(find('forage-bag')||find('collect')):(go(towardForage[p.pos])||find('merchant-return')||find('rotate'));
   label=action?.kind==='merchant-return'?'Ask merchant to align the return path':action?.kind==='rotate'?'Rotate merchant clearing':p.pos===14?(action?.kind==='forage-bag'?'Pick up bag':'Collect journey supplies'):'Return to foraging clearing';
    }else if(stage==='equipped'||stage==='portal-ready'){
   const hasMoney=p.gold>0||Number(p.currencyMushrooms)>0;
   if(!hasMoney){action=find('collect')||go((hub?{12:13,13:7,14:13,7:13,8:13,18:13}:{12:13,13:14,14:19,19:18,18:19})[p.pos]);label=action?.kind==='collect'?'Gather mushrooms and coins':'Forage for portal toll';hint.textContent='Find mushrooms or coins before paying the merchant. Search the safe clearings.';}
   else{action=p.pos===13?(find('pay-wilds')||find('collect')):(go(towardMerchant[p.pos])||find('merchant-return')||find('rotate'));label=p.pos===13?'Pay portal toll':action?.kind==='rotate'?'Rotate thy hex toward merchant':'Return to first merchant';}
  }
  else if(stage==='explore'&&p.pos===13){action=find('enter-wilds');label='Enter the wilds';}
  if(!action&&game.opening?.rotatingHub&&stage!=='merchant'&&p.pos===13){action=find('rotate');label='Rotate merchant clearing';}
  if(action){guide.hidden=false;guide.textContent=action.kind==='rotate'&&p.pos===13?'Rotate merchant clearing':label;guide.onclick=()=>act(action);}
 }
 const recovery=game?.opening?.recoveryNotice;
 if(!pending&&!activeSpeech&&p?.level===6&&p.pos===13){
  const enter=legal.find(a=>a.kind==='enter-wilds'),payments=legal.filter(a=>a.kind==='pay-wilds');
  if(enter)showOpeningControl(guide,enter,'Enter the Enchanted Forest');
  else if(payments.length){showOpeningControl(guide,payments[0],describe(payments[0]));if(payments[1])showOpeningControl(alternate,payments[1],describe(payments[1]));}
  if(recovery){
   hint.hidden=false;hint.textContent=recovery;
   showOpeningControl(home,legal.find(a=>a.kind==='return-home'),'Return home to rest');
   const food=legal.find(a=>a.kind==='eat')||legal.find(a=>a.kind==='eat-mushroom')||legal.find(a=>a.kind==='drink');
   showOpeningControl(heal,food,food?.kind==='eat'?'Eat food to recover':food?.kind==='eat-mushroom'?'Eat mushroom to recover':'Drink flask');
  }
 }
 if(recovery&&!room?.paused&&!pending&&!activeSpeech&&game?.players[game.turn]?.id===you){
  const key=room.code+':'+you;
  if(recoveryShown!==key&&!dialog.open){recoveryShown=key;$('opening-title').textContent='Roaming merchant';$('opening-story').textContent=recovery;$('opening-details').textContent='Choose how to recover. Thy paid passage and belongings are safe.';$('opening-skip').hidden=true;openModal(dialog);}
  return;
 }
 if(!recovery)recoveryShown=null;
 if(!game||!['start','home'].includes(stage)){if(dialog.open)dialog.close();return;}
 $('opening-title').textContent=stage==='home'?p.name+' : Thy quest begins':'Your journey begins';
 $('opening-story').textContent=stage==='home'?(game.opening.recovering?p.name+' has returned home to recover. Rest before setting forth again.':p.name+' leaves home without a penny to go on an adventure. Click on thy hex to rotate and leave.'):'You arrive empty-handed. Turn the clearing until its trail aligns with the one available passage. Move to the next hex and speak to the traveling merchant before proceeding.';
 $('opening-details').textContent=stage==='home'?'Gather supplies in Home Territory. The Enchanted Forest awaits beyond the portal, opened by the merchant for a price.':'If you have played before, skip the introductory conversation and align the first trail. You still begin with nothing.';
 $('opening-skip').hidden=stage==='home';
 if(room.code!==openingShown){openingShown=room.code;let seen=false;try{seen=localStorage.getItem('vault-shift.intro.'+room.code)==='seen';}catch{}if(!seen&&!dialog.open){openModal(dialog);}}
 $('opening-skip').disabled=!skip||pending;
}
function closeOpening(){const dialog=$('opening-intro');try{if(room?.code)localStorage.setItem('vault-shift.intro.'+room.code,'seen');}catch{}if(dialog.open)dialog.close();}
$('opening-continue').onclick=closeOpening;
$('opening-skip').onclick=()=>{const a=legal.find(x=>x.kind==='skip-intro');if(!a||pending)return;closeOpening();act(a);};
function render(){
  renderTurnWatch(game,you);
  const viewActivePlayer=game?.players?.[game.turn],characterButton=$('character-view');
  characterButton.disabled=!canUseCharacterView(game,you);
  characterButton.setAttribute('aria-pressed',String(characterViewActive));
  characterButton.textContent=characterViewActive?'Exit Character View':'Character View';
  campaignView();
  document.body.classList.toggle('in-game',!!game);
  updatePrivateMap(game,you);
  if(!game){lastOfferSignature='';drawerUI?.reset();}else drawerUI?.refresh();
  $('mobile-game-panel').hidden=!game;
  $('match-log').hidden=!game;
  renderProposals();
  const offerPanel=$('incoming-proposals');
  const offerSignature=offerPanel.hidden?'':offerPanel.textContent;
  // A new decision opens only if no other modal is active; its button remains available.
  drawerUI?.syncOffers(offerSignature,lastOfferSignature);lastOfferSignature=offerSignature;
  $('match-log').ontoggle=()=>{if($('match-log').open)$('match-log-items').scrollTop=$('match-log-items').scrollHeight;};
  $('dialogue-resolve').hidden=!activeSpeech;
  dialoguePager.update(activeSpeech);
  renderOpening();
  syncRealmMusic();
  $('dialogue-done').hidden=!activeSpeech?.canDismiss;
  $('dialogue-done').disabled=pending;
  renderGuardChoices();drawerUI?.syncDialogue();
  const eventsList=$('match-log-items'),signature=JSON.stringify(matchEvents);
  if(eventsList.dataset.signature!==signature){
    const atEnd=eventsList.scrollTop+eventsList.clientHeight>=eventsList.scrollHeight-12;
    const position=eventsList.scrollTop;
    eventsList.dataset.signature=signature;
    eventsList.replaceChildren(...matchEvents.map(entry=>el('li','Round '+entry.round+' Â· '+entry.text)));
    eventsList.scrollTop=atEnd?eventsList.scrollHeight:position;
  }
  reactionHud.refresh(game,you,connected);
  $('roster').hidden=!game; $('lobby').hidden=!!room;$('waiting').hidden=!room||!!game;$('ending').hidden=!game||game.phase!=='finished';
  if(!room){$('roster').replaceChildren();$('actions').replaceChildren();$('end-turn').disabled=true;return;}
  if(!game){
    $('room-code').textContent=room.code;
    const isHost=room.host===you,allReady=room.roster.every(p=>p.ready!==false);
    $('waiting-roster').replaceChildren(...room.roster.map(p=>{
      const row=el('div','','waiting-player'),dot=el('span','','ready-dot');dot.classList.toggle('ready',p.ready!==false);dot.setAttribute('aria-label',p.ready!==false?'Ready':'Not ready');
      const name=el('span',p.name+(p.id===room.host?' (host)':'')),state=el('small',p.ready!==false?'Ready':'Not ready');
      row.append(dot,name,state);
      if(isHost&&p.id!==you){const button=el('button','Remove');button.type='button';button.setAttribute('aria-label','Remove '+p.name);button.onclick=()=>send({type:'lobby-remove',target:p.id});row.append(button);}
      return row;
    }));
    $('copy-invite').hidden=!isHost;$('fill-bots').closest('label').hidden=!isHost;$('start').hidden=!isHost;$('start').disabled=!connected||!isHost||!allReady;
    const self=room.roster.find(p=>p.id===you);$('lobby-ready').hidden=isHost;$('lobby-ready').textContent=self?.ready===false?'Ready':'Not ready';$('lobby-ready').onclick=()=>send({type:'lobby-ready',ready:self?.ready===false});
    $('waiting-status').textContent=isHost?(allReady?'All players are ready.':'Waiting for adventurers to mark ready.'):(self?.ready===false?'Mark yourself ready when you are set.':'Ready. Waiting for the host.');
    return;
  }
  const player=game.players.find(p=>p.id===you),active=game.players[game.turn],mapFocus=resolveFocusPlayer(game,you,focusPlayerId);
  $('mobile-hp').textContent=player.hp+'/'+player.maxHp+' HP Â· '+(active.id===you?'Your turn':active.name+'â€™s turn');
  $('last-move').textContent=game.lastMove||'The adventure begins.';
  $('roster').replaceChildren(...rosterCards(game.players));reactionHud.refreshBadges();
  const bossAlive=game.bossAlive;
  const allies=game.players.filter(p=>game.alliedIds.includes(p.id)||p.id===you);
  const goal=(player.gold||0)+' of your relics';
  const forest=game.forest,forestLevel=forest?.level;
  const forestWallet=player.level===forestLevel?(player.currencyMushrooms||0)+' currency mushrooms':goal;
  $('quest').textContent=forestWallet+' / '+(player.level===forestLevel?(forest.ankh?'The Fairy Queen granted the Ankh. Find the dungeon entrance.':'Complete Imp darts, Gnome glyphs and the Fairy harp, then seek the Fairy Queenâ€™s fountain. ('+(forest.completed?.length||0)+'/3 domains)') : ['Connect all six pipes and find the longsword and shield.','Defeat the Warden and solve the rune seal.','Defeat Red Fire Death with the lance, shield and fire-resistant armor.','Evade patrols and defeat the Gate Captain.','Buy a mask, dance for a jewel and overcome the Marshal.','Jam the gears and rally a paid entourage to win the crown.'][player.level]);
  $('log').replaceChildren(...game.log.slice().reverse().map(line=>el('div',line,'event')));
  $('ai-trace').textContent=game.aiTrace?game.aiTrace.actor+' Â· '+game.aiTrace.engine+' Â· '+game.aiTrace.evaluations+'/'+game.aiTrace.capacity+' evaluations Â· '+game.aiTrace.pruned+' pruned.':'AI decisions appear when a bot takes a turn.';
  floorNames=game.levelNames||floorNames;
  $('round').textContent='Round '+game.round;$('level-title').textContent=(floorNames[level]==='Home Territory'?'HOME TERRITORY':'LEVEL '+(level===forestLevel?1:level+(forest?2:1))+' : '+floorNames[level].toUpperCase())+(mapFocus?.level===level&&game.boards[level][mapFocus.pos]?.grandChamber?' | '+game.boards[level][mapFocus.pos].grandChamber.toUpperCase():'');
  floorNames=game.levelNames||floorNames;
  const nav=$('level-nav');
  // Never put an unexplored level's name in the selector, even as a disabled option.
  const levels=visitedMapLevels(game,you),key=levels.map(l=>l.level+':'+l.label).join('|');
  if(nav.dataset.key!==key){const placeholder=el('option','Choose an explored level');placeholder.value='';placeholder.disabled=true;
    nav.replaceChildren(placeholder,...levels.map(l=>{const option=el('option',l.label);option.value=String(l.level);return option;}));nav.dataset.key=key;}
  nav.value=levels.some(l=>l.level===level)?String(level):'';
  $('turn-banner').style.setProperty('--turn-color',active.color||'#f5ca76');document.documentElement.style.setProperty('--my-player-color',player.color||'#f5ca76');
  $('turn-banner').textContent=room.paused?'Campaign paused':activeSpeech?(active.name+' Â· dialogue in progress'):game.phase==='finished'?'Game complete':active.name+(active.jailTurns?' Â· '+(active.custody==='rack'?'RACK':'JAILED')+' ('+active.jailTurns+' turns)':' Â· choose one action');
  $('player-panel').textContent=player.name+' Â· '+player.race+' '+roleLabels[player.role]+' Â· '+player.hp+'/'+player.maxHp+' HP Â· XP '+player.xp+' Â· '+player.gold+' relics Â· '+(['mage','healer'].includes(player.role)?'Magic rank '+player.spell:'Weapon rank '+player.weapon)+' Â· Armor '+player.armor;
  if(game.nextPassage){const g=game.nextPassage;$('quest').append(' | '+g.token+': '+(g.redeemed?'used':g.earned?'earned':'locked')+'. '+(!g.earned?g.deed:''));}
  if(player.level!==forestLevel&&player.level>=game.castleStart&&game.royalSupport)$('quest').append(' Royal support '+game.royalSupport.secured+'/'+game.royalSupport.total+(game.royalSupport.political?' | Nobles supporting your claim: '+game.royalSupport.political:'')+(game.royalSupport.rival?' Â· '+game.royalSupport.rival+' rival-aligned defender(s)':'')+'.');
  $('survival').textContent='Health meter '+(player.healthMeter??48)+'/48 | Strength '+player.strength+'/'+player.maxStrength+' Â· Energy '+player.energy+'/12 Â· Food '+player.food+' Â· Flasks '+player.flasks+' Â· Jail keys '+player.keys+' Â· Trade weapons '+player.spareWeapons.length+' Â· Trade spells '+player.spareSpells.length;
  const hunger=document.createElement('progress');hunger.max=48;hunger.value=player.healthMeter??48;hunger.setAttribute('aria-label','Food health meter');hunger.style.width='100%';hunger.style.height='8px';$('survival').append(hunger);
  if(player.helmet)$('player-panel').append(' | Helmet rank '+player.helmet);if(player.shield)$('player-panel').append(' | Shield '+player.shield+' ('+player.shieldIntegrity+' condition)');if(player.weapon)$('player-panel').append(' | Weapon condition '+(player.weaponIntegrity??(40+16*player.weapon)));
  if(player.activeTorch)$('survival').append(' | Torch '+(player.activeTorch.lit?'lit':'unlit')+': '+player.activeTorch.fuel+' turns');
  $('survival').append(' | Actions taken '+(player.actionsTaken||0));const token=$('turn-token-arm');token.hidden=!(player.turnTokens>0);token.disabled=game.turn===undefined||game.players[game.turn]?.id!==you||!!activeSpeech||pending||game.bonusTurn===you||player.jailTurns>0;token.setAttribute('aria-pressed',String(turnTokenArmed));token.textContent=(turnTokenArmed?'Token armed - click to cancel':'Arm turn token')+' ('+(player.turnTokens||0)+')';if(player.lastSneak)$('survival').append(' | Sneak d20 '+player.lastSneak.roll+' + '+player.lastSneak.bonus+' vs '+player.lastSneak.awareness+' '+(player.lastSneak.success?'passed':'noticed'));if(player.maxMana){$('survival').append(' | Mana '+player.mana+'/'+player.maxMana+(player.mana===0?' (dagger fallback)':''));const meter=document.createElement('meter');meter.min=0;meter.max=player.maxMana;meter.value=player.mana;meter.setAttribute('aria-label','Mana remaining');meter.style.width='75px';$('survival').append(' ',meter);}for(const [label,value,max] of [['Healing reserve',player.healingReserve,player.maxHealing],['Fire armor',player.fireMailCondition??36,player.fireMail?36:0]])if(max){const bar=document.createElement('meter');bar.min=0;bar.max=max;bar.value=value;bar.setAttribute('aria-label',label);bar.style.width='75px';$('survival').append(' | '+label+' '+value+'/'+max+' ',bar);}if(player.venom)$('survival').append(' | VENOM: healing potion required');if(player.reputation)$('survival').append(' | Renown '+player.reputation.renown+' | Standing '+Object.entries(player.reputation.standings||{}).map(([kind,points])=>kind+': '+points).join(', '));
   if(player.mushroomBuff)$('survival').append(' | '+player.mushroomBuff.kind+' enchantment: '+player.mushroomBuff.turns+' turns');
  $('group-summary').textContent=(game.alliedIds.length?'Allied with '+game.players.filter(x=>game.alliedIds.includes(x.id)).map(x=>x.name).join(', '):'No current alliances');
  $('carry').textContent='Weight '+player.load.weight.toFixed(1)+' / '+player.load.weightLimit+' Â· Slots '+player.load.slots+'/'+player.load.slotLimit+' Â· '+player.load.smallBags+' small + '+player.load.largeBags+' large ('+player.load.bagUnits+'/'+player.load.maxBagUnits+' bag units)'+(player.load.overweight?' Â· OVERBURDENED':'');
  status(room.paused?'Campaign saved. The host must resume before anyone can take another turn.':game.phase==='finished'?'Adventure complete.':activeSpeech?(activeSpeech.canDismiss?'Dismiss the response to end your turn.':active.name+' is reading a response.'):active.id===you?'Your turn. Arrows enter open rooms or rotate your current chamber clockwise when blocked.':active.name+' is taking a turn.');
  view.viewerId=you;
  if(view.models.size){
    const focusedHex=mapFocus?.level===level?mapFocus.pos:null,canAct=active.id===you&&mapFocus?.id===you&&level===player.level;
    view.update(game,level,selected?.tile,canAct?legal:[],focusedHex,canAct&&showMoves,characterViewActive&&active.id===you&&mapFocus?.id===you,mapFocus?.id===you);
    if(focusCameraPending&&focusedHex!==null){
      if(characterViewActive&&active.id===you&&mapFocus.id===you)view.characterFocus(focusedHex);
      else view.focus(focusedHex,focusCameraFresh);
      focusCameraPending=false;
    }
  }
  renderActions();renderAlliances();renderTrades();renderInteractionDeck();
  if(player.level===forestLevel&&game.phase==='playing'&&!activeSpeech) $('status').append(' '+$('quest').textContent+(player.riverVoyage?' | On the boat: toll paid.':' | River boat costs one common mushroom per voyage.'));
  if(game.phase==='finished'){
    const winner=game.players.find(p=>p.id===(game.crownedId||game.winner));
    $('winner').textContent=game.timedOut?(winner?.name||'Adventurer')+' leads the expedition (time limit)':game.winner==='dungeon'?'The dungeon wins':game.winner==='party'||game.winner==='alliance'?'Alliance victory: '+(winner?.name||'Adventurer')+' is crowned!':winner?.name+' is crowned!';
    $('finish-text').textContent=(game.timedOut?'Time expired. The King retains the crown.':winner?.name+' won the crown!')+(game.supportingIds?.length?' Supported by '+game.players.filter(p=>game.supportingIds.includes(p.id)).map(p=>p.name).join(', ')+'.':'');
  }
}
function closeContext(restore=false){
  const menu=$('scene-context');menu.hidden=true;if(contextDialog?.open)contextDialog.close();menuTarget=null;view.previewItem(null);inspection.hide();
  if(restore&&menuOwner?.isConnected)menuOwner.focus({preventScroll:true});
  menuOwner=null;
}
// Compact the Cartesian trade combinations without creating actions that the server did not authorize.
function compactTradeChoices(root,offers,target,player){
 if(!offers.length)return;
 const box=el('section','','compact-trade');box.setAttribute('aria-label','Choose trade items');
 const giveLabel=el('label','Give'),wantLabel=el('label','Want'),give=el('select',''),want=el('select',''),submit=el('button','Trade','scene-context-choice');
 give.setAttribute('aria-label','Give item');want.setAttribute('aria-label','Want item');submit.type='button';submit.dataset.kind='player-trade-offer';
 const setOptions=(select,values)=>select.replaceChildren(...[...new Set(values)].map(v=>{const option=el('option',v.replaceAll('-',' '));option.value=v;return option;}));
 setOptions(give,offers.map(a=>a.give));const update=()=>{setOptions(want,offers.filter(a=>a.give===give.value).map(a=>a.want));submit.disabled=!want.value||pending;};give.onchange=update;update();
 giveLabel.append(give);wantLabel.append(want);box.append(giveLabel,wantLabel,submit);root.append(box);
 submit.onclick=()=>{const action=contextActions(legal,target,{position:player.pos,board:game.boards[level],currentFloor:level===player.level,pending}).find(a=>a.kind==='player-trade-offer'&&a.give===give.value&&a.want===want.value);if(action)act(action);};
}
// One stock selector and one quote panel replace a button for every possible price.
function compactMarketChoices(root,actions,subject){
 const shop=game?.merchantMarket?.merchants.find(n=>n.id===subject);if(!shop)return false;
 const market=actions.filter(a=>a.target===subject&&a.kind.startsWith('market-')),quote=game.merchantMarket.quote?.target===subject?game.merchantMarket.quote:null;
 const box=el('section','','compact-market');box.setAttribute('aria-label','Merchant wares and offers');box.append(el('strong','Merchant stock Â· '+shop.currency));
 let icons={};try{icons=view.portraits();}catch{}
 const invoke=a=>{const valid=legal.find(x=>a.kind==='market-barter-basket'?x.kind===a.kind&&x.target===a.target:JSON.stringify(x)===JSON.stringify(a));if(valid&&!pending&&!activeSpeech)act(a.kind==='market-barter-basket'?{...valid,items:a.items}:valid);};
 if(quote){renderQuoteControls(box,{quote,actions:market,icons,invoke,inventory:()=>ownLocker({returnLabel:'Back to offer'}),disabled:pending||!!activeSpeech});const notes=el('button','Read notes');notes.type='button';notes.onclick=()=>openModal($('notes-modal'),{inspectChild:true});box.append(notes);}
 else renderStock(box,{shop,actions:market,icons,invoke,disabled:pending||!!activeSpeech});

 root.append(box);return true;
}
function openContext(target,anchor,trigger){
  const player=game?.players.find(p=>p.id===you);if(!player)return;
  const menu=$('scene-context'),root=$('scene').parentElement,r=root.getBoundingClientRect();
  const local=level===player.level&&target.cell===player.pos;
  const roomOptions=target.item&&!target.owned&&local?(game.lootChoices||[]).filter(x=>
    target.item==='chest'||target.item==='bag'&&(x.kind==='bag'||x.key.startsWith('stash-'))||x.kind===target.item):[];
  const ownedSelection=a=>target.item==='bag'?['drop-small-bag','drop-large-bag'].includes(a.kind):a.kind==='drop-'+target.item||a.kind==='drop-equipped-'+target.item;
  const ownUse={ale:['drink-ale'],food:['eat'],'stored-fish':['eat-stored-fish'],flask:['drink','fairy-invisibility'],'pixie-dust':['pixie-flight'],mushroom:['eat-mushroom'],torch:['light-torch'],weapon:['equip-spare-weapon','equip-carried-weapon','equip-quest-blade','equip-quest-lance'],armor:['equip-spare-armor','equip-fire-mail'],helmet:['equip-spare-helmet'],shield:['equip-spare-shield','equip-quest-shield'],'quest-blade':['equip-quest-blade'],'quest-lance':['equip-quest-lance'],'fire-mail':['equip-fire-mail'],'quest-shield':['equip-quest-shield']};
  const ownedAction=a=>ownedSelection(a)||ownUse[target.item]?.includes(a.kind)||a.kind==='identify-supply'&&a.give===target.item||target.item==='flask'&&a.kind==='combat-recover'&&a.give==='potion';
  const inventoryDrop=target.owned&&level===player.level&&!pending?legal.filter(ownedAction):[];
  const actions=target.owned?inventoryDrop:contextActions(legal,target,{position:player.pos,board:game.boards[level],currentFloor:level===player.level,pending})
    .filter(a=>!['guard-bribe','guard-offer','guard-withdraw'].includes(a.kind)&&(a.kind==='collect'?target.item==='chest':a.kind!=='collect-bag'||(target.item==='bag'&&!roomOptions.length)));
  const offer=target.item&&!target.owned;
  if(offer)view.previewItem(target);
  const entities=[...game.players,...game.monsters,...game.prisoners,...game.guards,...game.merchants];
  const subject=target.actor||target.guard,person=entities.find(x=>x.id===subject);
  menu.replaceChildren();menuTarget=target;menuOwner=trigger||$('scene');
  const heading=el('div','','scene-context-heading');
  menu.dataset.mode=target.mode==='dialogue'?'dialogue':subject?'person':Number.isInteger(target.tile)?'hex':'item';
  const title=Number.isInteger(target.tile)?(game.boards[level][target.tile]?.homeExit?'Road to the merchant':game.boards[level][target.tile]?.privateHome?'Thy home':'Chamber '+cellName(target.tile)):target.item?(target.item==='chest'?'Treasure chest':target.item):person?.name||(target.guard?'Doorway guard':'Character');
  heading.append(el('strong',target.mode==='dialogue'?'Speak to '+title:title));
  const dismiss=el('button',offer?'Put back':'Ã—');dismiss.type='button';dismiss.setAttribute('aria-label',offer?'Put back without grabbing':'Close context');dismiss.onclick=()=>closeContext(true);heading.append(dismiss);menu.append(heading);
  if(target.mode==='dialogue'&&person&&game.players.some(x=>x.id===person.id)&&person.id!==you&&!person.bot&&person.level===player.level&&person.pos===player.pos)reactionHud.appendQuestions(menu,person);
  if(target.item&&player.load&&local){const l=player.load;const capacityLabel=l.bags?'Bag space: ':'Hand carry (no bag): ';menu.append(el('p',capacityLabel+Math.max(0,l.slotLimit-l.slots)+' slots left Â· Weight: '+l.weight.toFixed(1)+' / '+l.weightLimit,'pickup-capacity'));}
  for(const choice of roomOptions){
   const a=legal.find(action=>action.kind==='grab-item'&&action.target===choice.key), label='Stow '+choice.label+(choice.quantity>1?' (1 of '+choice.quantity+')':'');
   const item=el('button',label,'scene-context-choice');item.dataset.kind='grab-item';item.disabled=!a||pending;
   item.onclick=()=>{const approved=legal.find(x=>x.kind==='grab-item'&&x.target===choice.key);if(approved&&!pending)act(approved);else closeContext(true);};
   if(a&&!pending)menu.append(item);
   for(const transfer of legal.filter(a=>a.target===choice.key&&['use-room-item','swap-room-item','give-room-item','cargo-room-item'].includes(a.kind))){
    const recipient=[...game.players,...game.monsters,...game.prisoners,...game.guards].find(n=>n.id===transfer.give);
    const label=transfer.kind==='use-room-item'?(choice.kind==='food'?'Eat':choice.kind==='flask'?'Drink':'Use now'):transfer.kind==='swap-room-item'?'Swap for '+transfer.give.replaceAll('-',' '):transfer.kind==='cargo-room-item'?'Courier: '+(recipient?.name||'Send'):'Give to '+(recipient?.name||'ally');
    const b=el('button',label,'scene-context-choice');b.dataset.kind=transfer.kind;b.type='button';b.onclick=()=>{if(legal.some(a=>a.kind===transfer.kind&&a.target===transfer.target&&a.give===transfer.give))act(transfer);};menu.append(b);
   }
   const groundOffers=legal.filter(a=>a.kind==='market-ground-ask'&&a.want===choice.key);
   if(groundOffers.length&&!pending&&!activeSpeech){
    const merchants=game.merchantMarket?.merchants.filter(shop=>groundOffers.some(a=>a.target===shop.id))||[];
    for(const shop of merchants){
     const swap=el('button','Swap '+choice.label+' with '+shop.name,'scene-context-choice');swap.type='button';swap.dataset.kind='market-ground-browse';
     const wares=el('section','','compact-market');wares.hidden=true;
     swap.onclick=()=>{
      const current=legal.filter(a=>a.kind==='market-ground-ask'&&a.want===choice.key&&a.target===shop.id);
      if(!current.length||pending||activeSpeech)return;
      let icons={};try{icons=view.portraits();}catch{}
      wares.replaceChildren();wares.hidden=false;swap.hidden=true;
      const back=el('button','Back to ground item');back.type='button';back.onclick=()=>{wares.hidden=true;swap.hidden=false;};wares.append(back);
      renderStock(wares,{shop,actions:current,icons,ground:choice,disabled:pending||!!activeSpeech,invoke:a=>{const confirmed=legal.find(x=>JSON.stringify(x)===JSON.stringify(a));if(confirmed&&!pending&&!activeSpeech)act(confirmed);}});
     };
     menu.append(swap,wares);
    }
   }
   const allyTrades=legal.filter(a=>a.kind==='player-trade-ground-offer'&&a.target===choice.key);
   for(const id of [...new Set(allyTrades.map(a=>a.give))]){
    const ally=game.players.find(p=>p.id===id);if(!ally)continue;
    const offers=allyTrades.filter(a=>a.give===id),wrap=el('div','','ground-ally-trade');
    const open=el('button','Trade with '+ally.name,'scene-context-choice');open.type='button';
    open.onclick=()=>{let icons={};try{icons=view.portraits();}catch{}
     renderAllyRequest(wrap,{ally:ally.name,ground:choice.label,actions:offers,icons,disabled:pending||!!activeSpeech,back:()=>wrap.replaceChildren(open),invoke:a=>{const current=legal.find(x=>JSON.stringify(x)===JSON.stringify(a));if(current&&!pending&&!activeSpeech)act(current);}});
    };wrap.append(open);menu.append(wrap);
   }
   if(choice.blocked){
    const reasons={'bag-full':player.load?.bags?'Bag full.':'Both hands are full. Find a bag in the foraging clearing.',
      'bag-limit':'Personal bag limit reached (4 small-equivalents). Set aside a bag safely or use a courier for extra items.',
      'too-heavy':'Too heavy right now. Set aside enough weight first, or leave it here.',
      strength:'Your maximum strength is too low for this weapon.',
      'room-guarded':'Resolve the hostile obstacle before grabbing loot.',jailed:'You cannot grab room loot while jailed.'};
    menu.append(el('small',reasons[choice.blocked]||'This item cannot be carried right now.','grab-reason'));
   }
  }
  if(person&&player.monsterThreats?.includes(person.id)&&actions.some(a=>a.kind==='attack'))menu.append(el('small','This defender is attacking. Fight or try an available peace offering.'));
  compactTradeChoices(menu,actions.filter(x=>x.kind==='player-trade-offer'),target,player);
  const compactMarket=target.mode!=='dialogue'&&compactMarketChoices(menu,actions,subject);
  const otherBargains=compactMarket?el('details','','market-other-bargains'):null;
  if(otherBargains)otherBargains.append(el('summary','Other merchant actions'));
  for(const a of actions.filter(x=>x.kind!=='player-trade-offer'&&x.kind!=='market-ground-ask'&&(!compactMarket||!x.kind.startsWith('market-')&&!['buy-spell','fish-buy-rod','fish-buy-bait'].includes(x.kind))&&(!roomOptions.length||!['eat-here','drink-here','eat-mushroom-here'].includes(x.kind)))){
   const label=a.kind==='rotate'?(target.tile===player.pos?'Rotate hex':'Rotate your path'):a.kind==='move'?'Enter hex'+rollBadge(a):target.owned&&ownedSelection(a)?'Set aside '+a.kind.replace(/^drop-(equipped-)?/,'').replaceAll('-',' ')+' in this hex':describe(a);
   const button=el('button',label,'scene-context-choice');button.dataset.kind=a.kind;
   button.onclick=()=>{
    // Require the same authoritative action to still exist after focus or state changes.
    const accepted=(target.owned?legal.filter(ownedAction):contextActions(legal,menuTarget,{position:player.pos,board:game.boards[level],currentFloor:level===player.level,pending}))
      .find(candidate=>JSON.stringify(candidate)===JSON.stringify(a));
    if(accepted)act(accepted.kind==='guard-bribe'&&guardQuote?.target===accepted.target&&guardQuote.price!=null?{...accepted,quotedPrice:guardQuote.price}:accepted);else closeContext(true);
   };
   (otherBargains||menu).append(button);
  }
  if(otherBargains&&otherBargains.children.length>1)menu.append(otherBargains);
  if(subject&&subject===guardQuote?.target)menu.append(el('small','Use the guard conversation choices to offer a bribe or fight.'));
  if(target.item==='chest'&&local&&game.boards[player.level][player.pos]?.dragonHoard)menu.append(el('small','Optional Dragon hoard. Carry only what fits or entrust a paid courier; the castle route is already open.'));
  if (target.item==='chest'&&local&&game.boards[player.level][player.pos]?.lootLocked)menu.append(el('small','This chest is locked until the hostile obstacle is resolved.'));
  if(roomOptions.length&&(activeSpeech||game.players[game.turn]?.id!==you))menu.append(el('small',activeSpeech?'Dismiss the dialogue before taking an item.':'Wait for your turn to grab an item.'));
  if(!actions.length&&!roomOptions.length){
   let reason='There is no legal interaction with this target right now.';
   if(level!==player.level)reason='Return to your current floor to interact.';
   else if(game.players[game.turn]?.id!==you)reason='Wait for your turn to interact.';
   else if(activeSpeech)reason='Dismiss the dialogue before choosing another action.';
   else if(pending)reason='Wait for your current action to finish.';
   else if(isRedDragon(person)&&player.level===2&&person.pos===player.pos)reason=dragonSummary(player,game.dragonStatus);
   else if(subject&&person?.status==='captive'&&!player.keys)reason='A jail key is needed to free this prisoner. Other actions may be available when you reach the cell.';
   else if(subject&&(person?.pos!==undefined&&person.pos!==null&&person.pos!==player.pos&&person.level===player.level))reason='Move closer to this character to interact.';
   else if(target.owned&&target.item==='bag')reason='This bag cannot be set aside while its slots are needed. Make room in your remaining bags first.';
   else if(target.item&&target.cell!==player.pos)reason='Enter this chamber to use its items.';
   menu.append(el('small',reason));
  }
  menu.hidden=false;openModal(contextDialog);
  menu.style.removeProperty('left');menu.style.removeProperty('top');
  (menu.querySelector('.scene-context-choice:not([disabled])')||dismiss).focus({preventScroll:true});
}
function ownLocker(options={}){const player=game?.players.find(p=>p.id===you);if(player)locker(player,view.portraits(),game,you,options);}
function pick(target,anchor,trigger){
  if(Number.isInteger(target?.wall))target={tile:target.wall};
  if(target?.item==='side-challenge'&&game?.sideChallenge&&game.players.find(p=>p.id===you)?.pos===target.cell){openSideChallenge();return;}
  if(target?.item&&anchor?.pointerType==='touch'&&inspection.target?.item!==target.item){inspection.show(target,view.models);return;}
  inspection.hide();
  if(!game||!target){closeContext();return;}
  if(target.stairs){const a=legal.find(a=>a.kind===target.stairs);if(a)act(a);return;}
  const p=game.players.find(p=>p.id===you);
  if(target.actor===you){closeContext();ownLocker();return;}
  if(Number.isInteger(target.tile)&&game.boards[level][target.tile]?.void){closeContext();return;}
  selected=target;interaction=target.actor||target.guard?{id:target.actor||target.guard,mode:target.mode||'person'}:target.item&&target.cell===p.pos&&level===p.level?{item:target.item,scope:'room'}:null;
  const mapFocus=resolveFocusPlayer(game,you,focusPlayerId),canAct=game.players[game.turn]?.id===you&&mapFocus?.id===you&&level===p.level;
  view.update(game,level,selected?.tile,canAct?legal:[],mapFocus?.level===level?mapFocus.pos:null,canAct&&showMoves,characterViewActive&&game.players[game.turn]?.id===you&&mapFocus?.id===you,mapFocus?.id===you);
  renderActions();renderTrades();renderInteractionDeck();openContext(target,anchor,trigger);
}
function directionAction(direction,p){
  if(game.opening?.stage==='home'){
    if(rotateMode)return legal.find(a=>a.kind==='rotate')||null;
    return direction==='east'?(legal.find(a=>a.kind==='leave-home')||legal.find(a=>a.kind==='rotate')||null):null;
  }
  const target=chamberNeighbor(game.boards[p.level],p.pos,DIRECTIONS.find(d=>d.name===direction));if(target===null)return null;
  if(rotateMode)return legal.find(x=>x.kind==='rotate'&&x.to===p.pos&&x.dir===1)||null;
  const move=legal.find(x=>['move','embark-river','enter-wilds','merchant-return','retreat'].includes(x.kind)&&x.to===target);
  if(move)return move;
  const guard=game.guards.find(g=>g.level===p.level&&(g.a===p.pos&&g.b===target||g.b===p.pos&&g.a===target)&&legal.some(a=>a.kind==='guard-attack'&&a.target===g.id));
  if(guard)return {kind:'select-guard',target:guard.id};
  return legal.find(x=>x.kind==='rotate'&&x.to===p.pos&&x.dir===1)||null;
}
function walk(direction){
  if(!game||pending)return;
  const p=game.players.find(p=>p.id===you);if(level!==p.level)return;
  const action=directionAction(direction,p);
  if(action?.kind==='select-guard'){pick({guard:action.target});return;}
  if(action)act(action);
}
function directionOf(to){
  const p=game.players.find(p=>p.id===you);
  return to===p.pos?'current room':heading(p.pos,to)?.name??cellName(to);
}
function rollBadge(a){return a?.rollRequirement?" Â· "+(a.rollRequirement==="coin toss"?"ðŸª™ Coin toss required":"ðŸŽ² "+a.rollRequirement+" required"):"";}
function describe(a){return describeAction(a)+rollBadge(a);}
function describeAction(a){
  if(a.kind.startsWith('drop-'))return 'Put down '+a.kind.slice(5).replaceAll('-',' ');
  if(a.kind==='cargo-request')return 'Request item from loyal courier';
  if(a.kind.startsWith('cargo-'))return 'Entrust courier with '+a.kind.slice(6);
  switch(a.kind){
    case 'pay-wilds':return 'Pay '+(a.give==='mushroom'?'1 mushroom':'1 gold')+' to open the portal';
    case 'enter-wilds':return 'Enter the paid portal to the wilds';
    case 'return-safe':return 'Return through the portal';
    case 'return-home':return 'Return home to rest';
    case 'rest-home':return 'Rest at thy cottage';
    case 'leave-home':return 'Enter next hex';
    case 'skip-intro':return 'Skip introduction and align trail';
    case 'forage-bag':return 'Pick up small bag';
    case 'fish-cast':return ['Cast by the reeds','Cast midstream','Cast into the deep eddy'][a.to];
    case 'fish-reel':return a.to===0?'Gentle reel':'Firm reel';
    case 'fish-keep':return 'Keep catch for food';
    case 'fish-release':return 'Release fish';
    case 'fish-withdraw':return 'Lift fishing line';
    case 'fish-buy-rod':return 'Buy fishing rod (2 mushrooms)';
    case 'fish-buy-bait':return 'Buy fishing bait (1 mushroom)';
    case 'fish-buy-tackle':return 'Buy tackle bag (3 mushrooms)';
    case 'fish-borrow-rod':return 'Borrow a lake rod';
    case 'fish-forage-bait':return 'Find a grub for bait';
    case 'fish-wait':return 'Rest the water for more fish';
    case 'eat-stored-fish':return 'Eat fish from tackle bag';
    case 'embark-river':return 'Pay boatman (1 common mushroom)';
  case 'work-for-antidote':return 'Help the merchant prepare an antidote';
  case 'merchant-return':return 'Ask merchant to reopen return road';
    case 'retreat':return 'Retrace the incoming trail';
    case 'sneak-guard':return 'Sneak past guard via '+directionOf(a.to)+' (d20 awareness check)';
    case 'pixie-flight':return 'Fly '+directionOf(a.to)+' (1 pixie dust)';
    case 'fairy-invisibility':return 'Travel unseen '+directionOf(a.to)+' (1 fairy fountain flask)';
    case 'move':{const p=game.players.find(p=>p.id===you),step=p.followPath?.[0];return step?(step.level===p.level&&step.pos===a.to?'Follow ally '+directionOf(a.to):'Leave alliance and enter '+directionOf(a.to)):'Enter '+directionOf(a.to);}
    
    case 'rotate':return 'Shift clockwise '+directionOf(a.to)+(a.dir===1?' clockwise':' counterclockwise');
    case 'subdue-enemy':return 'Subdue '+(game.monsters.find(m=>m.id===a.target)?.name||'enemy');
    case 'cast-relic':return 'Cast stored relic spell';
    case 'guard-cast-relic':return 'Cast relic spell at guard';
    case 'attack':return attackCaption(game.monsters.find(m=>m.id===a.target),game.players.find(p=>p.id===you));
    
    case 'stairs':return game.players.find(p=>p.id===you)?.level===game.forest?.level?'Enter the dungeon':'Enter portal to next area';
    case 'ascend':return 'Return to previous level';
    case 'equip-spare-weapon':return Number.isInteger(a.to)?'Equip rank '+(game?.players.find(p=>p.id===you)?.spareWeapons?.[a.to]||'?')+' weapon (1 turn)':'Equip spare weapon (1 turn)';
    case 'equip-spare-shield':return 'Equip rank '+(game?.players.find(p=>p.id===you)?.spareShields?.[a.to??0]?.rank||'?')+' shield (1 turn)';
    case 'equip-spare-armor':return 'Equip rank '+(game?.players.find(p=>p.id===you)?.spareArmor?.[a.to]||'?')+' armor (1 turn)';
    case 'equip-carried-weapon':return 'Select carried weapon (1 turn)';
    case 'equip-quest-blade':return 'Equip Longsword (1 turn)';
    case 'equip-quest-lance':return 'Equip Dragon Lance (1 turn)';
    case 'equip-fire-mail':return 'Equip fire armor (1 turn)';
    case 'equip-quest-shield':return 'Equip quest shield (1 turn)';
    case 'rotate-rune':return 'Rotate rune '+(a.to+1)+' ('+['Sun','Moon','Flame','Water'][game.dragonPuzzle.dials[a.to]]+')';
    case 'claim-dragon-cache':return 'Claim dragon gate equipment';
    case 'take-torch':return 'Take wall torch';
    case 'light-torch':return 'Light torch with flint';
    case 'snuff-torch':return 'Extinguish carried torch';
    case 'draw-water':return game?.boards[game.players.find(p=>p.id===you)?.level]?.[game.players.find(p=>p.id===you)?.pos]?.queenFountain?'Fill fairy fountain water flask':'Fill a water flask';
    case 'supply-fairy-water':return 'Offer a flask to the fairy';
    case 'eat-mushroom':return 'Eat unidentified mushroom';
    case 'eat-mushroom-here':return 'Eat mushroom in room';
    case 'eat':return 'Eat food';
    case 'drink':return 'Drink unidentified flask';
    case 'drink-ale':return 'Drink ale';
    case 'guard-supply':return 'Offer '+a.give+' for passage';
    case 'offer-flask':return 'Offer unidentified flask to '+(game.monsters.find(m=>m.id===a.target)?.name||'guard');
    case 'talk-guard':return 'Talk to guard';
    case 'feed-prisoner':return 'Offer food to the captive';
    case 'talk-prisoner':return 'Talk to prisoner';
    case 'talk-court-resident':return 'Speak with court resident';
    case 'enlist-noble':return 'Ask noble to support your claim';
    case 'buy-knave-loyalty':return 'Buy knave loyalty (2 gold)';
    case 'buy-prisoner-loyalty':return 'Buy freed prisoner loyalty (2 gold)';
    case 'court-attack':return 'Fight court resident';
    case 'court-spare':return 'Spare the defeated resident';
    case 'court-finish':return 'Finish the fight';
    case 'loyal-noble-information':return 'Ask your loyal noble for information';
    case 'court-flee':return 'Flee '+directionOf(a.to)+' (risk arrest)';
    case 'court-surrender':return 'Submit to castle arrest';
    case 'request-loyalty':case 'request-guard-loyalty':return 'Ask for loyalty instead of defeating';
    case 'mercy-release':return 'Let them leave to recover';
    case 'mercy-clue':return 'Ask this spared ally for a free clue';
    case 'side-eye-turn':return 'Rotate eye fragment';
    case 'side-pyramid-place':return 'Place pyramid stone';
    case 'side-pyramid-clear':return 'Remove pyramid stone';
    case 'side-claim':return 'Claim challenge treasure';
    case 'guide-passage':return 'Ask to open passage';
    case 'ask-magic-reward':return 'Ask for deed reward';
    case 'feed-crocodile':return 'Offer crocodile a food ration (may pacify it)';
    case 'attack-magic':return 'Challenge '+(game.monsters.find(n=>n.id===a.target)?.name||'magical creature')+' (costs species standing)';
    case 'unlock-sigil':return 'Unlock '+a.give+' sigil chamber';
    case 'magic-gift':return 'Offer '+(a.give==='flask'?'identified water or elixir':a.give.startsWith('sigil:')?a.give.slice(6)+' sigil':a.give)+' as a goodie';
    case 'buy-information':return a.give?('Find '+a.give+' (1 relic)'):'Buy information (1 relic)';
    case 'equip-spare-helmet':return 'Equip rank '+(game?.players.find(p=>p.id===you)?.spareHelmets?.[a.to??0]||'?')+' helmet (1 turn)';
    case 'unlock-keyed-passage':return 'Unlock special passage (1 key, 1 turn)';
    case 'search-cache':return 'Search for hidden treasure (1 turn)';
    case 'attempt-unmasked-ball':return 'Attempt unmasked entry (rack penalty)';
    case 'petition-crown':return 'Ask the King for the crown (risk: rack)';
    case 'heal':return 'Heal '+([...(game.players||[]),...(game.monsters||[]),...(game.prisoners||[]),...(game.guards||[])].find(n=>n.id===a.target)?.name||'character')+' (1 healing reserve)';
    case 'scry-mana':return 'Glimpse adjacent chamber (3 mana)';
    case 'scry-relic':return 'Use one-time scry relic';
    case 'use-mana-crystal-here':return 'Consume visible ground mana crystal (+8 mana)';
    case 'use-mana-crystal':return 'Consume mana crystal (+8 mana)';
    case 'identify-supply':return 'Identify next '+a.give;
    case 'combat-recover':return {'ration':'Eat healing ration','potion':'Use healing potion','mushroom':'Use revival mushroom','mana-crystal':'Use mana crystal'}[a.give];
    case 'pacify-monster':return a.give==='food'?'Offer food as a peace offering':'Offer one relic as a peace offering';
    case 'guard-attack':return 'Fight doorway guard';
    case 'guard-withdraw':return 'Walk away from guard';
    case 'guard-offer':return 'Offer '+a.give+' relic(s) to guard';
    case 'guard-bribe':return 'Pay for passage ('+(game.guards.find(g=>g.id===a.target)?.bribe||1)+' relics)';
    case 'submit-jail':return 'Submit to arrest (no combat)';
    case 'spare-guard':return 'Spare for a possible clue or token';
    case 'finish-guard':return 'Finish the defeated guard';
    case 'barter-information':return 'Offer '+String(a.give).replaceAll('-',' ')+' for information';
    case 'talk-queen':return 'Receive the Fairy Queenâ€™s quest';
    case 'talk-creature':return 'Talk';
    case 'read-creature':return 'Read its reaction';
    case 'talk-merchant':return 'Talk to Mage Merchant';
    case 'buy-spell':{const m=game.merchants.find(m=>m.id===a.target);return 'Buy rank '+m.rank+' magic ('+(m.level===game.forest?.level?(m.tradeOffer?.mushrooms??2)+' mushrooms':(m.tradeOffer?.relics??(2+Math.floor((m.rank-1)/2)))+' relics')+')';}
    case 'trade-spell':return 'Trade spare weapon for rank '+game.merchants.find(m=>m.id===a.target).rank+' magic';
    case 'give-weapon':return 'Share weapon with '+game.players.find(p=>p.id===a.target).name;
    case 'give-spell':return 'Share spell with '+game.players.find(p=>p.id===a.target).name;
    case 'free-prisoner':return 'Free captive (cost: 1 jail key)';
    case 'jail-break':return 'Use jail key and return to capture site';
    case 'release-cellmate':return 'Let them go';
    case 'collect':return 'Open chest / collect remaining loot';
    case 'collect-bag':return 'Pick up empty bag';
    case 'eat-here':return 'Eat food in room';
    case 'drink-here':return 'Drink flask in room';
    case 'entourage-consult':return 'Ask companion'+(a.want?' about '+([...game.monsters,...game.guards].find(x=>x.id===a.want)?.name||'the opponent'):' for advice');
    case 'entourage-dismiss-hireling':return 'Dismiss hired sword';
    case 'entourage-refuse-hireling':case 'entourage-refuse-wages':return 'Refuse agreed wages';
    case 'entourage-barter':return 'Offer '+a.give+' for limited entourage service';
    case 'entourage-gift':return 'Give '+a.give+' freely (no service owed)';
    case 'hire-courier':return 'Hire courier Â· 3 hexes ('+(game.players.find(p=>p.id===you).level===game.forest?.level?'1 mushroom':'1 relic')+')';
    case 'renew-courier':return 'Prepay 3 more hexes';
    case 'dismiss-courier':return 'Dismiss courier (cargo stays with them)';
    case 'hire-guide':return 'Pay willing guide for a clue (1 relic)';
    case 'hire-courier-food':return 'Hire courier to deliver food (1 relic)';
    case 'prisoner':return 'Pay prisoner for a clue (1 relic)';
    case 'ask-adventurer':return 'Ask informant which way to an adventurer (1 relic)';
    case 'spare':return 'Spare for a possible clue or token';
    case 'finish':return 'Finish defeated monster';
    case 'player-disclose-request':return 'Ask to see gear';
    case 'player-disclose-share':return 'Share gear';
    case 'player-disclose-decline':return 'Keep gear private';
    case 'npc-sever':return 'Sever ties with companion';
    case 'npc-let-go':return 'Let companion go';
    case 'npc-keep':return 'Agree to let companion stay';
    case 'npc-plead':return 'Ask companion to stay';
    case 'npc-fight':return 'Fight former companion';
    case 'market-ground-ask':return 'Offer the selected ground item for merchant wares';
    case 'market-ask-gold':{const shop=game.merchantMarket?.merchants.find(n=>n.id===a.target),ware=shop?.stock.find(x=>x.key===a.give);return 'Ask for '+(ware?.label||'ware')+' ('+(ware?.goldPrice??'?')+' gold)';}
    case 'market-ask':{const shop=game.merchantMarket?.merchants.find(n=>n.id===a.target),ware=shop?.stock.find(x=>x.key===a.give);return 'Ask for '+(ware?.label||'ware')+' ('+(ware?.price??'?')+' '+(shop?.currency||'coins')+')';}
    case 'market-sell':return 'Offer to sell your '+a.give;
    case 'market-barter-counter':return 'Counteroffer with '+a.give.replaceAll('-',' ');
    case 'market-counter':return 'Counteroffer: '+a.give+' '+(game.merchantMarket?.quote?.currency||game.merchantMarket?.merchants.find(n=>n.id===a.target)?.currency||'coins');
    case 'market-commit':return 'Accept agreed price: '+(game.merchantMarket?.quote?.price??'?');
    case 'market-cancel':return 'Decline and return to stock';
    case 'npc-trade-request':return 'Ask '+(game.monsters.find(n=>n.id===a.target)?.name||game.merchants.find(n=>n.id===a.target)?.name||'ANPC')+' to barter your '+a.give.replaceAll('-',' ');
    case 'npc-trade-decline':return 'Decline ANPC trade';
    case 'npc-trade-accept':{const o=game.players.find(p=>p.id===you).npcOffer;return 'Accept '+(o?.item.rank?'rank '+o.item.rank+' ':'')+(o?.item.contents||o?.item.symbol||o?.item.kind||'item')+' for your '+(o?.give||'item');}
    case 'player-trade-offer':return 'Offer '+a.give+' for '+a.want+' to '+game.players.find(p=>p.id===a.target).name;
    case 'player-trade-accept':return 'Accept trade';
    case 'player-trade-decline':return 'Decline trade';
    case 'player-trade-cancel':return 'Cancel offer';
    case 'alliance-offer':return 'Offer alliance to '+game.players.find(p=>p.id===a.target).name;
    case 'alliance-accept':return 'Accept alliance with '+game.players.find(p=>p.id===a.target).name;
    case 'alliance-decline':return 'Decline alliance with '+game.players.find(p=>p.id===a.target).name;
    case 'alliance-leave':return 'Leave alliance';
    case 'give-food':return 'Share food with '+game.players.find(p=>p.id===a.target).name;
    case 'give-flask':return 'Share flask with '+game.players.find(p=>p.id===a.target).name;

    default:return 'End turn';
  }
}
$('turn-token-arm').onclick=()=>{if($('turn-token-arm').disabled)return;turnTokenArmed=!turnTokenArmed;$('turn-token-arm').setAttribute('aria-pressed',String(turnTokenArmed));$('turn-token-arm').textContent=(turnTokenArmed?'Token armed - click to cancel':'Arm turn token')+' ('+(game.players.find(p=>p.id===you).turnTokens||0)+')';};
function diceContext(){
 const player=game?.players.find(p=>p.id===you);
 return {room:room?.code,revision:game?.revision,player:you,actionsTaken:player?.actionsTaken||0,color:player?.color};
}
function mayAct(){return !!game&&connected&&ready&&!room?.paused&&!pending&&!activeSpeech&&!tradePrompt&&!lootClaimPrompt;}
function submitAction(a){
 if(!mayAct())return false;
 const use=turnTokenArmed&&!['end','submit-jail','court-flee','court-surrender'].includes(a.kind);if(use)a={...a,useTurnToken:true};
 turnTokenArmed=false;closeContext();if(a.kind==='rotate')rotateMode=false;if(a.target)view.faceInteraction(you,a.target);
 pending=true;renderActions();renderInteractionDeck();renderGuardChoices();send({type:'action',revision:game.revision,action:a});return true;
}
function act(a){
 if(!mayAct()||dicePrompt.open)return;
 const annotation=annotatedAction(legal,a);
 if(annotation?.rollRequirement){
  const expected=diceContext();
  closeContext();
  dicePrompt.request(expected,annotation.rollRequirement,describe(a),a.kind,()=>{
   const current=diceContext(),fresh=annotatedAction(legal,a);
   // A stale selection must never submit an action or consume a turn.
   return current.room===expected.room&&current.player===expected.player&&current.revision===expected.revision&&
     fresh?.rollRequirement===annotation.rollRequirement&&submitAction(a);
  },()=>battleScene.preview(game,you,annotation));
  return;
 }
 submitAction(a);
}
function renderHeldTrade(panel){
 if(!tradePrompt)return;
 panel.hidden=false;const row=el('div','','proposal-entry');
 if(tradePrompt.waiting){row.append(el('strong','Waiting for an adventurer to answer a trade.'));panel.append(row);return;}
 const x=tradePrompt;row.append(el('strong',x.recipient?'Trade from '+x.giverName:'Waiting for '+x.recipientName),el('span','Offer '+(x.groundOfferLabel||x.give)+' for '+x.want.replaceAll('-',' ')+'. No turn is spent by the responding player.'));
 if(x.recipient){
  const controls=el('div','','proposal-buttons');
  const reply=(response,extra={})=>{if(pending)return;pending=true;send({type:'trade-response',id:x.id,response,...extra});renderProposals();};
  for(const [kind,label] of [['accept','Accept'],['reject','Deny']]){const b=el('button',label);b.disabled=pending||kind==='accept'&&!x.canAccept;b.dataset.tradeResponse=kind;b.onclick=()=>reply(kind);controls.append(b);}
  if(!x.ground){const give=el('select',''),want=el('select','');give.setAttribute('aria-label','Counter: your offered item');want.setAttribute('aria-label','Counter: requested item');
  for(const [select,values] of [[give,x.counterGive],[want,x.counterWant]])for(const value of values){const option=el('option',value);option.value=value;select.append(option);}
  const counter=el('button','Counter');counter.dataset.tradeResponse='counter';counter.disabled=pending||!x.counterGive.length;counter.onclick=()=>reply('counter',{give:give.value,want:want.value});controls.append(give,want,counter);}row.append(controls);
 }
 panel.append(row);
}
function renderProposals(){
 const panel=$('incoming-proposals');panel.replaceChildren();panel.hidden=true;
 if(!game||game.phase!=='playing')return;
 if(lootClaimPrompt){
  panel.hidden=false;const row=el('div','','proposal-entry'),q=lootClaimPrompt;
  row.append(el('strong',q.waiting?'Waiting for a nearby loot decision.':'Claim '+q.item));
  if(!q.waiting&&q.phase==='roll'){
   row.append(el('span',q.rollCount+' of '+q.rollTotal+' adventurers have rolled.'));
   if(q.canRoll||q.ownRoll!==undefined){
    const controls=el('div','','proposal-buttons');
    const die=lootDiceGraphic('d20',q.ownRoll);
    const color=game.players.find(p=>p.id===you)?.color||'#f5ca76';
    die.style.setProperty('--dice-color',/^#[0-9a-f]{6}$/i.test(color)?color:'#f5ca76');die.style.setProperty('--dice-ink','#ffffff');die.style.width='90px';die.style.height='82px';
    if(q.canRoll){
     const button=el('button','');button.type='button';button.className='dice-roll-button';button.disabled=pending;button.dataset.lootClaimRoll='d20';
     button.setAttribute('aria-label','Roll D20 for the disputed loot');
     button.append(die,el('strong','Click dice to roll'));
     button.onclick=()=>{if(pending)return;pending=true;send({type:'loot-claim-roll',id:q.id});renderProposals();};controls.append(button);
    }else controls.append(die,el('strong','Your D20: '+q.ownRoll));
    row.append(controls);
   }else row.append(el('small','Waiting for the claimants to finish rolling.'));
  }else if(!q.waiting){
   row.append(el('span',q.answered?'Waiting for the other eligible adventurers.':'Claim or pass. One die per claimant only if disputed. Fairy fountain water grants first dibs.'));
   if(!q.answered){
    const controls=el('div','','proposal-buttons');
    for(const [response,label] of [['claim','Claim'],['pass','Pass'],['fairy-water','Use Fairy water']]){
     if(response==='fairy-water'&&!q.canUseWater)continue;
     const button=el('button',label);button.type='button';button.disabled=pending;button.dataset.lootClaimResponse=response;
     button.onclick=()=>{if(pending)return;pending=true;send({type:'loot-claim-response',id:q.id,response});renderProposals();};
     controls.append(button);
    }
    row.append(controls);
   }
  }
  panel.append(row);return;
 }
 if(tradePrompt){renderHeldTrade(panel);return;}
 const me=game.players.find(x=>x.id===you);
 const name=id=>[...game.players,...game.monsters,...game.prisoners,...game.guards,...game.merchants].find(x=>x.id===id)?.name||'Guard';
 const term=(item,fallback)=>{const k=item?.kind||fallback;return (item?.qty||1)+' '+(item?.rank?'rank '+item.rank+' ':'')+(k==='flask'?'unidentified flask':k.replaceAll('-',' '));};
 const add=(title,detail,target,accept,reject)=>{
  panel.hidden=false;const row=el('div','','proposal-entry');row.append(el('strong',title),el('span',detail));
  const controls=el('div','','proposal-buttons');
  for(const [kind,label] of [[accept,'Accept'],[reject,'Deny']]){
   const action=legal.find(a=>a.kind===kind&&a.target===target),b=el('button',label);b.type='button';b.dataset.proposalKind=kind;
   b.disabled=!action||pending||!!activeSpeech;b.onclick=()=>{if(action){act(action);renderProposals();}};
   controls.append(b);
  }
  if(controls.firstChild.disabled)row.append(el('small',game.players[game.turn]?.id!==you?'Available on your turn.':'Cannot accept on this turn; terms or capacity may not match.'));
  row.append(controls);panel.append(row);
 };
 for(const x of game.allianceOffers.filter(x=>x.to===you))add('Alliance from '+name(x.from),'Accept to share explored map with this alliance.',x.from,'alliance-accept','alliance-decline');
 for(const x of game.tradeOffers.filter(x=>x.to===you))add('Barter with '+name(x.from),'They give '+term(x.offered,x.give)+' Â· You give '+term(null,x.want),x.from,'player-trade-accept','player-trade-decline');
 if(me?.npcOffer){const x=me.npcOffer;add('Barter with '+name(x.target),'They give '+term(x.item,x.item.kind)+' Â· You give '+term(null,x.give),x.target,'npc-trade-accept','npc-trade-decline');}
 const quote=game.merchantMarket?.quote;
 if(quote){
  const choices=legal.filter(a=>a.target===quote.target&&['market-commit','market-cancel','market-counter','market-barter-counter','market-barter-basket'].includes(a.kind));
  if(choices.length){
   panel.hidden=false;const row=el('div','','proposal-entry');
   row.append(el('strong',name(quote.target)+' offers'));let icons={};try{icons=view.portraits();}catch{}
   const invoke=a=>{const valid=legal.find(x=>a.kind==='market-barter-basket'?x.kind===a.kind&&x.target===a.target:JSON.stringify(x)===JSON.stringify(a));if(valid&&!pending&&!activeSpeech)act(a.kind==='market-barter-basket'?{...valid,items:a.items}:valid);};
   renderQuoteControls(row,{quote,actions:choices,icons,invoke,inventory:()=>ownLocker({returnLabel:'Back to offer'}),disabled:pending||!!activeSpeech});panel.append(row);
  }
 }else{
  const cancelled=legal.find(a=>a.kind==='market-cancel');
  if(cancelled){panel.hidden=false;const row=el('div','','proposal-entry');row.append(el('strong','Merchant offer unavailable'),el('span','The quote is no longer valid. Cancel to finish this negotiation.'));const b=el('button','Cancel');b.type='button';b.dataset.proposalKind=cancelled.kind;b.disabled=pending||!!activeSpeech;b.onclick=()=>act(cancelled);row.append(b);panel.append(row);}
 }
}
function renderAlliances(){
  const p=game.players.find(x=>x.id===you),panel=$('alliances');panel.replaceChildren();
  const add=(text,kind,target)=>{const b=el('button',text),action=legal.find(a=>a.kind==='alliance-'+kind&&a.target===target);b.disabled=pending||!action;b.onclick=()=>{if(action)act(action);};panel.append(b);};
  const allies=game.players.filter(x=>game.alliedIds.includes(x.id));
  if(allies.length){panel.append(el('p','Allied with '+allies.map(x=>x.name).join(', ')+'; meet in a hex to share explored maps.'));const toggle=el('button',p.mapSharing===false?'Map sharing off â€” turn on':'Map sharing on â€” keep private');toggle.id='map-share-toggle';toggle.type='button';toggle.setAttribute('aria-pressed',String(p.mapSharing!==false));toggle.disabled=!!room?.paused;toggle.onclick=()=>send({type:'map-sharing',share:p.mapSharing===false});panel.append(toggle);add('Leave alliance','leave',allies[0].id);}
  for(const other of game.players.filter(x=>x.id!==you&&x.level===p.level&&x.pos===p.pos&&!game.alliedIds.includes(x.id))){
    const offer=game.allianceOffers.some(x=>x.from===other.id&&x.to===you);
    const sent=game.allianceOffers.some(x=>x.from===you&&x.to===other.id);
    if(offer){add('Accept '+other.name,'accept',other.id);add('Decline '+other.name,'decline',other.id);}
    else if(sent)panel.append(el('p','Alliance offered to '+other.name));
    else add('Ally with '+other.name,'offer',other.id);
    const breaks=game.allianceDepartures.filter(x=>x.left===other.id&&x.affected===you);if(breaks.length)panel.append(el('p',other.name+' left your alliance '+breaks.length+' time(s).','trust-warning'));
  }
  if(legal.some(a=>a.kind.startsWith('alliance-'))||allies.length)$('alliance-menu').open=true;
  if(!panel.children.length)panel.append(el('p','Meet an adventurer to offer an alliance.'));
}
function renderTrades(){
 const p=game.players.find(x=>x.id===you),panel=$('trades');panel.replaceChildren();if(interaction?.mode==='dialogue'){panel.append(el('small','Select a character directly to trade.'));return;}
 const others=game.players.filter(x=>x.id!==you&&x.level===p.level&&x.pos===p.pos&&(!interaction?.id||x.id===interaction.id));
 for(const other of others){
  const trust=game.trust.find(t=>t.subject===other.id);const heading=el('strong',other.name);heading.title=trust?.last||'No trust history';panel.append(heading);
  const incoming=game.tradeOffers.find(x=>x.from===other.id&&x.to===you),sent=game.tradeOffers.find(x=>x.from===you&&x.to===other.id);
  const button=(label,kind)=>{const b=el('button',label),a=legal.find(a=>a.kind===kind&&a.target===other.id);b.disabled=!a||pending;b.onclick=()=>a&&act(a);panel.append(b);};
  if(incoming){panel.append(el('div','Offers '+(incoming.offered.rank?'rank '+incoming.offered.rank+' ':'')+incoming.give+' for your '+incoming.want));button('Accept','player-trade-accept');button('Reject','player-trade-decline');}
  else if(sent){panel.append(el('div','Offered '+sent.give+' for '+sent.want));button('Cancel','player-trade-cancel');}
  else{
   const available=legal.filter(a=>a.kind==='player-trade-offer'&&a.target===other.id);
   if(!available.length){panel.append(el('small','No offer available this turn'));continue;}
   const give=el('select',''),want=el('select',''),b=el('button','Offer');give.setAttribute('aria-label','Offer item');want.setAttribute('aria-label','Request item');
   const options=(select,vals)=>select.replaceChildren(...vals.map(v=>{const o=el('option',v);o.value=v;return o;}));
   options(give,[...new Set(available.map(a=>a.give))]);const update=()=>options(want,[...new Set(available.filter(a=>a.give===give.value).map(a=>a.want))]);update();give.onchange=update;
   b.disabled=pending;b.onclick=()=>{const a=available.find(a=>a.give===give.value&&a.want===want.value);if(a)act(a);};panel.append(give,want,b);
  }
 }
 if(others.length)$('trade-menu').open=true;else panel.append(el('p','Meet another adventurer in the same hex.'));
}

function renderInteractionDeck(){
 const people=$('person-cards'),items=$('item-cards'),context=$('interaction-context');
 if(!people||!items||!context)return;
 people.replaceChildren();items.replaceChildren();context.replaceChildren();$('room-item-fallback').replaceChildren();
 if(!game||!view.models.size)return;
 const p=game.players.find(x=>x.id===you),icons=view.portraits(),tile=game.boards[p.level][p.pos];
 const persons=[
 ...game.players.filter(n=>n.level===p.level&&n.pos===p.pos).map(n=>({id:n.id,name:n.name+(n.id===you?' (you)':''),icon:n.role,sub:'Adventurer',player:true})),
 ...game.monsters.filter(n=>n.level===p.level&&(n.pos===p.pos||legal.some(a=>a.target===n.id))&&(n.hp>0||['subdued','spared'].includes(n.disposition))).map(n=>({id:n.id,name:n.name,icon:n.appearance==='dragon'?'dragon':n.id==='boss'?'king':n.species||n.type,sub:n.disposition==='allied'?'Companion':n.disposition==='friendly'?'Peaceful':n.disposition==='subdued'?'Subdued':n.hp+' HP'})),
 ...game.guards.filter(n=>n.level===p.level&&(n.a===p.pos||n.b===p.pos)&&n.disposition!=='killed').map(n=>({id:n.id,name:'Doorway guard',icon:'sentinel',sub:n.disposition||'Guard'})),
 ...game.merchants.filter(n=>n.level===p.level&&n.pos===p.pos).map(n=>({id:n.id,name:n.name||'Mage merchant',icon:'mage',sub:'Merchant'})),
 ...game.prisoners.filter(n=>n.level===p.level&&n.pos===p.pos&&n.status!=='lost').map(n=>({id:n.id,name:n.name||(n.status==='captive'?'Prisoner':n.role),icon:'healer',sub:n.courtClass||n.status}))
 ];
 const card=(wrapper,icon,label,sub,tag,active)=>{
  const b=el('button','','entity-card');b.type='button';b.title=label+(sub?' | '+sub:'');b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(active));
  const img=el('img','','entity-avatar');img.alt='';if(icons[icon]||['mana-crystal','scry-relic','helmet'].includes(icon))img.src=icons[icon]||icons[icon==='mana-crystal'?'gem':icon==='helmet'?'armor':'spell'];b.append(img,el('strong',label),el('small',sub||''));
  if(tag.item&&tag.scope==='room'){
   b.onfocus=()=>inspection.show({item:tag.item,cell:p.pos},view.models);
   b.onblur=()=>inspection.leave();
  }
  b.onclick=()=>{
   if(tag.id){
    view.faceInteraction(you,tag.id);
    const subject=game.guards.some(g=>g.id===tag.id)?{guard:tag.id}:{actor:tag.id};
    pick(subject,view.actorAnchor(tag.id),b);return;
   }
   if(tag.item&&tag.scope==='owned'){openContext({item:tag.item,owned:true,cell:p.pos},null,b);return;}
   if(tag.item&&tag.scope==='room'){openContext({item:tag.item,scope:'room',cell:p.pos},null,b);return;}
   interaction=tag;renderActions();renderTrades();renderInteractionDeck();
  };wrapper.append(b);if(tag.id&&canConverse(game,tag.id,legal,you)){const talk=el('button','ðŸ’¬','entity-speech');talk.type='button';talk.setAttribute('aria-label','Speak to '+label);talk.title='Speak to '+label;talk.onclick=()=>{const subject=game.guards.some(g=>g.id===tag.id)?{guard:tag.id}:{actor:tag.id};pick({...subject,mode:'dialogue'},view.actorAnchor(tag.id),talk);};wrapper.append(talk);}return b;
 };
 const section=(root,title)=>{const head=el('strong',title,'deck-heading'),strip=el('div','','entity-strip');root.append(head,strip);return strip;};
 const hiddenCourierIds=new Set([...game.prisoners,...game.guards,...game.monsters].filter(n=>n.travelingCourier).map(n=>n.id));
 const pstrip=section(people,'Players in hex'),nstrip=section(people,'ANPCs in hex');
 for(const n of persons.filter(n=>n.player&&n.id!==you))card(pstrip,n.icon,n.name,n.sub,{id:n.id},interaction?.id===n.id);
 for(const n of persons.filter(n=>!n.player&&!hiddenCourierIds.has(n.id)))card(nstrip,n.icon,n.name,n.sub,{id:n.id},interaction?.id===n.id);
 if(!persons.some(n=>!n.player&&!hiddenCourierIds.has(n.id)))nstrip.append(el('small','No ANPCs nearby.'));
 if(!persons.some(n=>n.player&&n.id!==you))pstrip.append(el('small','No other adventurers in this hex.'));
 const roomItems=$('room-item-fallback');roomItems.replaceChildren();const room=section(roomItems,'Room items'),owned=section(items,'Your items');
 const roomGoods={relic:(tile.gold||0)+(tile.stash||[]).filter(x=>x.kind==='relic'&&!x.earned).reduce((sum,x)=>sum+(x.qty||1),0),'starter-bag':Number(!!tile.starterBagAvailable),key:Number(!!tile.key),weapon:Number(!!tile.weapon),spell:Number(!!tile.spell),armor:Number(!!tile.armor),runes:Number(!!tile.runeGate),water:Number(!!tile.waterFeature),torch:Number(!!(tile.torch?.fuel>0)),chest:tile.chestCount??0,quest:Number(!!tile.questChest),food:Number(!!tile.food)+(tile.stash||[]).filter(x=>x.kind==='food'&&!x.earned).length,flask:Number(!!tile.flask)+(tile.stash||[]).filter(x=>x.kind==='flask'&&!x.earned).length,'turn-token':(tile.stash||[]).filter(x=>x.kind==='turn-token').length,sigil:(tile.stash||[]).filter(x=>x.kind==='sigil').length,mushroom:(tile.stash||[]).filter(x=>x.kind==='mushroom').length,bag:tile.bags?.length||0};
 for(const [kind,num] of Object.entries(roomGoods))if(num)card(room,['chest','quest'].includes(kind)?'chest':kind==='starter-bag'?'bag':kind,kind==='quest'?'Quest chest':kind==='chest'?'Treasure chests':kind==='starter-bag'?'Small starter bag':kind==='relic'?'Gold coins':kind,String(num),{item:kind,scope:'room'},interaction?.item===kind&&interaction?.scope==='room');
 if(!Object.values(roomGoods).some(Boolean))room.append(el('small','No visible loot.'));
 for(const [kind,num] of Object.entries(counts(p)))if(num)card(owned,kind==='tackle-bag'?'bag':kind==='stored-fish'?'food':kind==='quest-blade'||kind==='quest-lance'?'weapon':kind==='fire-mail'?'armor':kind==='quest-shield'?'shield':kind,kind,String(num),{item:kind,scope:'owned'},interaction?.item===kind&&interaction?.scope==='owned');


 if(!interaction)return;
 const person=persons.find(n=>n.id===interaction.id);
 if(interaction.id&&!person){context.append(el('small','This person is not available here.'));return;}
 let actions=[];
 if(person){actions=contextualPersonActions(legal,person.id,interaction.mode);}
 else if(interaction.scope==='room'){
  const kinds=['runes','quest'].includes(interaction.item)?['rotate-rune','claim-dragon-cache','stairs']:interaction.item==='water'?['draw-water']:interaction.item==='torch'?['take-torch']:interaction.item==='food'?['eat-here','collect']:interaction.item==='flask'?['drink-here','collect']:interaction.item==='bag'?['collect-bag','collect']:interaction.item==='mushroom'?['eat-mushroom-here','collect']:['collect'];
  actions=legal.filter(a=>kinds.includes(a.kind));
 }else{
  const key=interaction.item;actions=legal.filter(a=>a.kind==='drop-'+key||a.kind==='drop-equipped-'+key||a.kind==='cargo-'+key||key==='ale'&&a.kind==='drink-ale'||key==='food'&&a.kind==='eat'||key==='stored-fish'&&a.kind==='eat-stored-fish'||key==='flask'&&(a.kind==='drink'||a.kind==='combat-recover'&&a.give==='potion')||key==='mana-crystal'&&a.kind==='use-mana-crystal'||key==='scry-relic'&&a.kind==='scry-relic'||key==='mushroom'&&a.kind==='eat-mushroom'||(key==='torch'||key==='flint')&&['light-torch','snuff-torch'].includes(a.kind)||key==='weapon'&&['equip-spare-weapon','equip-carried-weapon','equip-quest-blade','equip-quest-lance'].includes(a.kind)||key==='armor'&&['equip-spare-armor','equip-fire-mail'].includes(a.kind)||key==='shield'&&['equip-spare-shield','equip-quest-shield'].includes(a.kind)||key==='quest-blade'&&a.kind==='equip-quest-blade'||key==='quest-lance'&&a.kind==='equip-quest-lance'||key==='fire-mail'&&a.kind==='equip-fire-mail'||key==='quest-shield'&&a.kind==='equip-quest-shield'||key==='helmet'&&a.kind==='equip-spare-helmet'||key==='key'&&a.kind==='jail-break'||key==='cargo'&&a.kind==='cargo-request');
 }
 if(['runes','quest'].includes(interaction.item)&&game.dragonPuzzle){const d=game.dragonPuzzle;if(!d.solved)context.append(el('p','Runes: '+d.dials.map(x=>['Sun','Moon','Flame','Water'][x]).join(' | ')+'. Clues: '+d.clues.join('; ')+'.'));else context.append(el('p','Rune gate open. Cache: '+(d.remaining.map(i=>i.kind+' rank '+i.rank).join(', ')||'claimed')));}
 const bar=el('div','','entity-context-bar');bar.append(el('strong',(interaction.mode==='dialogue'?'Speak to ':'')+(person?.name||interaction.item||'Interaction')));const clear=el('button','Back','entity-back');clear.onclick=()=>{interaction=null;renderTrades();renderInteractionDeck();};bar.append(clear);context.append(bar);
 const compactMarket=interaction.mode!=='dialogue'&&compactMarketChoices(context,actions,person?.id);
 const quick=el('div','','entity-actions');
 const otherBargains=compactMarket?el('details','','market-other-bargains'):null;
 if(otherBargains)otherBargains.append(el('summary','Other merchant actions'));
 for(const action of actions.filter(a=>!['guard-bribe','guard-offer','guard-withdraw','player-trade-offer'].includes(a.kind)&&(!compactMarket||!a.kind.startsWith('market-')&&!['buy-spell','fish-buy-rod','fish-buy-bait'].includes(a.kind)))){const b=el('button',describe(action));b.dataset.actionKind=action.kind;b.disabled=pending;b.onclick=()=>act(action);(otherBargains||quick).append(b);}
 if(otherBargains&&otherBargains.children.length>1)quick.append(otherBargains);
 if(person?.id===you){const b=el('button','Wallet & items');b.onclick=()=>locker(p,icons,game,you);quick.append(b);const c=el('button','Character');c.onclick=()=>details(p,icons);quick.append(c);}
 if(interaction.mode!=='dialogue'&&person&&person.id!==you&&game.players.some(n=>n.id===person.id)){const b=el('button','Trade / gear');b.onclick=()=>{drawerUI?.open('footer','controls');$('trade-menu').open=true;$('trade-actions')?.focus();$('trade-actions')?.scrollIntoView({block:'nearest'});};quick.append(b);}
 if(person?.sub==='captive'&&!p.keys)quick.append(el('small','A jail key is required to unlock this cell.'));
 if(!quick.children.length)quick.append(el('small','No available transaction this turn.'));
 context.append(quick);
}

const actionPickerStates=new Map();
function renderActionPicker(actions,p){
 $('item-actions').replaceChildren();
 const target=interaction?.id||selected?.actor||selected?.guard,mode=interaction?.mode;
 const groups=mode==='dialogue'?[['dialogue','Dialogue']]:target?[['trade','Trades'],['fight','Fighting'],['items','Direct actions']]:[['items','Room & other actions']];
 // Market quotes have their own category and payment screens. Ground and bag actions
 // remain accessible through their relevant object, not duplicated as a long market list.
 for(const [group,title] of groups){
  const offered=actions.filter(a=>!a.kind.startsWith('market-')&&!['grab-item','guard-bribe','guard-offer','guard-withdraw','player-trade-offer'].includes(a.kind)&&(group==='dialogue'?dialogueAction(a.kind):!dialogueAction(a.kind)&&interactionCategory(a.kind)===group)&&(!target?!a.target:a.target===target));
  if(!offered.length)continue;
  const box=el('section','','action-drilldown');const key=JSON.stringify([target||null,mode||null,group,game?.round,game?.turn]);
  if(!actionPickerStates.has(key)){if(actionPickerStates.size>30)actionPickerStates.clear();actionPickerStates.set(key,{});}
  renderActionDrilldown(box,{title,id:group+'-actions',actions:offered,blocked:pending||level!==p.level,describe,invoke:a=>{const choice=legal.find(x=>JSON.stringify(x)===JSON.stringify(a));if(choice&&!pending&&level===p.level)act(choice);},state:actionPickerStates.get(key)});
  $(group==='items'?'item-actions':'actions').append(box);
 }
}
$('waystone-open').onclick=()=>{if(!$('waystone').open)openModal($('waystone'));};
$('waystone-close').onclick=()=>$('waystone').close();
function renderWaystone(){
 const panel=$('waystone'),entry=$('waystone-open'),trial=game?.equipmentTrial;
 entry.hidden=!trial||!!activeSpeech||game.players.find(p=>p.id===you)?.level!==level;
 if(entry.hidden){if(panel.open)panel.close();return;}
 $('waystone-title').textContent=trial.title;
 $('waystone-clue').textContent=trial.solved?(trial.canCarry?'The cache is open. Claim your equipment.':trial.blocked==='strength'?'The cache stays open. This weapon needs '+trial.requiredStrength+' max strength.':trial.blocked==='too-heavy'?'The cache stays open. Lighten your load.':'The cache stays open. Make room in your bag.'):trial.clue;
 $('waystone-pattern').textContent=trial.solved?'Rank '+trial.reward.rank+' '+trial.reward.kind:trial.pattern;
 const answers=$('waystone-answers');answers.replaceChildren();
 const buttons=trial.solved?[[{kind:'trial-claim'},'Claim gear']]:trial.choices.map((x,to)=>[{kind:'trial-answer',to},x]);
 for(const [requested,label] of buttons){
  const action=legal.find(a=>a.kind===requested.kind&&a.to===requested.to),button=el('button',label);button.type='button';button.dataset.waystone=requested.kind;button.disabled=!action||pending;
  button.onclick=()=>{if(action){if(action.kind==='trial-claim')panel.close();act(action);renderWaystone();}};answers.append(button);
 }
}
function renderStairs(){
 const panel=$('stairs-controls');panel.replaceChildren();panel.hidden=true;
 if(!game||activeSpeech||pending||game.phase!=='playing'||game.players.find(x=>x.id===you)?.level!==level)return;
 for(const action of legal.filter(a=>a.kind==='ascend'||a.kind==='stairs')){
  const inForest=level===game.forest?.level,up=!inForest&&(action.kind==='ascend'?level<game.castleStart:level>=game.dragonLevel),name=inForest?'Enter dungeon':up?'Up a level':'Down a level',b=el('button','');
  b.type='button';b.dataset.stairs=action.kind;b.setAttribute('aria-label',name);b.title=name;
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const shape=document.createElementNS(ns,'path');shape.setAttribute('d',up?'M2 19h6v-5h6V9h6V5h2v6h-6v5h-6v5H2zM8 8l5-5 5 5h-3v4h-4V8Z':'M2 5h8v5h6v5h6v6h-2v-4h-6v-5H8V7H2zM11 13h4v4h3l-5 5-5-5h3Z');svg.append(shape);b.append(svg,el('span',name));b.onclick=()=>act(action);
  panel.append(b);panel.hidden=false;
 }
}
let awaitingQuestInvite=false,tradePrompt=null,lootClaimPrompt=null;
function sendQuestParty(key,closeKey,mode){send({type:'quest-membership',key,closeKey,mode});}
/** Entourage details remain in the dock, not on the board. All actions are server-authorized. */
function renderEntourage(){
 const list=$('entourage-list');if(!list)return;list.replaceChildren();
 if(!game)return;
 const blocked=pending||!!activeSpeech,crew=game.companions||[],cargo=game.ownedCargo||[],ids=new Set();
 for(const n of cargo){
  ids.add(n.id);
  const row=el('section','','entourage-member');
  row.append(el('strong',n.name+(n.active?' (Courier)':' (Former courier)')),el('small',(n.active?'Prepaid travel: '+n.travelCredit+' hexes. ':'')+'Cargo: '+n.cargoCount+' / '+n.cargoBag+' slots.'));
  if(n.cargoItems?.length)row.append(el('p',n.cargoItems.map(x=>x.kind+(x.rank?' rank '+x.rank:'')+(x.qty?' Ã—'+x.qty:'')).join(', ')));
  const controls=el('div','','entourage-controls');
  for(const a of legal.filter(x=>x.target===n.id&&(/^(cargo-|renew-courier|dismiss-courier|npc-|entourage-)/.test(x.kind)))){
   const b=el('button',describe(a));b.disabled=blocked;b.onclick=()=>act(a);controls.append(b);
  }
  row.append(controls);list.append(row);
 }
 for(const n of crew){if(ids.has(n.id))continue;const row=el('section','','entourage-member');row.append(el('strong',n.name),el('small',n.role));for(const a of legal.filter(x=>x.target===n.id&&/^(npc-|entourage-)/.test(x.kind))){const b=el('button',describe(a));b.disabled=blocked;b.onclick=()=>act(a);row.append(b);}list.append(row);}
 if(!cargo.length&&!crew.length&&!game.company?.length)list.append(el('p','No followers or couriers.'));
}
function renderActions(){
  if($('item-dialog').open)refreshLocker(game?.players.find(p=>p.id===you),view.portraits(),game,you);
 showActivity(game?.phase==='playing'&&(game.remoteQuest||game.players.find(p=>p.id===you)?.level===level)?game.activity:null,legal,act,pending||!!activeSpeech,sendQuestParty);
 showRiverFishing(game?.phase==='playing'&&(game.remoteQuest||game.players.find(p=>p.id===you)?.level===level)?game.riverFishing:null,legal,act,pending||!!activeSpeech,sendQuestParty);
 showForestTrial(game?.forest,legal,act,pending||!!activeSpeech,game?.players.find(p=>p.id===you)?.level===game?.forest?.level&&level===game?.forest?.level);
 renderStairs();renderWaystone();showSideChallenge(game?.phase==='playing'&&(game.remoteQuest||game.players.find(p=>p.id===you)?.level===level)?game.sideChallenge:null,legal,act,pending||!!activeSpeech,sendQuestParty);
 showKit(game?.players.find(p=>p.id===you),legal,act,pending||!!activeSpeech,game);
 showStone(game,game?.players.find(p=>p.id===you),legal,act,pending||!!activeSpeech);
 showRing(game?.phase==='playing'?game.players.find(p=>p.id===you):null,legal,act,pending||!!activeSpeech);
  showArmorer(game?.players.find(p=>p.id===you),legal,act,pending||!!activeSpeech);
  showDice(game,game?.players.find(p=>p.id===you),legal,act,pending||!!activeSpeech);
  companyMenu(game,game?.players.find(p=>p.id===you),legal,act,pending||!!activeSpeech);
  renderEntourage();
  courtActions(game,game?.players.find(p=>p.id===you),legal,act,pending||!!activeSpeech);
  gateChoices(game,game?.players.find(p=>p.id===you),legal,act,pending||!!activeSpeech);
  $('actions').replaceChildren();$('item-actions').replaceChildren();$('inventory-actions').replaceChildren();$('move-options').replaceChildren();
  const herePlayer=game?.players.find(p=>p.id===you);
  const sealedRoom=herePlayer?game.boards[herePlayer.level]?.[herePlayer.pos]:null;
  const sealed=!!sealedRoom?.sealActive;
  $('move-options').hidden=(!showMoves&&game?.opening?.stage!=='home')||sealed;
  $('move-legend').hidden=sealed;
  $('sealed-marquee').hidden=!sealed;
  $('toggle-moves').disabled=sealed;
  if(sealed){
    const actions=legal.filter(a=>a.target===sealedRoom.sealWarden);
    const options=actions.filter(a=>['attack','subdue-enemy','offer-flask','guard-bribe','talk-creature'].includes(a.kind)).map(a=>describe(a));
    const msg='SEALED ROOM â€” '+(sealedRoom.sealWardenName||'The warden')+' holds the exits. '
      +(options.length?'Your legal options: '+options.join(' Â· ')+'. ':'Resolve the warden on your turn. ')
      +'The passages reopen when the warden is no longer hostile.';
    if($('sealed-message').textContent!==msg)$('sealed-message').textContent=msg;
  }else $('sealed-message').textContent='';

  $('toggle-moves').textContent=showMoves?'Hide moves Â· Shift':'Show moves Â· Shift';
  $('toggle-moves').setAttribute('aria-pressed',String(showMoves));
  if(!game)return;
  const p=game.players.find(p=>p.id===you);
  const tile=Number.isInteger(selected?.tile)?game.boards[level][selected.tile]:null;
  $('paid-direction').hidden=!(game.paidDirection?.level===level);
  $('paid-direction').textContent=game.paidDirection?.blocked?'Gold arrow: rotate to align':'Gold arrow: paid direction';
  const guard=selected?.guard&&game.guards.find(g=>g.id===selected.guard);
  const actor=selected?.actor&&(game.players.find(x=>x.id===selected.actor)||game.monsters.find(x=>x.id===selected.actor));
  $('selection').textContent=guard?'Guarded doorway Â· '+guard.hp+'/'+guard.maxHp+' HP Â· Bribe costs '+guard.bribe+' relic(s)'+(guard.refused?' Â· Loyal: refuses bribes':''):tile&&!tile.discovered?(tile.frontier?'Unexplored chamber. Enter to discover its contents.':'Unknown passage. Shift a nearby wall to open a route.'):tile?cellName(tile.id)+' Â· '+(tile.shared?'Allied map Â· ':'')+(tile.gold?tile.gold+' relics Â· ':'')+(tile.weapon?'Weapon upgrade Â· ':'')+(tile.spell?'Magic upgrade Â· ':'')+(tile.waterFeature?(tile.waterFeature==='fountain'?'Fountain | ':'Water pool | '):'')+(tile.armor?'Armor Â· ':'')+(tile.prisoner?'Prisoner Â· ':'')+(tile.key?'Jail key Â· ':'')+(tile.bags?.length?'Loot bags Â· ':'')+(tile.stash?.length?'Dropped items Â· ':'')+(tile.trap?.spent?'Sprung '+tile.trap.kind+' Â· ':'')+(tile.food?'Food Â· ':'')+(tile.flask?'Unidentified flask Â· ':'')+(tile.portal?'Open portal':tile.id===12?'Entrance':level===game.boards.length-1&&tile.id===24?'Vault portal':'Dungeon chamber'):actor?(actor.name||actor.type.toUpperCase())+' Â· '+actor.hp+'/'+actor.maxHp+' HP':'Click a room or monster.';
  const here=game.monsters.filter(m=>(m.hp>0||m.disposition==='subdued'||m.disposition==='spared')&&m.level===p.level&&m.pos===p.pos);
  $('encounter').textContent=p.castleAlert?'CASTLE ALERT: Choose an open exit and risk an escape roll, or submit to arrest.':p.arrestGuard?(p.guardEncounter?.phase==='bribe'?'ARREST DEMANDED: Try an available escape or submit to jail.':'ARREST DEMANDED: Resist the guard or submit to jail.'):p.jailTurns?(p.custody==='rack'?'RACK: ':'JAILED: ')+p.jailTurns+' lost turns remain. '+(p.keys&&p.custody!=='rack'?'Use a key to return to where you were captured.':'Waiting for release at this level entrance.'):here.length?'Encounter! '+here.map(m=>(m.name||m.type)+(m.disposition==='allied'?' changed allegiance':m.disposition==='deserted'?' fleeing':m.disposition==='subdued'?' subdued':m.disposition==='spared'?' spared':m.id==='boss'?(game.kingProtected?' awaiting the defeat of his royal guards':' ready to surrender'):m.type==='boss'&&(['mage','healer'].includes(p.role)?p.spell:p.weapon)<m.requiredWeapon?' requires rank '+m.requiredWeapon+' '+(['mage','healer'].includes(p.role)?'magic':'weapon')+' from a chest or trade':m.id==='boss'&&game.kingProtected?' protected by remaining enemies':' '+m.hp+'/'+m.maxHp+' HP')).join(' Â· '):(p.pos===12&&p.level<game.boards.length-1&&game.unlockedLevel<=p.level?'Entrance to this level. Neutralize the defenders to reveal the portal.':'Room clear. Explore the green passages.');
  const merchant=game.merchants.find(m=>m.level===p.level&&m.pos===p.pos);
  if(merchant){
    const traded=p.tradedMerchants.includes(merchant.id);
    const offer=traded?'Already traded with you.':merchant.tradeOffer?'Offers rank '+merchant.tradeOffer.rank+' magic for '+merchant.tradeOffer.relics+' relics or comparable spare weapon.':'No offer right now.';
    $('encounter').append(' Mage Merchant: '+offer+' You have '+p.gold+' relic(s) and '+p.spareWeapons.length+' spare weapon(s).');
  }
  const offer=game.prisoners.find(n=>n.tradeOffer&&n.level===p.level&&n.pos===p.pos)?.tradeOffer;
  if(offer)$('encounter').append(' Courier offers food for '+offer.relics+' relic.');
  if(p.followPath?.length)$('encounter').append(' Follow your ally on your turn or choose another route to leave the alliance.');
  if(legal.length&&legal.every(a=>['attack','subdue-enemy','offer-flask','pacify-monster'].includes(a.kind))&&p.monsterThreats?.some(id=>legal.some(a=>a.target===id)))$('encounter').append(' Under attack: fight or try an available food, relic, or unidentified flask offering.');
  const chestLocked=game.boards[p.level][p.pos]?.lootLocked;
  if(chestLocked)$('encounter').append(' Chest locked: defeat or bribe every hostile obstacle first.');
  else if(legal.some(a=>a.kind==='collect'))$('encounter').append(' Loot available: choose Open chest / collect remaining loot.');
  if(view.models.size)showRevealedItems($('selection'),tile,view.portraits());
  $('encounter').classList.toggle('danger',!!p.castleAlert||!!p.arrestGuard||here.some(m=>m.hp>0)||chestLocked);
  const notes=p.hints??[];
  $('clues').replaceChildren(...(notes.length?notes.slice().reverse().map(h=>el('div',h.source+': '+h.text,'clue')):[el('p','No unfinished notes. Ask someone for information.')]));
  for(const button of document.querySelectorAll('[data-walk]')){
    const action=directionAction(button.dataset.walk,p);
    button.disabled=pending||level!==p.level||!action;
    const short=DIRECTIONS.find(d=>d.name===button.dataset.walk).short;
    const step=p.followPath?.[0];
    button.textContent=action?.kind==='leave-home'?'Enter next hex':action?.kind==='enter-wilds'?'Enter wilds '+short:action?.kind==='embark-river'?'Pay boatman (1 mushroom)':action?.kind==='merchant-return'?'Ask merchant to return':action?.kind==='retreat'?'Retrace trail':action?.kind==='move'?(step?(step.level===p.level&&step.pos===action.to?'Follow '+short:'Scout '+short):'Go '+short):action?.kind==='select-guard'?'Guard '+short:action?.kind==='rotate'?'Rotate path':short;
    if(action?.rollRequirement){button.textContent+=' ðŸŽ²';button.title='Requires '+action.rollRequirement;}else button.removeAttribute('title');
    button.setAttribute('aria-label',action?.kind==='rotate'?'Rotate current hex clockwise':action?.kind==='select-guard'?'Inspect guarded '+button.dataset.walk+' passage':'Move '+button.dataset.walk);

  }
  const a=legal.filter(x=>!['buy-armor','sell-armor','trade-armor','ask-dance','question-dancer','court-pay','court-refuse','finish-dance','jam-gears','dash-gears','earn-mask-fee','buy-mask','end','scry','scry-mana','scry-relic','free-seer','turn-lock','search-wall','open-hex','fairy-wish'].includes(x.kind));
  const sorted=a.slice().sort((x,y)=>Number(y.to===selected?.tile||(y.target===selected?.actor||y.target===selected?.guard))-Number(x.to===selected?.tile||(x.target===selected?.actor||x.target===selected?.guard)));
  for(const action of sorted){
    const b=el('button',describe(action));b.dataset.kind=action.kind;b.dataset.action=JSON.stringify(action);
    if((action.to!==undefined&&action.to===selected?.tile)||(action.target&&(action.target===selected?.actor||action.target===selected?.guard)))b.classList.add('active');
    b.disabled=pending;b.onclick=()=>act(action);
    const inventory=action.kind.startsWith('drop-')||action.kind.startsWith('cargo-')||action.kind.startsWith('equip-')||action.kind==='collect-bag';
    const navigation=['move','rotate'].includes(action.kind);
    if(['leave-home','move','embark-river','attempt-unmasked-ball','merchant-return','retreat','pixie-flight','fairy-invisibility','court-flee','court-surrender'].includes(action.kind))$('move-options').append(b);
    else if(inventory)$('inventory-actions').append(b);else if(['search-cache','unlock-keyed-passage'].includes(action.kind))$('move-options').append(b);
  }
  $('eat').disabled=pending||!legal.some(x=>x.kind==='eat');
  $('drink').disabled=pending||!legal.some(x=>x.kind==='drink');
  $('eat').hidden=!legal.some(x=>x.kind==='eat');$('drink').hidden=!legal.some(x=>x.kind==='drink');
  $('supplies').hidden=$('eat').hidden&&$('drink').hidden;
  $('context-actions').hidden=false;
  if(notes.length!==lastClueCount){if(notes.length>lastClueCount)$('clue-menu').open=true;lastClueCount=notes.length;}
  const journalButton=$('modal-notes-trigger');if(journalButton)journalButton.textContent=notes.length?'Notes ('+notes.length+')':'Notes';
  $('rotate-mode').textContent=rotateMode?'Rotate â€¢ On':'Rotate mode';
  $('rotate-mode').setAttribute('aria-pressed',String(rotateMode));
  const canRotate=legal.some(a=>a.kind==='rotate'&&a.to===p.pos&&a.dir===1);
  const mayExplain=game.smartRotation&&legal.some(a=>a.kind==='end')&&!p.jailTurns;
  $('rotate-current').disabled=pending||level!==p.level||!canRotate&&!mayExplain;
  $('rotate-current').textContent=!canRotate&&mayExplain?'No other outlets (no turn spent)':'Rotate here';
  $('rotate-current').title=!canRotate&&mayExplain?'No other usable outlet. The current path is unchanged.':game.smartRotation?'Rotate to the next usable outlet clockwise':game.rotationSafetyBlocked?'That turn would close another adventurerâ€™s last escape route.':'Rotate current chamber clockwise';
  renderActionPicker(sorted,p);
  const escape=legal.find(a=>a.kind==='jail-break');
  const cellmates=p.jailTurns?game.prisoners.filter(n=>n.jailCell&&n.level===p.level&&n.pos===p.pos).length:0;
  const keyButton=$('jail-escape');
  keyButton.hidden=!escape;keyButton.disabled=pending||!escape;
  keyButton.textContent=cellmates?'Use key and free '+cellmates+' cellmate'+(cellmates===1?'':'s'):'Use jail key';
  keyButton.onclick=()=>escape&&act(escape);
  $('end-turn').textContent=p.jailTurns?(p.custody==='rack'?'Wait on rack':'Wait in jail'):'Pass turn';
  $('end-turn').disabled=pending||!legal.some(x=>x.kind==='end');
  if(level!==p.level)$('selection').append(' Â· Watching the other floor.');
}

$('dialogue-done').onclick=()=>{
 if(!activeSpeech?.canDismiss||pending||!game)return;
 pending=true;$('dialogue-done').disabled=true;renderGuardChoices();
 const speaker=activeSpeech.speaker;
 if(speaker&&[...game.monsters,...game.prisoners,...game.merchants].some(n=>n.id===speaker))followup={speaker,code:room.code};
 send({type:'dismiss-dialogue',revision:game.revision});
};
$('solo').onclick=()=>lobbyAction(true);$('host').onclick=()=>lobbyAction(false);
$('join').onclick=()=>{if(!characterCanStart()){$('lobby-status').textContent='Create a new character or load an unused draft before joining a new campaign.';return;}newCharacterPending=currentCharacter();send({type:'join',code:$('room-input').value.trim(),name:$('name').value.trim(),role:$('role').value,race:$('race').value,sex:$('sex').value,color:$('player-color').value,appearance:currentAppearance(),lobbyReady:false});};
$('start').onclick=()=>send({type:'start',fillBots:$('fill-bots').checked});
$('waiting-leave').onclick=()=>send({type:'leave'});
$('copy-invite').onclick=async()=>{if(room){const url=location.origin+'/vault-shift/play?room='+room.code;await navigator.clipboard.writeText(url);$('waiting-status').textContent='Invitation copied. Share with players who can reach this server.';}};
$('level-nav').onchange=()=>{closeContext();const val=$('level-nav').value;if(val==='')return;const chosen=Number(val);if(game&&visitedMapLevels(game,you).some(l=>l.level===chosen)){level=chosen;selected=null;render();}};
for(const button of document.querySelectorAll('[data-walk]'))button.onclick=()=>walk(button.dataset.walk);
$('rotate-mode').onclick=()=>{rotateMode=!rotateMode;renderActions();};
$('rotate-current').onclick=()=>{
  if(!game||pending)return;const p=game.players.find(p=>p.id===you);
  const choice=legal.find(a=>a.kind==='rotate'&&a.to===p.pos&&a.dir===1);if(choice&&level===p.level)act(choice);else if(game.smartRotation&&level===p.level)status('No other usable outlets. Your hex is unchanged and no turn was spent.');
};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#context-modal,#scene-context,#item-inspection')&&e.target!==$('scene'))closeContext();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('scene-context').hidden){e.preventDefault();closeContext(true);}});
$('scene').addEventListener('keydown',e=>{
 if(!game||!(e.key==='Enter'||e.key==='F10'&&e.shiftKey||e.key==='ContextMenu'))return;
 e.preventDefault();e.stopPropagation();
 const p=game.players.find(x=>x.id===you);pick(Number.isInteger(selected?.tile)?selected:{tile:p.pos});
});
function toggleMoves(){
  showMoves=!showMoves;
  if(game){const player=game.players.find(p=>p.id===you),mapFocus=resolveFocusPlayer(game,you,focusPlayerId),canAct=game.players[game.turn]?.id===you&&mapFocus?.id===you&&level===player.level;view.update(game,level,selected?.tile,canAct?legal:[],mapFocus?.level===level?mapFocus.pos:null,canAct&&showMoves,characterViewActive&&game.players[game.turn]?.id===you&&mapFocus?.id===you,mapFocus?.id===you);}
  renderActions();
}
$('toggle-moves').onclick=toggleMoves;
window.addEventListener('keydown',e=>{
  if(!game||activeModal()||e.repeat||['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName))return;
  if(e.key==='Shift'){e.preventDefault();toggleMoves();return;}
  const direction={ArrowUp:'northeast',ArrowDown:'southwest',ArrowLeft:'west',ArrowRight:'east',q:'northwest',w:'northeast',e:'east',a:'west',s:'southwest',d:'southeast','7':'northwest','9':'northeast','4':'west','6':'east','1':'southwest','3':'southeast'}[e.key];
  if(direction){e.preventDefault();walk(direction);}
});
$('reset-camera').onclick=()=>view.reset();
$('center-hero').onclick=()=>setFocusPlayer(you);
$('character-view').onclick=()=>{
  if(!canUseCharacterView(game,you))return;
  characterViewActive=!characterViewActive;focusPlayerId=you;
  const target=resolveFocusPlayer(game,you,focusPlayerId);if(!target){characterViewActive=false;return;}
  level=target.level;selected={tile:target.pos};interaction=null;focusCameraPending=true;focusCameraFresh=true;render();
};
$('end-turn').onclick=()=>act({kind:'end'});
$('eat').onclick=()=>act({kind:'eat'});
$('drink').onclick=()=>act({kind:'drink'});
$('leave').onclick=()=>{if(room)send({type:'leave'});};
$('play-again').onclick=()=>send({type:'leave'});
if(params.get('room'))$('room-input').value=params.get('room').toUpperCase();
$('network').textContent='ONLINE ROOMS';
view.load().then(()=>{ready=true;previewCharacter();finishStartup();$('lobby-status').textContent='Blender asset library ready.';status('One action per turn. Click the die when chance is required.');maybeDemo();}).catch(e=>{status(e.message,true);$('lobby-status').textContent='Could not load the dungeon models.';});



setupLocker({getActions:()=>mayAct()&&game?.players[game.turn]?.id===you&&!dicePrompt.open?legal:[],perform:act,describe});

const glossaryEntries=[
 ['orc','Orc','A speaking adversary who avoids sunlight but needs indoor light to see at a distance; may agree to parley.'],
 ['gnome','Gnome','Peaceful forest and garden dweller. Values ingenuity, strength, useful deeds, mushrooms, coins and jewels. Can barter or give finite rewards, and defends itself when challenged.'],
 ['imp','Imp','An immortal grounded trickster who values riddles, cunning, mushrooms and magical objects. May barter or reward clever deeds; it can be subdued, not killed.'],
 ['fairy','Fairy','Immortal flying creature near water. Values wisdom, kindness, water, elixirs, jewels, shiny gifts and magical symbols. May reward deeds or barter; it defends itself only against aggression.'],
 ['snake','Woodland snake','An instinctive venomous animal, not a speaking character. A penetrating bite causes persistent venom; only a healing potion cures it.'],
 ['crocodile','River crocodile','An instinctive river predator with a powerful bite. A food ration may pacify it briefly; it cannot speak, barter or join an adventurer.'],
 ['thief','Thief','A cunning pickpocket who may steal a loose item, flee with it, or agree to barter.'],
 ['beast','Beast','A more instinctive creature driven by nearby movement and danger.'],
 ['goblin','Goblin','Intelligent, cunning dungeon resident. May reason, accept a bribe or sell a clue, but a truce is temporary and a goblin never joins as an ally or courier.'],
 ['sentinel','Sentinel','An armed defender. It may fight, surrender after defeat, or recognize your deeds. A guard may pledge earned loyalty but is never a courier.'],
 ['warrior','Doorway guard','A guard protecting a passage. A bribe may buy passage, never loyalty. A suspicious guard may demand arrest, with an available flee attempt or surrender. Mercy and recognized deeds may earn loyalty. Never a courier.'],
 ['rogue','Knave','A castle servant who may trade goods, accept a price for loyalty, or work as a courier. Suspicious knaves may report you to the guard.'],
 ['mage','Noble','A court figure who may offer private information for gold or goods, or political support earned through mercy and deeds. Nobles may report suspicious visitors and never serve as couriers.'],
 ['mage','Mage merchant','An autonomous trader with finite public stock, asking prices, counteroffers and barter. Forest merchants prefer mushrooms; dungeon merchants prefer coins and relics. Directional clues are a commodity.'],
 ['healer','Captive','A prisoner may sell a clue. Freeing one consumes a jail key; afterward they may choose courier work or accept a price for loyalty. Gratitude and loyalty are not guaranteed.'],
 ['healer','Guide','A willing freed character who may offer a directional clue for payment.'],
 ['rogue','Courier','A willing freed prisoner or castle knave hired for prepaid travel. Personal possessions are separate from cargo. Normal departure allows first dibs and public overflow; protest departures may take cargo away.'],
 ['boss','Dungeon guardian','A formidable boss who guards a portal. Advanced weapons or magic are needed to overcome it.'],
 ['dragon','Ancient Dragon','The powerful final dungeon boss guarding the route to the castle.'],
 ['king','King','The king surrenders when all royal defenders are neutralized or change allegiance; the crown goes to the rightful winner.']
];
$('open-glossary').onclick=()=>{
 if(!view.models.size)return;
 const icons=view.portraits(),list=$('glossary-cards');list.replaceChildren();
 for(const [icon,name,description] of glossaryEntries){
   const card=el('article','','glossary-card'),img=el('img','','glossary-avatar');img.alt=name+' 3D portrait';img.src=icons[icon];const body=el('div','');body.append(el('h3',name),el('p',description));card.append(img,body);list.append(card);
 }
 openModal($('anpc-glossary'));
};
$('close-glossary').onclick=()=>$('anpc-glossary').close();

$('open-rules').onclick=()=>openModal($('rules-guide'));
$('close-rules').onclick=()=>$('rules-guide').close();
let lastPadButtons=[],lastPadDirection='',padFocus=-1,lastPadId='';
function focusableControls(){
 const modal=activeModal(),context=$('scene-context');
 const root=modal||(!context.hidden?context:document);
 return [...root.querySelectorAll('button:not([disabled])')].filter(b=>b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden');
}
function focusPad(step){
 const list=focusableControls();if(!list.length)return;
 const current=list.indexOf(document.activeElement);padFocus=(current+step+list.length)%list.length;
 document.querySelectorAll('.gamepad-focus').forEach(e=>e.classList.remove('gamepad-focus'));
 list[padFocus].classList.add('gamepad-focus');list[padFocus].focus();list[padFocus].scrollIntoView({block:'nearest',inline:'nearest'});
}
function gamepadDirection(pad){
 const x=pad.axes?.[0]||0,y=pad.axes?.[1]||0;
 if(Math.hypot(x,y)>.65){
   const d=Math.round(Math.atan2(y,x)/(Math.PI/3));
   return ({0:'east',1:'southeast',2:'southwest',3:'west','-3':'west','-2':'northwest','-1':'northeast'})[d];
 }
 return pad.buttons[12]?.pressed?'northeast':pad.buttons[13]?.pressed?'southwest':pad.buttons[14]?.pressed?'west':pad.buttons[15]?.pressed?'east':'';
}
function readPad(){
 const pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p&&p.connected&&p.mapping==='standard');
 if(!pad){lastPadButtons=[];lastPadDirection='';if(lastPadId){$('gamepad-status').textContent='Gamepad disconnected.';lastPadId='';}return;}
 if(pad.id!==lastPadId){lastPadId=pad.id;$('gamepad-status').textContent='Connected: '+pad.id;}
 const pressed=pad.buttons.map(b=>!!b.pressed),edge=i=>pressed[i]&&!lastPadButtons[i],direction=gamepadDirection(pad);
 const modal=activeModal();
 if(edge(4))focusPad(-1);else if(edge(5))focusPad(1);
 else if(edge(0)){const active=document.activeElement;if(active?.tagName==='BUTTON'&&!active.disabled&&active.getClientRects().length)active.click();else focusPad(1);}
 else if(edge(1)){if(modal){if(typeof modal.requestClose==="function")modal.requestClose();else modal.close();}else if(!$('scene-context').hidden)closeContext(true);else if(game){interaction=null;renderInteractionDeck();renderTrades();}}
 else if(game&&!modal&&!pending){
   if(edge(2))toggleMoves();
   else if(edge(3)){const p=game.players.find(p=>p.id===you);locker(p,view.portraits(),game,you);}
   else if(edge(9)&&legal.some(a=>a.kind==='end'))act({kind:'end'});
   else if(direction&&direction!==lastPadDirection)walk(direction);
 }
 lastPadButtons=pressed;lastPadDirection=direction;
}
setInterval(readPad,80);
export {view,renderEntourage};

function organizeFooter(){
 const footer=document.querySelector('.game-footer'),old=footer.querySelector('.footer-panels'),deck=$('interaction-deck');
 const grid=el('section','','footer-three');grid.setAttribute('aria-label','Character, group and inventory');
 const column=(title)=>{const c=el('section','','footer-column');c.append(el('h2',title,'column-title'));grid.append(c);return c;};
 const left=column('Player info'),middle=column('Group info'),right=column('Player items');
 left.dataset.mobilePanel='player';middle.dataset.mobilePanel='group';right.dataset.mobilePanel='items';
 const append=(root,...nodes)=>nodes.filter(Boolean).forEach(n=>root.append(n));
 const companion=el('p','');companion.id='group-summary';
 append(left,$('player-panel'),$('survival'),$('turn-token-arm'));
 append(middle,companion,$('person-cards'));
 append(right,$('carry'),$('item-cards'),$('inventory-menu'));
 const near=el('details','','board-fallback');near.id='board-fallback';
 near.append(el('summary','Accessible controls & room details'));
 const options=el('div','','board-fallback-body');
 append(options,$('movement').parentElement,$('end-turn'),$('context-actions'),$('item-actions'),$('room-item-fallback'),
  $('interaction-context'),$('selection').parentElement,$('supplies'),$('trade-menu'),$('alliance-menu'),old.querySelector('.game-quest'),old.querySelector('.help'));
 near.append(options);
 // Modal panels reuse the real inputs and buttons, never a second copy.
 const mobile=$('mobile-game-panel'),toggle=$('mobile-game-toggle'),pop=$('mobile-game-menu');
 const header=document.querySelector('body > header'),root=document.body;
 const entourage=column('Entourage');entourage.dataset.mobilePanel='entourage';
 const entourageList=el('div','','entourage-list');entourageList.id='entourage-list';
 entourage.append(entourageList,$('company'));
 const logPanel=column('Match log');logPanel.dataset.mobilePanel='log';logPanel.append($('match-log'),$('last-move'),$('status'));
 const modal=(id,title,...nodes)=>{
  const d=el('dialog','','game-modal');d.id=id;d.setAttribute('aria-label',title);
  const heading=el('div','','game-modal-bar'),h=el('h2',title),close=el('button','Close');close.type='button';close.onclick=()=>d.close();heading.append(h,close);
  const contents=el('div','','game-modal-content');append(contents,...nodes);d.append(heading,contents);root.append(d);return d;
 };
 const playerDialog=modal('player-modal','Character',left);
 const groupDialog=modal('group-modal','Group',middle,$('roster'),reactionHud.root);
 const inventoryDialog=modal('inventory-modal','Inventory & nearby loot',right,$('room-item-fallback'));
 const entourageDialog=modal('entourage-modal','Entourage',entourage);
 const logDialog=modal('log-modal','Match log',logPanel);
 const notesDialog=modal('notes-modal','Private journal',el('p','Read your own saved notes at any time. Notes are not belongings and use no bag space. Fulfilled notes disappear automatically.'),$('clue-menu'));$('clue-menu').open=true;
 const controlDialog=modal('actions-modal','Game actions',mobile,near);
 const settingsDialog=modal('settings-modal','Settings & map',header.querySelector('.top-tools'),$('network'),$('open-rules'),$('open-glossary'));
 const activityNodes=['waystone-open','stairs-controls','jail-escape','activity-open','river-fishing-open','side-challenge-open','six-lock-launcher','six-lock','forest-trial-panel','seer-stone','quest-kit','court-actions','combat-rubric','armorer'].map(id=>$(id));
 const activitiesDialog=modal('activities-modal','Nearby activities',...activityNodes);
 const dialogueDialog=modal('dialogue-modal','Conversation',$('dialogue-resolve'));
const closeConversation = () => {
  if (activeSpeech?.canDismiss) {
    $('dialogue-done').click();
  } else {
    dialogueDialog.close();
  }
};
dialogueDialog.querySelector('.game-modal-bar button')
  .onclick = closeConversation;
dialogueDialog.addEventListener('cancel', event => {
  if (!activeSpeech?.canDismiss) return;
  event.preventDefault();
  closeConversation();
});
 const dialogueInventory=el('button','Inventory');dialogueInventory.type='button';dialogueInventory.id='dialogue-inventory';dialogueInventory.title='Inspect your belongings without ending this conversation';dialogueInventory.onclick=()=>ownLocker({returnLabel:'Back to conversation',inspectChild:true});dialogueDialog.querySelector('.game-modal-bar').append(dialogueInventory);
 const dialogueNotes=el('button','Read notes');dialogueNotes.type='button';dialogueNotes.onclick=()=>openModal(notesDialog,{inspectChild:true});dialogueDialog.querySelector('.game-modal-bar').append(dialogueNotes);
 const openConversation=()=>openModal(dialogueDialog,{priority:!!activeSpeech?.canDismiss});
 const offersDialog=modal('offers-modal','Offers & decisions',$('incoming-proposals'));
 const offerNotes=el('button','Read notes');offerNotes.type='button';offerNotes.onclick=()=>openModal(notesDialog,{inspectChild:true});offersDialog.querySelector('.game-modal-bar').append(offerNotes);
 contextDialog=modal('context-modal','Chamber interaction',$('scene-context'));
 contextDialog.addEventListener('close',()=>{if(!$('scene-context').hidden)closeContext(true);});
 contextDialog.addEventListener('cancel',e=>{e.preventDefault();closeContext(true);});
 // The board context already has its own explicit Dismiss/Put back button.
 contextDialog.querySelector('.game-modal-bar').hidden=true;
 $('rules-guide').classList.add('game-modal-native');$('anpc-glossary').classList.add('game-modal-native');
 const menuDialog=modal('game-menu-dialog','Game menu',pop);
 old.hidden=true;deck.hidden=true;grid.hidden=true;
 const pickDialogs={player:playerDialog,group:groupDialog,items:inventoryDialog,controls:controlDialog,entourage:entourageDialog,log:logDialog,notes:notesDialog,settings:settingsDialog,activities:activitiesDialog,dialogue:dialogueDialog,offers:offersDialog};
 for(const [label,pick] of [['Entourage','entourage'],['Match log','log'],['Private notes','notes'],['Settings & map','settings'],['Nearby activities','activities'],['Conversation','dialogue'],['Offers & decisions','offers']]){
  const b=el('button',label);b.type='button';b.dataset.mobilePick=pick;pop.append(b);
 }
 for(const b of pop.querySelectorAll('button[data-mobile-pick]'))b.onclick=()=>{menuDialog.close();if(b.dataset.mobilePick==='dialogue')openConversation();else openModal(pickDialogs[b.dataset.mobilePick]);};
 const privateMap=installPrivateMap(dialog=>{menuDialog.close();openModal(dialog);});pop.append(privateMap.button,battleScene.button);battleScene.button.onclick=()=>{menuDialog.close();battleScene.show();};
 toggle.hidden=true;pop.hidden=false;near.open=true;
 const makeTrigger=(label,title,dialog,id)=>{const b=el('button',label);b.type='button';b.id=id;b.setAttribute('aria-label',title);b.setAttribute('aria-haspopup','dialog');b.onclick=()=>openModal(dialog);return b;};
 const headerTrigger=makeTrigger('â˜° Menu','Open game menu',menuDialog,'header-drawer-handle');
 const actionsTrigger=makeTrigger('Actions','Open game actions',controlDialog,'footer-drawer-handle');
 const inventoryTrigger=makeTrigger('Inventory','Inspect my belongings',$('item-dialog'),'modal-own-inventory-trigger');inventoryTrigger.onclick=()=>ownLocker();
 const activitiesTrigger=makeTrigger('Activities','Open nearby activities',activitiesDialog,'modal-activities-trigger');
 const notesTrigger=makeTrigger('Notes','Read my private journal',notesDialog,'modal-notes-trigger');
 const dialogueTrigger=makeTrigger('Dialogue','Open pending conversation',dialogueDialog,'modal-dialogue-trigger');
 dialogueTrigger.onclick=openConversation;
 const offersTrigger=makeTrigger('Offers','Open pending decisions',offersDialog,'modal-offers-trigger');
 header.append(headerTrigger,$('world-label'),$('turn-banner'),$('match-clock'));
 footer.append($('opening-action'),actionsTrigger,inventoryTrigger,activitiesTrigger,notesTrigger,dialogueTrigger,offersTrigger);
 const reset=()=>{for(const d of [...Object.values(pickDialogs),menuDialog,contextDialog])if(d.open)d.close();dialogueTrigger.hidden=true;offersTrigger.hidden=true;pop.querySelector('[data-mobile-pick=dialogue]').hidden=true;pop.querySelector('[data-mobile-pick=offers]').hidden=true;};
 let previousDialogue='';
 function syncDialogue(){
  const showing=!$('dialogue-resolve').hidden;
  dialogueTrigger.hidden=!showing;pop.querySelector('[data-mobile-pick=dialogue]').hidden=!showing;
  const signature=showing?JSON.stringify([room?.code,activeSpeech?.actor,activeSpeech?.revision,activeSpeech?.speaker??guardQuote?.target,activeSpeech?.text??guardQuote?.phase]):'';
  if(!activeSpeech?.canDismiss)releaseModalPriority(dialogueDialog);
  if(!showing&&dialogueDialog.open)dialogueDialog.close();
  // A turn-blocking response must be readable immediately, even over an open parent.
  // Spectator summaries and guard-only choices remain optional.
  if(showing&&signature!==previousDialogue&&(activeSpeech?.canDismiss||!activeModal()))openConversation();
  previousDialogue=signature;
 }
 function syncOffers(signature,previous){
  offersTrigger.hidden=!signature;pop.querySelector('[data-mobile-pick=offers]').hidden=!signature;
  if(!signature&&offersDialog.open)offersDialog.close();
  if(signature&&signature!==previous&&!activeModal())openModal(offersDialog);
 }
 function open(name,panel){
  if(!game)return;
  openModal(name==='header'?groupDialog:pickDialogs[panel||'controls']);
 }
 drawerUI={open,reset,close:()=>{const d=activeModal();if(d?.classList.contains('game-modal'))d.close();},refresh:()=>{},syncOffers,syncDialogue};
 reset();

}
organizeFooter();

const gameTheme=$('game-theme'),musicButton=$('music-toggle');
let musicEnabled=localStorage.getItem('vault.shift.music')==='on';
const realmMusic=new RealmMusic({title:$('title-theme'),forest:gameTheme,dungeon:$('dungeon-theme'),castle:$('castle-theme'),battle:$('battle-theme'),fairy:$('fairy-theme')},$('fairy-chuckle'));
function syncRealmMusic(){realmMusic.sync(musicScene(game,you,activeSpeech,guardQuote),musicEnabled,effects.enabled,!!room?.paused);}
function applyMusic(){musicButton.textContent=musicEnabled?'Background music on':'Background music off';musicButton.setAttribute('aria-pressed',String(musicEnabled));syncRealmMusic();}
$('effects-toggle').addEventListener('click',syncRealmMusic);
document.addEventListener('pointerdown',syncRealmMusic,{once:true,passive:true});document.addEventListener('keydown',syncRealmMusic,{once:true});
musicButton.addEventListener('click',()=>{musicEnabled=!musicEnabled;localStorage.setItem('vault.shift.music',musicEnabled?'on':'off');applyMusic();});
for(const id of ['solo','host','start','join'])$(id)?.addEventListener('click',()=>{if(musicEnabled)applyMusic();});
musicButton.textContent=musicEnabled?'Background music on':'Background music off';
musicButton.setAttribute('aria-pressed',String(musicEnabled));
function updateClock(){const stamp=room?.deadline;if(!stamp&&!room?.paused){$('match-clock').textContent='60:00';return;}const remaining=Math.max(0,Math.ceil((room?.paused?room.remainingMs:stamp-Date.now())/1000));$('match-clock').textContent=String(Math.floor(remaining/60))+':'+String(remaining%60).padStart(2,'0');}
setInterval(updateClock,250);

setupCampaignControls({resume:(t,cosmetic)=>{newCharacterPending=null;send({type:'resume',code:t.code,token:t.token,...(cosmetic?{cosmetic}:{})});},command:(type,fillBots=false)=>{if(!connected||pending||!game)return;pending=true;campaignView();send({type,revision:game.revision,fillBots});},exportOffline:token=>socket.exportOfflineCheckpoint(token),importOffline:typeof LocalTable==='function'?doc=>LocalTable.importOfflineCheckpoint(doc):null});

