export const SOCIAL_QUESTIONS=Object.freeze([
 ['fight','Fight?'],['trade','Trade?'],['follow','Follow?'],['wait','Wait?'],['join','Join?'],['ready','Ready?']
].map(([id,label])=>Object.freeze({id,label})));
export const QUESTION_TTL_MS=45000;
export const SOCIAL_COOLDOWN_MS=1500;
export const questionDefinition=id=>typeof id==='string'?SOCIAL_QUESTIONS.find(q=>q.id===id):undefined;
export const CONSULT_EMOJI=Object.freeze({
 fight:Object.freeze({glyph:'\u2694\uFE0F',label:'Willing to fight'}),
 neutral:Object.freeze({glyph:'\uD83E\uDD37',label:'Stay neutral'}),
 against:Object.freeze({glyph:'\uD83D\uDC4E',label:'Against confrontation'})
});
