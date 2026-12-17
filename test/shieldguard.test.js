import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_POLICY, evaluatePayment, toMicro } from '../src/policy.js';
import { analyzePrivacy } from '../src/privacy.js';
import { planShieldedFlow } from '../src/planner.js';
import { createReceipt, verifyReceipt, publicView } from '../src/receipt.js';
import { executeShieldedTransfer } from '../src/anomapay-adapter.js';

const good = { chainId: 56, token: 'USDT', amount: '20.00', recipient: 'pay1freelancer-example', privacyMode: 'shielded', memo: 'thanks!', minutesSinceDeposit: 1440, depositAmount: '100.00' };

test('toMicro is exact, no floats', () => {
  assert.equal(toMicro('0.1') + toMicro('0.2'), toMicro('0.3'));
  assert.throws(() => toMicro('1.1234567'));
  assert.throws(() => toMicro('-5'));
});

test('policy allows a shielded payment inside caps', () => {
  assert.equal(evaluatePayment(DEFAULT_POLICY, good, '10.00').allowed, true);
});

test('policy blocks over-cap, daily-cap, wrong chain, wrong token', () => {
  assert.equal(evaluatePayment(DEFAULT_POLICY, { ...good, amount: '500.00' }).allowed, false);
  assert.equal(evaluatePayment(DEFAULT_POLICY, good, '50.00').allowed, false);
  assert.equal(evaluatePayment(DEFAULT_POLICY, { ...good, chainId: 1 }).allowed, false);
  assert.equal(evaluatePayment(DEFAULT_POLICY, { ...good, token: 'DOGE' }).allowed, false);
});

test('policy refuses public fallback when shielded is required', () => {
  const r = evaluatePayment(DEFAULT_POLICY, { ...good, privacyMode: 'public' });
  assert.equal(r.allowed, false);
  assert.match(r.reasons.join(' '), /shielded/);
});

test('privacy: clean shielded payment scores Strong', () => {
  const r = analyzePrivacy(good);
  assert.ok(r.score >= 85, `score ${r.score}`);
  assert.equal(r.grade, 'Strong');
});

test('privacy: public + PII memo + unique amount is Exposed', () => {
  const r = analyzePrivacy({ ...good, privacyMode: 'public', amount: '137.42', memo: 'rent for a@b.com', depositAmount: '137.42', minutesSinceDeposit: 2, recipientReuseCount: 5 });
  assert.equal(r.grade, 'Exposed');
  assert.ok(r.findings.length >= 4);
});

test('privacy: Indonesian memo words are flagged too', () => {
  const r = analyzePrivacy({ ...good, memo: 'gaji bulan ini' });
  assert.ok(r.findings.some((f) => f.title === 'Memo leaks identity'));
});

test('planner returns mint -> transfer -> burn with visibility notes', () => {
  const steps = planShieldedFlow(good);
  assert.deepEqual(steps.map((s) => s.op), ['mint', 'transfer', 'burn']);
  assert.ok(steps.every((s) => s.visible && s.hidden && s.tip));
});

test('receipt commitment verifies and tampering fails', () => {
  const { receipt, commitment } = createReceipt({ token: 'USDT', amount: '20.00', recipient: 'pay1x-example', purpose: 'work', policyOk: true }, 'salt');
  assert.equal(verifyReceipt(receipt, commitment), true);
  assert.equal(verifyReceipt({ ...receipt, amount: '200.00' }, commitment), false);
  assert.ok(!JSON.stringify(publicView({ commitment })).includes('20.00'));
});

test('adapter honestly refuses to move real funds', async () => {
  await assert.rejects(() => executeShieldedTransfer(), /never moves real funds/);
});
