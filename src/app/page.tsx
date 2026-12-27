import Link from "next/link";

const steps = [
  ["1. Fund escrow", "Payer locks a cross-border payment in escrow with purpose, corridor and amount in XLM."],
  ["2. Screen both parties", "KYC status and sanctions/PEP screening run for payer and payee before anything can move."],
  ["3. Gate decides", "Release is impossible until both parties are KYC-approved and screening-clear. Blocked attempts submit no Stellar transaction and are audit-logged."],
  ["4. Release or refund", "Approved escrows release to the payee on Stellar; blocked or abandoned escrows refund to the payer. Every step leaves an audit trail with the transaction hash."],
];

export default function Home() {
  return (
    <div>
      <section className="py-10 text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-accent">Stellar Hacks: Full Orbit</p>
        <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-bold leading-tight md:text-5xl">
          Compliance before release. Cross-border escrow that cannot pay the wrong person.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-slate-300">
          StellarGate holds cross-border payments in escrow and releases them on Stellar only after KYC and
          sanctions/PEP screening pass for both parties. Built for African freelancers, remote teams and the
          fintechs paying them — where a payment released before compliance clears is a licence risk, not a feature.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/dashboard/escrows" className="rounded-md bg-accent px-5 py-2.5 font-semibold text-ink hover:brightness-110">
            Open escrow dashboard
          </Link>
          <Link href="/dashboard/audit" className="rounded-md border border-line bg-panel2 px-5 py-2.5 text-slate-200 hover:border-accent/60">
            View audit log
          </Link>
        </div>
      </section>
      <section className="grid gap-4 md:grid-cols-2">
        {steps.map(([title, body]) => (
          <div key={title} className="rounded-xl border border-line bg-panel p-5">
            <h2 className="font-semibold text-accent">{title}</h2>
            <p className="mt-2 text-sm text-slate-300">{body}</p>
          </div>
        ))}
      </section>
      <section className="mt-8 rounded-xl border border-line bg-panel p-5 text-sm text-slate-300">
        <h2 className="font-semibold text-slate-100">Judge script (2 minutes)</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>Dashboard → Reset demo data.</li>
          <li>Escrow SG-2026-002 → try Release: blocked, flagged payee, no transaction submitted.</li>
          <li>Escrow SG-2026-001 → run screening, approve payee, then Release: succeeds with tx hash.</li>
          <li>Escrow SG-2026-003 → Refund path back to payer.</li>
          <li>Audit log: every block, approval, release and refund recorded in order.</li>
        </ol>
      </section>
    </div>
  );
}
