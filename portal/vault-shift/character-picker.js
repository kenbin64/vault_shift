// All customization is cosmetic and profile files are saved on the player's device.
import {appearanceDefaults,normalizeAppearance,createPreset,readPreset,EYE_STYLES,HAT_STYLES,starterHat,LOWER_STYLES,HAIR_STYLES,BEARD_STYLES} from './character-profile.js';
import {resumeSavedCharacter} from './campaign-ui.js';
import {characterPortrait} from './wooden-adventurer.js';
const $=id=>document.getElementById(id),key='vault-shift.saved-character.v1',libraryKey='vault-shift.character-library.v1';
const colors={skin:'skin',eyes:'eyes',hair:'hair',body:'body'};
let angle=.42,refreshTimer,lastRace='Human',onStarted=()=>{},canStart=()=>true,resetWizard=()=>{},onResumed=()=>{};
export function rememberResumedAppearance(character,campaign){onResumed(character,campaign);}
export function resetCharacterWizard(){resetWizard();}
export function markCharacterStarted(character,campaignCode){onStarted(character,campaignCode);}
export function characterCanStart(){return canStart();}
export function currentAppearance(){
 const a={};for(const field of Object.keys(colors))a[field]=$('avatar-'+field).value;
 a.hatStyle=$('avatar-hatstyle').value;a.hatColor=$('avatar-hatcolor').value;
 a.beltColor=$('avatar-beltcolor').value;a.buckleColor=$('avatar-bucklecolor').value;
 a.lowerStyle=$('avatar-lowerstyle').value;
 a.eyeStyle=$('avatar-eyestyle').value;a.hairStyle=$('avatar-hairstyle').value;a.glasses=$('avatar-glasses').checked;a.beard=$('avatar-beard').checked;a.beardStyle=$('avatar-beardstyle').value;
 return normalizeAppearance(a,$('race').value);
}
export function currentCharacter(){return {name:$('name').value,race:$('race').value,role:$('role').value,sex:$('sex').value||'Other',color:$('player-color').value,appearance:currentAppearance()};}
function setAppearance(a){const v=normalizeAppearance(a,$('race').value);for(const field of Object.keys(colors))$('avatar-'+field).value=v[field];$('avatar-hatstyle').value=v.hatStyle||'default';$('avatar-hatcolor').value=starterHat(v,$('race').value,$('role').value).color;$('avatar-beltcolor').value=v.beltColor||'#5E3D2A';$('avatar-bucklecolor').value=v.buckleColor||'#D9AE65';$('avatar-lowerstyle').value=v.lowerStyle||'default';$('avatar-eyestyle').value=v.eyeStyle;$('avatar-hairstyle').value=v.hairStyle;$('avatar-glasses').checked=v.glasses;$('avatar-beard').checked=v.beard;$('avatar-beardstyle').value=v.beardStyle||'full';}
export function previewCharacter(){const p=currentCharacter(),img=$('lobby-avatar');img.alt=p.race+' '+p.role+' customized wooden character';img.src=characterPortrait(p,angle);img.style.borderColor=p.color||'#FFC000';$('avatar-label').textContent=(p.name.trim()||'Adventurer')+' | '+p.race+' '+p.role;}
// Organize the existing lobby controls into accessible wizard steps without changing
// host/join/resume handlers or the campaign controls.
function installWizard(){
 const card=$('lobby').querySelector('.card'),builder=$('character-builder'),controls=builder.querySelector('.look-controls'),preview=builder.querySelector('.look-preview');
 const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
 const label=id=>$(id).closest('label');
 const oldRaceBox=$('race').closest('.character-choices'),oldColorBox=$('player-color').closest('.character-choices');
 const preset=controls.querySelector('.preset-buttons');$('avatar-load').hidden=true;const status=$('character-status'),header=make('div','wizard-header');
 const titles=['Your character','Name & color','Character type','Appearance','How to play','Game setup'];
 const descriptions=['Create a new hero, load an unused draft, or return to an existing campaign.','Choose your player color and name.','Choose your race and class.','Customize your carved wooden adventurer.','Choose how you want to play.','Choose the settings for your selected game.'];
 const steps=titles.map((t,i)=>{const panel=make('section','wizard-step');panel.id='character-step-'+(i+1);panel.append(make('h3','wizard-heading',t),make('p','wizard-description',descriptions[i]));return panel;});
 const wizard=make('div','character-wizard');builder.before(wizard);
 const indicator=make('p','wizard-progress-line');indicator.setAttribute('aria-live','polite');header.append(indicator);
 wizard.append(header,...steps);
 steps[1].append(label('player-color'),label('name'));
 steps[2].append(label('race'),label('role'));
 const library=make('section','');library.setAttribute('aria-label','Character library');
 const pickerLabel=make('label','','Saved characters'),picker=make('select');picker.id='character-library';pickerLabel.append(picker);
 const libraryActions=make('div','preset-buttons');
 for(const [id,title] of [['character-load-local','Load character'],['character-delete-local','Delete character'],['character-create-new','Create new character'],['character-import','Import character file']]){
  const button=make('button','',title);button.type='button';button.id=id;libraryActions.append(button);
 }
 const libraryStatus=make('p','wizard-description');libraryStatus.id='character-library-status';libraryStatus.setAttribute('role','status');
 library.append(pickerLabel,libraryActions,libraryStatus);steps[0].append(library);
 const eyeLabel=make('label','','Eye shape'),eyes=make('select');eyes.id='avatar-eyestyle';for(const shape of EYE_STYLES){const item=make('option','',shape[0].toUpperCase()+shape.slice(1));item.value=shape;eyes.append(item);}eyeLabel.append(eyes);
 controls.querySelector('h3')?.remove();controls.insertBefore(label('sex'),controls.firstChild);controls.insertBefore(eyeLabel,label('avatar-hairstyle'));
 const hatLabel=make('label','','Starter hat'),hatSelect=make('select');hatSelect.id='avatar-hatstyle';
 const hatNames={default:'Class default',cap:'Simple cap',wizard:'Wizard hat',hood:'Cloth hood',leaf:'Elven cap',brimmed:'Soft brimmed hat',none:'No hat'};
 for(const style of HAT_STYLES){const item=make('option','',hatNames[style]);item.value=style;hatSelect.append(item);}hatLabel.append(hatSelect);
 const hatColorLabel=make('label','','Hat color'),hatColor=make('input');hatColor.type='color';hatColor.id='avatar-hatcolor';hatColorLabel.append(hatColor);
 controls.insertBefore(hatLabel,label('avatar-hairstyle'));controls.insertBefore(hatColorLabel,label('avatar-hairstyle'));
 const beltColors=make('div','avatar-colors belt-colors');
 for(const [field,title] of [['beltcolor','Belt'],['bucklecolor','Buckle']]){
  const fieldLabel=make('label','',title),input=make('input');input.type='color';input.id='avatar-'+field;fieldLabel.append(input);beltColors.append(fieldLabel);
 }
 beltColors.setAttribute('aria-label','Choose belt and buckle colors');
 controls.insertBefore(beltColors,label('avatar-hairstyle'));
 const lowerLabel=make('label','','Lower outfit'),lowerSelect=make('select');lowerSelect.id='avatar-lowerstyle';
 for(const style of LOWER_STYLES){const item=make('option','',style==='default'?'Character default':style[0].toUpperCase()+style.slice(1));item.value=style;lowerSelect.append(item);}lowerLabel.append(lowerSelect);controls.insertBefore(lowerLabel,label('avatar-hairstyle'));
 const hairSelect=$('avatar-hairstyle');hairSelect.replaceChildren();
 for(const style of HAIR_STYLES){const item=make('option','',({'part-bald':'Partially bald','short-afro':'Short Afro','long-afro':'Long Afro'})[style]||style[0].toUpperCase()+style.slice(1));item.value=style;hairSelect.append(item);}
 hairSelect.value='short';
 const beardLabel=make('label','','Beard style'),beardSelect=make('select');beardSelect.id='avatar-beardstyle';
 for(const style of BEARD_STYLES){const item=make('option','',style[0].toUpperCase()+style.slice(1));item.value=style;beardSelect.append(item);}
 beardSelect.value='full';beardLabel.append(beardSelect);controls.append(beardLabel);
 beardSelect.addEventListener('change',()=>{$('avatar-beard').checked=true;});
 controls.querySelector('.avatar-colors').setAttribute('aria-label','Choose any skin, iris, hair or clothing color');
 preview.querySelector('small').textContent='Race sets the outfit style. Wooden props and hats are cosmetic. Combat weapons, protective helmets, armor and shields must be earned.';
 steps[3].append(builder,preset,status);
 const saved=$('saved-campaign-tools');const newButton=$('character-create-new');newButton.classList.add('primary');steps[0].append(newButton);
 const manage=make('details','wizard-resume'),manageSummary=make('summary','','Load or manage saved characters');manage.append(manageSummary,library);steps[0].append(manage);
 const exit=make('a','wizard-exit','Return to game portal');exit.href='https://playbutterflyfx.com/vault-shift/';steps[0].append(exit);
 const resumeDetails=make('details','wizard-resume'),resumeSummary=make('summary','','Reconnect to a saved campaign');resumeDetails.append(resumeSummary,saved);steps[0].append(resumeDetails);
 const choiceButtons=make('div','wizard-choices');
 let loaded=false,bound=null,active=0;
 for(const [value,title] of [['solo','Solo or with AI'],['host','Host and invite friends'],['join','Join an invitation']]){const button=make('button','',title);button.type='button';button.dataset.playChoice=value;button.onclick=()=>choose(value);choiceButtons.append(button);}
 steps[4].append(choiceButtons);
 const modeLabel=label('mode'),maxLabel=label('max'),solo=$('solo'),host=$('host'),joinRow=$('join').closest('.join-row'),max=$('max');
 const maxText=maxLabel.firstChild;for(const option of max.options)option.value=option.value;steps[5].append(modeLabel,maxLabel,solo,host,joinRow);
 const skip=make('button','','Keep loaded look & continue');skip.type='button';skip.id='character-skip-look';steps[1].append(skip);
 const boundActions=make('div','wizard-choices'),keep=make('button','','Resume with existing look'),change=make('button','primary','Resume with this look');keep.type=change.type='button';boundActions.append(keep,change);steps[3].append(boundActions);
 const boundNote=make('p','wizard-description','This character belongs to the saved campaign. Only appearance can change; race, class, name, player color and progress stay intact.');steps[3].append(boundNote);
 const resume=(edit)=>{try{resumeSavedCharacter(bound.campaign,bound.preset.name,edit?{appearance:currentAppearance(),sex:$('sex').value}:undefined);showStatus('Connecting to your saved campaign.');}catch(e){showStatus(e.message);}};
 keep.onclick=()=>resume(false);change.onclick=()=>resume(true);
 oldRaceBox.remove();oldColorBox.remove();
 const actions=make('div','wizard-actions'),back=make('button','','Back'),next=make('button','primary','Next');back.type=next.type='button';back.id='character-back';next.id='character-next';actions.append(back,next);wizard.append(actions);
 const show=(i,focus=true)=>{active=i;builder.append(preview);
  steps.forEach((n,j)=>n.hidden=j!==i);indicator.textContent='Step '+(i+1)+' of '+steps.length+' · '+titles[i];
  back.hidden=i===0;next.hidden=![1,2,3].includes(i)||!!bound;next.textContent=i===3?'Continue':'Next';
  skip.hidden=!loaded||!!bound;boundActions.hidden=!bound;boundNote.hidden=!bound;preset.hidden=!!bound;
  if(focus){steps[i].querySelector('select,input,button')?.focus();card.scrollTop=0;}
 };
 function choose(value){modeLabel.hidden=value==='join';maxLabel.hidden=value==='join';solo.hidden=value!=='solo';host.hidden=value!=='host';joinRow.hidden=value!=='join';
  if(value==='solo'){maxText.textContent='Adventurers (you plus AI)';max.options[0].textContent='Just me';for(let i=1;i<max.options.length;i++)max.options[i].textContent=i+' AI companion'+(i===1?'':'s');solo.textContent='Enter the game';max.value='1';}
  else if(value==='host'){maxText.textContent='Maximum party size';for(let i=0;i<max.options.length;i++)max.options[i].textContent=String(i+1);max.value='4';host.textContent='Create invitation room';}
  show(5);
 }
 const identityOk=()=>{if(!$('name').value.trim()){$('name').focus();$('lobby-status').textContent='Enter an adventurer name first.';return false;}return true;};
 const play=()=>{if(new URLSearchParams(location.search).get('room'))choose('join');else show(4);};
 back.onclick=()=>{if(bound){bound=null;loaded=false;show(0);}else if(active===5)show(4);else if(active===4)show(3);else show(active-1);};
 next.onclick=()=>{if(active===1&&!identityOk())return;if(active===3)play();else show(active+1);};
 skip.onclick=()=>{if(identityOk())play();};
 resetWizard=()=>{bound=null;loaded=false;show(0,false);};
 document.addEventListener('keydown',e=>{
  if(e.key!=='Tab')return;
  const modal=['lobby','waiting'].map($).find(x=>!x.hidden&&!x.inert);
  if(!modal)return;
  const controls=[...modal.querySelectorAll('a[href],button,input,select,summary')].filter(n=>!n.disabled&&n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden');
  if(!controls.length)return;
  const first=controls[0],last=controls.at(-1),inside=modal.contains(document.activeElement);
  if(!inside||e.shiftKey&&document.activeElement===first||!e.shiftKey&&document.activeElement===last){e.preventDefault();(e.shiftKey?last:first).focus();}
 });
 show(0,false);
 return {show,begin(fresh,entry=null){bound=entry?.campaign?entry:null;loaded=!fresh;show(bound?3:1);}};

}
function showStatus(text){$('character-status').textContent=text;$('character-library-status').textContent=text;}
export function setupCharacterPicker(raceOptions){
 const flow=installWizard(),show=flow.show;setAppearance(appearanceDefaults($('race').value));
 const apply=p=>{$('name').value=p.name;$('race').value=p.race;raceOptions();$('role').value=p.role;$('sex').value=p.sex;$('player-color').value=p.color;lastRace=p.race;setAppearance(p.appearance);previewCharacter();};
 // A reusable cosmetic template is not a campaign save. Never touch campaign or resume keys.
 let catalog={entries:[],activeId:null,used:[]},draftClosed=false,explicitFresh=false;
 const persist=()=>{localStorage.setItem(libraryKey,JSON.stringify(catalog));};
 const picker=$('character-library');
 const signature=p=>JSON.stringify(p);
 const isBound=p=>catalog.used.some(e=>e.signature===signature(p));
 const selectedEntry=()=>catalog.entries.find(e=>e.id===picker.value);
 canStart=()=>{try{return !draftClosed&&(explicitFresh||catalog.entries.some(e=>e.id===catalog.activeId&&!e.campaign)||!isBound(createPreset(currentCharacter())))&&!!createPreset(currentCharacter());}catch{return false;}};
 const buttonState=()=>{const entry=selectedEntry();$('character-load-local').disabled=!entry;$('character-delete-local').disabled=!entry;};
 const freshId=()=>{let id;do{id='character-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);}while(catalog.entries.some(e=>e.id===id));return id;};
 const refreshLibrary=(selected=catalog.activeId)=>{
  picker.replaceChildren();
  const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent=catalog.entries.length?'Choose a saved character':'No saved characters';picker.append(placeholder);
  for(const entry of catalog.entries){const option=document.createElement('option');option.value=entry.id;option.textContent=entry.preset.name+' | '+entry.preset.race+' '+entry.preset.role+(entry.campaign?' (campaign character)':' (unused draft)');picker.append(option);}
  picker.value=selected||'';buttonState();
 };
 picker.addEventListener('change',()=>{buttonState();if(selectedEntry()?.campaign)showStatus('This character belongs to an existing campaign. Reconnect using its private campaign key after the host loads it.');});
 try{
  const data=localStorage.getItem(libraryKey);
  if(data===null){
   const saved=localStorage.getItem(key);
   if(saved){const preset=readPreset(saved);catalog.entries.push({id:'legacy',preset});catalog.activeId='legacy';}
   persist();
  }else{
   const parsed=JSON.parse(data);
   if(!parsed||!Array.isArray(parsed.entries))throw Error('Invalid character library.');
   const ids=new Set();
   for(const entry of parsed.entries){try{if(typeof entry.id!=='string'||!entry.id||ids.has(entry.id))continue;const preset=readPreset(JSON.stringify(entry.preset));catalog.entries.push({id:entry.id,preset,...(typeof entry.campaign==='string'&&entry.campaign?{campaign:entry.campaign}:{})});ids.add(entry.id);}catch{}}
   if(Array.isArray(parsed.used))catalog.used=parsed.used.filter(e=>typeof e?.signature==='string'&&typeof e?.campaign==='string');if(ids.has(parsed.activeId))catalog.activeId=parsed.activeId;
  }
  const active=catalog.entries.find(e=>e.id===catalog.activeId);
  if(active&&!active.campaign){apply(active.preset);showStatus('Loaded your saved character.');}
 }catch{showStatus('Saved character library not available; customize a new one.');}
 refreshLibrary();
 const activate=entry=>{draftClosed=!!entry.campaign;explicitFresh=false;catalog.activeId=entry.id;apply(entry.preset);try{persist();}catch{}refreshLibrary();flow.begin(false,entry);showStatus('Loaded '+entry.preset.name+'.');};
 $('character-load-local').onclick=()=>{const entry=catalog.entries.find(e=>e.id===picker.value);if(entry)activate(entry);};
 $('character-create-new').onclick=()=>{
  draftClosed=false;explicitFresh=true;catalog.activeId=null;try{persist();}catch{}
  apply({name:'',race:'Human',role:'warrior',sex:'Other',color:'',appearance:appearanceDefaults('Human')});
  angle=.42;previewCharacter();refreshLibrary();flow.begin(true);showStatus('New character ready to customize. Saved characters and campaigns are unchanged.');
 };
 $('character-delete-local').onclick=()=>{
  const entry=catalog.entries.find(e=>e.id===picker.value);if(!entry)return;
  if(!confirm('Delete the saved character template "'+entry.preset.name+'"? Existing campaigns will remain unchanged.'))return;
  const previous=catalog;
  catalog={...catalog,entries:catalog.entries.filter(e=>e.id!==entry.id),activeId:catalog.activeId===entry.id?null:catalog.activeId};
  try{persist();}catch{catalog=previous;showStatus('Could not delete character on this device.');return;}
  // Remove only the obsolete singleton if it is an exact copy of this deleted template.
  try{const old=localStorage.getItem(key);if(old&&JSON.stringify(readPreset(old))===JSON.stringify(entry.preset))localStorage.removeItem(key);}catch{}
  refreshLibrary();showStatus('Deleted '+entry.preset.name+' from the character library. Campaigns are unchanged.');
 };
 $('character-import').onclick=()=>$('avatar-file').click();
 const load=t=>{const preset=readPreset(t);if(isBound(preset))throw Error('This character is already in a campaign. Use its private campaign resume key.');draftClosed=false;explicitFresh=false;apply(preset);catalog.activeId=null;try{persist();}catch{}refreshLibrary();flow.begin(false);};
  // Called only once a newly created/joined player has actually entered a started game.
 // Keep a used-template ledger independent of deletable housekeeping records.
 onStarted=(character,campaignCode)=>{
  if(!campaignCode)return;
  try{
   const preset=createPreset(character),sig=signature(preset);
   if(catalog.used.some(e=>e.signature===sig&&e.campaign===String(campaignCode)))return;
   const old=catalog.entries.find(e=>e.id===catalog.activeId);
   const id=old&&!old.campaign?old.id:freshId(),campaign=String(campaignCode);
   const used=[...catalog.used,{signature:sig,campaign}];if(old&&signature(old.preset)!==sig)used.push({signature:signature(old.preset),campaign});
   draftClosed=true;explicitFresh=false;catalog={entries:[...catalog.entries.filter(e=>e.id!==id),{id,preset,campaign}],activeId:null,used};
   persist();refreshLibrary(id);showStatus('Character belongs to campaign '+campaign+'. Use its private campaign key to reconnect.');
  }catch{}
 };
 onResumed=(character,campaign)=>{try{const entry=catalog.entries.find(e=>e.campaign===campaign&&e.preset.name===character.name);if(!entry)return;const preset=createPreset({...entry.preset,appearance:character.appearance,sex:character.sex||'Other'});entry.preset=preset;persist();refreshLibrary(entry.id);}catch{}};
 const later=()=>{clearTimeout(refreshTimer);refreshTimer=setTimeout(previewCharacter,90);};
 for(const field of ['skin','eyes','hair','body','eyestyle','hairstyle','hatstyle','hatcolor','beltcolor','bucklecolor','lowerstyle','glasses','beard','beardstyle'])$('avatar-'+field).addEventListener('input',later);
 $('name').addEventListener('input',later);$('sex').addEventListener('change',previewCharacter);
 $('race').addEventListener('change',()=>{const old=appearanceDefaults(lastRace),current=currentAppearance();if(current.body.toUpperCase()===old.body.toUpperCase())current.body=appearanceDefaults($('race').value).body;if(current.eyeStyle===old.eyeStyle)current.eyeStyle=appearanceDefaults($('race').value).eyeStyle;lastRace=$('race').value;setAppearance(current);previewCharacter();});
 $('avatar-turn').onclick=()=>{angle=(angle+Math.PI/2)%(Math.PI*2);previewCharacter();};
 $('avatar-reset').onclick=()=>{setAppearance(appearanceDefaults($('race').value));angle=.42;previewCharacter();showStatus('Default look restored.');};
 $('avatar-save').onclick=()=>{
  try{const preset=createPreset(currentCharacter()),data=JSON.stringify(preset,null,2);if(!canStart())throw Error('This character has already started a campaign. Create a new character or reconnect.');let stored=true;const prior=catalog;let id=catalog.activeId;
   if(!catalog.entries.some(e=>e.id===id&&!e.campaign))id=freshId();
   catalog={...catalog,entries:[...catalog.entries.filter(e=>e.id!==id),{id,preset}],activeId:id};
   try{persist();}catch{catalog=prior;stored=false;}
   if(stored){try{localStorage.setItem(key,data);}catch{}refreshLibrary();}
   const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=preset.name.replace(/[^a-z0-9_-]/gi,'_')+'.vault-character.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);showStatus(stored?'Character saved on this device and downloaded.':'Character downloaded; local library storage is unavailable.');}catch(e){showStatus(e.message);}
 };
 $('avatar-load').onclick=()=>$('avatar-file').click();
 $('avatar-file').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>8192)throw Error('Character preset is too large.');load(await file.text());showStatus('Character loaded. Save again to keep it on this device.');}catch(err){showStatus(err.message);}finally{e.target.value='';}};
 previewCharacter();
}
