// Shielded-flow planner: turns one payment intent into the three
// AnomaPay operations (mint -> transfer -> burn) with a plain-language
// visibility note per step, so a first-time user knows what is public
// before they sign anything. Terminology follows docs.anoma.net/transfers.

export function planShieldedFlow(intent) {
  const { amount, token } = intent;
  return [
    {
      step: 1, op: 'mint', title: `Shield ${amount} ${token}`,
      what: 'Deposit ERC-20 tokens from your BNB Smart Chain wallet into the AnomaPay shielded pool (Permit2 authorization to the forwarder contract). You receive a private resource encrypted to you.',
      visible: 'Your EVM address and the deposited amount are visible at this edge.',
      hidden: 'What you do inside the pool afterwards.',
      tip: 'Shield a round amount larger than one payment, so the deposit does not fingerprint a single payment.',
    },
    {
      step: 2, op: 'transfer', title: `Pay ${amount} ${token} privately`,
      what: 'Send from your shielded resource to a new resource encrypted to the receiver\u2019s pay address. Change is returned to you automatically if your resource is larger.',
      visible: 'Only that a shielded transaction occurred.',
      hidden: 'Sender, receiver and amount.',
      tip: 'This is the step your AI agent performs — only after the ShieldGuard policy check passes.',
    },
    {
      step: 3, op: 'burn', title: 'Receiver unshields (when they choose)',
      what: 'The receiver withdraws from the shielded pool back to an EVM wallet of their choice.',
      visible: 'The withdrawal address and amount at this edge.',
      hidden: 'Who paid them, and the path the money took inside the pool.',
      tip: 'Unshielding to a fresh address, not immediately, keeps the edges unlinkable.',
    },
  ];
}
