"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Button, Card, StatusBadge } from "@/components/ui";
import type { Escrow } from "@/lib/types";

export default function Dashboard() {
  const [escrows, setEscrows] = useState<Escrow[] | null>(null);
  const [adapter, setAdapter] = useState<{ mode: string; warning: string | null } | null>(null);
  const [msg, setMsg] = useState("");

  const load = async () => {
    const r = await fetch("/api/escrows");
    const d = await r.json();
    setEscrows(d.escrows);
    setAdapter(d.adapter);
  };
  useEffect(() => { load(); }, []);

  const reset = async () => {
    await fetch("/api/demo/reset", { method: "POST" });
    setMsg("Demo data reset.");
    load();
  };

  const total = escrows?.reduce((s, e) => s + e.amountXlm, 0) ?? 0;
  const released = escrows?.filter((e) => e.status === "released").length ?? 0;
  const blocked = escrows?.filter((e) => e.status === "blocked").length ?? 0;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Escrow operations</h1>
        <Button variant="ghost" onClick={reset}>Reset demo data</Button>
      </div>
      <p className="mt-2 text-sm text-slate-400">
        Stellar adapter mode:{" "}
        <span className="font-semibold text-accent">{adapter ? adapter.mode : "loading…"}</span>
        {adapter?.mode === "mock" ? " — deterministic mock hashes, no network calls, no keys." : " — Stellar testnet via Horizon."}
        {adapter?.warning ? <span className="text-amber-300"> {adapter.warning}</span> : null}
      </p>
      {msg ? <p className="mt-2 text-sm text-emerald-300">{msg}</p> : null}
      <div className="mt-6 grid gap-4 md:grid-cols-4">
        <Card><p className="text-xs uppercase text-slate-400">Escrows</p><p className="mt-1 text-3xl font-bold">{escrows ? escrows.length : "…"}</p></Card>
        <Card><p className="text-xs uppercase text-slate-400">Total escrowed</p><p className="mt-1 text-3xl font-bold">{escrows ? `${total} XLM` : "…"}</p></Card>
        <Card><p className="text-xs uppercase text-slate-400">Released</p><p className="mt-1 text-3xl font-bold">{escrows ? released : "…"}</p></Card>
        <Card><p className="text-xs uppercase text-slate-400">Gate-blocked</p><p className="mt-1 text-3xl font-bold">{escrows ? blocked : "…"}</p></Card>
      </div>
      <Card className="mt-6">
        <h2 className="font-semibold">Latest escrows</h2>
        {!escrows ? <p className="mt-3 text-sm text-slate-400">Loading…</p> : (
          <ul className="mt-3 divide-y divide-line">
            {escrows.map((e) => (
              <li key={e.id} className="flex items-center justify-between py-3 text-sm">
                <Link href={`/dashboard/escrows/${e.id}`} className="hover:text-accent">
                  {e.reference} · {e.payer.name} → {e.payee.name} · {e.amountXlm} XLM · {e.corridor}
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
