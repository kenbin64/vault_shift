import test from 'node:test';
import assert from 'node:assert/strict';
import {PLAYER_COLORS,choosePlayerColor,avatarKey} from '../../portal/vault-shift/player-colors.js';
import {createGame} from '../rules.js';
test('FastTrack palette, selected colors, unique fallback and duplicate rejection',()=>{assert.deepEqual(PLAYER_COLORS,['#FFC000','#0050B5','#CC0000','#4B0082','#A0522D','#006400']);const roster=[{id:'a',name:'A',race:'Dwarf',role:'warrior',color:PLAYER_COLORS[4]},{id:'b',name:'B',race:'Wizard',role:'mage',bot:true}];const game=createGame({seed:1,roster});assert.equal(game.players[0].color,PLAYER_COLORS[4]);assert.equal(game.players[1].color,PLAYER_COLORS[0]);assert.throws(()=>choosePlayerColor(PLAYER_COLORS[4],roster));assert.throws(()=>choosePlayerColor('#000000',roster));assert.notEqual(avatarKey(roster[0]),avatarKey(roster[1]));});
