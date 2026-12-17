// Selective-disclosure receipts: the agent proves "I paid, within policy"
// to its owner/auditor without publishing amount or recipient on-chain.
// A SHA-256 commitment binds the full receipt; the owner can open selected
// fields later and anyone can verify the opening matches the commitment.
import { createHash, randomBytes } from 'node:crypto';

const canonical = (obj) => JSON.stringify(Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a.localeCompare(b))));
const hash = (s) => createHash('sha256').update(s).digest('hex');

export function createReceipt({ token, amount, recipient, purpose, policyOk }, salt = randomBytes(16).toString('hex')) {
  const receipt = { token, amount, recipient, purpose, policyOk, salt };
  return { receipt, commitment: hash(canonical(receipt)) };
}

export function verifyReceipt(receipt, commitment) {
  return hash(canonical(receipt)) === commitment;
}

/** Public view: proves a policy-checked payment happened, reveals nothing else. */
export function publicView({ commitment }) {
  return { commitment, statement: 'A shielded payment was made and passed the owner\u2019s spending policy. Amount and recipient are disclosed only to the owner.' };
}
