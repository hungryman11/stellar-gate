import "./globals.css";
import Link from "next/link";

export const metadata = {
  title: "StellarGate — Compliance before release",
  description: "Compliance-gated cross-border payment escrow on Stellar. KYC and sanctions screening must pass before any payment releases.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="border-b border-line">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
            <Link href="/" className="text-lg font-bold tracking-tight">
              StellarGate <span className="text-accent">by GAITECH</span>
            </Link>
            <nav className="flex gap-4 text-sm text-slate-300">
              <Link href="/dashboard" className="hover:text-accent">Dashboard</Link>
              <Link href="/dashboard/escrows" className="hover:text-accent">Escrows</Link>
              <Link href="/dashboard/audit" className="hover:text-accent">Audit log</Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="border-t border-line py-6 text-center text-xs text-slate-500">
          Demo with fictional data. Stellar adapter runs in mock mode until testnet keys are configured by the operator. No real funds move.
        </footer>
      </body>
    </html>
  );
}
