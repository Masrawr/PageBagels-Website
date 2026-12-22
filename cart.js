/* Cart stores menu selections only. Customer contact details are never persisted here. */
(function(root){
 'use strict';
 const {node}=MenuCustomizer,$=s=>document.querySelector(s),storageKey='pagebagels-cart-v1';
 let cart=[],catalog=[],enabled=false,working=false,attempt=null;
 try{attempt=sessionStorage.getItem('pagebagels-checkout-key');}catch{}
 try{const saved=JSON.parse(sessionStorage.getItem(storageKey)||'[]');if(Array.isArray(saved)&&saved.length<=30)cart=saved;}catch{}
 const save=()=>{try{sessionStorage.setItem(storageKey,JSON.stringify(cart));}catch{}};
 function lineValue(line){const p=catalog.find(p=>p.id===line.productId);if(!p)throw Error('Item no longer available');return {p,result:MenuModel.evaluate(p,line)};}
 function invalidate(){attempt=null;try{sessionStorage.removeItem('pagebagels-checkout-key');}catch{}}
 function render(){
  const host=$('#cart-items');host.replaceChildren();let total=0,valid=true;
  if(!cart.length)host.append(node('p','Your order is empty.'));
  cart.forEach((line,index)=>{
   const row=node('article',undefined,'cart-item');
   try{const {p,result}=lineValue(line);const variant=p.variants.find(v=>v.id===line.variantId);
    row.append(node('h3',`${line.quantity} × ${p.name}${variant?' · '+variant.name:''}`));
    if(result.choices.length)row.append(node('p',result.choices.join(', ')));
    if(result.removed.length)row.append(node('p','Leave off: '+result.removed.join(', ')));
    row.append(node('strong',MenuModel.money(result.subtotalCents)));
    if(!result.priceComplete)valid=false;else total+=result.subtotalCents;
   }catch{valid=false;row.append(node('p','This item needs to be removed and selected again.'));}
   const remove=node('button','Remove','quiet-button');remove.type='button';remove.disabled=working;remove.setAttribute('aria-label',`Remove item ${index+1}`);
   remove.onclick=()=>{cart.splice(index,1);invalidate();save();render();};row.append(remove);host.append(row);
  });
  $('#cart-count').textContent=String(cart.reduce((n,l)=>n+(Number.isInteger(l.quantity)?l.quantity:0),0));
  $('#cart-total').textContent=cart.length?valid?`Subtotal: ${MenuModel.money(total)} · tax shown at payment`:'Review unavailable items before paying.':'';
  $('#checkout-form').hidden=!cart.length;
  $('#checkout-button').disabled=working||!enabled||!valid||!cart.length;
 }
 async function availability(){
  try{const response=await fetch('/api/pickup',{cache:'no-store'});const data=await response.json();enabled=response.ok&&data.enabled===true;
   $('#pickup-availability').textContent=enabled?`Estimated pickup: ${data.prepMinutes} minutes after payment.`:data.message||'Pickup orders are paused.';
  }catch{enabled=false;$('#pickup-availability').textContent='Online payment is not connected. Call (718) 948-1414 to order.';}
  render();
 }
 root.PickupCart={
  setCatalog(items){catalog=items;render();},
  add(p,selection){
   if(working)throw Error('Please wait for checkout.');
   if(cart.length>=30)throw Error('Maximum 30 items per online order.');
   if(selection.quantity>25)throw Error('For more than 25 units, please call the deli.');
   const result=MenuModel.evaluate(p,selection);if(!result.priceComplete)throw Error('This item needs a confirmed price.');
   cart.push({productId:p.id,quantity:selection.quantity,variantId:selection.variantId,choices:selection.choices,removed:selection.removed});invalidate();save();render();
  }
 };
 $('#checkout-form').onsubmit=async e=>{
  e.preventDefault();if(working||!enabled||!e.target.reportValidity())return;
  working=true;render();e.target.inert=true;const button=$('#checkout-button');MenuMotion.feedback(button,'pending','Opening payment…');$('#checkout-status').textContent='Checking prices and pickup availability…';
  try {
   attempt=attempt||crypto.randomUUID();
   try{sessionStorage.setItem('pagebagels-checkout-key',attempt);}catch{}
   const response=await fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:attempt,items:cart,customer:{name:$('#pickup-name').value,phone:$('#pickup-phone').value,email:$('#pickup-email').value}})});
   const data=await response.json();if(!response.ok)throw Error(data.error||'Checkout is unavailable.');
   if(data.complete){const destination=new URL(data.confirmation,location.origin);if(destination.origin!==location.origin||destination.pathname!=='/order-confirmation.html')throw Error('Invalid confirmation link.');location.assign(destination.href);return;}
   const url=new URL(data.url);if(url.protocol!=='https:'||url.hostname!=='checkout.stripe.com')throw Error('Invalid payment destination.');
   location.assign(url.href);
  }catch(error){$('#checkout-status').textContent=error.message;MenuMotion.feedback(button,'error','Try again');
   if(/expired|different order/i.test(error.message)){invalidate();$('#checkout-status').textContent+=' Click Continue to payment to start a new checkout.';}
  }finally{working=false;e.target.inert=false;render();}
 };
 if(new URLSearchParams(location.search).get('checkout')==='cancelled')$('#checkout-status').textContent='Payment was cancelled. Your items are still here.';
 availability();
 window.addEventListener('focus',availability);
})(window);
