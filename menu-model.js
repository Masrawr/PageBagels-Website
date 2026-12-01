(function(root) {
  'use strict';
  const money = cents => cents===null || cents===undefined ? 'Price pending' : new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
  function hydrate(data) {
    return data.products.map(p=>({...p,
      ingredients:data.product_ingredients.filter(i=>i.product_id===p.id).sort((a,b)=>a.sort_order-b.sort_order)
        .map(i=>({...i,name:data.ingredients.find(x=>x.id===i.ingredient_id)?.name||'Unknown ingredient'})),
      variants:data.product_variants.filter(v=>v.product_id===p.id),
      groups:data.product_option_groups.filter(g=>g.product_id===p.id).sort((a,b)=>a.sort_order-b.sort_order)
        .map(g=>({...g,...data.option_groups.find(x=>x.id===g.group_id), choices:data.option_choices.filter(c=>c.group_id===g.group_id).sort((a,b)=>a.sort_order-b.sort_order)}))
    }));
  }
  function evaluate(product,selection,{preview=false}={}) {
    if(!preview && (!product.available||!product.published||product.review_status!=='approved')) throw Error('Item unavailable.');
    const quantity=selection.quantity;
    if(!Number.isInteger(quantity)||quantity<1||quantity>999) throw Error('Choose a whole quantity from 1 to 999.');
    const choices=selection.choices||[],removed=selection.removed||[];
    if(new Set(choices).size!==choices.length||new Set(removed).size!==removed.length) throw Error('Duplicate selection.');
    if(removed.some(id=>!product.ingredients.some(i=>i.ingredient_id===id&&i.removable))) throw Error('Invalid ingredient removal.');
    const variants=product.variants.filter(v=>v.available);
    const variant=variants.find(v=>v.id===selection.variantId);
    let cents=product.base_price_cents;
    if(product.uses_variants) {
      if(!variant) throw Error('Choose a portion.');
      if(variant.min_quantity===null||!variant.unit) throw Error('Portion details need owner confirmation.');
      if(quantity<variant.min_quantity||(variant.max_quantity!==null&&quantity>variant.max_quantity)||(quantity-variant.min_quantity)%variant.quantity_step!==0) throw Error(`Check the quantity for ${variant.name}. Minimum ${variant.min_quantity}${variant.max_quantity ? `, maximum ${variant.max_quantity}`:''}; increments of ${variant.quantity_step}.`);
      cents=variant.price_cents;
    } else if(selection.variantId) throw Error('Invalid portion.');
    const available=product.groups.flatMap(g=>g.choices.filter(c=>c.available));
    if(choices.some(id=>!available.some(c=>c.id===id))) throw Error('Invalid or unavailable option.');
    for(const g of product.groups) {
      const count=g.choices.filter(c=>choices.includes(c.id)).length;
      if(count<g.min_selections||count>g.max_selections) throw Error(`${g.name}: choose ${g.min_selections}–${g.max_selections}.`);
    }
    const selected=available.filter(c=>choices.includes(c.id));
    const missing=cents===null||selected.some(c=>c.additional_price_cents===null);
    if(!missing) cents+=selected.reduce((sum,c)=>sum+c.additional_price_cents,0);
    return {unitCents:missing?null:cents,subtotalCents:missing?null:cents*quantity,
      included:product.ingredients.filter(i=>!removed.includes(i.ingredient_id)).map(i=>i.name),
      removed:product.ingredients.filter(i=>removed.includes(i.ingredient_id)).map(i=>i.name),
      choices:selected.map(c=>c.name),priceComplete:!missing,checkoutEnabled:false};
  }
  const api={hydrate,evaluate,money};
  if(typeof module!=='undefined') module.exports=api; else root.MenuModel=api;
})(typeof window==='undefined'?globalThis:window);
