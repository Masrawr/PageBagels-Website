'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const cart = require('../cart.js');
const menu = require('../menu-data.js');
const coffee = (quantity = 1, instructions = '') => ({ productId: 'hot-coffee', quantity, instructions, selections: {} });
const breakfast = (bread, omit = []) => ({ productId: 'veggie-breakfast', quantity: 1, instructions: '', selections: { bread: [bread], omit } });

test('catalog retains all 12 original sample items and integer cents', () => {
  assert.equal(menu.products.length, 12);
  assert.equal(new Set(menu.products.map(p => p.id)).size, 12);
  assert.deepEqual(menu.products.map(p => p.priceCents), [450,750,750,700,1150,1250,1100,900,250,350,400,200]);
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8');
  for (const product of menu.products) {
    assert.ok(html.includes(product.name.replaceAll('&', '&amp;')));
    assert.ok(Number.isSafeInteger(product.priceCents));
  }
});
test('equivalent selections merge; different bread and notes remain separate', () => {
  let lines = cart.add([], breakfast('bagel', ['peppers', 'onions']), menu);
  lines = cart.add(lines, breakfast('bagel', ['onions', 'peppers']), menu);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].quantity, 2);
  lines = cart.add(lines, breakfast('roll'), menu);
  lines = cart.add(lines, { ...breakfast('roll'), instructions: 'Cut in half' }, menu);
  assert.equal(lines.length, 3);
  assert.equal(cart.totals(lines, menu).subtotalCents, 2800);
});
test('local storage round trip ignores injected prices and customer details', () => {
  const saved = JSON.stringify({ version: 1, lines: [{ ...coffee(2), unitCents: 1, phone: 'private' }] });
  const restored = cart.restore(saved, menu);
  assert.equal(cart.totals(restored.lines, menu).subtotalCents, 500);
  assert.equal('phone' in restored.lines[0], false);
  assert.equal('unitCents' in restored.lines[0], false);
  const updated = structuredClone(menu);
  updated.products.find(p => p.id === 'hot-coffee').priceCents = 300;
  assert.equal(cart.totals(cart.restore(saved, updated).lines, updated).subtotalCents, 600);
});
test('corrupt, oversized, stale and sold-out saved carts recover safely', () => {
  for (const value of ['{bad', 'null', '[]', JSON.stringify({ version: 2, lines: [] }), JSON.stringify({ version: 1, lines: Array(51).fill(coffee()) })]) {
    assert.deepEqual(cart.restore(value, menu), { lines: [], changed: true });
  }
  const updated = structuredClone(menu);
  updated.products.find(p => p.id === 'hot-coffee').available = false;
  const result = cart.restore(JSON.stringify({ version: 1, lines: [coffee(), breakfast('roll')] }), updated);
  assert.equal(result.changed, true);
  assert.equal(result.lines.length, 1);
  assert.equal(result.lines[0].productId, 'veggie-breakfast');
});
test('quantities and unknown, missing or multiple single-choice options are rejected', () => {
  for (const quantity of [0, -1, 1.5, 21, '2', NaN, Infinity]) assert.throws(() => cart.add([], coffee(quantity), menu));
  for (const selections of [{}, { bread: ['fake'] }, { bread: ['roll','bagel'] }, { bread: ['roll'], fake: ['x'] }]) {
    assert.throws(() => cart.add([], { ...breakfast('roll'), selections }, menu));
  }
  assert.throws(() => cart.add(cart.add([], coffee(20), menu), coffee(), menu));
  assert.throws(() => cart.add([], { ...coffee(), productId: 'missing' }, menu));
  assert.throws(() => cart.add([], coffee(1, 'x'.repeat(301)), menu));
});
test('unconfigured tax is unknown, not zero; configured tax uses taxable subtotal', () => {
  const lines = [coffee(3)];
  assert.deepEqual(cart.totals(lines, menu), { subtotalCents: 750, taxCents: null, totalCents: 750, count: 3 });
  const configured = structuredClone(menu);
  configured.config.tax = { label: 'Test tax only', rateBasisPoints: 875 };
  configured.products.find(p => p.id === 'hot-coffee').taxable = true;
  assert.equal(cart.totals(lines, configured).taxCents, 66);
  assert.equal(cart.totals(lines, configured).totalCents, 816);
  configured.products.find(p => p.id === 'hot-coffee').taxable = false;
  assert.equal(cart.totals(lines, configured).taxCents, 0);
  assert.equal(cart.totals([...lines, breakfast('roll')], configured).taxCents, null);
});
test('configured option surcharges multiply with quantity; no floating point prices', () => {
  const configured = structuredClone(menu);
  const product = configured.products.find(p => p.id === 'veggie-breakfast');
  product.optionGroups.find(g => g.id === 'bread').choices.find(c => c.id === 'roll').priceCents = 125;
  const detail = cart.describe({ ...breakfast('roll'), quantity: 3 }, configured);
  assert.equal(detail.unitCents, 825);
  assert.equal(detail.totalCents, 2475);
});
test('customer validation supports formatting and requires later pickup request', () => {
  const valid = { name: 'Demo Guest', phone: '+1 (212) 555-0100', pickup: 'asap' };
  assert.deepEqual(cart.validateCustomer(valid).errors, {});
  for (const phone of ['123', 'call2125550100', '22125550100', '']) assert.ok(cart.validateCustomer({ ...valid, phone }).errors.phone);
  assert.ok(cart.validateCustomer({ ...valid, name: ' ' }).errors.name);
  assert.ok(cart.validateCustomer({ ...valid, pickup: 'later' }).errors.pickup);
  assert.deepEqual(cart.validateCustomer({ ...valid, pickup: 'later', request: 'Tomorrow noon' }).errors, {});
  assert.ok(cart.validateCustomer({ ...valid, instructions: 'x'.repeat(501) }).errors.instructions);
});
test('clear/empty cart has zero quantity and subtotal', () => {
  assert.equal(cart.totals([], menu).count, 0);
  assert.equal(cart.totals([], menu).subtotalCents, 0);
});
