const {JSDOM}=require('jsdom'),fs=require('node:fs'),assert=require('node:assert/strict');
const fixture=require('../data/menu-import.json');
const tick=()=>new Promise(r=>setImmediate(r));
(async()=>{
 const dom=new JSDOM(fs.readFileSync('index.html','utf8'),{url:'http://localhost:8080/',runScripts:'outside-only'}),w=dom.window,d=w.document;
 w.matchMedia=()=>({matches:true,addEventListener(){}});
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
 const data=structuredClone(fixture);data.products.forEach(p=>Object.assign(p,{published:true,available:true,review_status:'approved'}));
 w.MenuAPI={configured:true,catalog:async()=>data};const requests=[];
 w.fetch=async(url,opts)=>{
  if(url==='/api/pickup')return {ok:true,json:async()=>({enabled:true,prepMinutes:20})};
  requests.push(JSON.parse(opts.body));return {ok:false,json:async()=>({error:'Pickup orders are paused.'})};
 };
 for(const file of ['motion.js','menu-model.js','customizer.js','cart.js','ordering.js'])await w.eval(fs.readFileSync(file,'utf8'));
 await tick();
 d.querySelector('[data-product="special-sandwiches-page-special"] button').click();
 const roll=d.querySelector('input[value="special-sandwiches-page-special-group-1-choice-1"]');roll.click();
 assert.equal(d.querySelector('#add-to-order').disabled,false);
 d.querySelector('#product-form').dispatchEvent(new w.Event('submit',{cancelable:true}));
 assert.equal(d.querySelector('#product-dialog').open,false);assert.equal(d.querySelector('#cart-count').textContent,'1');
 assert.match(d.querySelector('#cart-total').textContent,/11\.99/);
 assert.equal(d.querySelector('#checkout-button').disabled,false);
 d.querySelector('#pickup-name').value='Example';d.querySelector('#pickup-phone').value='7185550100';d.querySelector('#pickup-email').value='example@example.com';
 for(let i=0;i<2;i++){d.querySelector('#checkout-form').dispatchEvent(new w.Event('submit',{cancelable:true}));await tick();}
 assert.equal(requests.length,2);assert.equal(requests[0].key,requests[1].key);
 assert.equal(requests[0].items[0].unit_price_cents,undefined);
 assert.match(d.querySelector('#checkout-status').textContent,/paused/);
 assert.ok(!w.sessionStorage.getItem('pagebagels-cart-v1').includes('example@example.com'));
 d.querySelector('#cart-items button').click();assert.equal(d.querySelector('#cart-count').textContent,'0');assert.equal(d.querySelector('#checkout-form').hidden,true);
 console.log('PASS customization adds confirmed-price selections to cart; paused checkout keeps items, stable retries and no stored contact data');dom.window.close();
})();
