/* Shared customer interface and authenticated owner preview. All text is escaped by DOM APIs. */
(function(root) {
  'use strict';
  function node(tag,text,className) {
    const el=document.createElement(tag);
    if(text!==undefined) el.textContent=text;
    if(className) el.className=className;
    return el;
  }
  const dialog=document.querySelector('#product-dialog');
  const form=document.querySelector('#product-form');
  let product=null, preview=false, opener=null, shared=null, closing=false, generation=0;
  function close() {
    if(closing||!dialog.open)return;closing=true;
    const closingGeneration=generation;
    const finish=()=>{if(closingGeneration===generation&&dialog.open)dialog.close();};
    if(!dialog.animate||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){finish();return;}
    if(shared) MenuMotion.fromRect(dialog,shared.slot.getBoundingClientRect(),true).then(finish);
    else MenuMotion.animate(dialog,[{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(8px)'}],MenuMotion.duration('dialog-close',140)).then(finish);
  }
  dialog.querySelector('[data-close-dialog]').onclick=close;
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  dialog.addEventListener('close',()=>{
    generation++;
    if(shared){shared.slot.replaceWith(shared.card);shared.heading.id=shared.headingId;shared=null;}
    dialog.setAttribute('aria-labelledby','product-title');closing=false;
    document.body.classList.remove('ordering-modal-open');opener?.focus({preventScroll:true});
  });
  form.onsubmit=e=>{
    e.preventDefault();if(preview||!root.PickupCart)return;
    try{root.PickupCart.add(product,selection());MenuMotion.pulse(document.querySelector('#cart-count'));close();}
    catch(error){document.querySelector('#customization-summary').textContent=error.message;}
  };
  function selection() {
    return {quantity:Number(form.querySelector('#item-quantity').value),
      variantId:form.querySelector('[data-variant]')?.value||null,
      removed:[...form.querySelectorAll('[data-ingredient]:not(:checked)')].map(i=>i.value),
      choices:[...form.querySelectorAll('[data-choice]:checked')].map(i=>i.value)};
  }
  function update() {
    const host=document.querySelector('#customization-summary');
    const add=document.querySelector('#add-to-order');if(add)add.disabled=true;
    host.replaceChildren();
    try {
      const result=root.MenuModel.evaluate(product,selection(),{preview});
      host.append(node('strong',result.priceComplete ? `Food subtotal: ${root.MenuModel.money(result.subtotalCents)} (before tax)` : 'Price pending confirmation'));
      if(result.included.length) host.append(node('p',`Included: ${result.included.join(', ')}.`));
      if(result.removed.length) host.append(node('p',`Leave off: ${result.removed.join(', ')}.`));
      if(result.choices.length) host.append(node('p',`Your choices: ${result.choices.join(', ')}.`));
      if(!result.priceComplete) host.append(node('p','The base price or a selected option charge is not set.'));
      if(add){add.disabled=preview||!result.priceComplete||!root.PickupCart||selection().quantity>25;document.querySelector('#add-to-order-help').textContent=result.priceComplete?'':'Call the deli for this item’s price.';}
    } catch(error) {host.append(node('p',error.message));}
  }
  form.addEventListener('input',update);
  function open(p,button,isPreview=false) {
    if(dialog.open)return;
    generation++;
    product=p;opener=button;preview=isPreview;form.reset();
    const card=button.closest('.menu-item'),origin=card?.getBoundingClientRect();
    if(card) {
      const slot=node('div',undefined,'menu-card-slot');slot.style.height=`${origin.height}px`;
      const heading=card.querySelector('h4');shared={card,slot,heading,headingId:heading.id};
      card.replaceWith(slot);heading.id='active-product-name';document.querySelector('#product-context').append(card);
      dialog.setAttribute('aria-labelledby',heading.id);
    }
    document.querySelector('#product-title').hidden=Boolean(card);
    document.querySelector('#product-description').hidden=Boolean(card);
    document.querySelector('#product-title').textContent=p.name;
    document.querySelector('#product-description').textContent=p.description;
    const host=document.querySelector('#product-options');host.replaceChildren();
    if(preview) host.append(node('p','Owner preview · unpublished transcription. Confirm ingredients and options before publishing.','form-help'));
    if(p.uses_variants) {
      const label=node('label','Portion');label.htmlFor='portion-choice';
      const select=node('select');select.id='portion-choice';select.dataset.variant='';select.required=true;
      select.append(new Option('Choose a portion',''));
      for(const v of p.variants.filter(v=>v.available)) {
        const serving=v.serves_min?` · serves ${v.serves_min}${v.serves_max!==v.serves_min?`–${v.serves_max}`:''}`:'';
        select.append(new Option(`${v.name}${serving} · ${root.MenuModel.money(v.price_cents)}`,v.id));
      }
      const help=node('p','', 'form-help');
      select.onchange=()=>{
        const v=p.variants.find(v=>v.id===select.value);
        const qty=form.querySelector('#item-quantity');
        qty.min=v?.min_quantity||1;qty.max=v?.max_quantity||999;qty.step=v?.quantity_step||1;qty.value=v?.min_quantity||1;
        help.textContent=v?`${v.unit?`Quantity is measured in ${v.unit} units.`:'Portion unit needs confirmation.'} ${v.min_quantity?`Minimum ${v.min_quantity}.`:'Minimum quantity needs confirmation.'} ${v.max_quantity?`Maximum ${v.max_quantity}.`:''} ${v.portion_count?`${v.portion_count} pieces per portion.`:''} ${v.variety_count?`Choice of ${v.variety_count} varieties; confirm selections with the deli.`:''}`:'';
        update();
      };
      host.append(label,select,help);
    }
    if(p.ingredients.length) {
      const fs=node('fieldset');fs.append(node('legend','Included ingredients'),node('p','Uncheck an ingredient to leave it off.','form-help'));
      for(const i of p.ingredients) {
        const label=node('label',undefined,'checkbox-label');const input=node('input');
        input.type='checkbox';input.dataset.ingredient='';input.value=i.ingredient_id;input.checked=true;input.disabled=!i.removable;
        label.append(input,document.createTextNode(i.name));fs.append(label);
      }host.append(MenuMotion.disclosure('Included ingredients · leave something off',fs));
    }
    for(const g of p.groups) {
      const fs=node('fieldset');fs.append(node('legend',g.name),node('p',`Choose ${g.min_selections}–${g.max_selections}${g.min_selections===0?' (optional)':''}.`,'form-help'));
      // Checkboxes allow an optional single choice to be cleared; min/max is validated.
      for(const c of g.choices.filter(c=>c.available)) {
        const label=node('label',undefined,'checkbox-label');const input=node('input');
        input.type='checkbox';input.dataset.choice='';input.value=c.id;
        input.onchange=()=>{if(input.checked&&g.max_selections===1) fs.querySelectorAll('input').forEach(other=>{if(other!==input) other.checked=false;});update();};
        label.append(input,document.createTextNode(`${c.name} · ${c.additional_price_cents===null?'charge pending':`+${root.MenuModel.money(c.additional_price_cents)}`}`));fs.append(label);
      }host.append(g.min_selections===0?MenuMotion.disclosure(`${g.name} · optional`,fs):fs);
    }
    update();dialog.showModal();document.body.classList.add('ordering-modal-open');
    dialog.querySelector('[data-close-dialog]').focus({preventScroll:true});
    if(card)MenuMotion.fromRect(dialog,origin);else MenuMotion.reveal(dialog,'dialog');
  }
  root.MenuCustomizer={open,node};
})(window);
