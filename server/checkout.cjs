'use strict';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function validateCheckout(body) {
  if(!body||!UUID.test(body.key)||!Array.isArray(body.items)||body.items.length<1||body.items.length>30) throw Error('Choose 1 to 30 items.');
  const text=(v,max)=>typeof v==='string'&&v.length<=max;
  const customer=body.customer;
  if(!customer||!text(customer.name,80)||!customer.name.trim()||!text(customer.phone,25)||!/^\+?[\d ()-]{7,25}$/.test(customer.phone)||!text(customer.email,254)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) throw Error('Enter your name, phone and email.');
  const items=body.items.map(i=>{
    if(!i||!text(i.productId,150)||!i.productId||!Number.isInteger(i.quantity)||i.quantity<1||i.quantity>25||!(i.variantId===null||text(i.variantId,150))) throw Error('Invalid item or quantity.');
    for(const name of ['choices','removed']) if(!Array.isArray(i[name])||i[name].length>100||i[name].some(x=>!text(x,150)||!x)||new Set(i[name]).size!==i[name].length) throw Error('Invalid options.');
    return {productId:i.productId,variantId:i.variantId,quantity:i.quantity,choices:[...i.choices].sort(),removed:[...i.removed].sort()};
  });
  return {key:body.key,payload:{customer:{name:customer.name.trim(),phone:customer.phone.trim(),email:customer.email.trim()},items}};
}
function createCheckoutService({db,stripe,origin,taxRateId}) {
  async function complete(session) {
    if(session.mode!=='payment'||session.payment_status!=='paid')return false;
    if(session.currency!=='usd'||!session.metadata?.pickup_order_id||!session.payment_intent||!Number.isSafeInteger(session.amount_subtotal)||!Number.isSafeInteger(session.amount_total)||!Number.isSafeInteger(session.total_details?.amount_tax)) throw Error('Invalid payment details');
    await db.rpc('complete_pickup_payment',{oid:session.metadata.pickup_order_id,session_id:session.id,
      intent_id:typeof session.payment_intent==='string'?session.payment_intent:session.payment_intent?.id,
      subtotal:session.amount_subtotal,tax:session.total_details.amount_tax,total:session.amount_total});
    return true;
  }
  async function checkout(body) {
    const {key,payload}=validateCheckout(body);
    const tax=await stripe.taxRates.retrieve(taxRateId);
    if(!tax.active||tax.inclusive||tax.percentage===null)throw Error('Pickup tax setup is unavailable. Please call the deli.');
    const order=await db.rpc('prepare_pickup_order',{request_key:key,payload});
    if(order.session_id) {
      const existing=await stripe.checkout.sessions.retrieve(order.session_id);
      if(existing.payment_status==='paid') {await complete(existing);return {complete:true,confirmation:`/order-confirmation.html?session_id=${encodeURIComponent(existing.id)}`};}
      if(existing.status!=='open'||!existing.url)throw Error('Checkout expired. Start a new checkout.');
      return {url:existing.url};
    }
    const items=await db.rows('order_items',`order_id=eq.${encodeURIComponent(order.id)}&order=id`);
    const session=await stripe.checkout.sessions.create({
      mode:'payment',payment_method_types:['card'],customer_email:payload.customer.email,
      client_reference_id:order.id,metadata:{pickup_order_id:order.id},
      payment_intent_data:{metadata:{pickup_order_id:order.id}},
      line_items:items.map(i=>({quantity:i.quantity,tax_rates:[taxRateId],price_data:{currency:'usd',unit_amount:i.unit_price_cents,
        product_data:{name:`${i.product_name}${i.variant_name?' · '+i.variant_name:''}`}}})),
      expires_at:Math.floor(Date.parse(order.expires_at)/1000),
      success_url:`${origin}/order-confirmation.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url:`${origin}/index.html?checkout=cancelled#pickup-order`,
      custom_text:{submit:{message:`Pickup at 289 Page Avenue, Staten Island. Estimated preparation: ${order.pickup_minutes} minutes after payment.`}}
    },{idempotencyKey:`pickup-${order.id}`});
    await db.rpc('attach_pickup_session',{oid:order.id,session_id:session.id});
    return {url:session.url};
  }
  async function webhook(event) {
    if(['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type)) {
      // Retrieve current Stripe state; do not depend on webhook ordering.
      await complete(await stripe.checkout.sessions.retrieve(event.data.object.id));
    } else if(event.type==='charge.refunded') {
      const charge=event.data.object;
      if(!charge.payment_intent)return;
      const sessions=await stripe.checkout.sessions.list({payment_intent:charge.payment_intent,limit:1});
      const session=sessions.data[0];
      if(!session?.metadata?.pickup_order_id)return; // Other Stripe sales do not belong to this app.
      await complete(session);
      await db.rpc('record_pickup_refund',{intent_id:charge.payment_intent,amount:charge.amount_refunded});
    }
  }
  async function status(sessionId) {
    if(typeof sessionId!=='string'||!/^cs_(test_|live_)?[a-zA-Z0-9]{10,200}$/.test(sessionId))throw Error('Invalid order link.');
    const session=await stripe.checkout.sessions.retrieve(sessionId);
    if(!session.metadata?.pickup_order_id)throw Error('Order not found.');
    await complete(session); // Signed redirect is not trusted; Stripe API verification is authoritative.
    const orders=await db.rows('orders',`id=eq.${encodeURIComponent(session.metadata.pickup_order_id)}&select=order_number,status,payment_status,pickup_minutes,paid_at,total_cents,refunded_cents`);
    if(!orders.length)throw Error('Order not found.');
    const o=orders[0];
    return {number:o.order_number,status:o.status,paymentStatus:o.payment_status,totalCents:o.total_cents,refundedCents:o.refunded_cents,
      estimatedReadyAt:o.paid_at?new Date(Date.parse(o.paid_at)+o.pickup_minutes*60000).toISOString():null};
  }
  return {checkout,webhook,status,complete};
}
module.exports={validateCheckout,createCheckoutService};
