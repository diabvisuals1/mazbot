import test from 'node:test';
import assert from 'node:assert/strict';
import { dateFormatter, getLanguage, initializeLanguage, setLanguage, subscribeLanguage } from '../src/data/language.js';
import { asciiDigits, inlineDirection, t } from '../src/data/messages.js';
import { getAssistantReply } from '../src/data/assistant.js';
import { canShowModal } from '../src/data/roleAccess.js';

test('language changes update existing formatters and preserve untranslated content', () => {
  const day = dateFormatter('en-GB', { day: 'numeric', month: 'long' });
  const date = new Date(2026, 11, 4, 12);
  let notifications = 0;
  const unsubscribe = subscribeLanguage(() => { notifications++; });
  try {
    initializeLanguage();
    assert.equal(getLanguage().code, 'en');
    setLanguage('ar');
    assert.equal(getLanguage().dir, 'rtl');
    assert.equal(inlineDirection(), -1);
    assert.equal(t('Booking requests'), 'طلبات الحجز');
    assert.equal(t('Cleaning · Cooking'), 'تنظيف المنزل · الطبخ');
    assert.equal(t(' · '), ' · ');
    assert.equal(t('Personal · Reference 17, Unit B'), 'Personal · Reference 17, Unit B');
    assert.equal(t('EGP 1,925.50'), '١٬٩٢٥٫٥٠ ج.م.');
    assert.match(day.format(date), /ديسمبر/);
    assert.equal(asciiDigits('٠١٠۱۲۳'), '010123');
    assert.match(getAssistantReply('كاميراتي متصلة؟').text, /كاميرات/);
    setLanguage('en');
    assert.equal(t('Booking requests'), 'Booking requests');
    assert.equal(day.format(date), '4 December');
    assert.equal(notifications, 3);
  } finally {
    unsubscribe();
    setLanguage('en');
  }
});

test('each persona can open the language picker only from Profile', () => {
  for (const role of ['owner', 'helper', 'company']) {
    assert.equal(canShowModal(role, 'language', '/account'), true);
    for (const path of ['/', '/helper/home', '/company/dashboard', '/auth', '/schedule']) {
      assert.equal(canShowModal(role, 'language', path), false);
    }
  }
  assert.equal(canShowModal('helper', 'cart-sheet'), false);
});
