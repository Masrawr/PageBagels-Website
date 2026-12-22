const test=require('node:test'),assert=require('node:assert/strict');
const {validateCheckout,createCheckoutService}=require('../server/checkout.cjs');
const body=()=>({key:'11111111-1111-4111-8111-111111111111',customer:{name:'Test Customer',phone:'7185550100',email:'test@example.com'},items:[{productId:'sandwich',variantId:null,quantity:2,choices:[],removed:[],unit_price_cents:1}]});
function fixture(){
 const calls=[],created=[],sessions=new Map();let sessionId=null;
 const db={rpc:async(name,args)=>{calls.push({name,args});if(name==='prepare_pickup_order')return {id:'order-id',number:4,subtotal_cents:1998,pickup_minutes:20,expires_at:'2030-01-01T12:31:00Z',session_id:sessionId};if(name==='attach_pickup_session')sessionId=args.session_id;},
 rows:async table=>table==='order_items'?[{product_name:'Sandwich',quantity:2,unit_price_cents:999}]:[{order_number:4,status:'accepted',payment_status:'paid',total_cents:2175,refunded_cents:0,pickup_minutes:20,paid_at:'2030-01-01T12:00:00Z'}]};
 const stripe={taxRates:{retrieve:async()=>({active:true,inclusive:false,percentage:8.875})},checkout:{sessions:{create:async(params,options)=>{created.push({params,options});const s={id:'cs_test_123456789012345',url:'https://checkout.stripe.com/c/pay/test',status:'open'};sessions.set(s.id,s);return s;},retrieve:async id=>sessions.get(id),list:async()=>({data:[...sessions.values()]})}}};
 const service=createCheckoutService({db,stripe,origin:'https://example.com',taxRateId:'txr_test'});
 return {service,calls,created,sessions,stripe};
}
test('checkout validates inputs and strips client prices, labels and contact extras',()=>{
 const input=body();input.customer.admin=true;const clean=validateCheckout(input);
 assert.equal(clean.payload.items[0].unit_price_cents,undefined);assert.equal(clean.payload.customer.admin,undefined);
 for(const mutate of [b=>b.items[0].quantity=1.2,b=>b.items[0].choices=['x','x'],b=>b.customer.email='bad',b=>b.key='invalid',b=>b.items[0].quantity=26]){const b=body();mutate(b);assert.throws(()=>validateCheckout(b));}
});
test('server snapshot prices and stable idempotency key build Stripe Checkout; retries reuse session',async()=>{
 const f=fixture();await f.service.checkout(body());await f.service.checkout(body());assert.equal(f.created.length,1);
 const {params,options}=f.created[0];assert.equal(params.line_items[0].price_data.unit_amount,999);assert.equal(params.line_items[0].quantity,2);
 assert.equal(options.idempotencyKey,'pickup-order-id');assert.equal(params.line_items[0].tax_rates[0],'txr_test');
 assert.ok(!JSON.stringify(params.metadata).includes('718'));assert.equal(params.payment_method_types[0],'card');
});
test('missing or inclusive tax fails before any order is prepared',async()=>{
 const f=fixture();f.stripe.taxRates.retrieve=async()=>({active:true,inclusive:true});await assert.rejects(()=>f.service.checkout(body()),/tax/);assert.equal(f.calls.length,0);
});
test('unpaid sessions cannot fulfill orders and paid events are verified through Stripe',async()=>{
 const f=fixture();assert.equal(await f.service.complete({payment_status:'unpaid'}),false);assert.equal(f.calls.length,0);
 const paid={id:'cs_test_123456789012345',mode:'payment',payment_status:'paid',currency:'usd',metadata:{pickup_order_id:'order-id'},payment_intent:'pi_test',amount_subtotal:1998,amount_total:2175,total_details:{amount_tax:177}};
 f.sessions.set(paid.id,paid);await f.service.webhook({type:'checkout.session.completed',data:{object:{id:paid.id,payment_status:'unpaid'}}});
 assert.equal(f.calls[0].name,'complete_pickup_payment');assert.equal(f.calls[0].args.total,2175);
 await assert.rejects(()=>f.service.complete({...paid,currency:'eur'}),/Invalid payment/);
});
test('confirmation rechecks Stripe and only returns limited status, without contact details',async()=>{
 const f=fixture();f.sessions.set('cs_test_123456789012345',{id:'cs_test_123456789012345',metadata:{pickup_order_id:'order-id'},payment_status:'unpaid'});
 const status=await f.service.status('cs_test_123456789012345');assert.equal(status.number,4);assert.equal(status.estimatedReadyAt,'2030-01-01T12:20:00.000Z');assert.equal(status.customer_name,undefined);
 await assert.rejects(()=>f.service.status('bad'));
});
test('refund webhook reconciles payment first and records cumulative refund',async()=>{
 const f=fixture();f.sessions.set('cs_test_123456789012345',{id:'cs_test_123456789012345',mode:'payment',payment_status:'paid',currency:'usd',metadata:{pickup_order_id:'order-id'},payment_intent:'pi_test',amount_subtotal:1998,amount_total:2175,total_details:{amount_tax:177}});
 await f.service.webhook({type:'charge.refunded',data:{object:{payment_intent:'pi_test',amount_refunded:2175}}});
 assert.deepEqual(f.calls.map(c=>c.name),['complete_pickup_payment','record_pickup_refund']);assert.equal(f.calls[1].args.amount,2175);
});
