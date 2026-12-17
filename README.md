# 🛡️ ShieldGuard — Private Agent Payments, Made Easy

**BNB Chain Privacy Hackathon · AnomaPay track (“Onchain Privacy Made Easy”, $10,000 pool)**

AI agents are starting to pay people: freelancers, creators, other agents.
On a public chain every one of those payments is a permanent public record —
who got paid, how much, for what. AnomaPay's shielded pool fixes the
cryptography. ShieldGuard fixes the two things that still go wrong around it:

1. **The agent overspends.** A buggy loop or a prompt-injected agent drains
   the wallet one “small” payment at a time.
2. **The human leaks privacy at the edges.** A memo with an email address,
   a unique amount like 137.42, paying two minutes after shielding — each
   one quietly undoes the shielded pool.

ShieldGuard sits in front of the payment and checks both, in plain language,
**before anything is signed**.

## Run it (30 seconds, no wallet, no funds, no network)

Requires Node 20+. Zero dependencies.

```bash
npm run demo     # three scenarios: good payment, blocked drain, leaky payment
npm test         # 10 unit tests
npm run serve    # interactive demo page at http://localhost:4173
```

The demo page (`public/index.html`) is a single self-contained file — it can
be hosted as-is (e.g. GitHub Pages) as the submission's app website.

## What it does

- **`src/policy.js`** — spending guardrail: per-transaction cap, daily cap,
  token allowlist, recipient allowlist, chain pin (BNB Smart Chain, 56),
  and *shielded-only* enforcement (the agent may not fall back to a public
  transfer). Amounts compared as integer micro-units, never floats.
  The “check policy before signing” concept is adapted from the author's
  earlier OrbitPay Guard (Stellar); this implementation is new.
- **`src/privacy.js`** — privacy leak checker: scores a planned payment
  0–100 and explains each leak in plain language (public mode, PII in memo
  incl. Indonesian keywords, unique-amount fingerprint, deposit=payment
  amount linkage, timing correlation, recipient reuse), plus an explicit
  “observer sees / cannot see” list.
- **`src/planner.js`** — shielded-flow planner: mint → transfer → burn with
  a visibility note and tip per step, so first-time users know what is
  public before they sign. Terminology follows
  [docs.anoma.net/transfers](https://docs.anoma.net/transfers).
- **`src/receipt.js`** — selective-disclosure receipts: a SHA-256 commitment
  proves “a policy-checked shielded payment happened” publicly, while amount
  and recipient are opened only to the owner/auditor.
- **`src/anomapay-adapter.js`** — honest integration stub (see below).

## Honest scope — what is real, what is not

- ✅ Working, tested: policy engine, privacy checker, planner, receipts,
  CLI demo, interactive web demo.
- ❌ **No real funds move, and no live shielded transaction is claimed.**
  AnomaPay V1 is live on BNB Smart Chain mainnet
  ([docs.anoma.net](https://docs.anoma.net/anoma-pay-introduction)); wiring
  `@anomaorg/anoma-app-sdk` (`TransferBuilder` + `TransferBackendClient`)
  behind the policy/privacy checks is the documented next step, and the
  adapter deliberately throws instead of pretending.
- 🤖 **LLM-assisted build**, disclosed as the AnomaPay track explicitly
  welcomes: “Technical builds, LLM-assisted projects and non-code entries
  are welcome.” Built by Caicaa06 with an AI assistant (Sunny).

## Why this fits “Onchain Privacy Made Easy”

Most privacy tools answer “is it encrypted?”. Users actually ask “what can
people see about *my* payment, and am I about to mess it up?”. ShieldGuard
answers that in one screen, for humans and for the agents paying on their
behalf — and refuses, rather than warns, when the agent would overspend or
go public.

## Roadmap

1. Wire `@anomaorg/anoma-app-sdk` behind the checks (mainnet, user-signed).
2. Fresh-pay-address helper + standing shielded-balance reminders.
3. Indonesian/English bilingual explanations (the author's community first).
4. Agent framework plugins (pay-per-API-call with shielded settlement).

## License

MIT
