/** A credential is a derived proof of an earned gate, not duplicated inventory.
 * Personal proofs are recorded when redeemed. Shared gates remain open for allies.
 */
const definitions={
 6:{id:'ankh-forest',token:'Ankh',deed:'Complete the Imp, Gnome and Fairy trials and visit the Queen.',to:0},
 0:{id:'sixfold-seal',token:'Sixfold Seal',deed:'Solve the Sixfold Lock and obtain the longsword and shield.',to:1},
 1:{id:'warden-rune',token:'Warden Rune Sigil',deed:'Defeat the Warden, solve the rune seal and claim its cache.',to:2},
 2:{id:'ankh-castle',token:'Ankh',deed:'Defeat Red Fire Death and leave the Ankh at the castle gate.',to:3},
 3:{id:'gate-writ',token:'Gate Captain’s Writ',deed:'Win the gate guards’ allegiance or neutralize their resistance.',to:4},
 4:{id:'masquerade-jewel',token:'Masquerade Jewel',deed:'Clear the Keep, enter the masquerade and obtain its unique jewel.',to:5},
 5:{id:'crown',token:'Crown',deed:'Earn the living King’s respect after the gauntlet and royal defenders.',to:null}
};
export function passageCredential(level,evidence,history=[]){
 const def=definitions[level];if(!def)return null;
 const redeemed=history.some(r=>r.id===def.id);
 return {...def,earned:!!evidence||redeemed,redeemed};
}
export function redeemPassage(p,credential,round){
 if(!credential?.earned)throw Error('Earn the passage credential before proceeding.');
 p.passageHistory??=[];
 if(!p.passageHistory.some(r=>r.id===credential.id))p.passageHistory.push({id:credential.id,token:credential.token,round});
 return credential.token;
}
