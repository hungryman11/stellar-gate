"use client";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui";
import type { AuditEntry } from "@/lib/types";

export default function AuditPage() {
  const [audit, setAudit] = useState<AuditEntry[] | null>(null);
  useEffect(() => {
    fetch("/api/audit").then((r) => r.json()).then((d) => setAudit(d.audit));
  }, []);
  return (
    <div>
      <h1 className="text-2xl font-bold">Audit log</h1>
      <p className="mt-2 text-sm text-slate-400">Every gate decision, approval, release and refund — including blocked attempts that submitted no transaction.</p>
      <Card className="mt-6">
        {!audit ? <p className="text-sm text-slate-400">Loading…</p> : (
          <ul className="divide-y divide-line">
            {audit.map((a) => (
              <li key={a.id} className="py-3 text-sm">
                <span className="font-mono text-xs text-accent">{a.action}</span>{" "}
                <span className="text-slate-500">{new Date(a.at).toLocaleString()}</span>
                <p className="mt-1 break-all text-slate-300">{a.detail}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
