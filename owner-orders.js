/* Authenticated pickup queue; no customer information is stored in the browser. */
(function(){
 'use strict';
 const $=s=>document.querySelector(s),{node}=MenuCustomizer;
 let timer=null,busy=false,active=false;
 const say=(text)=>{$('#pickup-owner-status').textContent=text;};
 async function refresh(){
  if(!active||busy)return;busy=true;
  try{
   const [orders,settings]=await Promise.all([MenuAPI.rpc('owner_pickup_orders',{}),MenuAPI.rows('pickup_settings')]);
   const s=settings[0],open=Date.parse(s.accepting_until)>Date.now();
   say(open?`Accepting pickup orders until ${new Date(s.accepting_until).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}.`:'Pickup orders are paused.');
   if(document.activeElement!==$('#prep-minutes'))$('#prep-minutes').value=s.prep_minutes;
   const host=$('#pickup-orders');host.replaceChildren();
   const pending=orders.filter(o=>!['completed','cancelled'].includes(o.status));
   $('#pickup-order-count').textContent=String(pending.length);
   if(!orders.length)host.append(node('p','No paid pickup orders yet.'));
   for(const o of [...pending,...orders.filter(o=>!pending.includes(o))]){
    const ticket=node('article',undefined,'pickup-ticket');ticket.append(node('h3',`#${o.order_number} · ${o.customer_name} · ${o.status}`));
    ticket.append(node('p',`Paid ${MenuModel.money(o.total_cents)}${o.refunded_cents?' · refunded '+MenuModel.money(o.refunded_cents):''}`));
    ticket.append(node('p',`Estimated pickup: ${new Date(Date.parse(o.paid_at)+o.pickup_minutes*60000).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}`));
    const phone=node('a',o.customer_phone);phone.href='tel:'+o.customer_phone.replace(/[^\d+]/g,'');ticket.append(phone);
    const list=node('ul');
    for(const i of o.items){const li=node('li',`${i.quantity} × ${i.product_name}${i.variant_name?' · '+i.variant_name:''}`);
     if(i.options.length)li.append(node('p','Options: '+i.options.join(', ')));
     if(i.removed.length)li.append(node('p','LEAVE OFF: '+i.removed.join(', ')));list.append(li);}
    ticket.append(list);
    const next={accepted:['preparing','Start preparing'],preparing:['ready','Mark ready'],ready:['completed','Mark collected']}[o.status];
    if(next){const b=node('button',next[1],'button');b.onclick=()=>change(b,()=>MenuAPI.rpc('set_pickup_order_status',{oid:o.id,next_status:next[0]}));ticket.append(b);
     const cancel=node('button','Cancel order','quiet-button');cancel.onclick=()=>{
      if(!confirm('Cancel this order? Refund the payment separately in Stripe and call the customer.'))return;
      change(cancel,()=>MenuAPI.rpc('set_pickup_order_status',{oid:o.id,next_status:'cancelled'}));
     };ticket.append(cancel);}
    if(o.status==='cancelled'&&o.payment_status!=='refunded')ticket.append(node('p','Refund still required in Stripe. Call the customer.'));
    host.append(ticket);
   }
  }catch(error){say(`Orders could not refresh. ${error.message}`);}finally{busy=false;}
 }
 async function change(button,fn){
  if(busy||!active)return;busy=true;button.disabled=true;MenuMotion.feedback(button,'pending','Saving…');
  let saved=false;
  try{await fn();saved=true;MenuMotion.pulse($('#pickup-owner-status'));}catch(error){say(error.message);MenuMotion.feedback(button,'error','Try again');}
  finally{busy=false;button.disabled=false;}if(saved)await refresh();
 }
 $('#open-pickup').onclick=e=>change(e.currentTarget,()=>MenuAPI.rpc('set_pickup_availability',{is_open:true,minutes:Number($('#prep-minutes').value)}));
 $('#pause-pickup').onclick=e=>change(e.currentTarget,()=>MenuAPI.rpc('set_pickup_availability',{is_open:false,minutes:Number($('#prep-minutes').value)}));
 $('#refresh-pickup').onclick=refresh;
 window.addEventListener('menu-owner-ready',()=>{active=true;$('#owner-pickup').hidden=false;refresh();if(!timer)timer=setInterval(()=>{if(!document.hidden)refresh();},15000);});
 window.addEventListener('menu-session-expired',()=>{active=false;clearInterval(timer);timer=null;$('#pickup-orders').replaceChildren();$('#owner-pickup').hidden=true;});
})();
