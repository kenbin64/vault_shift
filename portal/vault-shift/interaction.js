export function interactionCategory(kind) {
  if(kind==='entourage-consult')return 'dialogue';
  if(kind==='work-for-antidote')return 'trade';
  if (['move','sneak-guard','dash','rotate','end','merchant-return','court-flee','court-surrender'].includes(kind)) return 'movement';
  if (/attack|cast-relic|fight|finish|spare|^subdue|^heal$/.test(kind)) return 'fight';
  if (/^magic-gift$|^market-|^entourage-|trade|^buy-|^cargo-|^hire-|^renew-courier|^dismiss-courier|bribe|^pacify-|^offer-flask|^give-/.test(kind)) return 'trade';
  if (/^talk-|^feed-prisoner$|^read-creature$|^ask-|^request-|^mercy-|^player-disclose-|^npc-|alliance|^ally|^betray|^submit-jail|^prisoner$|^free-prisoner|^parley|^petition/.test(kind)) return 'dialogue';
  return 'items';
}
