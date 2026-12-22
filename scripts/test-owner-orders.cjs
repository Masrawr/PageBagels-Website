const {JSDOM}=require('jsdom'),fs=require('node:fs'),assert=require('node:assert/strict');
const tick=()=>new Promise(r=>setImmediate(r));
(async()=>{
 const dom=new JSDOM(fs.readFileSync('admin.html','utf8'),{url:'http://localhost/admin.html',runScripts:'outside-only'}),w=dom.window,d=w.document;
 w.matchMedia=()=>({matches:true,addEventListener(){}});
 for(const file of ['motion.js','menu-model.js','customizer.js'])w.eval(fs.readFileSync(file,'utf8'));
 let status='accepted',fail=false,open=false;
 w.MenuAPI={rows:async()=>[{prep_minutes:20,accepting_until:open?'2099-01-01':'2000-01-01'}],rpc:async(name,args)=>{
  if(name==='owner_pickup_orders')return [{id:'order1',order_number:1,customer_name:'Example',customer_phone:'7185550100',status,payment_status:'paid',total_cents:1299,refunded_cents:0,pickup_minutes:20,paid_at:new Date().toISOString(),items:[{quantity:1,product_name:'Sandwich',options:['Hero'],removed:['Bacon']}]}];
  if(fail)throw Error('Request failed');
  if(name==='set_pickup_order_status')status=args.next_status;
  if(name==='set_pickup_availability')open=args.is_open;
 }};
 w.eval(fs.readFileSync('owner-orders.js','utf8'));w.dispatchEvent(new w.Event('menu-owner-ready'));await tick();
 assert.equal(d.querySelector('#owner-pickup').hidden,false);assert.match(d.querySelector('#pickup-orders').textContent,/LEAVE OFF: Bacon/);
 d.querySelector('#open-pickup').click();await tick();assert.equal(open,true);
 d.querySelector('.pickup-ticket .button').click();await tick();assert.equal(status,'preparing');
 fail=true;d.querySelector('.pickup-ticket .button').click();await tick();assert.equal(status,'preparing');assert.equal(d.querySelector('#pickup-owner-status').textContent,'Request failed');
 w.dispatchEvent(new w.Event('menu-session-expired'));assert.equal(d.querySelector('#owner-pickup').hidden,true);assert.equal(d.querySelector('#pickup-orders').textContent,'');
 console.log('PASS owner queue options/removals, pickup opening, paid status progress, failed update feedback and session cleanup');w.close();
})();
