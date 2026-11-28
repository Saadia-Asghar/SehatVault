# SehatVault: agent instructions

Read these before changing anything. Product facts live in [PRODUCT.md](PRODUCT.md); the visual system lives in [DESIGN.md](DESIGN.md).

## What this is

A health-records prototype for patients in Pakistan. Users scan paper prescriptions and reports, Gemini extracts the details, Sehat AI answers questions with a citation for every fact, and the patient shares chosen records with a doctor through an expiring, revocable QR link. Integrity proofs and share state live on Avalanche Fuji; medical data never goes on-chain. Sample data only; not medical advice.

## Stack

- Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4
- Supabase: auth, Postgres with RLS, private storage (`supabase/schema.sql`)
- Gemini 2.5 Flash via `@google/genai` (`src/lib/gemini.ts`, `src/lib/agent.ts`, `src/lib/tools.ts`)
- Solidity contract on Avalanche Fuji via viem (`contracts/SehatVault.sol`, `src/lib/chain.ts`); MetaMask on the client (`src/lib/wallet.ts`)
- Vitest with fake Supabase, Gemini and chain clients (`tests/helpers/fakeSupabase.ts`)

## Commands

```sh
npm ci
npm run dev            # local app on :3000 (needs .env.local)
npm run typecheck
npm run lint
npm test               # or npm run test:coverage (CI fails under 80%)
npm run build
npm run contract:compile
```

Run typecheck, lint and tests before every commit. CI (`.github/workflows/ci.yml`) runs the same checks plus the build.

## Rules that must not break

- **The patient approves every share.** The agent has no share tool; `request_approval` only returns a proposal. Never add a path that shares without the patient pressing Approve.
- **Every AI fact cites a record.** Answers and briefs pass `isFullyCited` in `src/lib/citations.ts`; cited ids must come from tool results. Change that validator only with tests in `tests/unit/citations.test.ts`.
- **No medical data on-chain.** Only salted ids, salted file commitments, share-scope hashes, expiry and access timestamps.
- **Secrets stay server-side.** Never put a secret in a `NEXT_PUBLIC_` variable, never commit `.env*` (only `.env.example`), and keep the service-role key in server routes and scripts.
- **Validate at the boundary.** API routes parse input with Zod, call `requireUser`, and scope queries to the signed-in user.

## UI conventions

- Follow DESIGN.md: Merino ground, Cedar text, Rifle Green pill actions, Sulphur Point type, hairline cards, no nested cards, no heavy shadows.
- The sea-glass `data` colours are only for health values, trends, citation chips and the active-share state. Never for navigation, status or decoration.
- Icons: Simple Line Icons only, through `Icon` in `src/components/ui.tsx`. No emoji, no other icon set.
- Copy: short, plain words a non-technical patient understands ("papers", "Take a photo"). Urdu text must render (Nastaliq applies to `lang="ur"` / `dir="rtl"`).
- Respect reduced motion and keep text contrast at WCAG AA.

## Git

- Conventional commits: `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`.
- Work on a branch and open a pull request into `main`; teammates push to `main` too, so pull first and resolve conflicts by keeping both sides' features.
- Vercel deploys `main` automatically.
