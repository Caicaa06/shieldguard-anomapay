// Privacy leak checker: explains, in plain language, what an on-chain
// observer can and cannot see about a planned payment. This is the
// "Onchain Privacy Made Easy" core: most users leak privacy at the edges
// (memo, unique amounts, timing, address reuse), not in the cryptography.
//
// Visibility model follows the AnomaPay docs (docs.anoma.net):
// - Shielded transfer: sender, receiver and amount are hidden from observers.
// - Shielding (mint/deposit) and unshielding (burn/withdraw): the EVM
//   address interacting with the forwarder is visible on-chain.

const PII_PATTERNS = [
  { re: /[\w.+-]+@[\w-]+\.[\w.]+/, label: 'an email address' },
  { re: /\b(invoice|salary|payroll|gaji|bonus|rent|sewa)\b/i, label: 'a word that reveals what the payment is for' },
  { re: /\+?\d[\d\s-]{8,}\d/, label: 'something that looks like a phone number' },
];

/**
 * @param intent {amount, token, recipient, privacyMode, memo?,
 *                recipientReuseCount?, minutesSinceDeposit?, depositAmount?}
 * @returns {{score:number, grade:string, findings:Array, observerSees:string[], observerCannotSee:string[]}}
 */
export function analyzePrivacy(intent) {
  const findings = [];
  let score = 100;
  const add = (points, severity, title, plain, fix) => {
    score -= points;
    findings.push({ severity, title, plain, fix });
  };

  if (intent.privacyMode !== 'shielded') {
    add(55, 'critical', 'Public transfer',
      'Anyone can see who paid whom, how much, and when — forever, on a public explorer.',
      'Use a shielded AnomaPay transfer so sender, receiver and amount stay hidden.');
  }

  const memo = intent.memo ?? '';
  for (const { re, label } of PII_PATTERNS) {
    if (re.test(memo)) {
      add(20, 'high', 'Memo leaks identity',
        `Your memo contains ${label}. A memo can undo all the privacy the shielded pool gives you.`,
        'Keep memos empty or generic ("thanks!"). Share details off-chain, encrypted.');
      break;
    }
  }
  if (memo.length > 40) {
    add(5, 'low', 'Long memo',
      'Long, specific memos are fingerprints that help observers link payments together.',
      'Shorten it, or move the detail to an encrypted channel.');
  }

  // Unique-amount fingerprint: 137.42 is far more linkable than 140.00.
  const cents = Number(String(intent.amount).split('.')[1]?.padEnd(2, '0').slice(0, 2) ?? '0');
  if (cents !== 0 && cents % 25 !== 0) {
    add(12, 'medium', 'Unique amount fingerprint',
      `An amount like ${intent.amount} is unusual. If a similar amount enters or leaves the pool nearby in time, observers can guess they are linked.`,
      'Round amounts (e.g. 140.00) blend into the crowd much better.');
  }

  if (intent.depositAmount && intent.depositAmount === intent.amount) {
    add(15, 'high', 'Deposit amount equals payment amount',
      'Shielding exactly the amount you then pay out is a classic link: same number in, same number out.',
      'Shield a round, larger amount once and pay several times from the shielded balance.');
  }

  if (typeof intent.minutesSinceDeposit === 'number' && intent.minutesSinceDeposit < 10) {
    add(10, 'medium', 'Paying immediately after shielding',
      'Shielding and paying minutes apart makes timing correlation easy for an observer.',
      'Wait, or keep a standing shielded balance so payments are not tied to a fresh deposit.');
  }

  if ((intent.recipientReuseCount ?? 0) >= 3) {
    add(8, 'medium', 'Recipient address reuse',
      'Paying the same pay address many times builds a visible pattern of your relationship, even if amounts stay hidden at the edges.',
      'Ask the recipient for a fresh pay address for sensitive payments.');
  }

  score = Math.max(0, score);
  const grade = score >= 85 ? 'Strong' : score >= 65 ? 'Okay' : score >= 40 ? 'Leaky' : 'Exposed';

  const shielded = intent.privacyMode === 'shielded';
  return {
    score,
    grade,
    findings,
    observerSees: shielded
      ? ['That a shielded-pool transaction happened', 'The deposit/withdrawal EVM addresses at the pool edges (mint/burn)', 'The pool total balance']
      : ['Sender address', 'Receiver address', 'Exact amount and token', 'Timestamp and any memo'],
    observerCannotSee: shielded
      ? ['Who sent the shielded transfer', 'Who received it', 'The amount inside the pool']
      : ['Almost nothing — a public transfer is fully visible'],
  };
}
