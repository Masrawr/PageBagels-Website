'use strict';
const session=new URLSearchParams(location.search).get('session_id');
const heading=document.querySelector('#order-heading'),statusText=document.querySelector('#order-status'),details=document.querySelector('#order-details'),refresh=document.querySelector('#refresh-order');
let polling=null;
async function updateOrder(){
 if(refresh.disabled)return;refresh.disabled=true;
 try{
  const response=await fetch(`/api/order-status?session_id=${encodeURIComponent(session||'')}`,{cache:'no-store'});
  const order=await response.json();if(!response.ok)throw Error(order.error);
  if(!['paid','refunded'].includes(order.paymentStatus)){heading.textContent='Payment not confirmed';statusText.textContent='Do not place another order yet. Refresh or call the deli if you have a payment receipt.';return;}
  try{sessionStorage.removeItem('pagebagels-cart-v1');sessionStorage.removeItem('pagebagels-checkout-key');}catch{}
  heading.textContent=`Order #${order.number}`;
  const labels={accepted:'Paid · received by the deli',preparing:'Preparing your order',ready:'Ready for pickup',completed:'Collected',cancelled:'Order cancelled'};
  statusText.textContent=labels[order.status]||order.status;
  const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n/100);
  details.textContent=`Paid: ${money(order.totalCents)}.${order.refundedCents?' Refunded: '+money(order.refundedCents)+'.':''}${['accepted','preparing'].includes(order.status)&&order.estimatedReadyAt?' Estimated pickup: '+new Date(order.estimatedReadyAt).toLocaleTimeString('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'})+' (New York time).':''}`;
  if(['completed','cancelled'].includes(order.status)){clearInterval(polling);polling=null;}
 }catch(error){heading.textContent='Unable to confirm order status';statusText.textContent=error.message||'Please call the deli before paying again.';}
 finally{refresh.disabled=false;}
}
refresh.onclick=updateOrder;
if(session){polling=setInterval(()=>{if(!document.hidden)updateOrder();},15000);updateOrder();}
else{heading.textContent='Order link missing';statusText.textContent='Open the link from checkout or call the deli with your payment receipt.';refresh.disabled=true;}
