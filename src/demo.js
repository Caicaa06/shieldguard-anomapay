// One-command demo: node src/demo.js  (no wallet, no funds, no network)
import { DEFAULT_POLICY, evaluatePayment } from './policy.js';
import { analyzePrivacy } from './privacy.js';
import { planShieldedFlow } from './planner.js';
import { createReceipt, verifyReceipt, publicView } from './receipt.js';

const line = (s = '') => console.log(s);
line('🛡️  ShieldGuard — private agent payments, made easy to understand');
line('    BNB Chain Privacy Hackathon · AnomaPay track · demo only, no real funds\n');

const scenarios = [
  {
    name: '1) Agent pays a freelancer privately (good)',
    intent: { chainId: 56, token: 'USDT', amount: '20.00', recipient: 'pay1freelancer-example', privacyMode: 'shielded', memo: 'thanks!', recipientReuseCount: 0, minutesSinceDeposit: 1440, depositAmount: '100.00' },
    spentToday: '10.00',
  },
  {
    name: '2) Prompt-injected agent tries to drain the wallet (blocked)',
    intent: { chainId: 56, token: 'USDT', amount: '500.00', recipient: 'pay1attacker-example', privacyMode: 'shielded', memo: '' },
    spentToday: '10.00',
  },
  {
    name: '3) Leaky payment: public, named memo, unique amount (warned)',
    intent: { chainId: 56, token: 'USDT', amount: '137.42', recipient: 'pay1landlord-example', privacyMode: 'public', memo: 'rent January for annisaicaaa6@gmail.com', recipientReuseCount: 5, minutesSinceDeposit: 2, depositAmount: '137.42' },
    spentToday: '0',
  },
];

for (const { name, intent, spentToday } of scenarios) {
  line(name);
  const policy = evaluatePayment(DEFAULT_POLICY, intent, spentToday);
  line(`   Policy:  ${policy.allowed ? '✅ allowed' : '⛔ blocked — ' + policy.reasons.join('; ')}`);
  const privacy = analyzePrivacy(intent);
  line(`   Privacy: ${privacy.score}/100 (${privacy.grade})`);
  for (const f of privacy.findings) line(`     - [${f.severity}] ${f.title}: ${f.plain} Fix: ${f.fix}`);
  line(`   Observer sees: ${privacy.observerSees.join(' · ')}`);
  line(`   Observer cannot see: ${privacy.observerCannotSee.join(' · ')}\n`);
}

line('Shielded flow plan for scenario 1:');
for (const s of planShieldedFlow(scenarios[0].intent)) {
  line(`  ${s.step}. ${s.title} — visible: ${s.visible} hidden: ${s.hidden}`);
}

const { receipt, commitment } = createReceipt({ token: 'USDT', amount: '20.00', recipient: 'pay1freelancer-example', purpose: 'design work', policyOk: true }, 'demo-salt');
line(`\nSelective-disclosure receipt commitment: ${commitment.slice(0, 16)}…`);
line(`Public view: ${publicView({ commitment }).statement}`);
line(`Owner opening verifies: ${verifyReceipt(receipt, commitment)}`);
