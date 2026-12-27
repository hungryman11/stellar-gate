import type { AuditEntry, Escrow, Party } from "./types";
import { adapterStatus, refundEscrow, releaseEscrow } from "./adapters/stellar";

/**
 * In-memory demo store with fictional data.
 * The compliance gate is the product: release is impossible until BOTH
 * parties are KYC-approved AND sanctions/PEP screening is clear.
 * A blocked release makes no Stellar call and is audit-logged.
 */

interface Db {
  escrows: Escrow[];
  audit: AuditEntry[];
  seq: number;
}

const g = globalThis as unknown as { __stellarGateDb?: Db };

function party(p: Partial<Party> & Pick<Party, "name" | "country">): Party {
  return {
    kycStatus: "pending",
    screening: "not_run",
    screeningMatchPct: null,
    risk: "low",
    stellarAddress: null,
    ...p,
  };
}

function seed(): Db {
  const now = new Date().toISOString();
  const escrows: Escrow[] = [
    {
      id: "esc-001",
      reference: "SG-2026-001",
      payer: party({ name: "Amara O. (fictional)", country: "Nigeria", kycStatus: "approved", screening: "clear", screeningMatchPct: 4 }),
      payee: party({ name: "Kwame M. (fictional)", country: "Ghana", kycStatus: "pending", screening: "not_run" }),
      amountXlm: 250,
      purpose: "Freelance design invoice",
      corridor: "NG → GH",
      status: "funded",
      blockReason: null,
      releaseTxHash: null,
      refundTxHash: null,
      adapterMode: "mock",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "esc-002",
      reference: "SG-2026-002",
      payer: party({ name: "Zainab K. (fictional)", country: "Nigeria", kycStatus: "approved", screening: "clear", screeningMatchPct: 6 }),
      payee: party({ name: "Efua A. (fictional)", country: "Ghana", kycStatus: "pending", screening: "flagged", screeningMatchPct: 87, risk: "high" }),
      amountXlm: 480,
      purpose: "Supplier payment",
      corridor: "NG → GH",
      status: "screening",
      blockReason: null,
      releaseTxHash: null,
      refundTxHash: null,
      adapterMode: "mock",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "esc-003",
      reference: "SG-2026-003",
      payer: party({ name: "Chidi E. (fictional)", country: "Nigeria", kycStatus: "approved", screening: "clear", screeningMatchPct: 3 }),
      payee: party({ name: "Nia W. (fictional)", country: "Kenya", kycStatus: "approved", screening: "clear", screeningMatchPct: 5 }),
      amountXlm: 120,
      purpose: "Remote contractor payout",
      corridor: "NG → KE",
      status: "approved",
      blockReason: null,
      releaseTxHash: null,
      refundTxHash: null,
      adapterMode: "mock",
      createdAt: now,
      updatedAt: now,
    },
  ];
  return {
    escrows,
    audit: [
      {
        id: "aud-1",
        at: now,
        actor: "system",
        action: "demo.seeded",
        escrowId: null,
        detail: "Fictional demo escrows seeded. Adapter mode: mock (no Stellar network calls).",
      },
    ],
    seq: 100,
  };
}

function db(): Db {
  if (!g.__stellarGateDb) g.__stellarGateDb = seed();
  return g.__stellarGateDb;
}

export function resetDemo() {
  g.__stellarGateDb = seed();
  return { ok: true };
}

function audit(action: string, escrowId: string | null, detail: string, actor = "operator") {
  const d = db();
  d.audit.unshift({
    id: `aud-${++d.seq}`,
    at: new Date().toISOString(),
    actor,
    action,
    escrowId,
    detail,
  });
}

export function listEscrows() {
  return { escrows: db().escrows, adapter: adapterStatus() };
}

export function getEscrow(id: string) {
  return db().escrows.find((e) => e.id === id) || null;
}

export function listAudit() {
  return db().audit;
}

