import test from 'node:test';
import assert from 'node:assert/strict';
import {categoryStock,stockOffers,marketCounterOptions,renderStock,renderQuoteControls,renderAllyRequest} from '../../portal/vault-shift/merchant-ui.js';
const shop={id:'m',currency:'mushrooms',stock:[
 {key:'0:0',item:{kind:'weapon',rank:1},label:'rank 1 weapon',price:4,goldPrice:3},
 {key:'0:1',item:{kind:'food'},label:'food',price:2,goldPrice:1},
 {key:'0:2',item:{kind:'bag',capacity:12},label:'Large bag (12 slots)',price:6,goldPrice:5}
]};
const actions=[{kind:'market-ask',target:'m',give:'0:1'},{kind:'market-ask-gold',target:'m',give:'0:1'},{kind:'market-ask',target:'other',give:'0:0'}];
// DOM-only test of actual shipped UI module. No browser or WebGL is substituted for the real renderer.
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.textContent='';this.value='';}
 append(...nodes){this.children.push(...nodes);if(this.tag==='select'&&this.children.length)this.value=this.children[0].value;}
 prepend(...nodes){this.children.unshift(...nodes);}
 replaceChildren(...nodes){this.children=[...nodes];}
 setAttribute(name,value){this[name]=value;}
}
const all=(n)=>[n,...n.children.flatMap(all)];
const click=(n,kind,text)=>{const b=all(n).find(x=>x.dataset.kind===kind&&(!text||x.textContent.includes(text)));assert.ok(b,kind+' missing');assert.ok(!b.disabled,kind+' disabled');b.onclick();return b;};
test('category navigation exposes only selected wares, exact prices and actual stock portrait; action is authoritative',()=>{
 assert.deepEqual(categoryStock(shop.stock).map(x=>x.id),['weapons','food','bags']);assert.equal(stockOffers(shop,shop.stock[0],actions).length,0);
 const root=new Element('root'),invoked=[],old=globalThis.document;globalThis.document={createElement:tag=>new Element(tag)};
 try{
  renderStock(root,{shop,actions,icons:{food:'data:image/png,x',weapon:'data:image/png,y',bag:'data:image/png,z'},invoke:a=>invoked.push(a)});
  assert.equal(all(root).filter(e=>e.dataset.kind==='market-category').length,3);assert.equal(all(root).filter(e=>e.dataset.kind==='market-ware').length,0);
  click(root,'market-category','Food & drink');assert.equal(all(root).filter(e=>e.dataset.kind==='market-ware').length,1);
  assert.match(all(root).find(e=>e.dataset.kind==='market-ware').textContent,/2 mushrooms \/ 1 gold/);
  click(root,'market-ware','food');assert.ok(all(root).some(e=>e.tag==='img'&&e.src==='data:image/png,x'));assert.equal(invoked.length,0);
  click(root,'market-ask-gold');assert.deepEqual(invoked,[actions[1]]);
  click(root,'market-back');click(root,'market-back');assert.equal(all(root).filter(e=>e.dataset.kind==='market-category').length,3);
 }finally{globalThis.document=old;}
});
test('quote counter exposes only server-allowed actual item payments; no unsupported accept, back and inventory available',()=>{
 const quote={target:'m',item:{kind:'food'},label:'food',side:'buy',currency:'mushrooms',price:2,payable:[{give:'gem',label:'gem'},{give:'food',label:'food'}]};
 const allowed=[{kind:'market-cancel',target:'m'},{kind:'market-counter',target:'m',give:1},{kind:'market-barter-counter',target:'m',give:'gem'}];
 const options=marketCounterOptions(quote,allowed);assert.deepEqual(options.map(x=>x.label),['1 mushrooms','Offer my gem']);
 const root=new Element('root'),invoked=[];let inventory=0;const old=globalThis.document;globalThis.document={createElement:tag=>new Element(tag)};
 try{
  renderQuoteControls(root,{quote,actions:allowed,icons:{},invoke:a=>invoked.push(a),inventory:()=>inventory++});
  assert.ok(all(root).find(e=>e.dataset.kind==='market-commit').disabled);click(root,'market-inspect');assert.equal(inventory,1);click(root,'market-counter','Counter');
  assert.equal(all(root).filter(e=>e.dataset.kind==='market-pay-item').length,0);click(root,'market-pay-items');click(root,'market-pay-category','Magic items');assert.equal(all(root).filter(e=>e.dataset.kind==='market-pay-item').length,1);click(root,'market-pay-item','gem');assert.equal(invoked.length,0);click(root,'market-counter-confirm');assert.deepEqual(invoked,[allowed[2]]);
 }finally{globalThis.document=old;}
});

