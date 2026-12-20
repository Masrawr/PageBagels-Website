/* Run with a temporary @electric-sql/pglite installation path, or install it locally.
 * This executes real PostgreSQL migrations/RLS in an isolated embedded database.
 * Supabase Auth/PostgREST still need integration testing in your own local project.
 */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL,fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const {PGlite}=await import(process.argv[2]?pathToFileURL(path.resolve(process.argv[2])).href:'@electric-sql/pglite');
const db=new PGlite();
const admin='11111111-1111-4111-8111-111111111111';
const customer='22222222-2222-4222-8222-222222222222';
let checks=0;
async function check(name,fn){await fn();checks++;console.log(`PASS ${name}`);}
async function role(roleName,uid,query,params=[]) {
  await db.exec(`begin; set local role ${roleName};`);
  try {
    await db.query("select set_config('request.jwt.claim.sub',$1,true)",[uid||'']);
    const result=await db.query(query,params);await db.exec('commit');return result.rows;
  }catch(error){await db.exec('rollback');throw error;}
}
try {
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to anon, authenticated;
    insert into auth.users values('${admin}'),('${customer}');`);
  for(const file of fs.readdirSync(path.join(root,'supabase/migrations')).sort()) await db.exec(fs.readFileSync(path.join(root,'supabase/migrations',file),'utf8'));
  const seed=fs.readFileSync(path.join(root,'supabase/seed.sql'),'utf8');
  const historicalSeed=seed.split('-- Import batch: special-sandwiches-photo-v1')[0]+'commit;\n';
  const sandwichSeed=seed.split('-- Import batch: breakfast-board-photo-v1')[0]+'commit;\n';
  await db.exec(historicalSeed);
  await check('new sandwich batch upgrades an existing import without restoring owner-deleted defaults',async()=>{
    assert.equal((await db.query('select count(*)::int n from products')).rows[0].n,105);
    await db.exec("update products set name='Owner corrected name' where id='egg-sandwiches-two-egg'; delete from product_ingredients where product_id='egg-sandwiches-two-egg';");
    await db.exec(sandwichSeed);
    assert.equal((await db.query("select count(*)::int n from products where source_id='photo-5'")).rows[0].n,21);
    assert.equal((await db.query("select name from products where id='egg-sandwiches-two-egg'")).rows[0].name,'Owner corrected name');
    assert.equal((await db.query("select count(*)::int n from product_ingredients where product_id='egg-sandwiches-two-egg'")).rows[0].n,0);
    assert.equal((await db.query('select count(*)::int n from private.menu_import_batches')).rows[0].n,2);
  });
  await check('breakfast board upgrades the sandwich import with new dishes and linked source reviews',async()=>{
    assert.equal((await db.query('select count(*)::int n from products')).rows[0].n,126);
    await db.exec(seed);
    assert.equal((await db.query("select count(*)::int n from products where source_id='photo-6'")).rows[0].n,9);
    assert.equal((await db.query("select count(*)::int n from import_issues i join products p on p.id=i.product_id where i.source_id='photo-6' and p.source_id<>'photo-6'")).rows[0].n,9);
    assert.equal((await db.query("select name from products where id='egg-sandwiches-two-egg'")).rows[0].name,'Owner corrected name');
    assert.equal((await db.query("select count(*)::int n from product_ingredients where product_id='egg-sandwiches-two-egg'")).rows[0].n,0);
    assert.equal((await db.query('select count(*)::int n from private.menu_import_batches')).rows[0].n,3);
  });
  await db.query('insert into public.menu_admins(user_id) values($1)',[admin]);
  await check('migrations and all draft imports execute',async()=>{
    assert.equal((await db.query('select count(*)::int n from products')).rows[0].n,135);
    assert.equal((await db.query('select count(*)::int n from products where base_price_cents is not null or published')).rows[0].n,0);
  });
  await check('anonymous and ordinary authenticated users cannot read draft catalog or source reviews',async()=>{
    for(const r of [['anon',null],['authenticated',customer]]) for(const table of ['products','categories','product_ingredients','ingredients','product_option_groups','option_groups','option_choices','product_variants','import_issues','menu_sources']) {
      assert.equal((await role(...r,`select * from ${table}`)).length,0,table);
    }
  });
  await check('ordinary accounts cannot edit menu, self-enroll as admin, or write orders',async()=>{
    assert.deepEqual(await role('authenticated',customer,"update products set base_price_cents=1 returning id"),[]);
    await assert.rejects(()=>role('authenticated',customer,"insert into categories(id,name) values('attack','Attack')"));
    await assert.rejects(()=>role('authenticated',customer,'insert into menu_admins(user_id) values($1)',[customer]));
    await assert.rejects(()=>role('authenticated',customer,'delete from orders'));
    assert.equal((await role('authenticated',customer,'select menu_admin_access() ok'))[0].ok,false);
  });
  const pid='breakfast-platters-17';
  await check('administrator can review, price, publish; public sees only visible relationships',async()=>{
    assert.equal((await role('authenticated',admin,'select menu_admin_access() ok'))[0].ok,true);
    await role('authenticated',admin,"update categories set published=true where id='breakfast-platters'");
    await assert.rejects(()=>role('authenticated',admin,'update products set available=true,review_status=\'approved\',published=true where id=$1',[pid]),/Resolve product/);
    await role('authenticated',admin,"update import_issues set resolved=true,resolution='Test confirmation of breakfast board overlap' where product_id=$1",[pid]);
    await role('authenticated',admin,'update products set available=true,review_status=\'approved\',published=true where id=$1',[pid]);
    assert.deepEqual((await role('anon',null,'select id from products')).map(x=>x.id),[pid]);
    assert.ok((await role('anon',null,'select * from ingredients')).length>0);
    assert.equal((await role('anon',null,'select * from option_choices')).length,0);
    assert.equal((await role('anon',null,'select * from import_issues')).length,0);
  });
  await check('server refuses missing prices, forged options and ingredient removals',async()=>{
    await assert.rejects(()=>role('anon',null,'select quote_menu_item($1)',[pid]),/Price pending/);
    await role('authenticated',admin,'update products set base_price_cents=1099 where id=$1',[pid]);
    const result=await role('anon',null,'select quote_menu_item($1,null,2) quote',[pid]);
    assert.equal(result[0].quote.subtotal_cents,2198);assert.equal(result[0].quote.checkout_enabled,false);
    await assert.rejects(()=>role('anon',null,"select quote_menu_item($1,null,1,array['forged'])",[pid]),/Invalid option/);
    await assert.rejects(()=>role('anon',null,"select quote_menu_item($1,null,1,'{}',array['forged'])",[pid]),/Invalid ingredient/);
  });
  await check('unresolved issues prevent publication even when an admin writes directly',async()=>{
    await assert.rejects(()=>role('authenticated',admin,"update products set review_status='approved',published=true where id='catering-heros-buffalo-hero'"),/Resolve product/);
  });
  await check('required choices, unavailable choices and null charges enforced by server',async()=>{
    const id='rolls-wraps-heros-47';
    await role('authenticated',admin,"update categories set published=true where id='rolls-wraps-heros'");
    await role('authenticated',admin,"update products set available=true,review_status='approved',published=true,base_price_cents=1000 where id=$1",[id]);
    const choices=(await db.query('select c.id from option_choices c join product_option_groups pg on pg.group_id=c.group_id where pg.product_id=$1 and c.sort_order=0',[id])).rows.map(x=>x.id);
    await assert.rejects(()=>role('anon',null,'select quote_menu_item($1)',[id]),/selection count/);
    await assert.rejects(()=>role('anon',null,'select quote_menu_item($1,null,1,$2)',[id,choices]),/Extra charge/);
    await role('authenticated',admin,'update option_choices set additional_price_cents=0 where id=any($1)',[choices]);
    assert.equal((await role('anon',null,'select quote_menu_item($1,null,1,$2) q',[id,choices]))[0].q.subtotal_cents,1000);
    await role('authenticated',admin,'update option_choices set available=false where id=$1',[choices[0]]);
    await assert.rejects(()=>role('anon',null,'select quote_menu_item($1,null,1,$2)',[id,choices]),/Invalid option/);
  });
  await check('catering minimums and unavailable variants cannot bypass portion pricing',async()=>{
    const id='catering-heros-american',vid=`${id}-variant-1`;
    await role('authenticated',admin,"update import_issues set resolved=true,resolution='Test confirmation' where product_id=$1",[id]);
    await role('authenticated',admin,"update categories set published=true where id='catering-heros'");
    await role('authenticated',admin,"update products set available=true,review_status='approved',published=true,base_price_cents=1 where id=$1",[id]);
    await role('authenticated',admin,'update product_variants set price_cents=2500 where id=$1',[vid]);
    await assert.rejects(()=>role('anon',null,'select quote_menu_item($1,$2,2)',[id,vid]),/portion quantity/);
    assert.equal((await role('anon',null,'select quote_menu_item($1,$2,3) q',[id,vid]))[0].q.subtotal_cents,7500);
    await role('authenticated',admin,'update product_variants set available=false where id=$1',[vid]);
    await assert.rejects(()=>role('anon',null,'select quote_menu_item($1)',[id]),/valid portion/);
  });
  await check('atomic owner save returns item to draft and invalid changes roll back',async()=>{
    const patch={name:'Monte Cristo',description:'Test edit',category_id:'breakfast-platters',base_price_cents:1200,available:true,ingredients:[]};
    await role('authenticated',admin,'select save_menu_product($1,$2)',[pid,JSON.stringify(patch)]);
    assert.equal((await db.query('select published from products where id=$1',[pid])).rows[0].published,false);
    await assert.rejects(()=>role('authenticated',admin,'select save_menu_product($1,$2)',[pid,JSON.stringify({...patch,base_price_cents:-1})]));
    assert.equal((await db.query('select base_price_cents from products where id=$1',[pid])).rows[0].base_price_cents,1200);
    await assert.rejects(()=>role('authenticated',customer,'select save_menu_product($1,$2)',[pid,JSON.stringify(patch)]),/Administrator/);
  });
  await check('admin can add categories and product-scoped groups; public cannot',async()=>{
    await role('authenticated',admin,"select add_menu_category('Seasonal')");
    const g=JSON.stringify({name:'Test sauces',kind:'sauce',min_selections:0,max_selections:1,choices:['Test sauce']});
    await role('authenticated',admin,'select add_menu_option_group($1,$2)',[pid,g]);
    assert.equal((await db.query("select additional_price_cents from option_choices where name='Test sauce'")).rows[0].additional_price_cents,null);
    await assert.rejects(()=>role('authenticated',customer,'select add_menu_option_group($1,$2)',[pid,g]),/Administrator/);
  });
  await check('audit records persist and order snapshots are immutable across catalog edits',async()=>{
    assert.ok((await role('authenticated',admin,'select * from menu_audit')).length>0);
    await assert.rejects(()=>role('anon',null,'select * from orders'));
    assert.equal((await role('authenticated',customer,'select * from orders')).length,0);
    const order=(await db.query('insert into orders(idempotency_key,subtotal_cents,tax_cents,total_cents) values(gen_random_uuid(),1200,100,1300) returning id')).rows[0].id;
    const item=(await db.query("insert into order_items(order_id,product_id,product_name,unit,quantity,unit_price_cents,line_total_cents) values($1,$2,'Historical name','each',1,1200,1200) returning id",[order,pid])).rows[0].id;
    await db.query('update products set name=\'Changed name\' where id=$1',[pid]);
    assert.equal((await db.query('select product_name from order_items where id=$1',[item])).rows[0].product_name,'Historical name');
    await assert.rejects(()=>db.query('update order_items set product_name=\'Changed\' where id=$1',[item]),/immutable/);
    await assert.rejects(()=>role('authenticated',admin,'delete from order_items'));
  });
  await check('reimport never overwrites owner prices or corrections',async()=>{
    await db.exec("update products set base_price_cents=1300 where id='special-sandwiches-page-special'; delete from product_ingredients where product_id='special-sandwiches-page-special'; update option_choices set additional_price_cents=400 where id='special-sandwiches-page-special-group-1-choice-2';");
    await db.exec(seed);
    assert.equal((await db.query('select base_price_cents,name from products where id=$1',[pid])).rows[0].base_price_cents,1200);
    assert.equal((await db.query('select count(*)::int n from products')).rows[0].n,135);
    assert.equal((await db.query('select count(*)::int n from product_ingredients where product_id=$1',[pid])).rows[0].n,0);
    assert.equal((await db.query("select base_price_cents from products where id='special-sandwiches-page-special'")).rows[0].base_price_cents,1300);
    assert.equal((await db.query("select count(*)::int n from product_ingredients where product_id='special-sandwiches-page-special'")).rows[0].n,0);
    assert.equal((await db.query("select additional_price_cents from option_choices where id='special-sandwiches-page-special-group-1-choice-2'")).rows[0].additional_price_cents,400);
  });
  console.log(`${checks} database scenarios passed.`);
} finally {await db.close();}
