"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Button, Card, StatusBadge } from "@/components/ui";
import type { Escrow } from "@/lib/types";

export default function EscrowsPage() {
  const [escrows, setEscrows] = useState<Escrow[] | null>(null);
  const [form, setForm] = useState({ payerName: "", payerCountry: "Nigeria", payeeName: "", payeeCountry: "Ghana", amountXlm: "100", purpose: "" });
  const [msg, setMsg] = useState("");

  const load = async () => {
    const r = await fetch("/api/escrows");
    setEscrows((await r.json()).escrows);
  };
  useEffect(() => { load(); }, []);

  const create = async () => {
    const r = await fetch("/api/escrows", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, amountXlm: Number(form.amountXlm) }),
    });
    const d = await r.json();
    setMsg(r.ok ? `Escrow ${d.escrow.reference} funded. Screening and KYC approval required before release.` : d.error);
    if (r.ok) load();
  };

  return (
    <div>
      <h1 className="text-2xl font-bold">Escrows</h1>
      <Card className="mt-6">
        <h2 className="font-semibold">Create escrow (fictional parties)</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div><label>Payer name</label><input value={form.payerName} onChange={(e) => setForm({ ...form, payerName: e.target.value })} placeholder="Adaeze N." /></div>
          <div><label>Payer country</label><input value={form.payerCountry} onChange={(e) => setForm({ ...form, payerCountry: e.target.value })} /></div>
          <div><label>Payee name</label><input value={form.payeeName} onChange={(e) => setForm({ ...form, payeeName: e.target.value })} placeholder="Yaw D." /></div>
          <div><label>Payee country</label><input value={form.payeeCountry} onChange={(e) => setForm({ ...form, payeeCountry: e.target.value })} /></div>
          <div><label>Amount (XLM)</label><input type="number" value={form.amountXlm} onChange={(e) => setForm({ ...form, amountXlm: e.target.value })} /></div>
          <div><label>Purpose</label><input value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} placeholder="Contractor payout" /></div>
        </div>
        <div className="mt-4"><Button onClick={create}>Fund escrow</Button></div>
        {msg ? <p className="mt-3 text-sm text-slate-300">{msg}</p> : null}
      </Card>
      <Card className="mt-6">
        {!escrows ? <p className="text-sm text-slate-400">Loading…</p> : (
          <ul className="divide-y divide-line">
            {escrows.map((e) => (
              <li key={e.id} className="flex items-center justify-between py-3 text-sm">
                <Link href={`/dashboard/escrows/${e.id}`} className="hover:text-accent">
                  {e.reference} · {e.payer.name} ({e.payer.country}) → {e.payee.name} ({e.payee.country}) · {e.amountXlm} XLM · {e.purpose}
                </Link>
                <StatusBadge status={e.status} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
