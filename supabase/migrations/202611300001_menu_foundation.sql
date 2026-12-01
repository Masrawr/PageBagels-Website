begin;
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;
create table private.menu_import_batches (
  id text primary key, imported_at timestamptz not null default now()
);
revoke all on private.menu_import_batches from public, anon, authenticated;

create table public.menu_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.menu_admins enable row level security;
revoke all on public.menu_admins from anon, authenticated;

create function private.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.menu_admins where user_id = (select auth.uid()));
$$;
revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to anon, authenticated;

create table public.menu_sources (
  id text primary key, filename text not null, description text not null,
  historical boolean not null default true check (historical), imported_at timestamptz not null default now()
);
create table public.categories (
  id text primary key, name text not null check(length(trim(name)) > 0),
  sort_order integer not null default 0, published boolean not null default false
);
create table public.products (
  id text primary key, category_id text not null references public.categories(id),
  source_id text references public.menu_sources(id), source_locator text,
  name text not null check(length(trim(name)) > 0), description text not null default '',
  base_price_cents integer check(base_price_cents >= 0),
  uses_variants boolean not null default false,
  currency text not null default 'USD' check(currency = 'USD'),
  published boolean not null default false, available boolean not null default false,
  review_status text not null default 'pending' check(review_status in ('pending','approved')),
  updated_at timestamptz not null default now(),
  check(not published or review_status = 'approved')
);
create table public.ingredients (
  id text primary key, name text not null unique check(length(trim(name)) > 0)
);
create table public.product_ingredients (
  product_id text not null references public.products(id) on delete cascade,
  ingredient_id text not null references public.ingredients(id),
  removable boolean not null default true, sort_order integer not null default 0,
  primary key(product_id, ingredient_id)
);
create table public.option_groups (
  id text primary key, name text not null,
  kind text not null check(kind in ('bread','cheese','topping','sauce','extra','preparation','filling','side','shape'))
);
create table public.option_choices (
  id text primary key, group_id text not null references public.option_groups(id) on delete cascade,
  name text not null, ingredient_id text references public.ingredients(id),
  additional_price_cents integer check(additional_price_cents >= 0),
  available boolean not null default true, sort_order integer not null default 0
);
create table public.product_option_groups (
  product_id text not null references public.products(id) on delete cascade,
  group_id text not null references public.option_groups(id),
  min_selections integer not null default 0 check(min_selections >= 0),
  max_selections integer not null default 1,
  sort_order integer not null default 0,
  primary key(product_id, group_id), check(max_selections >= min_selections)
);
create table public.product_variants (
  id text primary key, product_id text not null references public.products(id) on delete cascade,
  name text not null, price_cents integer check(price_cents >= 0),
  unit text check(unit in ('each','tray','dozen','person','platter','foot')),
  min_quantity integer check(min_quantity > 0), max_quantity integer,
  quantity_step integer not null default 1 check(quantity_step > 0),
  serves_min integer check(serves_min > 0), serves_max integer,
  portion_count integer check(portion_count > 0), variety_count integer check(variety_count > 0),
  available boolean not null default true,
  check(max_quantity is null or (min_quantity is not null and max_quantity >= min_quantity)),
  check(serves_max is null or (serves_min is not null and serves_max >= serves_min))
);
create table public.import_issues (
  id text primary key, source_id text not null references public.menu_sources(id),
  product_id text references public.products(id) on delete cascade,
  note text not null, resolved boolean not null default false, resolution text,
  check(not resolved or length(trim(coalesce(resolution,''))) > 0)
);
create table public.menu_audit (
  id bigint generated always as identity primary key, actor_id uuid, table_name text not null,
  operation text not null, before_row jsonb, after_row jsonb, occurred_at timestamptz not null default now()
);

