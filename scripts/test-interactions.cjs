/* Interaction/async regressions in jsdom; visual checks still require a browser. */
const {JSDOM}=require(process.argv[2]||'jsdom');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),fixture=require('../data/menu-import.json');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function setup(page,{reduced=false,storageBlocked=false}={}) {
  const dom=new JSDOM(read(page),{url:'http://127.0.0.1:8080/'+page,runScripts:'outside-only'});
  const w=dom.window,d=w.document;
  w.matchMedia=()=>({matches:reduced,addEventListener(){}});
  if(storageBlocked)Object.defineProperty(w,'sessionStorage',{get(){throw Error('Storage blocked');}});
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
  w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
  ['motion.js','menu-model.js','customizer.js'].forEach(file=>w.eval(read(file)));
  return {dom,w,d};
}
function selectProduct(w,d,id) {
  const search=d.querySelector('#search-menu');search.value=id;search.dispatchEvent(new w.Event('input'));
  d.querySelector('#product-list button').click();
}
async function owner(setupOptions={}) {
  const ctx=setup('admin.html',setupOptions),data=structuredClone(fixture);
  let pending=null,fail=false;
  ctx.w.MenuAPI={configured:true,signIn:async()=>{},catalog:async()=>structuredClone(data),
    rpc:async(name,{pid,patch})=>{
      if(name!=='save_menu_product')return;
      await new Promise((resolve,reject)=>{pending={resolve,reject};});
      if(fail)throw Error('Save denied');
      Object.assign(data.products.find(p=>p.id===pid),patch,{review_status:'pending',published:false});
    }};
  await ctx.w.eval(read('admin.js'));
  ctx.d.querySelector('#login-form').dispatchEvent(new ctx.w.Event('submit',{cancelable:true}));await tick();await tick();
  selectProduct(ctx.w,ctx.d,'breakfast-platters-17');
  return {...ctx,complete(error=false){fail=error;pending.resolve();}};
}
(async()=>{
  {
    const {dom,w,d}=setup('index.html');const data=structuredClone(fixture);
    data.products.forEach(p=>Object.assign(p,{available:true,published:true,review_status:'approved'}));
    w.MenuAPI={configured:true,catalog:async()=>data};await w.eval(read('ordering.js'));
    assert.equal(d.querySelectorAll('.menu-filters button').length,4);
    const card=d.querySelector('[data-product="special-sandwiches-page-special"]'),button=card.querySelector('button');
    const allCards=[...d.querySelectorAll('#food-menu .menu-item')];
    d.querySelector('[data-category="breakfast"].filter-button').click();
    assert.equal(card.closest('.menu-group').hidden,true);
    d.querySelector('[data-category="lunch"].filter-button').click();
    assert.equal(card.closest('.menu-group').hidden,false);
    assert.deepEqual([...d.querySelectorAll('#food-menu .menu-item')],allCards);
    const picker=d.querySelector('#menu-category');picker.value='special-sandwiches';picker.dispatchEvent(new w.Event('change'));
    assert.equal(d.querySelectorAll('#food-menu .menu-group:not([hidden])').length,1);
    button.focus();button.click();
    assert.strictEqual(d.querySelector('#product-context .menu-item'),card);
    assert.equal(d.querySelectorAll('[data-product="special-sandwiches-page-special"]').length,1);
    assert.equal(d.activeElement,d.querySelector('[data-close-dialog]'));
    const toggle=d.querySelector('.disclosure-toggle'),panel=d.getElementById(toggle.getAttribute('aria-controls'));
    const ingredient=panel.querySelector('input');assert.equal(panel.hidden,true);
    toggle.click();assert.equal(panel.hidden,false);ingredient.click();
    toggle.click();toggle.click();assert.strictEqual(panel.querySelector('input'),ingredient);assert.equal(ingredient.checked,false);
    d.querySelector('#product-dialog').dispatchEvent(new w.Event('cancel',{cancelable:true}));
    assert.equal(d.querySelector('#product-dialog').open,false);
    assert.strictEqual(d.querySelector('#food-menu [data-product="special-sandwiches-page-special"]'),card);
    assert.strictEqual(d.activeElement,button);assert.equal(d.querySelectorAll('.menu-card-slot').length,0);
    console.log('PASS four menu families, persistent cards, shared-element restore, disclosure state and Escape focus');dom.window.close();
  }
  {
    const {dom,w,d,complete}=await owner();
    const form=d.querySelector('#product-editor form:not(.quick-price)'),button=form.querySelector('[type=submit]');
    form.dispatchEvent(new w.Event('submit',{cancelable:true}));
    assert.equal(button.dataset.state,'pending');assert.equal(button.disabled,true);assert.equal(form.getAttribute('aria-busy'),'true');
    assert.equal(d.querySelector('#admin-status').dataset.state,'pending');
    assert.ok(!button.textContent.includes('Draft saved'));
    complete();await tick();await tick();
    assert.strictEqual(d.querySelector('#product-editor form:not(.quick-price)'),form);assert.strictEqual(form.querySelector('[type=submit]'),button);
    assert.equal(button.dataset.state,'success');assert.equal(button.disabled,false);assert.equal(form.inert,false);
    assert.equal(d.querySelector('#admin-status').dataset.state,'success');
    form.dispatchEvent(new w.Event('submit',{cancelable:true}));complete(true);await tick();await tick();
    assert.equal(button.dataset.state,'error');assert.equal(d.querySelector('#admin-status').dataset.state,'error');
    assert.ok(d.querySelector('#admin-status').textContent.includes('Save denied'));assert.equal(button.disabled,false);
    selectProduct(w,d,'special-sandwiches-page-special');
    const toggle=d.querySelector('#product-editor .disclosure-toggle'),panel=d.getElementById(toggle.getAttribute('aria-controls'));
    const required=panel.querySelector('input[required]');required.value='';required.checkValidity();
    assert.equal(panel.hidden,false);assert.equal(panel.inert,false);assert.equal(toggle.getAttribute('aria-expanded'),'true');
    console.log('PASS immediate pending state, same save control, confirmed success and honest failure');dom.window.close();
  }
  {
    const {dom,w,d}=setup('index.html');
    const first=w.MenuMotion.duration('repeat',300);let last;
    for(let i=0;i<10;i++)last=w.MenuMotion.duration('repeat',300);
    assert.equal(first,300);assert.equal(last,90);
    const panel=d.createElement('div');panel.hidden=true;d.body.append(panel);
    const completions=[];
    panel.animate=()=>{let finish;const finished=new Promise(resolve=>{finish=resolve;});const a={finished,cancel:finish};completions.push(finish);return a;};
    w.MenuMotion.disclose(panel,true);w.MenuMotion.disclose(panel,false);w.MenuMotion.disclose(panel,true);
    completions.forEach(resolve=>resolve());await tick();
    assert.equal(panel.hidden,false);assert.equal(panel.inert,false);
    console.log('PASS repeated use reduces duration and interrupted disclosures preserve latest intent');dom.window.close();
  }
  {
    const {dom,w,d}=setup('index.html',{reduced:true,storageBlocked:true});let animations=0;
    const panel=d.createElement('div');panel.hidden=true;panel.animate=()=>{animations++;throw Error('Must not animate');};d.body.append(panel);
    w.MenuMotion.disclose(panel,true);assert.equal(panel.hidden,false);
    w.MenuMotion.disclose(panel,false);assert.equal(panel.hidden,true);
    await w.MenuMotion.pulse(panel);assert.equal(animations,0);assert.equal(w.MenuMotion.duration('test'),0);
    console.log('PASS reduced motion is immediate and storage blocking does not break interactions');dom.window.close();
  }
  {
    const {dom,w,d}=setup('index.html');w.innerWidth=375;w.eval(read('script.js'));
    const nav=d.querySelector('.site-nav'),button=d.querySelector('.nav-toggle');assert.equal(nav.hidden,true);
    button.click();assert.equal(nav.hidden,false);assert.equal(button.getAttribute('aria-expanded'),'true');
    d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape'}));assert.equal(nav.hidden,true);assert.strictEqual(d.activeElement,button);
    w.innerWidth=1200;w.dispatchEvent(new w.Event('resize'));assert.equal(nav.hidden,false);assert.equal(nav.inert,false);
    console.log('PASS mobile navigation expansion, Escape focus and desktop resizing');dom.window.close();
  }
  {
    const {dom,w,d}=setup('index.html'),rail=d.querySelector('.filter-rail'),track=d.querySelector('.menu-filters');
    Object.defineProperties(rail,{scrollWidth:{value:600},clientWidth:{value:300}});
    w.MenuMotion.elasticRail(rail,track);
    const pointer=(type,x,y=0)=>{const e=new w.MouseEvent(type,{clientX:x,clientY:y,button:0,bubbles:true});Object.defineProperties(e,{isPrimary:{value:true},pointerId:{value:1}});rail.dispatchEvent(e);};
    pointer('pointerdown',0);pointer('pointermove',100);assert.equal(rail.scrollLeft,0);
    const distance=Number(track.style.transform.match(/translateX\(([-\d.]+)/)[1]);assert.ok(distance>0&&distance<=24);
    pointer('pointerup',100);assert.equal(track.style.transform,'');
    console.log('PASS edge resistance stays bounded and releases without blocking normal scroll');dom.window.close();
  }
  console.log('6 interaction scenarios passed. Browser animation timing is not measured by jsdom.');
})().catch(e=>{console.error(e);process.exitCode=1;});
