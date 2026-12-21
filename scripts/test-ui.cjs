/* DOM unit tests, not a browser or visual-layout test. Pass a jsdom module directory. */
const {JSDOM}=require(process.argv[2]||'jsdom');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const fixture=require('../data/menu-import.json');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function setup(page) {
  const dom=new JSDOM(read(page),{url:'http://127.0.0.1:8080/'+page,runScripts:'outside-only'});
  const w=dom.window;
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
  w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
  w.eval(read('motion.js'));w.eval(read('menu-model.js'));w.eval(read('customizer.js'));
  return {dom,w,d:w.document};
}
function selectProduct(w,d,term) {
  const search=d.querySelector('#search-menu');search.value=term;search.dispatchEvent(new w.Event('input'));
  d.querySelector('#product-list button').click();
}
function labelled(d,text) {
  const label=[...d.querySelectorAll('#product-editor label')].find(l=>l.textContent.startsWith(text));
  assert.ok(label,`Missing ${text}`);return label.querySelector('input,textarea,select');
}
(async()=>{
  {
    const {dom,w,d}=setup('admin.html');w.MenuAPI={configured:false};w.fetch=async()=>({json:async()=>structuredClone(fixture)});
    await w.eval(read('admin.js'));
    assert.equal(d.querySelectorAll('#product-list button').length,135);
    assert.ok(d.querySelector('#admin-status').textContent.includes('LOCAL REVIEW'));
    selectProduct(w,d,'Monte Cristo');
    assert.equal(d.querySelector('#product-editor button[type=submit]').disabled,true);
    [...d.querySelectorAll('#product-editor button')].find(b=>b.textContent==='Preview customization').click();
    assert.equal(d.querySelector('#product-dialog').open,true);
    const ingredients=d.querySelectorAll('[data-ingredient]');assert.equal(ingredients.length,5);
    assert.ok([...ingredients].every(i=>i.checked));
    ingredients[0].checked=false;ingredients[0].dispatchEvent(new w.Event('input',{bubbles:true}));
    assert.ok(d.querySelector('#customization-summary').textContent.includes('Leave off: Thick Cut French Toast'));
    assert.ok(d.querySelector('#customization-summary').textContent.includes('Price pending'));
    d.querySelector('[data-close-dialog]').click();assert.equal(d.querySelector('#product-dialog').open,false);
    selectProduct(w,d,'rolls-wraps-heros-47');
    [...d.querySelectorAll('#product-editor button')].find(b=>b.textContent==='Preview customization').click();
    assert.equal(d.querySelectorAll('#product-options fieldset').length,3);
    const options=d.querySelectorAll('[data-choice]');options[0].click();options[1].click();
    assert.equal(options[0].checked,false);assert.equal(options[1].checked,true);
    console.log('PASS local owner review, disabled writes, ingredient removal and option interaction');dom.window.close();
  }
  {
    const {dom,w,d}=setup('admin.html');const data=structuredClone(fixture);const calls=[];
    w.MenuAPI={configured:true,signIn:async()=>calls.push('signin'),catalog:async()=>structuredClone(data),
      rpc:async(name,args)=>{calls.push([name,args]);if(name==='save_menu_product')Object.assign(data.products.find(p=>p.id===args.pid),args.patch);},
      update:async(table,id,patch)=>{calls.push([table,id,patch]);Object.assign(data[table].find(x=>x.id===id),patch);}};
    await w.eval(read('admin.js'));
    assert.equal(d.querySelector('#admin-workspace').hidden,true);
    d.querySelector('#email').value='owner@example.invalid';d.querySelector('#password').value='test-only';
    d.querySelector('#login-form').dispatchEvent(new w.Event('submit',{cancelable:true}));await tick();await tick();
    assert.equal(d.querySelector('#admin-workspace').hidden,false);assert.equal(d.querySelector('#password').value,'');
    selectProduct(w,d,'Monte Cristo');
    labelled(d,'Base price').value='12.34';labelled(d,'Product name').value='<img src=x onerror=alert(1)>';
    d.querySelector('#product-editor form:not(.quick-price)').dispatchEvent(new w.Event('submit',{cancelable:true}));await tick();await tick();
    const call=calls.find(c=>Array.isArray(c)&&c[0]==='save_menu_product');assert.equal(call[1].patch.base_price_cents,1234);
    assert.equal(d.querySelector('#product-editor h2').textContent,'<img src=x onerror=alert(1)>');
    assert.equal(d.querySelectorAll('#product-editor img').length,0);
    w.dispatchEvent(new w.Event('menu-session-expired'));assert.equal(d.querySelector('#admin-workspace').hidden,true);
    assert.equal(d.querySelector('#login-form').hidden,false);
    console.log('PASS owner sign-in UI, atomic save payload, escaped text and expired-session handling');dom.window.close();
  }
  {
    const {dom,w,d}=setup('index.html');w.MenuAPI={configured:false};await w.eval(read('ordering.js'));
    assert.equal(d.querySelectorAll('#food-menu .menu-item').length,0);
    assert.ok(d.querySelector('#ordering-notice').textContent.includes('Menu unavailable online'));
    assert.equal(d.querySelector('#product-form button.full-width').disabled,true);
    console.log('PASS unconfigured public site does not expose draft products');dom.window.close();
  }
  {
    const {dom,w,d}=setup('index.html');const data=structuredClone(fixture);
    data.products=data.products.filter(p=>p.id==='breakfast-platters-17');
    w.MenuAPI={configured:true,catalog:async()=>data};await w.eval(read('ordering.js'));
    assert.equal(d.querySelectorAll('#food-menu .menu-item').length,1);
    d.querySelector('#food-menu button').click();assert.equal(d.querySelector('#product-dialog').open,true);
    console.log('PASS configured catalog rendering and customer customization opening');dom.window.close();
  }
  {
    const {dom,w,d}=setup('index.html');const data=structuredClone(fixture);
    data.products=data.products.filter(p=>p.category_id==='special-sandwiches');
    data.products.forEach(p=>Object.assign(p,{available:true,published:true,review_status:'approved',base_price_cents:999}));
    w.MenuAPI={configured:true,catalog:async()=>data};await w.eval(read('ordering.js'));
    const category=[...d.querySelectorAll('.menu-filters button')].find(b=>b.textContent==='Lunch');
    assert.ok(category);category.click();
    assert.equal(d.querySelectorAll('#food-menu .menu-item').length,21);
    const item=[...d.querySelectorAll('#food-menu .menu-item')].find(el=>el.querySelector('h4').textContent==='Page Special');
    assert.ok(item.textContent.includes('Grilled Chicken, Roast Beef'));
    item.querySelector('button').click();
    const bread=[...d.querySelectorAll('[data-choice]')].slice(0,3);
    bread[1].click();
    assert.ok(d.querySelector('#customization-summary').textContent.includes('$12.99'));
    bread[2].click();
    assert.equal(bread[1].checked,false);
    assert.ok(d.querySelector('#customization-summary').textContent.includes('$12.99'));
    bread[0].click();
    assert.ok(d.querySelector('#customization-summary').textContent.includes('$9.99'));
    assert.equal(d.querySelector('#product-form button.full-width').disabled,true);
    console.log('PASS special category, ingredients, confirmed bread charges and disabled checkout');dom.window.close();
  }
  {
    const {dom,w,d}=setup('admin.html');w.MenuAPI={configured:false};w.fetch=async()=>({json:async()=>structuredClone(fixture)});
    await w.eval(read('admin.js'));
    selectProduct(w,d,'Western');
    assert.ok(d.querySelector('#product-editor').textContent.includes('toast is absent from the older entry'));
    selectProduct(w,d,'Stuffed French Toast (2 Pieces)');
    [...d.querySelectorAll('#product-editor button')].find(b=>b.textContent==='Preview customization').click();
    assert.ok(d.querySelector('#product-dialog').textContent.includes('2 pieces'));
    const portion=d.querySelector('[data-variant]');portion.selectedIndex=1;portion.dispatchEvent(new w.Event('change'));
    const fillings=d.querySelectorAll('[data-choice]');assert.equal(fillings.length,2);
    fillings[1].click();assert.ok(d.querySelector('#customization-summary').textContent.includes('Nutella'));
    assert.ok(d.querySelector('#customization-summary').textContent.includes('Price pending'));
    assert.equal(d.querySelector('#product-form button.full-width').disabled,true);
    d.querySelector('[data-close-dialog]').click();
    selectProduct(w,d,'egg-sandwiches-eggs-meat-cheese');
    [...d.querySelectorAll('#product-editor button')].find(b=>b.textContent==='Preview customization').click();
    assert.ok(d.querySelector('#product-dialog').textContent.includes('Home Fries'));
    assert.ok(d.querySelector('#product-dialog').textContent.includes('Hash Brown'));
    console.log('PASS breakfast source review, two-piece filling choices and side options');dom.window.close();
  }
  console.log('6 DOM scenarios passed. No visual/browser verification implied.');
})().catch(error=>{console.error(error);process.exitCode=1;});
