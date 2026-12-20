/* Public menu: only RLS-filtered Supabase rows. Drafts never become a fallback. */
(async () => {
  'use strict';
  const {node}=window.MenuCustomizer;
  const notice=document.querySelector('#ordering-notice');
  if(!MenuAPI.configured) {
    notice.textContent='Our updated menu is coming soon. Please contact the deli for current food choices and prices.';
    return;
  }
  const host=document.querySelector('#food-menu');host.setAttribute('aria-busy','true');
  try {
    const data=await MenuAPI.catalog();
    const products=MenuModel.hydrate(data);
    const categories=data.categories.sort((a,b)=>a.sort_order-b.sort_order).filter(c=>products.some(p=>p.category_id===c.id));
    notice.textContent=products.length?'Choose an item to explore ingredients and options.':'The updated menu is being reviewed. Please check back soon.';
    const filters=document.querySelector('.menu-filters'),picker=document.querySelector('#menu-category');
    const family=c=>c.id.includes('catering')?'catering':/egg|omelet|breakfast|pancake|bagel/.test(c.id)?'breakfast':'lunch';
    const sections=new Map();let activeFamily='all';
    // Build once: filtering preserves the same cards and their identity.
    for(const c of categories) {
      const section=node('section',undefined,'menu-group');section.dataset.category=c.id;
      const header=node('div',undefined,'menu-group-heading');header.append(node('h3',c.name));section.append(header);
      for(const p of products.filter(p=>p.category_id===c.id)) {
        const item=node('article',undefined,'menu-item');item.dataset.product=p.id;
        const heading=node('div',undefined,'item-heading');
        heading.append(node('h4',p.name),node('span',p.uses_variants?'Choose portion':MenuModel.money(p.base_price_cents),'price'));
        const button=node('button','Make it yours','add-item-button');button.type='button';button.onclick=()=>MenuCustomizer.open(p,button);
        item.append(heading,node('p',p.description),button);section.append(item);
      }
      sections.set(c.id,section);host.append(section);
    }
    function render(category='all') {
      for(const c of categories) sections.get(c.id).hidden=!(activeFamily==='all'||family(c)===activeFamily)||!(category==='all'||c.id===category);
      document.querySelector('#menu-status').textContent=`Showing ${category==='all'?(activeFamily==='all'?'all food':activeFamily):categories.find(c=>c.id===category).name}.`;
      MenuMotion.reveal(host,'menu-filter');
    }
    function chooseFamily(id) {
      activeFamily=id;
      filters.querySelectorAll('button').forEach(b=>{const active=b.dataset.category===id;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
      const choices=categories.filter(c=>id==='all'||family(c)===id);
      picker.replaceChildren(new Option('All categories','all'));
      choices.forEach(c=>picker.append(new Option(c.name,c.id)));
      picker.parentElement.hidden=choices.length<=1;render();
    }
    for(const [id,name] of [['all','All food'],['breakfast','Breakfast'],['lunch','Lunch'],['catering','Catering']]) {
      if(id!=='all'&&!categories.some(c=>family(c)===id))continue;
      const b=node('button',name,'filter-button');b.type='button';b.dataset.category=id;b.onclick=()=>chooseFamily(id);filters.append(b);
    }
    picker.onchange=()=>render(picker.value);
    MenuMotion.elasticRail(document.querySelector('.filter-rail'),filters);
    chooseFamily('all');
  } catch(error) {
    notice.textContent='The menu could not be loaded. Please try again later or contact the deli.';
  } finally {host.removeAttribute('aria-busy');}
})();
