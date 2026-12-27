export type EscrowStatus =
  | "funded"
  | "screening"
  | "approved"
  | "blocked"
  | "released"
  | "refunded";

export type KycStatus = "not_started" | "pending" | "approved" | "rejected";
export type ScreeningStatus = "not_run" | "clear" | "flagged";
export type RiskLevel = "low" | "medium" | "high";

export interface Party {
  name: string; // fictional demo party
  country: string;
  kycStatus: KycStatus;
  screening: ScreeningStatus;
  screeningMatchPct: number | null;
  risk: RiskLevel;
  stellarAddress: string | null; // testnet public address, set only after Isaac approves keypair creation
}

export interface Escrow {
  id: string;
  reference: string;
  payer: Party;
  payee: Party;
  amountXlm: number;
  purpose: string;
  corridor: string;
  status: EscrowStatus;
  blockReason: string | null;
  releaseTxHash: string | null;
  refundTxHash: string | null;
  adapterMode: "mock" | "testnet";
  createdAt: string;
  updatedAt: string;
}

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  action: string;
  escrowId: string | null;
  detail: string;
}
