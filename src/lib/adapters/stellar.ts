/**
 * Stellar adapter — compliance-gated escrow release/refund.
 *
 * Modes:
 * - "mock" (default): deterministic fake tx hashes, zero network calls.
 *   Used until Isaac explicitly approves testnet keypair creation.
 * - "testnet": only when STELLAR_MODE=testnet AND escrow secret +
 *   destination public addresses are provided via environment.
 *   Submits a native XLM payment on Stellar TESTNET via Horizon.
 *
 * Safety rails:
 * - This code never creates/generates keypairs and never calls Friendbot.
 * - Mainnet is refused: network passphrase is pinned to testnet and any
 *   STELLAR_HORIZON_URL pointing at public Horizon is rejected.
 * - Secret keys are read from server env only, never logged or returned.
 */
import {
  Asset,
  Horizon,
  Keypair,
  Memo,
  Networks,
  Operation,
  TransactionBuilder,
} from "@stellar/stellar-sdk";

export type AdapterMode = "mock" | "testnet";

const TESTNET_HORIZON = "https://horizon-testnet.stellar.org";

export function adapterStatus(): { mode: AdapterMode; warning: string | null } {
  const requested = (process.env.STELLAR_MODE || "mock").toLowerCase();
  if (requested !== "testnet") return { mode: "mock", warning: null };

  const horizon = process.env.STELLAR_HORIZON_URL || TESTNET_HORIZON;
  if (!horizon.includes("testnet")) {
    return { mode: "mock", warning: "Refused non-testnet Horizon URL; staying in mock mode." };
  }
  if (!process.env.STELLAR_ESCROW_SECRET) {
    return { mode: "mock", warning: "STELLAR_MODE=testnet but no escrow secret configured; staying in mock mode." };
  }
  return { mode: "testnet", warning: null };
}

function mockHash(seed: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const part = (n: number) => (n >>> 0).toString(16).padStart(8, "0");
  return (part(h1) + part(h2)).repeat(4).slice(0, 64);
}

export interface TransferResult {
  mode: AdapterMode;
  txHash: string;
  explorerUrl: string | null;
}

async function submitTestnetPayment(input: {
  destination: string;
  amountXlm: number;
  memo: string;
}): Promise<TransferResult> {
  const secret = process.env.STELLAR_ESCROW_SECRET as string;
  // Keypair.fromSecret only loads an existing secret Isaac provided via env.
  // It does not create a wallet; generation/Friendbot are intentionally absent.
  const source = Keypair.fromSecret(secret);
  const server = new Horizon.Server(process.env.STELLAR_HORIZON_URL || TESTNET_HORIZON);
  const account = await server.loadAccount(source.publicKey());
  const fee = await server.fetchBaseFee();
  const tx = new TransactionBuilder(account, {
    fee: String(fee),
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(
      Operation.payment({
        destination: input.destination,
        asset: Asset.native(),
        amount: input.amountXlm.toFixed(7),
      })
    )
    .addMemo(Memo.text(input.memo.slice(0, 28)))
    .setTimeout(180)
    .build();
  tx.sign(source);
  const res = await server.submitTransaction(tx);
  return {
    mode: "testnet",
    txHash: res.hash,
    explorerUrl: `https://stellar.expert/explorer/testnet/tx/${res.hash}`,
  };
}

export async function releaseEscrow(input: {
  escrowId: string;
  reference: string;
  amountXlm: number;
  payeeAddress: string | null;
}): Promise<TransferResult> {
  const { mode } = adapterStatus();
  if (mode === "testnet") {
    const destination = input.payeeAddress || process.env.STELLAR_PAYEE_ADDRESS;
    if (!destination) throw new Error("No payee testnet address configured for release.");
    return submitTestnetPayment({
      destination,
      amountXlm: input.amountXlm,
      memo: `SG release ${input.reference}`,
    });
  }
  return { mode: "mock", txHash: mockHash(`release-${input.escrowId}-${input.reference}`), explorerUrl: null };
}

export async function refundEscrow(input: {
  escrowId: string;
  reference: string;
  amountXlm: number;
  payerAddress: string | null;
}): Promise<TransferResult> {
  const { mode } = adapterStatus();
  if (mode === "testnet") {
    const destination = input.payerAddress || process.env.STELLAR_PAYER_ADDRESS;
    if (!destination) throw new Error("No payer testnet address configured for refund.");
    return submitTestnetPayment({
      destination,
      amountXlm: input.amountXlm,
      memo: `SG refund ${input.reference}`,
    });
  }
  return { mode: "mock", txHash: mockHash(`refund-${input.escrowId}-${input.reference}`), explorerUrl: null };
}