-- History uses snapshots, never a cascading link to mutable catalog labels/prices.
create table public.orders (
  id uuid primary key default gen_random_uuid(), customer_id uuid references auth.users(id) on delete set null,
  idempotency_key uuid not null unique,
  status text not null default 'draft' check(status in ('draft','accepted','preparing','ready','completed','cancelled')),
  payment_status text not null default 'unpaid' check(payment_status in ('unpaid','authorized','paid','refunded')),
  currency text not null default 'USD', subtotal_cents integer not null check(subtotal_cents >= 0),
  tax_cents integer not null check(tax_cents >= 0), total_cents integer not null check(total_cents = subtotal_cents + tax_cents),
  created_at timestamptz not null default now()
);
create table public.order_items (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id),
  product_id text, variant_id text, product_name text not null, variant_name text,
  variant_snapshot jsonb,
  unit text not null, quantity integer not null check(quantity > 0),
  unit_price_cents integer not null check(unit_price_cents >= 0),
  line_total_cents integer not null check(line_total_cents = unit_price_cents * quantity),
  instructions text not null default '', created_at timestamptz not null default now()
);
create table public.order_item_ingredients (
  id uuid primary key default gen_random_uuid(), order_item_id uuid not null references public.order_items(id),
  ingredient_id text, ingredient_name text not null, removed boolean not null default false
);
create table public.order_item_options (
  id uuid primary key default gen_random_uuid(), order_item_id uuid not null references public.order_items(id),
  group_id text, choice_id text, group_name text not null, choice_name text not null,
  additional_price_cents integer not null check(additional_price_cents >= 0)
);

create function private.visible_product(pid text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.products p join public.categories c on c.id=p.category_id
    where p.id=pid and p.published and p.available and p.review_status='approved' and c.published
    and not exists(select 1 from public.import_issues i where i.product_id=p.id and not i.resolved));
$$;
revoke all on function private.visible_product(text) from public;
grant execute on function private.visible_product(text) to anon, authenticated;

