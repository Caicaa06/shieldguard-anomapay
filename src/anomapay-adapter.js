// AnomaPay integration adapter — HONEST STUB.
// The real flow uses @anomaorg/anoma-app-sdk (TransferBuilder,
// TransferBackendClient, ParametersDraftResolver — see docs.anoma.net/transfers)
// and moves real ERC-20 funds on BNB Smart Chain mainnet. This hackathon
// demo deliberately never touches real funds, so executeShieldedTransfer()
// refuses to run. Wiring the SDK is the documented next step; the policy,
// privacy and planner layers in front of it are fully working today.

export async function executeShieldedTransfer() {
  throw new Error(
    'Refusing: ShieldGuard demo never moves real funds. ' +
    'Production wiring = @anomaorg/anoma-app-sdk TransferBuilder + TransferBackendClient.transfer(), ' +
    'called only after evaluatePayment() and analyzePrivacy() pass.',
  );
}

export const INTEGRATION_NOTES = [
  'SDK: @anomaorg/anoma-app-sdk (docs.anoma.net/transfers)',
  'Ops: mint (EVM -> shielded pool, Permit2), transfer (shielded -> shielded), burn (pool -> EVM)',
  'AnomaPay V1 is live on BNB Smart Chain per docs.anoma.net/anoma-pay-introduction',
  'No testnet shielded pool was used in this demo; nothing here claims a live shielded transaction',
];
