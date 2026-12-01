const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const data=require('../data/menu-import.json');
const model=require('../menu-model.js');
const products=model.hydrate(data);
const product=id=>structuredClone(products.find(p=>p.id===id));
const selection=(overrides={})=>({quantity:1,choices:[],removed:[],variantId:null,...overrides});
const preview={preview:true};
test('historical import has stable provenance, drafts only, null prices and no beverages',()=>{
  assert.equal(data.products.length,105);assert.equal(data.menu_sources.length,4);
  for(const p of data.products) {
    assert.equal(p.base_price_cents,null);assert.equal(p.published,false);assert.equal(p.available,false);assert.equal(p.review_status,'pending');
    assert.ok(data.menu_sources.some(s=>s.id===p.source_id));
    assert.doesNotMatch(`${p.name} ${p.description}`,/\b(coffee|juice|drinks|tea|soda)\b/i);
  }
  for(const c of data.option_choices) assert.equal(c.additional_price_cents,null);
  for(const v of data.product_variants) assert.equal(v.price_cents,null);
  assert.ok(data.import_issues.some(i=>i.note.includes('Bacon is printed twice')));
  assert.ok(data.import_issues.some(i=>i.note.includes('cropped')));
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
  assert.doesNotMatch(html,/\$\d|menu-data\.js|cart\.js|checkout-form|data-open-cart/);
  assert.ok(html.includes('Checkout unavailable'));
});