test('ground swap browses only merchant wares authorized for the exact ground key and does not invoke action until explicit item offer',()=>{
 const ground={key:'stash-7',label:'forest gem'},allowed=[{kind:'market-ground-ask',target:'m',give:'0:1',want:'stash-7'},{kind:'market-ground-ask',target:'m',give:'0:2',want:'stash-9'}];
 assert.equal(stockOffers(shop,shop.stock[2],allowed,ground).length,0);
 const root=new Element('root'),invoked=[],old=globalThis.document;globalThis.document={createElement:tag=>new Element(tag)};
 try{
  renderStock(root,{shop,actions:allowed,ground,icons:{food:'data:image/png,x'},invoke:a=>invoked.push(a)});
  assert.equal(all(root).filter(e=>e.dataset.kind==='market-category').length,1);
  click(root,'market-category','Food & drink');click(root,'market-ware','food');assert.equal(invoked.length,0);click(root,'market-ground-ask','Offer forest gem from ground');assert.deepEqual(invoked,[allowed[0]]);
  root.replaceChildren();renderQuoteControls(root,{quote:{side:'ground-swap',item:{kind:'food'},label:'food',groundLabel:'forest gem',speech:'Good traveler, I accept these terms.'},actions:[{kind:'market-commit'}],icons:{},invoke:a=>invoked.push(a),inventory:()=>{}});
  assert.ok(all(root).some(e=>e.textContent==='Offer from ground: forest gem'));assert.ok(!all(root).some(e=>e.textContent==='0 gold'));click(root,'market-commit','Accept');assert.equal(invoked.length,2);
 }finally{globalThis.document=old;}
});

test('proactive larger bag offer opens the actual priced item, without spending a turn',()=>{
 const root=new Element('root'),invoked=[],old=globalThis.document;globalThis.document={createElement:tag=>new Element(tag)};
 const bagAction={kind:'market-ask',target:'m',give:'0:2'};
 try{
  renderStock(root,{shop:{...shop,bagOffer:{key:'0:2',speech:'Thy bags are full. I have an empty large bag for 6 mushrooms.'}},actions:[bagAction],icons:{bag:'data:image/png,z'},invoke:a=>invoked.push(a)});
  click(root,'market-bag-offer');assert.equal(invoked.length,0);assert.ok(all(root).some(e=>e.tag==='img'&&e.src==='data:image/png,z'));
  click(root,'market-ask','6 mushrooms');assert.deepEqual(invoked,[bagAction]);
 }finally{globalThis.document=old;}
});

test('ally ground swap requests a category then a specific item and sends nothing until confirmation',()=>{
 const root=new Element('root'),invoked=[],old=globalThis.document;globalThis.document={createElement:tag=>new Element(tag)};
 const options=[{kind:'player-trade-ground-offer',target:'stash-0',give:'B',want:'food'},{kind:'player-trade-ground-offer',target:'stash-0',give:'B',want:'weapon'}];
 try{renderAllyRequest(root,{ally:'Bea',ground:'gem',actions:options,icons:{},invoke:a=>invoked.push(a),back:()=>{}});
  assert.equal(all(root).filter(x=>x.dataset.kind==='ally-request-item').length,0);
  click(root,'ally-request-category','Weapons');assert.equal(all(root).filter(x=>x.dataset.kind==='ally-request-item').length,1);
  click(root,'ally-request-item','weapon');assert.equal(invoked.length,0);click(root,'ally-confirm');assert.deepEqual(invoked,[options[1]]);
 }finally{globalThis.document=old;}
});
