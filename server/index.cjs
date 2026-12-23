'use strict';
const express=require('express');
const {rateLimit}=require('express-rate-limit');
const Stripe=require('stripe');
const path=require('node:path');
const {createCheckoutService}=require('./checkout.cjs');
const app=express(),env=process.env,port=Number(env.PORT||8080);
const origin=(env.SITE_URL||`http://localhost:${port}`).replace(/\/$/,'');
const site=new URL(origin);
if(site.origin!==origin||!['http:','https:'].includes(site.protocol))throw Error('SITE_URL must be an origin without a path.');
if(site.protocol!=='https:'&&!['localhost','127.0.0.1'].includes(site.hostname))throw Error('Use HTTPS for a hosted site.');
if(env.TRUST_PROXY_HOPS)app.set('trust proxy',Number(env.TRUST_PROXY_HOPS));
app.disable('x-powered-by');
const supabase=(env.SUPABASE_URL||'').replace(/\/$/,'');
const ready=Boolean(supabase&&env.SUPABASE_SECRET_KEY&&env.STRIPE_SECRET_KEY&&env.STRIPE_WEBHOOK_SECRET&&env.STRIPE_TAX_RATE_ID);
if(env.SUPABASE_SECRET_KEY&&!env.SUPABASE_SECRET_KEY.startsWith('sb_secret_'))throw Error('Use a Supabase server secret key in the private environment.');
if(supabase&&!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(supabase))throw Error('Use your Supabase HTTPS project URL.');
if(env.SUPABASE_PUBLISHABLE_KEY&&!env.SUPABASE_PUBLISHABLE_KEY.startsWith('sb_publishable_'))throw Error('Use a publishable key for the browser.');
app.use((req,res,next)=>{
 res.set({'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY',
 'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
 'Content-Security-Policy':`default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' ${supabase||'https://*.supabase.co'}; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'`});
 if(site.protocol==='https:')res.set('Strict-Transport-Security','max-age=31536000');
 next();
});
const db={
 async request(route,{method='GET',body}={}) {
   const response=await fetch(`${supabase}/rest/v1/${route}`,{method,headers:{apikey:env.SUPABASE_SECRET_KEY,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
   // PostgREST returns no JSON for successful void functions (including payment writes).
   const raw=await response.text();
   let result=null;
   if(raw.trim()){
     try{result=JSON.parse(raw);}
     catch{throw Error('The store service is unavailable. Please try again.');}
   }
   if(!response.ok)throw Error(result?.code==='P0001'?result.message:'The store service is unavailable. Please try again.');
   return result;
 },
 rpc(name,body){return this.request(`rpc/${name}`,{method:'POST',body});},
 rows(table,query){return this.request(`${table}?${query}`);}
};
const stripe=ready?new Stripe(env.STRIPE_SECRET_KEY,{maxNetworkRetries:2,timeout:15000}):null;
const service=ready?createCheckoutService({db,stripe,origin,taxRateId:env.STRIPE_TAX_RATE_ID}):null;
app.post('/api/stripe/webhook',express.raw({type:'application/json',limit:'1mb'}),async(req,res)=>{
 if(!service)return res.sendStatus(503);
 let event;
 try {event=stripe.webhooks.constructEvent(req.body,req.headers['stripe-signature'],env.STRIPE_WEBHOOK_SECRET);}catch{return res.status(400).json({error:'Invalid webhook signature'});}
 try {await service.webhook(event);res.json({received:true});}catch{console.error('Payment event processing failed; Stripe should retry.');res.sendStatus(500);}
});
app.use('/api',rateLimit({windowMs:5*60*1000,limit:150,standardHeaders:'draft-8',legacyHeaders:false}));
app.use('/api',(_req,res,next)=>{res.set('Cache-Control','no-store');next();});
app.get('/api/pickup',async(_req,res)=>{
 if(!service)return res.json({enabled:false,message:'Online payment is not available. Call (718) 948-1414 to order.'});
 try {const [s]=await db.rows('pickup_settings','select=accepting_until,prep_minutes');res.json({enabled:Date.parse(s.accepting_until)>Date.now(),prepMinutes:s.prep_minutes,message:'Pickup orders are paused. Call (718) 948-1414 to order.'});}
 catch{res.status(503).json({enabled:false,message:'Pickup availability could not be checked. Call the deli.'});}
});
app.post('/api/checkout',rateLimit({windowMs:15*60*1000,limit:15,standardHeaders:'draft-8',legacyHeaders:false}),express.json({limit:'32kb'}),async(req,res)=>{
 if(req.get('origin')!==origin)return res.status(403).json({error:'Open checkout on the store website.'});
 if(!req.is('application/json'))return res.sendStatus(415);
 if(!service)return res.status(503).json({error:'Online payment is not configured. Please call the deli.'});
 try {res.json(await service.checkout(req.body));}catch(error){res.status(400).json({error:error.type?'Payment service unavailable. Please try again.':error.message});}
});
app.get('/api/order-status',async(req,res)=>{
 if(!service)return res.status(503).json({error:'Order status unavailable. Please call the deli.'});
 try{res.json(await service.status(req.query.session_id));}catch{res.status(400).json({error:'Order status could not be confirmed. Keep your payment receipt and call the deli before paying again.'});}
});
app.get('/supabase-config.js',(_req,res)=>{
 if(!env.SUPABASE_PUBLISHABLE_KEY)return res.sendFile(path.resolve(__dirname,'../dist/supabase-config.js'));
 res.type('application/javascript').set('Cache-Control','no-store').send(`window.PageBagelsConfig=Object.freeze(${JSON.stringify({url:supabase,publishableKey:env.SUPABASE_PUBLISHABLE_KEY})});`);
});
// Read-only source preview is available only over a loopback connection in an unconfigured local install.
app.get('/data/menu-import.json',(req,res)=>{
 if(!supabase&&['localhost','127.0.0.1'].includes(site.hostname)&&['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress))return res.sendFile(path.resolve(__dirname,'../data/menu-import.json'));
 res.sendStatus(404);
});
app.use(express.static(path.resolve(__dirname,'../dist'),{dotfiles:'deny',index:'index.html'}));
app.use((error,_req,res,_next)=>res.status(400).json({error:'Request could not be processed.'}));
app.listen(port,error=>{
 if(error){console.error('Could not start the web server. Check the port and hosting permissions.');process.exitCode=1;return;}
 console.log(`Page Bagels listening on port ${port}. Payments ${ready?'configured':'disabled until setup'}.`);
});