-- Explicit grants + RLS on every table. No client can enroll itself as admin.
do $$ declare t text; begin
  foreach t in array array['menu_sources','categories','products','ingredients','product_ingredients',
    'option_groups','option_choices','product_option_groups','product_variants','import_issues'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy admin_access on public.%I for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))',t);
  end loop;
  foreach t in array array['orders','order_items','order_item_options','order_item_ingredients','menu_audit'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy admin_read on public.%I for select to authenticated using ((select private.is_admin()))',t);
  end loop;
end $$;
create policy public_categories on public.categories for select to anon, authenticated using(published);
create policy public_products on public.products for select to anon, authenticated using(private.visible_product(id));
create policy public_defaults on public.product_ingredients for select to anon, authenticated using(private.visible_product(product_id));
create policy public_assignments on public.product_option_groups for select to anon, authenticated using(private.visible_product(product_id));
create policy public_variants on public.product_variants for select to anon, authenticated using(available and private.visible_product(product_id));
create policy public_groups on public.option_groups for select to anon, authenticated using(
  exists(select 1 from public.product_option_groups pg where pg.group_id=id and private.visible_product(pg.product_id)));
create policy public_choices on public.option_choices for select to anon, authenticated using(available and
  exists(select 1 from public.product_option_groups pg where pg.group_id=option_choices.group_id and private.visible_product(pg.product_id)));
create policy public_ingredients on public.ingredients for select to anon, authenticated using(
  exists(select 1 from public.product_ingredients pi where pi.ingredient_id=id and private.visible_product(pi.product_id)) or
  exists(select 1 from public.option_choices oc join public.product_option_groups pg on pg.group_id=oc.group_id
    where oc.ingredient_id=ingredients.id and oc.available and private.visible_product(pg.product_id)));

create index products_category_idx on public.products(category_id);
create index products_source_idx on public.products(source_id);
create index issues_product_idx on public.import_issues(product_id) where not resolved;
create index assignments_group_idx on public.product_option_groups(group_id);
create index choices_group_idx on public.option_choices(group_id);
create index defaults_ingredient_idx on public.product_ingredients(ingredient_id);
create index variants_product_idx on public.product_variants(product_id);
create index order_items_order_idx on public.order_items(order_id);
create index order_options_item_idx on public.order_item_options(order_item_id);
create index order_ingredients_item_idx on public.order_item_ingredients(order_item_id);

create function private.audit_menu() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.menu_audit(actor_id,table_name,operation,before_row,after_row)
    values(auth.uid(),TG_TABLE_NAME,TG_OP,case when TG_OP <> 'INSERT' then to_jsonb(old) end,
      case when TG_OP <> 'DELETE' then to_jsonb(new) end);
  return coalesce(new,old);
end $$;
create function private.immutable_snapshot() returns trigger language plpgsql set search_path = '' as $$
begin raise exception 'Historical order snapshots are immutable'; end $$;
do $$ declare t text; begin
 foreach t in array array['categories','products','ingredients','product_ingredients','option_groups','option_choices','product_option_groups','product_variants','import_issues'] loop
   execute format('create trigger audit_changes after insert or update or delete on public.%I for each row execute function private.audit_menu()',t);
 end loop;
 foreach t in array array['order_items','order_item_options','order_item_ingredients','menu_audit'] loop
   execute format('create trigger immutable_history before update or delete on public.%I for each row execute function private.immutable_snapshot()',t);
 end loop;
end $$;

create function private.guard_publication() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at=now();
  if new.published and (new.review_status <> 'approved' or exists(
    select 1 from public.import_issues where product_id=new.id and not resolved)) then
    raise exception 'Resolve product review issues and approve transcription before publishing';
  end if;
  return new;
end $$;
create trigger publication_guard before insert or update on public.products for each row execute function private.guard_publication();

-- Admin UI checks authorization through this RPC; RLS is the actual security boundary.
create function public.menu_admin_access() returns boolean language sql stable security invoker set search_path = '' as $$
  select private.is_admin();
$$;
revoke all on function public.menu_admin_access() from public;
grant execute on function public.menu_admin_access() to authenticated;

-- Atomic owner edits: all nested rows belong to this product. Updating defaults/options
-- returns the product to draft until the owner reviews and publishes it again.
create function public.save_menu_product(pid text, patch jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare x jsonb; gid text; iid text; begin
  if not private.is_admin() then raise exception 'Administrator access required'; end if;
  perform 1 from public.products where id=pid for update;
  if not found then raise exception 'Unknown product'; end if;
  update public.products set published=false, review_status='pending',
    name=patch->>'name',description=patch->>'description',category_id=patch->>'category_id',
    base_price_cents=(patch->>'base_price_cents')::integer, available=(patch->>'available')::boolean where id=pid;
  if patch ? 'ingredients' then
    delete from public.product_ingredients where product_id=pid;
    for x in select value from jsonb_array_elements(patch->'ingredients') loop
      iid=x->>'id';
      insert into public.ingredients(id,name) values(iid,x->>'name') on conflict(id) do nothing;
      insert into public.product_ingredients(product_id,ingredient_id,removable,sort_order)
        values(pid,iid,coalesce((x->>'removable')::boolean,true),coalesce((x->>'sort_order')::integer,0));
    end loop;
  end if;
  for x in select value from jsonb_array_elements(coalesce(patch->'choices','[]')) loop
    if not exists(select 1 from public.option_choices c join public.product_option_groups pg on pg.group_id=c.group_id
      where c.id=x->>'id' and pg.product_id=pid) then raise exception 'Unassigned option'; end if;
    update public.option_choices set additional_price_cents=(x->>'additional_price_cents')::integer,
      available=(x->>'available')::boolean where id=x->>'id';
  end loop;
  for x in select value from jsonb_array_elements(coalesce(patch->'groups','[]')) loop
    update public.product_option_groups set min_selections=(x->>'min_selections')::integer,
      max_selections=(x->>'max_selections')::integer where product_id=pid and group_id=x->>'id';
    if not found then raise exception 'Unassigned group'; end if;
  end loop;
  for x in select value from jsonb_array_elements(coalesce(patch->'variants','[]')) loop
    update public.product_variants set name=x->>'name',price_cents=(x->>'price_cents')::integer,
      unit=x->>'unit',min_quantity=(x->>'min_quantity')::integer,max_quantity=(x->>'max_quantity')::integer,
      quantity_step=(x->>'quantity_step')::integer,serves_min=(x->>'serves_min')::integer,
      serves_max=(x->>'serves_max')::integer,portion_count=(x->>'portion_count')::integer,
      variety_count=(x->>'variety_count')::integer,available=(x->>'available')::boolean
      where id=x->>'id' and product_id=pid;
    if not found then raise exception 'Unassigned variant'; end if;
  end loop;
end $$;
revoke all on function public.save_menu_product(text,jsonb) from public;
grant execute on function public.save_menu_product(text,jsonb) to authenticated;

-- Server-side price validation endpoint. No order creation and no payment integration.
-- A later trusted checkout service must recalculate and snapshot inside one transaction.
create function public.quote_menu_item(pid text, variant_id text default null, quantity integer default 1,
  choice_ids text[] default '{}', removed_ids text[] default '{}') returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare p public.products; v public.product_variants; g record; c record;
  cents bigint; n integer; begin
  if not private.visible_product(pid) then raise exception 'Item unavailable'; end if;
  select * into strict p from public.products where id=pid;
  if quantity is null or quantity < 1 or quantity > 999 then raise exception 'Invalid quantity'; end if;
  if choice_ids is null or removed_ids is null or array_position(choice_ids,null) is not null or array_position(removed_ids,null) is not null then raise exception 'Invalid choices'; end if;
  if cardinality(choice_ids) <> (select count(distinct x) from unnest(choice_ids) x) or
     cardinality(removed_ids) <> (select count(distinct x) from unnest(removed_ids) x) then raise exception 'Duplicate choices'; end if;
  cents=p.base_price_cents;
  if p.uses_variants then
    select * into v from public.product_variants pv where pv.id=variant_id and pv.product_id=pid and pv.available;
    if not found then raise exception 'Select a valid portion'; end if;
    if v.unit is null or v.min_quantity is null then raise exception 'Portion requires owner review'; end if;
    if quantity < v.min_quantity or (v.max_quantity is not null and quantity > v.max_quantity) or
      (quantity-v.min_quantity)%v.quantity_step <> 0 then raise exception 'Invalid portion quantity'; end if;
    cents=v.price_cents;
  elsif variant_id is not null then raise exception 'Unexpected variant';
  end if;
  if cents is null then raise exception 'Price pending confirmation'; end if;
  if exists(select 1 from unnest(removed_ids) r where not exists(select 1 from public.product_ingredients pi
    where pi.product_id=pid and pi.ingredient_id=r and pi.removable)) then raise exception 'Invalid ingredient removal'; end if;
  if exists(select 1 from unnest(choice_ids) ci where not exists(select 1 from public.option_choices oc
    join public.product_option_groups pg on pg.group_id=oc.group_id where oc.id=ci and oc.available and pg.product_id=pid)) then raise exception 'Invalid option'; end if;
  for g in select * from public.product_option_groups where product_id=pid loop
    select count(*) into n from public.option_choices oc where oc.group_id=g.group_id and oc.id=any(choice_ids) and oc.available;
    if n < g.min_selections or n > g.max_selections then raise exception 'Option selection count invalid'; end if;
  end loop;
  for c in select * from public.option_choices where id=any(choice_ids) loop
    if c.additional_price_cents is null then raise exception 'Extra charge pending confirmation'; end if;
    cents=cents+c.additional_price_cents;
  end loop;
  return jsonb_build_object('unit_price_cents',cents,'subtotal_cents',cents*quantity,'currency','USD',
    'checkout_enabled',false,'tax_cents',null);
end $$;
revoke all on function public.quote_menu_item(text,text,integer,text[],text[]) from public;
grant execute on function public.quote_menu_item(text,text,integer,text[],text[]) to anon, authenticated;
revoke all on function private.audit_menu(), private.immutable_snapshot(), private.guard_publication() from public;
commit;
