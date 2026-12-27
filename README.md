# StellarGate by GAITECH — compliance before release

Compliance-gated cross-border payment escrow on Stellar, built for **Stellar Hacks: Full Orbit** (DoraHacks, submissions close **29 Dec 2026 21:00 WAT**).

Cross-border payments are too often released before compliance clears. StellarGate holds a payment in escrow and makes release **impossible** until both payer and payee are KYC-approved and sanctions/PEP screening is clear. Blocked release attempts submit no Stellar transaction and are audit-logged. Approved escrows release to the payee; blocked/abandoned escrows refund to the payer. Every decision leaves an audit trail with the transaction hash.

Target users: African freelancers, remote teams, and the fintechs paying them across corridors like NG → GH and NG → KE.

## Honest mock disclosure

- **KYC and sanctions/PEP screening are mocked** (deterministic demo logic, fictional parties). Production would integrate a real KYC/screening provider.
- **Stellar adapter defaults to mock mode**: deterministic fake tx hashes, zero network calls, no keys.
- **Testnet mode is real code** (`src/lib/adapters/stellar.ts`, `@stellar/stellar-sdk` + Horizon testnet) but only activates when the operator configures testnet env vars. It never generates keypairs, never calls Friendbot, and refuses non-testnet Horizon URLs / mainnet.
- Demo state is in-memory and resets on restart/redeploy. Fictional data only; no real funds, no secrets in repo.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
```

## Judge script (2 minutes)

1. Dashboard → **Reset demo data**. Adapter mode shows `mock`.
2. Escrow **SG-2026-002** (payee screening flagged 87%) → **Release to payee**: blocked with reasons, no transaction submitted, attempt audit-logged. Approving the flagged payee is also refused.
3. Escrow **SG-2026-001** → **Run screening** → **Approve payee KYC** → **Release to payee**: succeeds, tx hash recorded.
4. Escrow **SG-2026-003** → **Refund to payer**: refund path with tx hash.
5. **Audit log**: seed, block, screening, approval, release, refund in order.

## Enabling Stellar testnet (operator only)

Only after explicit approval to create testnet keypairs:

1. Create/fund testnet accounts (escrow, payer, payee) via Friendbot — testnet XLM has no value.
2. Set env (server-side only, never commit): `STELLAR_MODE=testnet`, `STELLAR_ESCROW_SECRET`, `STELLAR_PAYEE_ADDRESS`, `STELLAR_PAYER_ADDRESS` (see `.env.example`).
3. Run the judge script: release and refund now submit real testnet payments; audit log records tx hashes and stellar.expert testnet explorer links.
4. Paste release + refund tx hashes into this README and the DoraHacks BUIDL.

### On-chain evidence

- Release tx (250 XLM testnet, SG-2026-001): [`7db060b5e86df14e57172361c4aaade1fdd853d87b05c1dc9140b9e1a64c0a22`](https://stellar.expert/explorer/testnet/tx/7db060b5e86df14e57172361c4aaade1fdd853d87b05c1dc9140b9e1a64c0a22)
- Refund tx (120 XLM testnet, SG-2026-003): [`7b95fd0622fddff3f424e4adb861e7007025bb739c7e78bf6a31a6f6c0216f9f`](https://stellar.expert/explorer/testnet/tx/7b95fd0622fddff3f424e4adb861e7007025bb739c7e78bf6a31a6f6c0216f9f)
- Escrow testnet account: `GDMIHTFVJEUBTV4H4Y5K2Z3XXPF46V6WN7GSVWFNTV753J6NDMVNQ6TN` (Friendbot-funded, valueless testnet XLM only)
- Blocked case: evidenced by audit log + absence of any tx (by design).

## Architecture

- Next.js App Router + TypeScript + Tailwind (reuses GAITECH hackathon shell patterns).
- `src/lib/store.ts` — escrow state, compliance gate (`gateCheck`), screening/KYC workflow, audit log.
- `src/lib/adapters/stellar.ts` — mock/testnet adapter; gate runs before any adapter call.
- API: `GET/POST /api/escrows`, `POST /api/escrows/[id]/action` (`screen`, `approve_payer`, `approve_payee`, `release`, `refund`), `GET /api/audit`, `POST /api/demo/reset`.

## Submission checklist (Stellar Full Orbit)

- [x] Isaac approves testnet keypair creation (testnet only, no real funds)
- [x] Testnet run: release + refund tx hashes captured, explorer links verified
- [x] Public GitHub repo pushed (no secrets; `.env.example` placeholders only)
- [x] Live demo deployed in testnet mode; testnet hashes in README
- [ ] DoraHacks BUIDL submitted before 29 Dec 2026 21:00 WAT: repo link, live link, tx hashes, this README's judge script
- [ ] Optional 2-minute demo video
- [ ] Only if a prize is won: Didit ID check, W-8BEN, Stellar payout address Isaac controls — within 14 days of notice
