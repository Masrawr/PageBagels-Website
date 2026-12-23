const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');

// Load the actual server adapter with no socket, account, or payment side effects.
function adapter(){
 let db;
 const express=require('express');
 function app(){const a=express();a.listen=()=>{};return a;}
 Object.assign(app,express);
 const queue=[];
 const source=fs.readFileSync(path.join(__dirname,'../server/index.cjs'),'utf8');
 vm.runInNewContext(source,{
   __dirname:path.resolve(__dirname,'../server'),
   process:{env:{SUPABASE_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_LOCAL_ONLY',
     SUPABASE_SECRET_KEY:'sb_secret_LOCAL_ONLY',STRIPE_SECRET_KEY:'sk_test_LOCAL_ONLY',STRIPE_WEBHOOK_SECRET:'whsec_LOCAL_ONLY',STRIPE_TAX_RATE_ID:'txr_test'}},
   require:n=>n==='express'?app:n==='./checkout.cjs'?{createCheckoutService:o=>{db=o.db;return {}}}:require(n),
   URL,AbortSignal,fetch:async()=>queue.shift()
 });
 return {db,queue};
}
test('successful empty session, payment and refund responses need no JSON',async()=>{
 const {db,queue}=adapter();
 for(const name of ['attach_pickup_session','complete_pickup_payment','record_pickup_refund']){
  queue.push(new Response(null,{status:204}));
  assert.equal(await db.rpc(name,{}),null);
 }
 queue.push(new Response('',{status:200}));
 assert.equal(await db.rpc('complete_pickup_payment',{}),null);
});
test('order results still parse and malformed or failed writes reject safely',async()=>{
 const {db,queue}=adapter();
 queue.push(Response.json({number:1}),new Response(null,{status:403}),new Response('not JSON'),Response.json({code:'P0001',message:'Cart expired'},{status:400}));
 assert.equal((await db.rpc('prepare_pickup_order',{})).number,1);
 for(let i=0;i<2;i++)await assert.rejects(db.rpc('attach_pickup_session',{}),/store service is unavailable/);
 await assert.rejects(db.rpc('prepare_pickup_order',{}),/Cart expired/);
});
