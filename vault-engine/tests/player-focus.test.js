import test from 'node:test';
import assert from 'node:assert/strict';
import {canFocusPlayer,canUseCharacterView,resolveFocusPlayer,resolveTurnFocus} from '../../portal/vault-shift/player-focus.js';

const game=()=>({phase:'playing',turn:0,alliedIds:['B'],players:[
 {id:'A',level:1,pos:4},
 {id:'B',level:2,pos:8},
 {id:'C',level:3,pos:12}
]});

test('viewers may focus themselves, the active player, or a located ally only',()=>{
 const state=game();
 assert.equal(canFocusPlayer(state,'C','C'),true);
 assert.equal(canFocusPlayer(state,'C','A'),true);
 assert.equal(canFocusPlayer(state,'C','B'),true);
 assert.equal(canFocusPlayer(state,'C','D'),false);
 state.alliedIds=[];
 assert.equal(canFocusPlayer(state,'C','B'),false);
 assert.equal(resolveFocusPlayer(state,'C','B').id,'A');
});

test('an ally without a visible location cannot be focused',()=>{
 const state=game();state.players[1].pos=null;
 assert.equal(canFocusPlayer(state,'C','B'),false);
 assert.equal(resolveFocusPlayer(state,'C','B').id,'A');
});

test('turn changes restore shared focus while a same-turn manual focus remains local',()=>{
 const state=game();
 assert.equal(resolveTurnFocus(state,'C','A','B').id,'B');
 state.turn=1;
 assert.equal(resolveTurnFocus(state,'C','A','C').id,'B');
 assert.equal(resolveTurnFocus(state,'C','B','C').id,'C');
 assert.equal(canUseCharacterView(state,'B'),true);
 assert.equal(canUseCharacterView(state,'C'),false);
 state.phase='finished';
 assert.equal(canUseCharacterView(state,'B'),false);
});
