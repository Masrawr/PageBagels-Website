/* Pure cart rules shared by the browser and Node's built-in test runner.
 * Client calculations are estimates only. A production server MUST independently
 * validate IDs, availability, modifiers, prices, tax, quantities and store hours.
 */
(function (root) {
  'use strict';
  const MAX_QUANTITY = 20;
  const MAX_LINES = 50;
  const money = cents => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);

  function normalizeLine(raw, menu) {
    if (!raw || typeof raw !== 'object') throw new Error('Invalid cart entry.');
    const product = menu.products.find(item => item.id === raw.productId);
    if (!product || !product.available) throw new Error('An item is no longer available.');
    if (!Number.isInteger(raw.quantity) || raw.quantity < 1 || raw.quantity > MAX_QUANTITY) {
      throw new Error(`Choose a quantity from 1 to ${MAX_QUANTITY}.`);
    }
    const selections = {};
    const input = raw.selections || {};
    if (typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid options.');
    if (Object.keys(input).some(id => !product.optionGroups.some(group => group.id === id))) {
      throw new Error('An option has changed. Please add the item again.');
    }
    for (const group of product.optionGroups) {
      const selected = input[group.id] || [];
      if (!Array.isArray(selected) || selected.some(id => typeof id !== 'string')) throw new Error('Invalid options.');
      const ids = [...new Set(selected)].sort();
      if ((group.required && !ids.length) || (group.type === 'single' && ids.length > 1) ||
          ids.some(id => !group.choices.some(choice => choice.id === id))) {
        throw new Error(`Please check ${group.name.toLowerCase()}.`);
      }
      if (ids.length) selections[group.id] = ids;
    }
    if (raw.instructions != null && typeof raw.instructions !== 'string') throw new Error('Invalid item instructions.');
    const instructions = product.allowInstructions ? (raw.instructions || '').trim() : '';
    if (instructions.length > 300) throw new Error('Keep item instructions within 300 characters.');
    return { productId: product.id, selections, instructions, quantity: raw.quantity };
  }

  function key(line) {
    return JSON.stringify([line.productId, Object.entries(line.selections).sort(), line.instructions]);
  }

  function describe(line, menu) {
    const clean = normalizeLine(line, menu);
    const product = menu.products.find(item => item.id === clean.productId);
    let unitCents = product.priceCents;
    const labels = [];
    for (const group of product.optionGroups) {
      for (const id of clean.selections[group.id] || []) {
        const choice = group.choices.find(option => option.id === id);
        unitCents += choice.priceCents;
        labels.push(`${group.name}: ${choice.name}`);
      }
    }
    if (!Number.isSafeInteger(unitCents) || unitCents < 0) throw new Error('This price needs review.');
    return { ...clean, name: product.name, labels, unitCents, totalCents: unitCents * clean.quantity, taxable: product.taxable };
  }

  function add(lines, raw, menu) {
    const line = normalizeLine(raw, menu);
    const next = lines.map(entry => normalizeLine(entry, menu));
    const existing = next.find(entry => key(entry) === key(line));
    if (existing) {
      if (existing.quantity + line.quantity > MAX_QUANTITY) throw new Error(`Maximum ${MAX_QUANTITY} of the same customized item. Change its cart quantity first.`);
      existing.quantity += line.quantity;
    } else {
      if (next.length >= MAX_LINES) throw new Error(`The demo supports up to ${MAX_LINES} different cart entries.`);
      next.push(line);
    }
    return next;
  }

  function totals(lines, menu) {
    const details = lines.map(line => describe(line, menu));
    const subtotalCents = details.reduce((sum, line) => sum + line.totalCents, 0);
    const tax = menu.config.tax;
    // Conservative demo calculation: one rate, rounded once on taxable subtotal.
    // Confirm actual item taxability and jurisdiction rounding on the future server.
    const configured = tax && Number.isInteger(tax.rateBasisPoints) && tax.rateBasisPoints >= 0 &&
      tax.rateBasisPoints <= 10000 && details.every(line => typeof line.taxable === 'boolean');
    const taxableCents = details.filter(line => line.taxable === true).reduce((sum, line) => sum + line.totalCents, 0);
    const taxCents = configured ? Math.round(taxableCents * tax.rateBasisPoints / 10000) : null;
    return { subtotalCents, taxCents, totalCents: subtotalCents + (taxCents || 0), count: details.reduce((sum, line) => sum + line.quantity, 0) };
  }

  function restore(value, menu) {
    if (!value) return { lines: [], changed: false };
    try {
      const saved = JSON.parse(value);
      if (saved.version !== 1 || !Array.isArray(saved.lines) || saved.lines.length > MAX_LINES) throw new Error('Invalid saved cart.');
      let lines = [];
      let changed = false;
      for (const raw of saved.lines) {
        try { lines = add(lines, raw, menu); } catch { changed = true; }
      }
      return { lines, changed };
    } catch { return { lines: [], changed: true }; }
  }

  function validateCustomer(raw) {
    const name = String(raw.name || '').trim();
    const phone = String(raw.phone || '').trim();
    const digits = phone.replace(/\D/g, '');
    const request = String(raw.request || '').trim();
    const instructions = String(raw.instructions || '').trim();
    const errors = {};
    if (!name || name.length > 80) errors.name = 'Enter a name using 1–80 characters.';
    if (!/^[+\d\s().-]+$/.test(phone) || phone.length > 30 || !(digits.length === 10 || (digits.length === 11 && digits[0] === '1'))) {
      errors.phone = 'Enter a 10-digit US phone number, optionally starting with +1.';
    }
    if (!['asap', 'later'].includes(raw.pickup) || (raw.pickup === 'later' && (!request || request.length > 100))) {
      errors.pickup = 'Enter your requested pickup time (up to 100 characters).';
    }
    if (instructions.length > 500) errors.instructions = 'Keep pickup instructions within 500 characters.';
    return { errors, customer: { name, phone, pickup: raw.pickup, request: raw.pickup === 'later' ? request : '', instructions } };
  }

  const api = { MAX_QUANTITY, MAX_LINES, money, normalizeLine, key, describe, add, totals, restore, validateCustomer };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PageBagelsCart = api;
})(typeof window !== 'undefined' ? window : globalThis);
