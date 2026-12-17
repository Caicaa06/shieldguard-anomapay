// Spending-policy guardrail for an AI agent that pays privately.
// Adapted honestly from OrbitPay Guard (Stellar, same author): the idea
// "check policy BEFORE signing" is reused; this code is new and BSC/AnomaPay-shaped.
// Amounts are decimal strings, compared as integer micro-units (6 dp) — never floats.

export function toMicro(amount) {
  if (typeof amount !== 'string' || !/^\d+(\.\d{1,6})?$/.test(amount)) {
    throw new Error(`invalid amount: ${amount}`);
  }
  const [whole, frac = ''] = amount.split('.');
  return BigInt(whole) * 1_000_000n + BigInt(frac.padEnd(6, '0'));
}

export const DEFAULT_POLICY = Object.freeze({
  chainId: 56, // BNB Smart Chain
  maxPerTx: '25.00',
  dailyCap: '60.00',
  allowedTokens: ['USDT', 'USDC'],
  allowedRecipients: [], // empty = any recipient, caps still apply
  requireShielded: true, // agent must not fall back to a public transfer
});

/**
 * @param policy  spending policy (see DEFAULT_POLICY)
 * @param intent  {chainId, token, amount, recipient, privacyMode: 'shielded'|'public', memo?}
 * @param spentToday decimal string already spent today
 * @returns {{allowed:boolean, reasons:string[]}}
 */
export function evaluatePayment(policy, intent, spentToday = '0') {
  const reasons = [];
  let amount;
  try { amount = toMicro(intent.amount); } catch { return { allowed: false, reasons: ['amount is not a valid decimal string'] }; }
  if (amount <= 0n) reasons.push('amount must be greater than zero');
  if (intent.chainId !== policy.chainId) reasons.push(`chain ${intent.chainId} is not the allowed chain ${policy.chainId} (BNB Smart Chain)`);
  if (!policy.allowedTokens.includes(intent.token)) reasons.push(`token ${intent.token} is not in the allowlist [${policy.allowedTokens.join(', ')}]`);
  if (amount > toMicro(policy.maxPerTx)) reasons.push(`amount ${intent.amount} exceeds per-transaction cap ${policy.maxPerTx}`);
  if (toMicro(spentToday) + amount > toMicro(policy.dailyCap)) reasons.push(`daily cap ${policy.dailyCap} would be exceeded (already spent ${spentToday})`);
  if (policy.allowedRecipients.length && !policy.allowedRecipients.includes(intent.recipient)) {
    reasons.push('recipient is not in the allowlist');
  }
  if (policy.requireShielded && intent.privacyMode !== 'shielded') {
    reasons.push('policy requires a shielded (AnomaPay) transfer; public transfer refused');
  }
  if (!intent.recipient || typeof intent.recipient !== 'string' || intent.recipient.length < 8) {
    reasons.push('recipient pay address looks missing or truncated');
  }
  return { allowed: reasons.length === 0, reasons };
}
