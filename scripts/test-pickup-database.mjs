import {PGlite} from '@electric-sql/pglite';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const db=new PGlite();
const owner='11111111-1111-4111-8111-111111111111',guest='22222222-2222-4222-8222-222222222222';
let checks=0;
async function role(r,uid,sql,params=[]){
 await db.exec(`begin;set local role ${r};`);
 try{await db.query("select set_config('request.jwt.claim.sub',$1,true)",[uid||'']);const result=await db.query(sql,params);await db.exec('commit');return result.rows;}catch(error){await db.exec('rollback');throw error;}
}
async function check(name,fn){await fn();checks++;console.log('PASS '+name);}
const payload={customer:{name:'Pickup Test',phone:'7185550100',email:'pickup@example.com'},items:[{productId:'pickup-test',variantId:null,quantity:2,choices:['wrap'],removed:['bacon']}]};
const key='33333333-3333-4333-8333-333333333333';
const prepare=(k=key,p=payload)=>role('service_role',null,'select public.prepare_pickup_order($1,$2) result',[k,p]);
try{
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 grant usage on schema auth to anon,authenticated;insert into auth.users values('${owner}'),('${guest}');`);
 for(const file of fs.readdirSync('supabase/migrations').sort())await db.exec(fs.readFileSync('supabase/migrations/'+file,'utf8'));
 await db.exec(`insert into public.menu_admins(user_id) values('${owner}');insert into categories(id,name,published) values('pickup','Pickup',true);
 insert into products(id,category_id,name,base_price_cents,published,available,review_status) values('pickup-test','pickup','Test Sandwich',999,true,true,'approved');
 insert into ingredients(id,name) values('bacon','Bacon');insert into product_ingredients(product_id,ingredient_id) values('pickup-test','bacon');
 insert into option_groups(id,name,kind) values('bread','Bread','bread');insert into product_option_groups(product_id,group_id,min_selections,max_selections) values('pickup-test','bread',1,1);
 insert into option_choices(id,group_id,name,additional_price_cents) values('roll','bread','Roll',0),('wrap','bread','Wrap',300);`);
 await check('pickup defaults closed and only authorized owner can open it',async()=>{
  await assert.rejects(()=>prepare(),/paused/);
  await assert.rejects(()=>role('authenticated',guest,'select set_pickup_availability(true,20)'),/Owner/);
  await role('authenticated',owner,'select set_pickup_availability(true,20)');
 });
 await check('anonymous and ordinary users cannot create payments or access the queue',async()=>{
  for(const r of ['anon','authenticated'])await assert.rejects(()=>role(r,guest,'select prepare_pickup_order($1,$2)',[key,payload]),/permission denied/);
  await assert.rejects(()=>role('authenticated',guest,'select owner_pickup_orders()'),/Owner/);
  await assert.rejects(()=>role('authenticated',owner,"select complete_pickup_payment($1,'session','intent',1,0,1)",[key]),/permission denied/);
 });
 let oid;
 await check('server quotes current prices, saves customization snapshots and reuses retry key',async()=>{
  const o=(await prepare())[0].result;oid=o.id;assert.equal(o.subtotal_cents,2598);assert.equal((await prepare())[0].result.id,oid);
  const [line]=(await db.query('select * from order_items where order_id=$1',[oid])).rows;assert.equal(line.unit_price_cents,1299);
  assert.equal((await db.query('select removed from order_item_ingredients where order_item_id=$1',[line.id])).rows[0].removed,true);
  assert.equal((await db.query('select choice_name from order_item_options where order_item_id=$1',[line.id])).rows[0].choice_name,'Wrap');
  await assert.rejects(()=>prepare(key,{...payload,customer:{...payload.customer,name:'Different'}}),/different order/);
  assert.equal((await db.query('select count(*)::int n from orders')).rows[0].n,1);
 });
 await check('forged options, missing prices and invalid quantities roll back whole orders',async()=>{
  for(const item of [{...payload.items[0],choices:['forged']},{...payload.items[0],quantity:26},{...payload.items[0],removed:['unknown']}])await assert.rejects(()=>prepare('44444444-4444-4444-8444-444444444444',{...payload,items:[item]}));
  await db.exec("update products set base_price_cents=null where id='pickup-test'");await assert.rejects(()=>prepare('44444444-4444-4444-8444-444444444444'),/Price pending/);
  await db.exec("update products set base_price_cents=1200,name='Updated name' where id='pickup-test'");
  assert.equal((await db.query('select product_name from order_items where order_id=$1',[oid])).rows[0].product_name,'Test Sandwich');
  assert.equal((await db.query('select count(*)::int n from orders')).rows[0].n,1);
 });
 await check('unpaid orders cannot be prepared and payment amount/session mismatches fail',async()=>{
  await assert.rejects(()=>role('authenticated',owner,"select set_pickup_order_status($1,'preparing')",[oid]),/Invalid/);
  await role('service_role',null,"select attach_pickup_session($1,'cs_test_local')",[oid]);
  for(const [session,subtotal,tax,total] of [['wrong',2598,231,2829],['cs_test_local',1,231,232],['cs_test_local',2598,231,3000]])await assert.rejects(()=>role('service_role',null,'select complete_pickup_payment($1,$2,$3,$4,$5,$6)',[oid,session,'pi_local',subtotal,tax,total]),/does not match/);
 });
 await check('payment retries fulfill once, owner sees paid customization, guests see no orders',async()=>{
  for(let i=0;i<2;i++)await role('service_role',null,"select complete_pickup_payment($1,'cs_test_local','pi_local',2598,231,2829)",[oid]);
  const q=(await role('authenticated',owner,'select owner_pickup_orders() result'))[0].result;assert.equal(q.length,1);assert.equal(q[0].items[0].removed[0],'Bacon');assert.equal(q[0].payment_status,'paid');
  assert.equal((await role('authenticated',guest,'select * from orders')).length,0);
  await assert.rejects(()=>role('authenticated',guest,"select set_pickup_order_status($1,'preparing')",[oid]),/Owner/);
  for(const state of ['preparing','ready','completed'])await role('authenticated',owner,'select set_pickup_order_status($1,$2)',[oid,state]);
  await assert.rejects(()=>role('authenticated',owner,"select set_pickup_order_status($1,'preparing')",[oid]),/Invalid/);
 });
 await check('refunds are cumulative, retry safe and full refunds cancel fulfillment',async()=>{
  await role('service_role',null,"select record_pickup_refund('pi_local',500)");await role('service_role',null,"select record_pickup_refund('pi_local',200)");
  assert.equal((await db.query('select refunded_cents from orders where id=$1',[oid])).rows[0].refunded_cents,500);
  await role('service_role',null,"select record_pickup_refund('pi_local',2829)");await role('service_role',null,"select complete_pickup_payment($1,'cs_test_local','pi_local',2598,231,2829)",[oid]);
  const o=(await db.query('select * from orders where id=$1',[oid])).rows[0];assert.equal(o.payment_status,'refunded');assert.equal(o.status,'cancelled');
 });
 await check('owner can create an item without code; public users cannot',async()=>{
  const row=(await role('authenticated',owner,"select add_menu_product('New sandwich','pickup',1099) id"))[0];
  const p=(await db.query('select * from products where id=$1',[row.id])).rows[0];assert.equal(p.published,false);assert.equal(p.base_price_cents,1099);
  await assert.rejects(()=>role('authenticated',guest,"select add_menu_product('Bad','pickup',1)"),/Owner/);
 });
 console.log(`${checks} pickup database scenarios passed.`);
}finally{await db.close();}
