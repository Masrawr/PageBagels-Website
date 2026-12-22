const test=require('node:test'),assert=require('node:assert/strict'),net=require('node:net'),{spawn}=require('node:child_process');
async function start(extra={}){
 const probe=net.createServer();await new Promise(r=>probe.listen(0,'127.0.0.1',r));const port=probe.address().port;await new Promise(r=>probe.close(r));
 const env={...process.env,PORT:String(port),SITE_URL:`http://localhost:${port}`,SUPABASE_URL:'',SUPABASE_PUBLISHABLE_KEY:'',SUPABASE_SECRET_KEY:'',STRIPE_SECRET_KEY:'',STRIPE_WEBHOOK_SECRET:'',STRIPE_TAX_RATE_ID:'',TRUST_PROXY_HOPS:'',...extra};
 const child=spawn(process.execPath,['server/index.cjs'],{env,stdio:['ignore','pipe','pipe']});
 await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('Server startup timed out')),10000);child.stdout.on('data',()=>{clearTimeout(timeout);resolve();});child.once('exit',()=>{clearTimeout(timeout);reject(Error('Server exited'));});});
 return {url:`http://127.0.0.1:${port}`,origin:`http://localhost:${port}`,stop:()=>child.kill()};
}
test('server fails closed without payments, serves safe assets and rejects cross-origin checkout',async()=>{
 const s=await start();try{
  const home=await fetch(s.url);assert.equal(home.status,200);assert.ok(home.headers.get('content-security-policy').includes("frame-ancestors 'none'"));
  assert.equal((await (await fetch(s.url+'/api/pickup')).json()).enabled,false);
  for(const file of ['/.env','/server/index.cjs','/supabase/seed.sql','/package.json'])assert.equal((await fetch(s.url+file)).status,404,file);
  const bad=await fetch(s.url+'/api/checkout',{method:'POST',headers:{Origin:'https://other.example','Content-Type':'application/json'},body:'{}'});assert.equal(bad.status,403);
  const own=await fetch(s.url+'/api/checkout',{method:'POST',headers:{Origin:s.origin,'Content-Type':'application/json'},body:'{}'});assert.equal(own.status,503);
 }finally{s.stop();}
});
test('webhook rejects unsigned and tampered bodies before any database or payment request',async()=>{
 const s=await start({SUPABASE_URL:'https://example.supabase.co',SUPABASE_SECRET_KEY:'sb_secret_LOCAL_ONLY',STRIPE_SECRET_KEY:'sk_test_LOCAL_ONLY',STRIPE_WEBHOOK_SECRET:'whsec_LOCAL_ONLY',STRIPE_TAX_RATE_ID:'txr_local'});
 try{const r=await fetch(s.url+'/api/stripe/webhook',{method:'POST',headers:{'Content-Type':'application/json','stripe-signature':'invalid'},body:JSON.stringify({type:'checkout.session.completed'})});assert.equal(r.status,400);assert.equal((await r.json()).error,'Invalid webhook signature');assert.equal((await fetch(s.url+'/data/menu-import.json')).status,404);}finally{s.stop();}
});
