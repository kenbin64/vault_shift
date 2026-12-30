import test from 'node:test';
import assert from 'node:assert/strict';
import {openModal,activeModal} from './portal/vault-shift/modal-stack.js';
class MockDialog extends EventTarget{
 open=false;attributes=new Set();closed=0;
 showModal(){assert.equal(this.open,false);this.open=true;}
 close(){if(!this.open)return;this.open=false;this.closed++;this.dispatchEvent(new Event('close'))}
 setAttribute(key){this.attributes.add(key)}
 removeAttribute(key){this.attributes.delete(key)}
}
test('Nested dice keeps the side quest joined; only its child is visible',()=>{
 const activity=new MockDialog(),dice=new MockDialog();let leaves=0;
 activity.addEventListener('close',()=>leaves++);
 openModal(activity);assert.equal(activeModal(),activity);
 openModal(dice);assert.equal(activeModal(),dice);assert.ok(activity.attributes.has('data-modal-suspended'));assert.equal(leaves,0);assert.equal(activity.open,true);
 dice.close();assert.equal(activeModal(),activity);assert.ok(!activity.attributes.has('data-modal-suspended'));assert.equal(leaves,0);
 activity.close();assert.equal(leaves,1);assert.equal(activeModal(),null);
});
test('Replacement and dismiss never close a suspended parent or duplicate an existing dialog',()=>{
 const menu=new MockDialog(),panel=new MockDialog(),detail=new MockDialog();
 openModal(menu);menu.close();openModal(panel);openModal(panel);openModal(detail);
 assert.equal(activeModal(),detail);assert.equal(panel.closed,0);
 panel.close();assert.equal(activeModal(),detail);detail.close();assert.equal(activeModal(),null);
});
test('private notes may temporarily cover a held conversation without dismissing or acknowledging it',()=>{
 const conversation=new MockDialog(),notes=new MockDialog();conversation.id='dialogue-modal';notes.id='notes-modal';
 const oldDocument=globalThis.document;const focus={focus(){}};conversation.contains=x=>x===focus;globalThis.document={activeElement:focus};
 try{
  openModal(conversation,{priority:true});openModal(notes,{inspectChild:true});assert.equal(activeModal(),notes);
  assert.equal(conversation.open,true);assert.equal(conversation.closed,0);notes.close();assert.equal(activeModal(),conversation);
  assert.equal(conversation.closed,0);conversation.close();
 }finally{globalThis.document=oldDocument;}
});
