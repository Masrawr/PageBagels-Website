/* Public menu: reads only RLS-filtered Supabase rows. Never falls back to draft data. */
(async () => {
  'use strict';
  const {node}=window.MenuCustomizer;
  const notice=document.querySelector('#ordering-notice');
  if(!MenuAPI.configured) {
    notice.textContent='Our updated menu is coming soon. Please contact the deli for current food choices and prices.';
    return;
  }
  try {
    const data=await MenuAPI.catalog();
    const products=MenuModel.hydrate(data);
    const categories=data.categories.sort((a,b)=>a.sort_order-b.sort_order).filter(c=>products.some(p=>p.category_id===c.id));
    notice.textContent=products.length?'Choose an item to explore ingredients and options.':'The updated menu is being reviewed. Please check back soon.';
    const host=document.querySelector('#food-menu');
    const filters=document.querySelector('.menu-filters');
    function render(category) {
      host.replaceChildren();
      filters.querySelectorAll('button').forEach(b=>{const active=b.dataset.category===category;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
      for(const c of categories.filter(c=>category==='all'||c.id===category)) {
        const section=node('section',undefined,'menu-group');
        const header=node('div',undefined,'menu-group-heading');header.append(node('h3',c.name));section.append(header);
        for(const p of products.filter(p=>p.category_id===c.id)) {
          const item=node('article',undefined,'menu-item');const heading=node('div',undefined,'item-heading');
          heading.append(node('h4',p.name),node('span',p.uses_variants?'Choose portion':MenuModel.money(p.base_price_cents),'price'));
          const button=node('button','Make it yours','add-item-button');button.type='button';button.onclick=()=>MenuCustomizer.open(p,button);
          item.append(heading,node('p',p.description),button);section.append(item);
        }host.append(section);
      }
      document.querySelector('#menu-status').textContent=`Showing ${category==='all'?'all food':categories.find(c=>c.id===category).name}.`;
    }
    for(const c of [{id:'all',name:'All food'},...categories]) {
      const b=node('button',c.name,'filter-button');b.type='button';b.dataset.category=c.id;b.onclick=()=>render(c.id);filters.append(b);
    }
    render('all');
  } catch(error) {
    notice.textContent='The menu could not be loaded. Please try again later or contact the deli.';
  }
})();
