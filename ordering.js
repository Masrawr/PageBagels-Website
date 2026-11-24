/* UI adapter only: no fetch, payment SDK, credentials, or restaurant submission.
 * Native dialogs handle modal focus and Escape. User text uses textContent, never HTML.
 * Classic scripts intentionally support opening index.html directly with file://.
 */
(() => {
  'use strict';
  const menu = window.PageBagelsMenu;
  const cart = window.PageBagelsCart;
  const $ = selector => document.querySelector(selector);
  const STORAGE_KEY = 'page-bagels-demo-cart-v1';
  let lines = [];
  let selectedProduct = null;
  let storageWorking = true;
  let lastOpener = null;
  const productDialog = $('#product-dialog');
  const cartDialog = $('#cart-dialog');

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function notice(message) {
    $('#ordering-notice').textContent = message;
    $('#ordering-notice').hidden = !message;
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, lines }));
    } catch {
      storageWorking = false;
      notice('Your browser could not save this cart. It will work here, but may disappear when you refresh.');
    }
  }

  function announce(message) {
    $('#cart-live').textContent = message;
  }

  function showDialog(dialog, opener) {
    lastOpener = opener;
    dialog.showModal();
    document.body.classList.add('ordering-modal-open');
  }

  function resetCustomer() {
    $('#checkout-form').reset();
    $('#pickup-request-field').hidden = true;
    $('#confirmation-details').replaceChildren();
    $('#checkout-errors').textContent = '';
    for (const id of ['name', 'phone', 'pickup']) $(`#${id}-error`).textContent = '';
    $('#checkout-form').querySelectorAll('[aria-invalid]').forEach(node => node.removeAttribute('aria-invalid'));
  }

  document.querySelectorAll('[data-close-dialog]').forEach(button => {
    button.addEventListener('click', () => button.closest('dialog').close());
  });
  for (const dialog of [productDialog, cartDialog]) {
    dialog.addEventListener('close', () => {
      document.body.classList.remove('ordering-modal-open');
      if (dialog === cartDialog) resetCustomer();
      if (lastOpener?.isConnected) lastOpener.focus();
    });
  }

  function renderMenu() {
    document.querySelectorAll('.menu-group').forEach(group => {
      const host = group.querySelector('.side-items') || group;
      host.querySelectorAll('.menu-item').forEach(node => node.remove());
      for (const product of menu.products.filter(item => item.category === group.dataset.category)) {
        const article = element('article', undefined, 'menu-item');
        if (product.image) {
          const img = element('img');
          img.src = product.image;
          img.alt = product.name;
          img.loading = 'lazy';
          img.className = 'menu-product-image';
          article.append(img);
        }
        const heading = element('div', undefined, 'item-heading');
        heading.append(element('h4', product.name), element('span', `${product.pricePrefix || ''}${cart.money(product.priceCents)}`, 'price'));
        article.append(heading, element('p', product.description));
        const button = element('button', product.available ? 'Customize & add' : 'Sold out', 'add-item-button');
        button.type = 'button';
        button.disabled = !product.available || !menu.config.orderingEnabled;
        button.setAttribute('aria-label', `${product.available ? 'Customize and add' : 'Sold out:'} ${product.name}`);
        button.addEventListener('click', () => openProduct(product, button));
        article.append(button);
        const extra = host.querySelector('.menu-extra');
        host.insertBefore(article, extra);
      }
    });
  }

  function selectedLine() {
    const selections = {};
    for (const group of selectedProduct.optionGroups) {
      const input = document.getElementById(`option-${group.id}`);
      const values = group.type === 'single' ? (input.value ? [input.value] : []) :
        [...input.querySelectorAll('input:checked')].map(node => node.value);
      if (values.length) selections[group.id] = values;
    }
    return { productId: selectedProduct.id, selections, instructions: $('#item-instructions').value, quantity: Number($('#item-quantity').value) };
  }

  function updateAddPrice() {
    try {
      $('#add-to-cart').textContent = `Add to demo cart · ${cart.money(cart.describe(selectedLine(), menu).totalCents)}`;
    } catch { $('#add-to-cart').textContent = 'Add to demo cart'; }
  }

  function openProduct(product, opener) {
    selectedProduct = product;
    $('#product-form').reset();
    $('#product-error').textContent = '';
    $('#product-title').textContent = product.name;
    $('#product-description').textContent = `${product.description} ${product.pricePrefix || ''}${cart.money(product.priceCents)}.`;
    const host = $('#product-options');
    host.replaceChildren();
    for (const group of product.optionGroups) {
      const id = `option-${group.id}`;
      if (group.type === 'single') {
        const label = element('label', `${group.name}${group.required ? ' (required)' : ' (optional)'}`);
        label.htmlFor = id;
        const select = element('select');
        select.id = id;
        select.required = group.required;
        select.append(new Option(group.required ? 'Choose an option' : 'As described', ''));
        for (const choice of group.choices) select.append(new Option(`${choice.name}${choice.priceCents ? ` (+${cart.money(choice.priceCents)})` : ''}`, choice.id));
        host.append(label, select);
      } else {
        const fieldset = element('fieldset');
        fieldset.id = id;
        fieldset.append(element('legend', `${group.name}${group.required ? ' (choose at least one)' : ' (optional)'}`));
        for (const choice of group.choices) {
          const label = element('label', undefined, 'checkbox-label');
          const input = element('input');
          input.type = 'checkbox';
          input.value = choice.id;
          label.append(input, document.createTextNode(`${choice.name}${choice.priceCents ? ` (+${cart.money(choice.priceCents)})` : ''}`));
          fieldset.append(label);
        }
        host.append(fieldset);
      }
    }
    $('#item-instructions').hidden = !product.allowInstructions;
    document.querySelector('label[for="item-instructions"]').hidden = !product.allowInstructions;
    updateAddPrice();
    showDialog(productDialog, opener);
  }

  $('#product-form').addEventListener('input', updateAddPrice);
  $('#product-form').addEventListener('submit', event => {
    event.preventDefault();
    try {
      if (!menu.config.orderingEnabled) throw new Error('Demo ordering is paused.');
      lines = cart.add(lines, selectedLine(), menu);
      save();
      renderCart();
      productDialog.close();
      announce(`${selectedProduct.name} added to your demo cart.`);
    } catch (error) { $('#product-error').textContent = error.message; }
  });

  function totalsView(target, orderLines) {
    target.replaceChildren();
    const totals = cart.totals(orderLines, menu);
    for (const [label, value] of [
      ['Subtotal', cart.money(totals.subtotalCents)],
      [totals.taxCents === null ? 'Tax' : (menu.config.tax.label || 'Tax'), totals.taxCents === null ? 'Not configured' : cart.money(totals.taxCents)],
      [totals.taxCents === null ? 'Estimated total before tax' : 'Estimated total', cart.money(totals.totalCents)]
    ]) {
      const row = element('div', undefined, 'total-row');
      row.append(element('span', label), element('strong', value));
      target.append(row);
    }
    target.append(element('p', 'Sample prices. Unconfigured extras are not included.', 'form-help'));
    return totals;
  }

  function lineSummary(detail) {
    const block = element('div', undefined, 'line-summary');
    block.append(element('h3', detail.name));
    if (detail.labels.length) block.append(element('p', detail.labels.join(' · ')));
    if (detail.instructions) block.append(element('p', `Request: ${detail.instructions}`));
    block.append(element('p', `${detail.quantity} × ${cart.money(detail.unitCents)} = ${cart.money(detail.totalCents)}`, 'line-price'));
    return block;
  }

  function changeQuantity(index, quantity, focusAction) {
    if (quantity < 1 || quantity > cart.MAX_QUANTITY) return;
    lines[index] = cart.normalizeLine({ ...lines[index], quantity }, menu);
    save();
    renderCart();
    const row = $('#cart-items').children[index];
    row?.querySelector(`[data-action="${focusAction}"]`)?.focus();
    announce(`Quantity updated. ${cart.totals(lines, menu).count} items in your cart.`);
  }

  function renderCart() {
    const host = $('#cart-items');
    host.replaceChildren();
    if (!lines.length) {
      host.append(element('p', 'A good order starts with a favorite. Choose something from the menu to get started.', 'empty-cart'));
    }
    lines.forEach((line, index) => {
      const detail = cart.describe(line, menu);
      const row = element('article', undefined, 'cart-line');
      row.append(lineSummary(detail));
      const controls = element('div', undefined, 'cart-line-controls');
      for (const [action, text, quantity] of [['decrease', '−', line.quantity - 1], ['increase', '+', line.quantity + 1]]) {
        const button = element('button', text, 'quantity-button');
        button.type = 'button';
        button.dataset.action = action;
        button.setAttribute('aria-label', `${action === 'decrease' ? 'Decrease' : 'Increase'} quantity of ${detail.name}, cart item ${index + 1}`);
        button.setAttribute('aria-disabled', String(quantity < 1 || quantity > cart.MAX_QUANTITY));
        button.addEventListener('click', () => changeQuantity(index, quantity, action));
        controls.append(button);
        if (action === 'decrease') controls.append(element('span', String(line.quantity), 'quantity-value'));
      }
      const remove = element('button', 'Remove', 'quiet-button remove-item');
      remove.type = 'button';
      remove.setAttribute('aria-label', `Remove ${detail.name}, cart item ${index + 1}`);
      remove.addEventListener('click', () => {
        lines.splice(index, 1);
        save();
        renderCart();
        const next = $('#cart-items').children[Math.min(index, lines.length - 1)];
        (next?.querySelector('button') || $('#cart-title')).focus();
        announce(`${detail.name} removed from your cart.`);
      });
      controls.append(remove);
      row.append(controls);
      host.append(row);
    });
    const totals = totalsView($('#cart-totals'), lines);
    document.querySelectorAll('[data-cart-count]').forEach(node => { node.textContent = String(totals.count); });
    $('#floating-total').textContent = cart.money(totals.totalCents);
    $('#checkout-button').disabled = !lines.length || !menu.config.orderingEnabled;
    $('#cart-feedback').textContent = !menu.config.orderingEnabled ? 'Demo ordering is paused.' : '';
  }

  function showStep(step) {
    for (const name of ['cart', 'checkout', 'confirmation']) $(`#${name}-step`).hidden = name !== step;
    cartDialog.setAttribute('aria-labelledby', `${step}-title`);
    $(`#${step}-title`).focus();
    cartDialog.scrollTop = 0;
  }

  function orderSummary(host, orderLines) {
    host.replaceChildren();
    orderLines.forEach(line => host.append(lineSummary(cart.describe(line, menu))));
    const totals = element('div', undefined, 'order-totals');
    totalsView(totals, orderLines);
    host.append(totals);
  }

  document.querySelectorAll('[data-open-cart]').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => {
      renderCart();
      showDialog(cartDialog, button);
      showStep('cart');
    });
  });
  $('#checkout-button').addEventListener('click', () => {
    if (!lines.length || !menu.config.orderingEnabled) return;
    orderSummary($('#checkout-summary'), lines);
    showStep('checkout');
  });
  $('#back-to-cart').addEventListener('click', () => showStep('cart'));
  $('#pickup-preference').addEventListener('change', event => {
    $('#pickup-request-field').hidden = event.target.value !== 'later';
  });
  $('#checkout-form').addEventListener('submit', event => {
    event.preventDefault();
    const { customer, errors } = cart.validateCustomer({
      name: $('#customer-name').value,
      phone: $('#customer-phone').value,
      pickup: $('#pickup-preference').value,
      request: $('#pickup-request').value,
      instructions: $('#order-instructions').value
    });
    for (const [key, inputId] of [['name', 'customer-name'], ['phone', 'customer-phone'], ['pickup', 'pickup-request']]) {
      $(`#${key}-error`).textContent = errors[key] || '';
      $(`#${inputId}`).setAttribute('aria-invalid', String(Boolean(errors[key])));
    }
    if (Object.keys(errors).length || !lines.length || !menu.config.orderingEnabled) {
      $('#checkout-errors').textContent = Object.values(errors).join(' ') || 'Return to the cart to check item availability.';
      $('#checkout-errors').focus();
      return;
    }
    $('#checkout-errors').textContent = '';
    // A local preview identifier only. No order record or network request is created.
    const random = new Uint32Array(1);
    crypto.getRandomValues(random);
    const demoNumber = `DEMO-${random[0].toString(36).toUpperCase()}`;
    const details = $('#confirmation-details');
    details.replaceChildren();
    details.append(element('p', demoNumber, 'demo-order-number'), element('h3', `For ${customer.name}`));
    details.append(element('p', customer.pickup === 'later' ? `Requested pickup: ${customer.request} (not scheduled).` : 'Pickup preference: as soon as possible (no time confirmed).'));
    if (customer.instructions) details.append(element('p', `Pickup instructions: ${customer.instructions}`));
    const summary = element('div');
    orderSummary(summary, lines);
    details.append(summary);
    showStep('confirmation');
  });
  $('#finish-demo').addEventListener('click', () => cartDialog.close());

  try {
    const restored = cart.restore(localStorage.getItem(STORAGE_KEY), menu);
    lines = restored.lines;
    if (restored.changed) notice('Some saved items could not be restored because the menu or cart changed. Please review your cart.');
  } catch {
    storageWorking = false;
    notice('Local storage is unavailable. Your cart will work until you refresh this page.');
  }
  // Sync other tabs without silently submitting a stale checkout summary.
  window.addEventListener('storage', event => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    lines = cart.restore(event.newValue, menu).lines;
    renderCart();
    if (cartDialog.open) {
      resetCustomer();
      showStep('cart');
      $('#cart-feedback').textContent = 'Your cart changed in another tab. Please review it.';
    }
    announce('Your cart was updated from another tab.');
  });
  renderMenu();
  renderCart();
  if (storageWorking) save();
})();
