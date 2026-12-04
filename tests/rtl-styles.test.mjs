import test from 'node:test';
import assert from 'node:assert/strict';
import postcss from 'postcss';
import config from '../postcss.config.cjs';

const transform = css => postcss(config.plugins).process(css, { from: 'src/styles/layout.css' }).css;

test('RTL mirrors inline anchors, directional movement, and asymmetric corners', () => {
  const result = transform(`
    .tray, .bubble {
      inset: 16px auto 18px calc(var(--rail) + 5px);
      padding: 1px 2px 3px 4px;
      border-radius: 3px 22px 22px;
      transform: translateX(-50%) rotate(15deg);
    }`);
  assert.match(result, /inset-inline-start: calc\(var\(--rail\) \+ 5px\)/);
  assert.match(result, /padding-inline-start: 4px/);
  assert.match(result, /border-radius: 3px 22px 22px/);
  assert.match(result, /:where\(html\[dir="rtl"\]\) \.tray, :where\(html\[dir="rtl"\]\) \.bubble/);
  assert.match(result, /border-radius: 22px 3px 22px 22px/);
  assert.match(result, /transform: translateX\(50%\) rotate\(15deg\)/);
});

test('physical map coordinates and safe-area edges retain their anchors', () => {
  const result = transform(`
    .monitor-pin { left: 76%; transform: translateX(-50%); }
    .bottom-nav { left: var(--safe-left); right: var(--safe-right); transform: none; }
  `);
  assert.match(result, /\.monitor-pin \{ left: 76%; transform: translateX\(-50%\); \}/);
  assert.match(result, /left: var\(--safe-left\); right: var\(--safe-right\)/);
  assert.doesNotMatch(result, /\[dir="rtl"\]/);
});
