begin;
create table public.pickup_settings (
 id boolean primary key default true check(id),
 accepting_until timestamptz not null default now(),
 prep_minutes integer not null default 20 check(prep_minutes between 5 and 180)
);
insert into public.pickup_settings(id) values(true);
alter table public.pickup_settings enable row level security;
revoke all on public.pickup_settings from anon, authenticated;
grant select on public.pickup_settings to anon, authenticated;
create policy read_pickup_settings on public.pickup_settings for select to anon,authenticated using(true);

alter table public.orders add column order_number bigint generated always as identity;
alter table public.orders add column customer_name text;
alter table public.orders add column customer_phone text;
alter table public.orders add column customer_email text;
alter table public.orders add column pickup_minutes integer;
alter table public.orders add column paid_at timestamptz;
alter table public.orders add column stripe_session_id text unique;
alter table public.orders add column stripe_payment_intent text unique;
alter table public.orders add column checkout_payload jsonb;
alter table public.orders add column checkout_expires_at timestamptz;
alter table public.orders add column refunded_cents integer not null default 0 check(refunded_cents>=0);
-- Only service functions can create orders or mark payments; owner writes remain RPC-only.
create function public.set_pickup_availability(is_open boolean, minutes integer) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not private.is_admin() then raise exception 'Owner access required'; end if;
 update public.pickup_settings set prep_minutes=minutes,
 accepting_until=case when is_open then now()+interval '12 hours' else now() end where id;
end $$;

create function public.add_menu_product(product_name text, category text, price integer default null) returns text
language plpgsql security invoker set search_path='' as $$
declare pid text:='owner-'||gen_random_uuid(); begin
 if not private.is_admin() then raise exception 'Owner access required'; end if;
 insert into public.products(id,name,category_id,base_price_cents) values(pid,trim(product_name),category,price);
 return pid;
end $$;

