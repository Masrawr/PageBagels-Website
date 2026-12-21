(async () => {
  'use strict';
  const {node}=MenuCustomizer;
  const $=s=>document.querySelector(s);
  let data, products=[], activeId=null, offline=false, busy=false;
  const status=(message,state='idle')=>{const el=$('#admin-status');el.textContent=message;el.dataset.state=state;if(state==='success')MenuMotion.pulse(el);};
  const field=(label,value,type='text')=>{
    const wrap=node('label',label);const input=node(type==='textarea'?'textarea':'input');
    if(type!=='textarea') input.type=type;
    input.value=value??'';wrap.append(input);return {wrap,input};
  };
  const check=(label,value)=>{
    const wrap=node('label',undefined,'checkbox-label');const input=node('input');input.type='checkbox';input.checked=value;
    wrap.append(input,document.createTextNode(label));return {wrap,input};
  };
  const price=(label,cents)=>{
    const f=field(label,cents===null?'':(cents/100).toFixed(2),'number');f.input.min='0';f.input.step='0.01';
    f.input.placeholder='Not set';return f;
  };
  const cents=input=>{
    if(input.value.trim()==='') return null;
    if(!/^\d+(\.\d{1,2})?$/.test(input.value)) throw Error('Enter a nonnegative price with at most two decimal places.');
    const value=Math.round(Number(input.value)*100);
    if(!Number.isSafeInteger(value)||value>2147483647) throw Error('Price is too large.');return value;
  };
  const integer=input=>{
    if(input.value==='') return null;
    const n=Number(input.value);if(!Number.isInteger(n)) throw Error('Enter a whole number.');return n;
  };
  function action(label,callback,className='quiet-button') {
    const b=node('button',label,className);b.type='button';b.disabled=offline;
    b.onclick=async()=>{
      if(busy||offline) return;busy=true;b.disabled=true;
      MenuMotion.feedback(b,'pending','Saving…');status('Saving your change…','pending');
      let written=false;
      try {await callback();written=true;await load();status('Saved. Review the updated item before publishing.','success');}
      catch(error) {status(written?`Saved, but the refreshed menu could not load. Reload to review it. ${error.message}`:error.message,'error');MenuMotion.feedback(b,'error','Try again');}finally{busy=false;b.disabled=offline;}
    };return b;
  }
  function drawList() {
    const term=$('#search-menu').value.toLowerCase(),filter=$('#review-filter').value;
    const list=$('#product-list');list.replaceChildren();
    const filtered=products.filter(p=>`${p.name} ${p.description} ${p.id}`.toLowerCase().includes(term)&&
      (filter==='all'||filter==='pending'&&p.review_status==='pending'||filter==='published'&&p.published||filter==='unpriced'&&(p.uses_variants?p.variants.some(v=>v.price_cents===null):p.base_price_cents===null)));
    for(const p of filtered) {
      const b=node('button',undefined,`admin-item ${p.id===activeId?'selected':''}`);b.type='button';b.setAttribute('aria-pressed',String(p.id===activeId));
      b.append(node('strong',p.name),node('span',`${data.categories.find(c=>c.id===p.category_id)?.name} · ${p.published?'Published':'Draft'}`));
      b.onclick=()=>{if(busy)return;activeId=p.id;drawList();editProduct(p);MenuMotion.reveal($('#product-editor'),'editor');$('#product-editor h2').focus({preventScroll:true});if(window.innerWidth<=760)$('#product-editor').scrollIntoView?.({block:'start'});};list.append(b);
    }
    if(!filtered.length) list.append(node('p','No matching food items.'));
  }
  function issueCard(issue) {
    const div=node('div',undefined,'review-issue');div.append(node('p',issue.note));
    if(issue.resolved) div.append(node('p',`Resolved: ${issue.resolution}`,'form-help'));
    else {
      const resolution=field('Correction or owner confirmation','');div.append(resolution.wrap,action('Resolve review note',async()=>{
        if(!resolution.input.value.trim()) throw Error('Describe the correction or owner confirmation first.');
        await MenuAPI.update('import_issues',issue.id,{resolved:true,resolution:resolution.input.value.trim()});
      }));
    }return div;
  }
  function editProduct(p) {
    const host=$('#product-editor');host.replaceChildren();
    const heading=node('h2',p.name);heading.tabIndex=-1;
    const stateLabel=node('p',`${p.published?'PUBLISHED':'DRAFT'} · ${p.review_status==='approved'?'Reviewed':'Awaiting review'}`,'eyebrow');
    host.append(stateLabel,heading);
    if(!p.uses_variants){
      const quick=node('form',undefined,'quick-price'),amount=price('Store price ($)',p.base_price_cents),stock=check('Available',p.available),button=node('button','Update price / availability','button');button.type='submit';button.disabled=offline;
      quick.append(amount.wrap,stock.wrap,button,node('p','Updates immediately for an already published item. Use the full editor below for recipe changes.','form-help'));host.append(quick);
      quick.onsubmit=async e=>{e.preventDefault();if(offline||busy)return;busy=true;button.disabled=true;MenuMotion.feedback(button,'pending','Saving…');
        try{await MenuAPI.update('products',p.id,{base_price_cents:cents(amount.input),available:stock.input.checked});await load();status('Price and availability updated.','success');}
        catch(error){status(error.message,'error');}finally{busy=false;button.disabled=offline;}};
    }
    const source=data.menu_sources.find(s=>s.id===p.source_id);
    host.append(node('p',`${source?.filename||'Owner entry'} · ${p.source_locator||''}`,'form-help'));
    const preview=node('button','Preview customization','quiet-button');preview.type='button';preview.onclick=()=>MenuCustomizer.open(p,preview,true);host.append(preview);
    const form=node('form');const name=field('Product name',p.name),description=field('Description / listed ingredients',p.description,'textarea');
    name.input.required=true;
    const categoryLabel=node('label','Category'),category=node('select');
    for(const c of data.categories) category.append(new Option(c.name,c.id));category.value=p.category_id;categoryLabel.append(category);
    const base=price('Base price ($) · blank means unknown',p.base_price_cents),available=check('Available for customers',p.available);
    form.append(name.wrap,description.wrap,categoryLabel,base.wrap,available.wrap);
    if(p.uses_variants) form.append(node('p','Portion prices below replace the base price; they are not additional charges.','form-help'));
    const ingredientNames=field('Default ingredients · one per line',p.ingredients.map(i=>i.name).join('\n'),'textarea');
    ingredientNames.input.rows=6;form.append(ingredientNames.wrap,node('p','Defaults start included. Each can be removed individually in the customer view. Preserve separately named ingredients on separate lines.','form-help'));
    const groups=[],choices=[],variants=[];
    for(const g of p.groups) {
      const fs=node('fieldset');fs.append(node('legend',g.name));
      const min=field('Minimum selections',g.min_selections,'number'),max=field('Maximum selections',g.max_selections,'number');
      min.input.min=0;max.input.min=0;min.input.required=max.input.required=true;
      fs.append(min.wrap,max.wrap);groups.push({g,min,max});
      for(const c of g.choices) {
        const row=node('div',undefined,'admin-inline');const cost=price(`${c.name} · additional charge ($)`,c.additional_price_cents),enabled=check('Available',c.available);
        row.append(cost.wrap,enabled.wrap);fs.append(row);choices.push({c,cost,enabled});
      }form.append(MenuMotion.disclosure(`Edit ${g.name.toLowerCase()} choices and prices`,fs));
    }
    for(const v of p.variants) {
      const fs=node('fieldset');fs.append(node('legend',`Portion: ${v.name}`));
      const fields={name:field('Portion label',v.name),price_cents:price('Price per unit ($)',v.price_cents)};
      fields.unit={wrap:node('label','Quantity unit'),input:node('select')};
      fields.unit.input.append(new Option('Needs confirmation',''));
      for(const unit of ['each','tray','dozen','person','platter','foot']) fields.unit.input.append(new Option(unit,unit));
      fields.unit.input.value=v.unit||'';fields.unit.wrap.append(fields.unit.input);
      for(const [key,label] of Object.entries({min_quantity:'Minimum quantity',max_quantity:'Maximum quantity (blank = no menu limit)',quantity_step:'Quantity increments',serves_min:'Serves at least',serves_max:'Serves up to',portion_count:'Pieces per portion',variety_count:'Number of varieties'})) {
        fields[key]=field(label,v[key],'number');fields[key].input.min=1;
      }
      fields.available=check('Portion available',v.available);
      Object.values(fields).forEach(f=>fs.append(f.wrap));form.append(fs);variants.push({v,fields});
    }
    const save=node('button','Save as draft','button');save.type='submit';save.disabled=offline;
    const savebar=node('div',undefined,'editor-savebar');savebar.append(save,node('span',offline?'Local preview · saving unavailable':'Changes stay in draft until reviewed.','form-help'));form.append(savebar);
    form.onsubmit=async event=>{
      event.preventDefault();if(offline||busy) return;busy=true;save.disabled=true;
      MenuMotion.feedback(save,'pending','Saving…');status('Saving your draft…','pending');form.setAttribute('aria-busy','true');form.inert=true;
      let written=false;
      try {
        const names=[...new Set(ingredientNames.input.value.split('\n').map(s=>s.trim()).filter(Boolean))];
        const ingredients=names.map((name,sort_order)=>{
          const existing=data.ingredients.find(i=>i.name===name);
          return {id:existing?.id||`owner-${crypto.randomUUID()}`,name,removable:true,sort_order};
        });
        const patch={name:name.input.value.trim(),description:description.input.value,category_id:category.value,
          base_price_cents:cents(base.input),available:available.input.checked,ingredients,
          groups:groups.map(({g,min,max})=>({id:g.id,min_selections:integer(min.input),max_selections:integer(max.input)})),
          choices:choices.map(({c,cost,enabled})=>({id:c.id,additional_price_cents:cents(cost.input),available:enabled.input.checked})),
          variants:variants.map(({v,fields})=>Object.fromEntries([['id',v.id],...Object.entries(fields).map(([k,f])=>[k,k==='available'?f.input.checked:k==='price_cents'?cents(f.input):['name','unit'].includes(k)?(f.input.value||null):integer(f.input)])]))};
        await MenuAPI.rpc('save_menu_product',{pid:p.id,patch});written=true;await load({keepEditor:true});
        p=products.find(item=>item.id===p.id);heading.textContent=p.name;stateLabel.textContent='DRAFT · Awaiting review';
        publish.disabled=true;publish.textContent='Publish reviewed item';
        status('Draft saved. Check the preview, resolve review notes, then approve and publish.','success');MenuMotion.feedback(save,'success','Draft saved');
      }catch(error){status(written?`Draft saved, but refreshing failed. Reload before reviewing. ${error.message}`:error.message,'error');MenuMotion.feedback(save,'error',written?'Reload to review':'Try again');}
      finally{busy=false;save.disabled=offline;form.removeAttribute('aria-busy');form.inert=false;}
    };
    host.append(form);
    const issues=data.import_issues.filter(i=>i.product_id===p.id);
    const review=node('section',undefined,'admin-review');review.append(node('h3','Before publishing'));
    if(!issues.length) review.append(node('p','No item-specific ambiguity flagged. Confirm the transcription, ingredient defaults, option choices, and all required prices.'));
    issues.forEach(i=>review.append(issueCard(i)));
    review.append(node('p','Only saved changes appear in preview. Items need confirmed prices and required option charges before they can be ordered.','form-help'));
    const approve=action('Approve transcription',()=>MenuAPI.update('products',p.id,{review_status:'approved'}));
    const publish=action(p.published?'Unpublish':'Publish reviewed item',async()=>{
      if(!p.published&&(!p.available||!data.categories.find(c=>c.id===p.category_id)?.published)) throw Error('Mark the item available and publish its category first.');
      await MenuAPI.update('products',p.id,{published:!p.published});
    },'button');
    if(issues.some(i=>!i.resolved)) {approve.disabled=true;publish.disabled=true;}
    if(p.review_status!=='approved'&&!p.published) publish.disabled=true;
    review.append(approve,publish);host.append(review);
    const extras=node('details');extras.append(node('summary','Add a product-specific option group'));
    const gf=node('form'),gn=field('Group name',''),gc=field('Choice names · one per line','','textarea'),gmin=field('Minimum selections',0,'number'),gmax=field('Maximum selections',1,'number');
    gn.input.required=gc.input.required=true;gmin.input.min=gmax.input.min=0;
    const kind=node('select');for(const k of ['bread','cheese','topping','sauce','extra','preparation','filling','side','shape'])kind.append(new Option(k,k));
    const kl=node('label','Option type');kl.append(kind);const gb=node('button','Add group to draft','button');gb.disabled=offline;
    gf.append(gn.wrap,kl,gc.wrap,gmin.wrap,gmax.wrap,gb);extras.append(gf);host.append(extras);
    gf.onsubmit=async event=>{
      event.preventDefault();if(offline||busy)return;busy=true;gb.disabled=true;
      MenuMotion.feedback(gb,'pending','Adding…');status('Adding your option group…','pending');
      try{await MenuAPI.rpc('add_menu_option_group',{pid:p.id,group_input:{name:gn.input.value.trim(),kind:kind.value,min_selections:integer(gmin.input),max_selections:integer(gmax.input),choices:gc.input.value.split('\n').map(s=>s.trim()).filter(Boolean)}});await load();status('Option group added to draft. Set charges and review before publishing.','success');}
      catch(error){status(error.message,'error');MenuMotion.feedback(gb,'error','Try again');}finally{busy=false;gb.disabled=offline;}
    };
  }
  function drawCategories() {
    const host=$('#category-editor');host.replaceChildren();
    for(const c of data.categories) {
      const row=node('div',undefined,'admin-inline'),name=field('Category',c.name),sort=field('Display order',c.sort_order,'number'),published=check('Published',c.published);
      row.append(name.wrap,sort.wrap,published.wrap,action('Save category',()=>MenuAPI.update('categories',c.id,{name:name.input.value.trim(),sort_order:integer(sort.input),published:published.input.checked})));
      host.append(row);
    }
    $('#new-category-form button').disabled=offline;
  }
  async function load({keepEditor=false}={}) {
    data=offline?await (await fetch('data/menu-import.json')).json():await MenuAPI.catalog(true);
    products=MenuModel.hydrate(data);$('#admin-workspace').hidden=false;
    const metrics=$('#menu-metrics');metrics.replaceChildren();
    for(const [value,label] of [[products.length,'Food items'],[products.filter(p=>p.published).length,'Published'],[data.import_issues.filter(i=>!i.resolved).length,'Review notes']]) {
      const card=node('div');card.append(node('strong',String(value)),node('span',label));metrics.append(card);
    }
    drawList();drawCategories();if(activeId&&!keepEditor)editProduct(products.find(p=>p.id===activeId));
    const newCategory=$('#new-product-form select');newCategory.replaceChildren(...data.categories.map(c=>new Option(c.name,c.id)));$('#new-product-form button').disabled=offline;
    const review=$('#source-review');review.replaceChildren();data.import_issues.filter(i=>!i.product_id).forEach(i=>review.append(issueCard(i)));
  }
  $('#search-menu').oninput=drawList;$('#review-filter').onchange=drawList;
  $('#new-product-form').onsubmit=async e=>{
    e.preventDefault();if(offline||busy)return;busy=true;const button=e.target.querySelector('button');button.disabled=true;
    try{activeId=await MenuAPI.rpc('add_menu_product',{product_name:e.target.elements.name.value.trim(),category:e.target.elements.category.value,price:cents(e.target.elements.price)});await load();e.target.reset();status('Draft created. Add ingredients and choices, then publish.','success');}
    catch(error){status(error.message,'error');}finally{busy=false;button.disabled=offline;}
  };
  $('#new-category-form').onsubmit=async event=>{
    event.preventDefault();if(offline||busy)return;busy=true;
    const button=event.target.querySelector('button');button.disabled=true;MenuMotion.feedback(button,'pending','Adding…');status('Adding your category…','pending');
    try {await MenuAPI.rpc('add_menu_category',{category_name:event.target.elements.name.value.trim()});await load();event.target.reset();status('Category added as draft.','success');MenuMotion.feedback(button,'success','Category added');}
    catch(error){status(error.message,'error');MenuMotion.feedback(button,'error','Try again');}finally{busy=false;button.disabled=offline;}
  };
  $('#login-form').onsubmit=async event=>{
    event.preventDefault();if(busy)return;busy=true;
    const button=event.target.querySelector('button');button.disabled=true;MenuMotion.feedback(button,'pending','Signing in…');status('Signing in…','pending');
    try{await MenuAPI.signIn($('#email').value,$('#password').value);$('#password').value='';await load();$('#login-form').hidden=true;$('#sign-out').hidden=false;status('Signed in.','success');MenuMotion.reveal($('#admin-workspace'),'workspace');window.dispatchEvent(new Event('menu-owner-ready'));}
    catch(error){status(error.message,'error');MenuMotion.feedback(button,'error','Try again');}finally{busy=false;button.disabled=false;$('#password').value='';}
  };
  $('#sign-out').onclick=async()=>{
    try {await MenuAPI.signOut();}catch{}finally{location.reload();}
  };
  window.addEventListener('menu-session-expired',()=>{
    data=null;products=[];activeId=null;
    $('#admin-workspace').hidden=true;$('#product-editor').replaceChildren();$('#product-list').replaceChildren();
    $('#product-dialog').close();$('#login-form').hidden=false;$('#sign-out').hidden=true;
    status('Your session expired. Sign in again to continue.');
  });
  if(!MenuAPI.configured) {
    $('#login-form').hidden=true;
    // Explicit local owner preview only; never load unpublished source on a hosted site.
    if(['localhost','127.0.0.1'].includes(location.hostname)) {
      offline=true;status('LOCAL REVIEW · Supabase is not connected. All items are drafts. Preview is available; saving and publishing are disabled.');
      try{await load();}catch{status('Local review data could not load. Run node scripts/build-menu-import.cjs and serve this folder over HTTP.');}
    }else status('Owner sign-in is not configured. Follow docs/SUPABASE-SETUP.md.');
  }else status('Sign in with an authorized owner account.');
})();
