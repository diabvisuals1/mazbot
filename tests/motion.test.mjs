import test from 'node:test';
import assert from 'node:assert/strict';
import { cornerRadii, drawnRect, insetClip, mixRect, routeMotion } from '../src/motion/geometry.js';
import { ownerNavSelection, tabPaths } from '../src/data/roleAccess.js';

const box = { x: 10, y: 20, width: 100, height: 100 };

test('a morph starts and ends exactly on its two elements', () => {
  const to = { x: 0, y: 200, width: 300, height: 150 };
  assert.deepEqual(mixRect(box, to, { x: 0, y: 0, size: 0 }), box);
  assert.deepEqual(mixRect(box, to, { x: 1, y: 1, size: 1 }), to);
});

test('drawn image area follows object-fit without distorting the picture', () => {
  const wide = { width: 200, height: 100 };
  assert.deepEqual(drawnRect(box, wide, 'contain'), { x: 10, y: 45, width: 100, height: 50 });
  assert.deepEqual(drawnRect(box, wide, 'cover'), { x: -40, y: 20, width: 200, height: 100 });
  assert.deepEqual(drawnRect(box, wide, 'cover', '0% 50%'), { x: 10, y: 20, width: 200, height: 100 });
  assert.deepEqual(drawnRect(box, wide, 'fill'), box);
});

test('clip corners never exceed half of the shorter side', () => {
  assert.deepEqual(cornerRadii(['50%', '12px', '999px', '0px'], { width: 80, height: 40 }), [20, 12, 20, 0]);
  assert.equal(insetClip(box, { width: 375, height: 812 }, [1, 2, 3, 4]),
    'inset(20.00px 265.00px 692.00px 10.00px round 1.00px 2.00px 3.00px 4.00px)');
});

test('tabs slide in dock order while other screens go deeper or back', () => {
  const tabs = tabPaths.owner;
  assert.deepEqual(routeMotion({ from: null, to: '/', tabs }), { kind: 'first', direction: 0 });
  assert.deepEqual(routeMotion({ from: tabs[0], to: tabs[3], tabs }), { kind: 'tab', direction: 1 });
  assert.deepEqual(routeMotion({ from: tabs[3], to: tabs[1], back: true, tabs }), { kind: 'tab', direction: -1 });
  assert.equal(routeMotion({ from: '/store', to: '/store/product?item=a', tabs }).kind, 'push');
  assert.equal(routeMotion({ from: '/store/product?item=a', to: '/store', back: true, tabs }).kind, 'back');
});

test('cart, checkout and orders keep the Store tab selected', () => {
  for (const path of ['/store', '/store/product', '/cart', '/checkout', '/orders']) assert.equal(ownerNavSelection(path), 'Store');
  assert.equal(ownerNavSelection('/'), 'Home');
});
