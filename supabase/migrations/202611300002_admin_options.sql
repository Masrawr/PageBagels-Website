begin;
create function public.add_menu_category(category_name text) returns void language plpgsql security invoker set search_path='' as $$
begin
  if not private.is_admin() then raise exception 'Administrator access required'; end if;
  insert into public.categories(id,name) values('owner-'||gen_random_uuid(),trim(category_name));
end $$;
create function public.add_menu_option_group(pid text, group_input jsonb) returns void language plpgsql security invoker set search_path='' as $$
declare gid text := 'owner-'||gen_random_uuid(); choice_name text;
begin
  if not private.is_admin() then raise exception 'Administrator access required'; end if;
  if length(trim(group_input->>'name'))=0 or jsonb_array_length(group_input->'choices')<1 then raise exception 'Name and choices are required'; end if;
  if (group_input->>'max_selections')::integer > jsonb_array_length(group_input->'choices') then raise exception 'Maximum exceeds choice count'; end if;
  update public.products set published=false,review_status='pending' where id=pid;
  if not found then raise exception 'Unknown product'; end if;
  insert into public.option_groups(id,name,kind) values(gid,group_input->>'name',group_input->>'kind');
  insert into public.product_option_groups(product_id,group_id,min_selections,max_selections,sort_order)
    values(pid,gid,(group_input->>'min_selections')::integer,(group_input->>'max_selections')::integer,100);
  for choice_name in select jsonb_array_elements_text(group_input->'choices') loop
    if length(trim(choice_name))=0 then raise exception 'Empty choice'; end if;
    insert into public.option_choices(id,group_id,name,additional_price_cents) values('owner-'||gen_random_uuid(),gid,trim(choice_name),null);
  end loop;
end $$;
revoke all on function public.add_menu_category(text), public.add_menu_option_group(text,jsonb) from public;
grant execute on function public.add_menu_category(text), public.add_menu_option_group(text,jsonb) to authenticated;
commit;
