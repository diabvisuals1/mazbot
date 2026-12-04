import assert from 'node:assert/strict';
import test from 'node:test';
import { isHandset } from '../src/data/handsetLayout.js';

test('phone layout follows the device across sizes and rotations', () => {
  assert.equal(isHandset({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', touchPoints: 5, shortSide: 430 }), true);
  assert.equal(isHandset({ userAgent: 'Mozilla/5.0 (Linux; Android 15) Chrome/130 Mobile', mobileHint: true, shortSide: 673 }), true);
  assert.equal(isHandset({ userAgent: 'Mozilla/5.0 (Linux; Android 11) Mobile Safari', shortSide: 280 }), true);
  assert.equal(isHandset({ userAgent: 'Mozilla/5.0 (Linux; Android 15) Mobile Safari', mobileHint: false, shortSide: 430 }), true);
});

test('tablet and desktop identification keeps their mockup in narrow windows', () => {
  assert.equal(isHandset({ userAgent: 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) Mobile', shortSide: 768 }), false);
  assert.equal(isHandset({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) Safari', touchPoints: 5, shortSide: 744 }), false);
  assert.equal(isHandset({ userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/130', mobileHint: false, touchPoints: 5, shortSide: 600 }), false);
  assert.equal(isHandset({ userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome', touchPoints: 10, shortSide: 400 }), false);
});

test('touch and screen width provide a fallback for ambiguous browser identities', () => {
  assert.equal(isHandset({ userAgent: 'Mozilla/5.0 (Macintosh)', touchPoints: 5, shortSide: 390 }), true);
  assert.equal(isHandset({ userAgent: 'Unknown browser', touchPoints: 5, shortSide: 430 }), true);
  assert.equal(isHandset({ userAgent: 'Unknown browser', touchPoints: 0, shortSide: 390 }), false);
});