-- A single statement snapshots the catalog and validates prices and selections atomically.
-- Client totals, labels and prices are deliberately not accepted.
create function public.prepare_pickup_order(request_key uuid, payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare o public.orders; settings public.pickup_settings; line jsonb; quote jsonb; p public.products;
 v public.product_variants; oid uuid; itemid uuid; choices text[]; removed text[]; qty integer;
 subtotal bigint:=0; c record; i record; item_count integer; begin
 if request_key is null then raise exception 'Request key required'; end if;
 -- Lock retry keys so simultaneous clicks cannot create multiple orders.
 perform pg_advisory_xact_lock(hashtextextended(request_key::text,0));
 select * into o from public.orders where idempotency_key=request_key;
 if found then
   if o.checkout_payload<>payload then raise exception 'This checkout key was used for a different order'; end if;
   if o.checkout_expires_at<=now() and o.payment_status<>'paid' then raise exception 'Checkout expired. Start a new checkout'; end if;
   return jsonb_build_object('id',o.id,'number',o.order_number,'subtotal_cents',o.subtotal_cents,'session_id',o.stripe_session_id,'expires_at',o.checkout_expires_at,'pickup_minutes',o.pickup_minutes,'payment_status',o.payment_status);
 end if;
 lock table public.products,public.categories,public.product_variants,public.product_ingredients,public.ingredients,public.product_option_groups,public.option_groups,public.option_choices,public.import_issues in share mode;
 select * into strict settings from public.pickup_settings where id;
 if settings.accepting_until<=now() then raise exception 'Pickup orders are paused. Please call the deli'; end if;
 if jsonb_typeof(payload->'items') is distinct from 'array' then raise exception 'Invalid cart'; end if;
 item_count=jsonb_array_length(payload->'items');
 if item_count<1 or item_count>30 then raise exception 'Choose 1 to 30 items'; end if;
 if coalesce(length(trim(payload#>>'{customer,name}')),0) not between 1 and 80 or
 coalesce(length(payload#>>'{customer,phone}'),0) not between 7 and 25 or
 coalesce(length(payload#>>'{customer,email}'),0) not between 3 and 254 then raise exception 'Pickup contact details required'; end if;
 insert into public.orders(idempotency_key,subtotal_cents,tax_cents,total_cents,customer_name,customer_phone,customer_email,pickup_minutes,checkout_payload,checkout_expires_at)
 values(request_key,0,0,0,trim(payload#>>'{customer,name}'),payload#>>'{customer,phone}',payload#>>'{customer,email}',settings.prep_minutes,payload,now()+interval '31 minutes') returning id into oid;
 for line in select value from jsonb_array_elements(payload->'items') loop
   qty=(line->>'quantity')::integer;
   if qty>25 then raise exception 'Maximum 25 units per item online. Call for larger orders'; end if;
   choices=array(select jsonb_array_elements_text(line->'choices'));
   removed=array(select jsonb_array_elements_text(line->'removed'));
   quote=public.quote_menu_item(line->>'productId',line->>'variantId',qty,choices,removed);
   select * into strict p from public.products where id=line->>'productId';
   v=null;
   if p.uses_variants then select * into v from public.product_variants where id=line->>'variantId'; end if;
   subtotal=subtotal+(quote->>'subtotal_cents')::bigint;
   if subtotal>100000 then raise exception 'Online orders are limited to $1,000. Call for larger orders'; end if;
   insert into public.order_items(order_id,product_id,variant_id,product_name,variant_name,variant_snapshot,unit,quantity,unit_price_cents,line_total_cents)
   values(oid,p.id,v.id,p.name,v.name,case when v.id is null then null else to_jsonb(v) end,coalesce(v.unit,'each'),qty,(quote->>'unit_price_cents')::integer,(quote->>'subtotal_cents')::integer) returning id into itemid;
   for i in select pi.ingredient_id,ing.name from public.product_ingredients pi join public.ingredients ing on ing.id=pi.ingredient_id where pi.product_id=p.id loop
     insert into public.order_item_ingredients(order_item_id,ingredient_id,ingredient_name,removed) values(itemid,i.ingredient_id,i.name,i.ingredient_id=any(removed));
   end loop;
   for c in select oc.*,og.name group_name from public.option_choices oc join public.option_groups og on og.id=oc.group_id where oc.id=any(choices) loop
     insert into public.order_item_options(order_item_id,group_id,choice_id,group_name,choice_name,additional_price_cents) values(itemid,c.group_id,c.id,c.group_name,c.name,c.additional_price_cents);
   end loop;
 end loop;
 if subtotal<50 then raise exception 'Minimum online order is $0.50'; end if;
 update public.orders set subtotal_cents=subtotal,total_cents=subtotal where id=oid returning * into o;
 return jsonb_build_object('id',o.id,'number',o.order_number,'subtotal_cents',o.subtotal_cents,'session_id',o.stripe_session_id,'expires_at',o.checkout_expires_at,'pickup_minutes',o.pickup_minutes,'payment_status',o.payment_status);
end $$;

create function public.attach_pickup_session(oid uuid, session_id text) returns void
language plpgsql security definer set search_path='' as $$
begin
 update public.orders set stripe_session_id=session_id where id=oid and (stripe_session_id is null or stripe_session_id=session_id);
 if not found then raise exception 'Checkout session conflict'; end if;
end $$;

create function public.complete_pickup_payment(oid uuid, session_id text, intent_id text, subtotal integer, tax integer, total integer) returns void
language plpgsql security definer set search_path='' as $$
declare o public.orders; begin
 select * into strict o from public.orders where id=oid for update;
 if o.subtotal_cents<>subtotal or tax<0 or total<>subtotal+tax or
 (o.stripe_session_id is not null and o.stripe_session_id<>session_id) then raise exception 'Payment does not match the order'; end if;
 if o.payment_status in ('paid','refunded') then
   if o.stripe_payment_intent is distinct from intent_id or o.total_cents<>total then raise exception 'Payment conflict'; end if;
   return;
 end if;
 update public.orders set stripe_session_id=session_id,stripe_payment_intent=intent_id,payment_status='paid',
 status='accepted',tax_cents=tax,total_cents=total,paid_at=now() where id=oid;
end $$;

create function public.record_pickup_refund(intent_id text, amount integer) returns void
language plpgsql security definer set search_path='' as $$
begin
 update public.orders set refunded_cents=greatest(refunded_cents,amount),
 payment_status=case when amount>=total_cents then 'refunded' else payment_status end,
 status=case when amount>=total_cents then 'cancelled' else status end
 where stripe_payment_intent=intent_id and amount between 0 and total_cents;
 if not found then raise exception 'Payment not recorded yet or refund amount invalid'; end if;
end $$;

create function public.set_pickup_order_status(oid uuid, next_status text) returns void
language plpgsql security definer set search_path='' as $$
declare o public.orders; begin
 if not private.is_admin() then raise exception 'Owner access required'; end if;
 select * into strict o from public.orders where id=oid for update;
 if o.payment_status<>'paid' or not (
   (o.status='accepted' and next_status in ('preparing','cancelled')) or
   (o.status='preparing' and next_status in ('ready','cancelled')) or
   (o.status='ready' and next_status in ('completed','cancelled'))
 ) then raise exception 'Invalid order status change'; end if;
 update public.orders set status=next_status where id=oid;
end $$;

create function public.owner_pickup_orders() returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if not private.is_admin() then raise exception 'Owner access required'; end if;
 return (select coalesce(jsonb_agg(to_jsonb(o)||jsonb_build_object('items',(
   select coalesce(jsonb_agg(to_jsonb(i)||jsonb_build_object('options',(
    select coalesce(jsonb_agg(choice_name),'[]') from public.order_item_options where order_item_id=i.id),
   'removed',(select coalesce(jsonb_agg(ingredient_name),'[]') from public.order_item_ingredients where order_item_id=i.id and removed))),'[]')
   from public.order_items i where i.order_id=o.id))), '[]') from (
     select id,order_number,status,payment_status,customer_name,customer_phone,customer_email,total_cents,refunded_cents,created_at,paid_at,pickup_minutes
     from public.orders where payment_status in ('paid','refunded') order by created_at desc limit 100
   ) o);
end $$;

revoke all on function public.set_pickup_availability(boolean,integer),public.add_menu_product(text,text,integer),public.set_pickup_order_status(uuid,text),public.owner_pickup_orders() from public;
grant execute on function public.set_pickup_availability(boolean,integer),public.add_menu_product(text,text,integer),public.set_pickup_order_status(uuid,text),public.owner_pickup_orders() to authenticated;
revoke all on function public.prepare_pickup_order(uuid,jsonb),public.attach_pickup_session(uuid,text),public.complete_pickup_payment(uuid,text,text,integer,integer,integer),public.record_pickup_refund(text,integer) from public,anon,authenticated;
grant execute on function public.prepare_pickup_order(uuid,jsonb),public.attach_pickup_session(uuid,text),public.complete_pickup_payment(uuid,text,text,integer,integer,integer),public.record_pickup_refund(text,integer) to service_role;
grant select on public.pickup_settings,public.orders,public.order_items to service_role;
commit;
