import assert from 'node:assert/strict';
import test from 'node:test';
import { helperEarnings, recordDemoWithdrawal, validateWithdrawal, withdrawalMethods, withdrawalPath, withdrawalReceiptPath } from '../src/data/helperEarnings.js';
import { roleRouteRedirect } from '../src/data/roleAccess.js';

const helper = { id: 'helper', name: 'Seif' };
const booking = (id, fields) => ({ id, helperId: helper.id, date: '2026-12-04', status: 'Completed', price: 450, paid: 500, equipmentTotal: 50, ...fields });
const today = '2026-12-04';

test('only assigned, completed net earnings can fund a withdrawal and pending money is separate', () => {
  const records = [booking('paid', { refundAmount: 50 }), booking('old', { date: '2026-10-01' }),
    booking('waiting', { paid: 0 }), booking('confirmed', { status: 'Confirmed' }), booking('other-helper', { helperId: 'someone-else' })];
  const withdrawals = [{ id: 'demo', amount: 2500, method: 'wallet', lastFour: '0042', createdAt: '2026-12-04T10:00:00Z' }];
  const result = helperEarnings(records, helper, withdrawals, today, 'week');
  assert.equal(result.available, 82500);
  assert.equal(result.pending, 90000);
  assert.equal(result.received, 40000);
  assert.equal(result.withdrawn, 2500);
  assert.equal(result.chart.reduce((sum, bin) => sum + bin.amount, 0), result.received);
  assert.ok(result.activity.some(item => item.type === 'withdrawal'));
  assert.ok(!result.activity.some(item => item.id === 'other-helper' || item.id === 'old'));
});

test('bank and wallet validate the destination and amount and keep only the last four digits', () => {
  const bank = { method: 'bank', amount: '٣٥٫٢٥', destination: withdrawalMethods.bank.example };
  assert.deepEqual(validateWithdrawal(bank, 4000), { method: 'bank', amount: 3525, lastFour: '0042' });
  assert.throws(() => validateWithdrawal({ ...bank, destination: bank.destination.replace(/2$/, '3') }, 4000), /IBAN/);
  const wallet = { method: 'wallet', amount: '10.01', destination: '+20 1000 000 042' };
  assert.deepEqual(validateWithdrawal(wallet, 1001), { method: 'wallet', amount: 1001, lastFour: '0042' });
  assert.throws(() => validateWithdrawal(wallet, 1000), /available balance/);
  assert.throws(() => validateWithdrawal({ ...wallet, destination: '123' }, 1001), /mobile number/);
  assert.throws(() => validateWithdrawal({ ...wallet, amount: '1.001' }, 1001), /decimal places/);
});

test('retries reuse the original receipt and later transfers use the remaining balance', () => {
  const draft = { method: 'wallet', amount: '50', destination: withdrawalMethods.wallet.example };
  const receipt = recordDemoWithdrawal([], draft, 7000, 'request');
  assert.equal(receipt.amount, 5000);
  assert.equal(recordDemoWithdrawal([receipt], draft, 7000, 'request'), receipt);
  assert.throws(() => recordDemoWithdrawal([receipt], draft, 7000, 'new-request'), /available balance/);
  assert.equal(roleRouteRedirect({ pathname: withdrawalPath }, { role: 'helper' }), null);
  assert.equal(roleRouteRedirect({ pathname: withdrawalReceiptPath('request') }, { role: 'owner', onboarded: true }), '/');
  assert.equal(roleRouteRedirect({ pathname: withdrawalReceiptPath('request') }, { role: 'company' }), '/company/dashboard');
});
