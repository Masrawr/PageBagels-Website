const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const data=require('../data/menu-import.json');
const model=require('../menu-model.js');
const confirmed=require('../data/confirmed-prices.cjs');
const products=model.hydrate(data);
const product=id=>structuredClone(products.find(p=>p.id===id));
const selection=(overrides={})=>({quantity:1,choices:[],removed:[],variantId:null,...overrides});
const preview={preview:true};
test('menu import has stable provenance, drafts only, confirmed photo prices and no beverages',()=>{
  assert.equal(data.products.length,135);assert.equal(data.menu_sources.length,6);
  assert.equal(data.categories.length,14);
  for(const p of data.products) {
    assert.equal(p.base_price_cents,confirmed.base[p.id]??null);assert.equal(p.published,false);assert.equal(p.available,false);assert.equal(p.review_status,'pending');
    assert.ok(data.menu_sources.some(s=>s.id===p.source_id));
    assert.doesNotMatch(`${p.name} ${p.description}`,/\b(coffee|juice|drinks|tea|soda)\b/i);
  }
  for(const c of data.option_choices) {
    if(c.group_id.startsWith('special-sandwiches-') && c.group_id.endsWith('-group-1')) assert.equal(c.additional_price_cents,c.name==='Roll'?0:300);
    else assert.ok(c.additional_price_cents===null||Number.isInteger(c.additional_price_cents));
  }
  for(const v of data.product_variants) assert.equal(v.price_cents,null);
  assert.ok(data.import_issues.some(i=>i.note.includes('Bacon is printed twice')));
  assert.ok(data.import_issues.some(i=>i.note.includes('cropped')));
});
test('special sandwiches retain all unique rows, prices as references and removable ingredients',()=>{
  const specials=products.filter(p=>p.category_id==='special-sandwiches');
  assert.deepEqual(specials.map(p=>p.name),['Reuben','Blazer','Americano','Cuban','Tottenville','Page Special','Chop Cheese','Mustang','Chicken Parm','Peter Lugar','Cheesestake','10307','Buffalo Bill','Body Builder','Hello Honey','Yankees','Italiano','Siscilian','Hail Ceaser','Don Carleone','God Father']);
  const prices=[999,999,1199,1099,1099,1199,999,1199,999,999,999,1099,999,1299,1099,1299,1299,999,1099,999,1299];
  specials.forEach((p,i)=>{
    assert.equal(p.source_id,'photo-5');
    assert.ok(p.ingredients.length>=3);
    assert.ok(p.ingredients.every(i=>i.removable));
    assert.ok(data.import_issues.some(issue=>issue.product_id===p.id && issue.note.includes(`$${(prices[i]/100).toFixed(2)}`)));
  });
  assert.ok(data.import_issues.some(i=>i.product_id==='special-sandwiches-chicken-parm' && i.note.includes('imported once')));
  assert.ok(product('special-sandwiches-god-father').ingredients.some(i=>i.name==='Sun Dried Peppers'));
});
test('breakfast board adds nine distinct dishes and links nine overlapping rows for review',()=>{
  const added=products.filter(p=>p.source_id==='photo-6');
  assert.deepEqual(added.map(p=>p.id),['bagels-spreads-cream-cheese','bagels-spreads-butter','bagels-spreads-flavored-cream-cheese','egg-sandwiches-eggs-cheese','egg-sandwiches-eggs-meat','egg-sandwiches-eggs-meat-cheese','breakfast-platters-deluxe-combination','breakfast-platters-stuffed-french-toast-two-piece','pancakes-three-piece']);
  const linked=data.import_issues.filter(i=>i.source_id==='photo-6' && i.product_id && product(i.product_id).source_id!=='photo-6');
  assert.equal(linked.length,9);
  assert.equal(new Set(linked.map(i=>i.product_id)).size,9);
  for(const name of ['Western','Irish','Italian','Protein','Garden','Monte Cristo','Hungryman']) assert.equal(products.filter(p=>p.name===name && ['omelets','breakfast-platters'].includes(p.category_id)).length,1);
  assert.ok(linked.some(i=>i.product_id==='omelets-16' && i.note.includes('does not list mozzarella')));
  assert.ok(linked.some(i=>i.product_id==='omelets-13' && i.note.includes('zucchini')));
  assert.ok(added.filter(p=>p.category_id==='breakfast-platters'||p.category_id==='pancakes').every(p=>data.import_issues.some(i=>i.product_id===p.id && i.note.includes('cropped'))));
});
test('breakfast portions, fillings, sides and toppings follow the board without inheriting sandwich charges',()=>{
  const stuffed=product('breakfast-platters-stuffed-french-toast-two-piece');
  const v=stuffed.variants[0];
  assert.equal(v.portion_count,2);assert.equal(v.price_cents,null);
  assert.deepEqual(stuffed.groups[0].choices.map(c=>c.name),['Cream Cheese','Nutella']);
  assert.throws(()=>model.evaluate(stuffed,selection({variantId:v.id}),preview),/Filling/);
  const filling=stuffed.groups[0].choices[1].id;
  assert.equal(model.evaluate(stuffed,selection({variantId:v.id,choices:[filling]}),preview).priceComplete,false);
  assert.throws(()=>model.evaluate(stuffed,selection({variantId:v.id,choices:stuffed.groups[0].choices.map(c=>c.id)}),preview),/Filling/);
  const pancakes=product('pancakes-three-piece');
  assert.equal(pancakes.variants[0].portion_count,3);
  assert.deepEqual(pancakes.groups[0].choices.map(c=>c.name),['Chocolate Chips','Blueberries']);
  pancakes.variants[0].price_cents=699;
  assert.equal(model.evaluate(pancakes,selection({variantId:pancakes.variants[0].id}),preview).subtotalCents,699);
  assert.equal(model.evaluate(pancakes,selection({variantId:pancakes.variants[0].id,choices:[pancakes.groups[0].choices[0].id]}),preview).subtotalCents,799);
  const egg=product('egg-sandwiches-eggs-meat-cheese');
  assert.deepEqual(egg.groups[0].choices.map(c=>c.name),['Bagel','Roll','Wrap','Hero','Croissant']);
  assert.deepEqual(egg.groups[1].choices.map(c=>c.name),['Home Fries','Hash Brown']);
  assert.deepEqual(egg.groups[0].choices.map(c=>c.additional_price_cents),[0,0,100,300,200]);
  assert.deepEqual(egg.groups[1].choices.map(c=>c.additional_price_cents),[150,150]);
  assert.ok(!egg.groups.some(g=>g.name==='Meat'));
  assert.ok(data.import_issues.some(i=>i.product_id===egg.id && i.note.includes('Meat choices are not enumerated')));
  assert.deepEqual(product('bagels-spreads-cream-cheese').groups[0].choices.map(c=>c.name),['Bagel','Roll']);
  assert.ok(product('bagels-spreads-flavored-cream-cheese').ingredients.some(i=>i.name==='Bagel'));
});
test('special bread extras use confirmed charges without guessing base or dressing prices',()=>{
  const p=product('special-sandwiches-page-special');
  const bread=p.groups.find(g=>g.kind==='bread');
  assert.equal(model.evaluate(p,selection({choices:[bread.choices[0].id]}),preview).subtotalCents,1199);
  p.base_price_cents=1199;
  for(const [i,total] of [1199,1499,1499].entries()) {
    assert.equal(model.evaluate(p,selection({quantity:2,choices:[bread.choices[i].id]}),preview).subtotalCents,total*2);
  }
  const sauce=p.groups.find(g=>g.kind==='sauce');
  assert.equal(model.evaluate(p,selection({choices:[bread.choices[0].id,sauce.choices[0].id]}),preview).priceComplete,false);
});
test('special sandwich alternatives require one choice rather than including every alternative',()=>{
  for(const [id,groupName,expected] of [
    ['reuben','Dressing',['Russian','1000 Island']],
    ['siscilian','Dressing',['Italian','Caesar']],
    ['10307','Chicken',['Grilled Chicken','Fried Chicken']]
  ]) {
    const p=product(`special-sandwiches-${id}`),bread=p.groups.find(g=>g.kind==='bread'),g=p.groups.find(g=>g.name===groupName);
    assert.deepEqual(g.choices.map(c=>c.name),expected);
    assert.ok(!p.ingredients.some(i=>expected.includes(i.name)));
    assert.throws(()=>model.evaluate(p,selection({choices:[bread.choices[0].id]}),preview),new RegExp(groupName));
    assert.doesNotThrow(()=>model.evaluate(p,selection({choices:[bread.choices[0].id,g.choices[0].id]}),preview));
    assert.throws(()=>model.evaluate(p,selection({choices:[bread.choices[0].id,...g.choices.map(c=>c.id)]}),preview),new RegExp(groupName));
  }
  for(const id of ['mustang','yankees']) {
    const p=product(`special-sandwiches-${id}`),dressing=p.groups.find(g=>g.name==='Dressing');
    assert.equal(dressing.min_selections,1);assert.equal(dressing.max_selections,1);
    assert.ok(dressing.choices.some(c=>c.name==='Hot Honey'));
    if(id==='yankees') assert.ok(dressing.choices.some(c=>c.name==='Balsamic'));
  }
});
test('unpriced food never becomes zero; unpublished products cannot be quoted publicly',()=>{
  const p=product('breakfast-platters-17');
  assert.equal(model.evaluate(p,selection(),preview).subtotalCents,null);
  assert.equal(model.evaluate(p,selection(),preview).checkoutEnabled,false);
  assert.throws(()=>model.evaluate(p,selection()),/unavailable/);
  assert.equal(model.money(null),'Price pending');
});
test('default ingredients are included individually, removable, and validated',()=>{
  const p=product('breakfast-platters-17');
  const first=p.ingredients[0];
  assert.ok(model.evaluate(p,selection(),preview).included.includes(first.name));
  const result=model.evaluate(p,selection({removed:[first.ingredient_id]}),preview);
  assert.ok(!result.included.includes(first.name));assert.deepEqual(result.removed,[first.name]);
  assert.throws(()=>model.evaluate(p,selection({removed:['fake']}),preview),/removal/);
  p.ingredients[0].removable=false;
  assert.throws(()=>model.evaluate(p,selection({removed:[first.ingredient_id]}),preview),/removal/);
});
test('only product-specific options are accepted; required/min/max/duplicate constraints hold',()=>{
  const p=product('rolls-wraps-heros-47');
  assert.throws(()=>model.evaluate(p,selection(),preview),/Bread/);
  const choices=p.groups.map(g=>g.choices[0].id);
  assert.doesNotThrow(()=>model.evaluate(p,selection({choices}),preview));
  assert.throws(()=>model.evaluate(p,selection({choices:[...choices,p.groups[0].choices[1].id]}),preview),/Bread/);
  assert.throws(()=>model.evaluate(p,selection({choices:['fake']}),preview),/option/);
  assert.throws(()=>model.evaluate(p,selection({choices:[...choices,choices[0]]}),preview),/Duplicate/);
});
test('unknown selected charges block total; explicitly confirmed free options work',()=>{
  const p=product('rolls-wraps-heros-47');p.base_price_cents=1000;
  const choices=p.groups.map(g=>g.choices[0].id);
  assert.equal(model.evaluate(p,selection({choices}),preview).priceComplete,false);
  p.groups[0].choices[0].additional_price_cents=0;p.groups[1].choices[0].additional_price_cents=125;
  const result=model.evaluate(p,selection({quantity:3,choices}),preview);
  assert.equal(result.unitCents,1125);assert.equal(result.subtotalCents,3375);assert.equal(result.checkoutEnabled,false);
});
test('catering feet, person minimums, tray unknowns and serving ranges are structured',()=>{
  const hero=product('catering-heros-american'),v=hero.variants[0];v.price_cents=2500;
  assert.equal(v.unit,'foot');assert.equal(v.min_quantity,3);assert.equal(v.max_quantity,6);
  assert.throws(()=>model.evaluate(hero,selection({variantId:v.id,quantity:2}),preview),/quantity/);
  assert.throws(()=>model.evaluate(hero,selection({variantId:v.id,quantity:7}),preview),/quantity/);
  assert.equal(model.evaluate(hero,selection({variantId:v.id,quantity:3}),preview).subtotalCents,7500);
  const buffet=product('breakfast-catering-hot-breakfast-buffet');assert.equal(buffet.variants[0].min_quantity,20);
  const platter=product('catering-platters-sandwich-platter');assert.equal(platter.variants[0].serves_min,12);assert.equal(platter.variants[0].serves_max,15);assert.equal(platter.variants[0].variety_count,3);
  const tray=product('catering-appetizers-rice-balls');assert.throws(()=>model.evaluate(tray,selection({variantId:tray.variants[0].id}),preview),/confirmation/);
});
test('all unavailable variants cannot fall back to base price; quantities are integers',()=>{
  const p=product('pancakes-20');p.base_price_cents=100;p.variants[0].available=false;
  assert.throws(()=>model.evaluate(p,selection(),preview),/portion/);
  for(const quantity of [0,-1,1.5,1000,NaN]) assert.throws(()=>model.evaluate(product('breakfast-platters-17'),selection({quantity}),preview),/quantity/);
});
test('no static sample prices or legacy checkout scripts remain in the public page',()=>{
  const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
  assert.doesNotMatch(html,/menu-data\.js|sample prices/i);
  assert.ok(html.includes('id="checkout-form"'));
  assert.ok(html.includes('id="checkout-button" type="submit" disabled'));
});
