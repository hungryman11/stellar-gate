"use client";
import { use, useEffect, useState } from "react";
import { Button, Card, RiskBadge, StatusBadge } from "@/components/ui";
import type { Escrow, Party } from "@/lib/types";

function PartyCard({ title, party }: { title: string; party: Party }) {
  return (
    <Card>
      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">{title}</h3>
      <p className="mt-2 font-semibold">{party.name}</p>
      <p className="text-sm text-slate-400">{party.country} · <RiskBadge risk={party.risk} /></p>
      <ul className="mt-3 space-y-1 text-sm">
        <li>KYC: <span className={party.kycStatus === "approved" ? "text-emerald-300" : "text-amber-300"}>{party.kycStatus}</span></li>
        <li>Sanctions/PEP screening:{" "}
          <span className={party.screening === "clear" ? "text-emerald-300" : party.screening === "flagged" ? "text-red-300" : "text-amber-300"}>
            {party.screening}{party.screeningMatchPct != null ? ` (${party.screeningMatchPct}% match)` : ""}
          </span>
        </li>
        <li>Stellar address: {party.stellarAddress ? <span className="break-all">{party.stellarAddress}</span> : <span className="text-slate-500">not set (mock mode)</span>}</li>
      </ul>
    </Card>
  );
}

export default function EscrowDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [escrow, setEscrow] = useState<Escrow | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const r = await fetch("/api/escrows");
    const d = await r.json();
    setEscrow(d.escrows.find((e: Escrow) => e.id === id) || null);
  };
  useEffect(() => { load(); }, [id]);

  const act = async (action: string) => {
    setBusy(true);
    const r = await fetch(`/api/escrows/${id}/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const d = await r.json();
    if (d.error) setMsg(d.error);
    else if (action === "release") setMsg(`Released via Stellar ${d.mode}. Tx ${d.txHash}${d.mode === "mock" ? " (mock hash — no network call)" : ""}`);
    else if (action === "refund") setMsg(`Refunded via Stellar ${d.mode}. Tx ${d.txHash}${d.mode === "mock" ? " (mock hash — no network call)" : ""}`);
    else setMsg("Done. Gate state updated.");
    await load();
    setBusy(false);
  };

  if (!escrow) return <p className="text-slate-400">Loading escrow…</p>;
  const terminal = escrow.status === "released" || escrow.status === "refunded";

  return (
    <div>
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold">{escrow.reference}</h1>
        <StatusBadge status={escrow.status} />
      </div>
      <p className="mt-2 text-slate-300">{escrow.amountXlm} XLM · {escrow.corridor} · {escrow.purpose} · adapter: {escrow.adapterMode}</p>
      {escrow.blockReason ? <p className="mt-2 rounded-md border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">Gate block: {escrow.blockReason}</p> : null}
      {escrow.releaseTxHash ? <p className="mt-2 break-all text-sm text-emerald-300">Release tx: {escrow.releaseTxHash}</p> : null}
      {escrow.refundTxHash ? <p className="mt-2 break-all text-sm text-slate-300">Refund tx: {escrow.refundTxHash}</p> : null}

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <PartyCard title="Payer" party={escrow.payer} />
        <PartyCard title="Payee" party={escrow.payee} />
      </div>

      <Card className="mt-6">
        <h2 className="font-semibold">Compliance gate actions</h2>
        <p className="mt-1 text-sm text-slate-400">Release requires both parties KYC-approved with clear screening. Trying early proves the gate: blocked, audit-logged, no Stellar transaction submitted.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="ghost" disabled={busy || terminal} onClick={() => act("screen")}>Run screening</Button>
          <Button variant="ghost" disabled={busy || terminal} onClick={() => act("approve_payer")}>Approve payer KYC</Button>
          <Button variant="ghost" disabled={busy || terminal} onClick={() => act("approve_payee")}>Approve payee KYC</Button>
          <Button disabled={busy || terminal} onClick={() => act("release")}>Release to payee</Button>
          <Button variant="danger" disabled={busy || terminal} onClick={() => act("refund")}>Refund to payer</Button>
        </div>
        {msg ? <p className="mt-4 break-all rounded-md border border-line bg-panel2 p-3 text-sm">{msg}</p> : null}
      </Card>
    </div>
  );
}
