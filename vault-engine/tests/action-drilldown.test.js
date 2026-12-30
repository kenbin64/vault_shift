import test from 'node:test';import assert from 'node:assert/strict';
import {actionSections,renderActionDrilldown} from '../../portal/vault-shift/action-drilldown.js';
class Element{constructor(tag){this.tag=tag;this.children=[];this.dataset={};}get firstChild(){return this.children[0];}replaceChildren(...items){this.children=items;}append(...items){this.children.push(...items);}}
test('room actions drill into relevant categories, then explicit confirmation invokes precisely one legal action',()=>{
 const legal=[{kind:'equip-spare-weapon',to:0},{kind:'eat'},{kind:'scry',to:4},{kind:'collect'}],invoked=[];
 assert.deepEqual(actionSections(legal).map(x=>x.label),['Equipment','Food, drink & magic','Explore & collect']);
 const old=globalThis.document;globalThis.document={createElement:tag=>new Element(tag)};
 try{let root=new Element('root');const state={};const draw=()=>renderActionDrilldown(root,{title:'Room actions',id:'items-actions',actions:legal,blocked:false,describe:a=>a.kind,invoke:a=>invoked.push(a),state});draw();
 assert.equal(root.children.length,1);root.firstChild.onclick();root.children.find(x=>x.textContent.startsWith('Food')).onclick();assert.ok(!root.children.some(x=>x.textContent==='equip-spare-weapon'));root.children.find(x=>x.textContent==='scry').onclick();assert.equal(invoked.length,0);
 // A harmless refresh retains the selected action, and the final confirm alone sends it.
 draw();root.children.find(x=>x.textContent==='Confirm').onclick();assert.deepEqual(invoked,[legal[2]]);
 }finally{globalThis.document=old;}
});