export function createEscrow(input: {
  payerName: string;
  payerCountry: string;
  payeeName: string;
  payeeCountry: string;
  amountXlm: number;
  purpose: string;
}) {
  const d = db();
  const n = ++d.seq;
  const escrow: Escrow = {
    id: `esc-${n}`,
    reference: `SG-2026-${String(n).padStart(3, "0")}`,
    payer: party({ name: `${input.payerName} (fictional)`, country: input.payerCountry }),
    payee: party({ name: `${input.payeeName} (fictional)`, country: input.payeeCountry }),
    amountXlm: input.amountXlm,
    purpose: input.purpose,
    corridor: `${input.payerCountry} → ${input.payeeCountry}`,
    status: "funded",
    blockReason: null,
    releaseTxHash: null,
    refundTxHash: null,
    adapterMode: adapterStatus().mode,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  d.escrows.unshift(escrow);
  audit("escrow.created", escrow.id, `Escrow ${escrow.reference} funded: ${escrow.amountXlm} XLM, ${escrow.corridor}, ${escrow.purpose}.`);
  return escrow;
}

/** Deterministic mock screening: flagged parties stay flagged until reviewed. */
export function runScreening(id: string) {
  const e = getEscrow(id);
  if (!e) return { error: "Escrow not found", status: 404 };
  for (const p of [e.payer, e.payee]) {
    if (p.screening === "flagged") continue;
    p.screening = "clear";
    p.screeningMatchPct = p.screeningMatchPct ?? 5;
  }
  e.status = gateCheck(e).ok ? "approved" : "screening";
  e.updatedAt = new Date().toISOString();
  audit(
    "screening.completed",
    e.id,
    `Sanctions/PEP screening (mock): payer ${e.payer.screening} (${e.payer.screeningMatchPct}%), payee ${e.payee.screening} (${e.payee.screeningMatchPct}%).`
  );
  return { escrow: e };
}

export function approveParty(id: string, which: "payer" | "payee") {
  const e = getEscrow(id);
  if (!e) return { error: "Escrow not found", status: 404 };
  const p = e[which];
  if (p.screening === "flagged") {
    audit("kyc.approval_blocked", e.id, `Cannot KYC-approve ${which} ${p.name}: screening flagged (${p.screeningMatchPct}% match). Human review required.`);
    return { error: `Cannot approve: ${which} screening is flagged (${p.screeningMatchPct}% match).`, status: 422 };
  }
  if (p.screening !== "clear") {
    return { error: `Run screening before KYC approval for ${which}.`, status: 422 };
  }
  p.kycStatus = "approved";
  e.status = gateCheck(e).ok ? "approved" : e.status;
  e.updatedAt = new Date().toISOString();
  audit("kyc.approved", e.id, `${which} ${p.name} KYC-approved after clear screening.`);
  return { escrow: e };
}

export function gateCheck(e: Escrow): { ok: boolean; reasons: string[] } {
  const reasons: string[] = [];
  for (const [label, p] of [["payer", e.payer], ["payee", e.payee]] as const) {
    if (p.kycStatus !== "approved") reasons.push(`${label} ${p.name} is not KYC-approved (${p.kycStatus})`);
    if (p.screening !== "clear")
      reasons.push(`${label} ${p.name} screening is ${p.screening}${p.screeningMatchPct != null ? ` (${p.screeningMatchPct}% match)` : ""}`);
    if (p.risk === "high") reasons.push(`${label} ${p.name} is high-risk`);
  }
  return { ok: reasons.length === 0, reasons };
}

export async function release(id: string) {
  const e = getEscrow(id);
  if (!e) return { error: "Escrow not found", status: 404 };
  if (e.status === "released" || e.status === "refunded")
    return { error: `Escrow already ${e.status}.`, status: 409 };

  const gate = gateCheck(e);
  if (!gate.ok) {
    e.status = "blocked";
    e.blockReason = gate.reasons.join("; ");
    e.updatedAt = new Date().toISOString();
    audit(
      "escrow.release_blocked",
      e.id,
      `Compliance gate blocked release of ${e.reference}: ${e.blockReason}. No Stellar transaction was submitted.`
    );
    return {
      error: `Compliance gate: release blocked. ${e.blockReason}. No Stellar transaction was submitted, and the blocked attempt has been audit-logged.`,
      status: 403,
      escrow: e,
    };
  }

  const result = await releaseEscrow({
    escrowId: e.id,
    reference: e.reference,
    amountXlm: e.amountXlm,
    payeeAddress: e.payee.stellarAddress,
  });
  e.status = "released";
  e.blockReason = null;
  e.releaseTxHash = result.txHash;
  e.adapterMode = result.mode;
  e.updatedAt = new Date().toISOString();
  audit(
    "escrow.released",
    e.id,
    `Released ${e.amountXlm} XLM to payee via Stellar ${result.mode}. Tx ${result.txHash}${result.explorerUrl ? ` (${result.explorerUrl})` : " (mock hash, no network call)"}.`
  );
  return { escrow: e, txHash: result.txHash, mode: result.mode, explorerUrl: result.explorerUrl };
}

export async function refund(id: string) {
  const e = getEscrow(id);
  if (!e) return { error: "Escrow not found", status: 404 };
  if (e.status === "released" || e.status === "refunded")
    return { error: `Escrow already ${e.status}.`, status: 409 };
  const result = await refundEscrow({
    escrowId: e.id,
    reference: e.reference,
    amountXlm: e.amountXlm,
    payerAddress: e.payer.stellarAddress,
  });
  e.status = "refunded";
  e.refundTxHash = result.txHash;
  e.adapterMode = result.mode;
  e.updatedAt = new Date().toISOString();
  audit(
    "escrow.refunded",
    e.id,
    `Refunded ${e.amountXlm} XLM to payer via Stellar ${result.mode}. Tx ${result.txHash}${result.explorerUrl ? ` (${result.explorerUrl})` : " (mock hash, no network call)"}.`
  );
  return { escrow: e, txHash: result.txHash, mode: result.mode, explorerUrl: result.explorerUrl };
}
