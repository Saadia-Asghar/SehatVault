# SehatVault

SehatVault is a health-records prototype that helps people keep prescriptions, lab reports, and visit notes together, review AI-extracted details, ask questions grounded in their own records, and share selected records with a doctor through a time-limited QR link. It is built for sample data and Avalanche Fuji; it is not medical advice.

**Live demo:** https://sehat-vault.vercel.app

**Pitch & hackathon track fit:** [docs/PITCH.md](docs/PITCH.md)

**Fuji contract:** [`0xb199d62194fdd16e9e5f6299adb10f2630cc2e53`](https://testnet.snowtrace.io/address/0xb199d62194fdd16e9e5f6299adb10f2630cc2e53)

**Try the demo:** Open the site and click **Try the demo** (also available from the login page and the demo guide). The button appears only when the server-side demo account is enabled and provisioned. The account contains fictional sample data and may be reset.

**Screenshots:** `[Add sanitized screenshots here]`

## How it works

1. Sign in with email/password or Google.
2. Upload a prescription, lab report, or other health document.
3. Gemini extracts details; review and correct uncertain fields before saving.
4. See confirmed records in the timeline and ask Sehat AI questions with citations back to source records.
5. Choose records and an expiry time to create a share. The app shows a QR code that a doctor can open in a normal browser without an account.
6. Each visit is recorded, and the patient can revoke the share at any time. Verified doctors can submit entries for patient review.

## Technology

- Next.js 15, React, TypeScript, and Tailwind CSS
- Supabase Auth, Postgres, and private Storage
- Gemini 2.5 Flash for document extraction and record-grounded answers
- Solidity, viem, and Avalanche Fuji for integrity commitments and share state
- Vitest for unit and API-route tests; fake Supabase, Gemini, and chain clients are used in tests

## Architecture and data boundaries

The browser uses Supabase for authentication and calls Next.js API routes for application data. Server routes validate the signed-in user and scope database operations to that user; the service-role key stays server-side. Postgres tables use RLS, and the app accesses them through those server routes. Uploaded files are stored in a private Supabase bucket and served through short-lived signed URLs when authorized.

| Stored off-chain in Supabase | Stored on Avalanche Fuji |
| --- | --- |
| Names, email addresses, record text, diagnoses, medicines, lab results, and original files | Opaque salted patient and doctor IDs |
| Share ownership, selected-record references, viewer names, access logs, and transaction hashes | Salted file commitments and hashes of share scope |
| Authentication and account data | Share identifiers, expiry/revocation state, and access timestamps |

No names, diagnoses, medicines, record text, or file contents are written to the blockchain. Gemini processes document images and relevant record context to provide the app's extraction and question-answering features.

## Local setup

Use Node.js 22 (the version used by CI) and npm.

1. Clone the repository and install the locked dependencies:

   ```sh
   git clone <REPOSITORY_URL>
   cd SehatVault
   npm ci
   ```

2. Create `.env.local` from `.env.example`. Fill in the required Supabase URL, anon key, service-role key, Gemini API key, a random `ID_SALT`, and a testnet-only relayer key. Never commit `.env.local`; never put a secret in a `NEXT_PUBLIC_` variable.

3. Create a Supabase project and run `supabase/schema.sql` in its SQL editor. Enable email/password sign-in and Google sign-in under Authentication. Configure the Supabase redirect URLs for `http://localhost:3000` and your deployed app URL. Configure the Google provider credentials in Supabase, not in this repository. Keep the Storage `records` bucket private.

4. Deploy the contract to Fuji:

   ```sh
   npm run contract:compile
   npm run contract:deploy
   ```

   The deploy command uses a new testnet-only wallet with Fuji AVAX for gas. Set the printed contract address as `CONTRACT_ADDRESS` and `NEXT_PUBLIC_CONTRACT_ADDRESS`. Use the same `ID_SALT` for the application, and do not change it after creating records.

5. Start the app:

   ```sh
   npm run dev
   ```

   Open `http://localhost:3000`.

6. To seed an existing account, run `npm run seed -- --email <ACCOUNT_EMAIL> --reset --no-anchor` for a local no-chain demo, or omit `--no-anchor` after configuring the Fuji contract and relayer. The reset requires typing the account email to confirm. `npm run demo:samples` regenerates four clearly marked PNG documents under `public/demo-samples/`.

### Optional demo account

Set `DEMO_MODE=true`, `DEMO_EMAIL`, and a strong `DEMO_PASSWORD` (at least 12 characters) in `.env`, then run `npm run demo:create -- --no-anchor` for a local demo without chain writes. Omit `--no-anchor` to anchor the fictional records on Fuji. The script creates or updates the demo user and replaces that account's seed records after you confirm by typing its email. Set `NEXT_PUBLIC_DEMO_EMAIL` to the same email only if the UI should identify the sample account. Keep `DEMO_EMAIL` and `DEMO_PASSWORD` server-only; only the separate UI email setting is public.

For Vercel, add the same required environment variables in project settings. Configure `DEMO_RESET_KEY` for manual resets and `CRON_SECRET` for the scheduled reset in `vercel.json`. Keep `DEMO_MODE` false or unset unless the demo account is ready. Demo endpoints return 404 when demo mode is off.

## Environment variables

| Variable | Purpose | Exposure |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Public |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase browser authentication client | Public; RLS and server authorization remain required |
| `NEXT_PUBLIC_APP_URL` | Base URL used when creating share links; falls back to request origin | Public |
| `NEXT_PUBLIC_DEMO_EMAIL` | Optional email used by the UI to identify the demo account | Public; not a credential |
| `NEXT_PUBLIC_CONTRACT_ADDRESS` | Optional Fuji explorer link on the demo guide | Public |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side Supabase admin access | Secret; server/scripts only |
| `GEMINI_API_KEY` | Gemini API access | Secret; server-side only |
| `GEMINI_MODEL` | Gemini model name; defaults to `gemini-2.5-flash` | Server-side configuration |
| `FUJI_RPC_URL` | Avalanche Fuji RPC endpoint; defaults to the public Fuji endpoint | Server-side configuration |
| `RELAYER_PRIVATE_KEY` | Fuji transaction signer | Secret; server/scripts only; use a testnet-only wallet |
| `CONTRACT_ADDRESS` | Deployed SehatVault contract address | Server-side configuration |
| `ID_SALT` | Random salt used to derive opaque on-chain IDs | Secret; server/scripts only; keep stable |
| `ADMIN_EMAILS` | Comma-separated emails allowed to administer doctor verification | Server-side configuration |
| `DEMO_MODE` | Enables demo login/reset routes only when exactly `true`; otherwise off | Server-side configuration |
| `DEMO_EMAIL` | Demo account email used by server-side demo features | Server-side configuration |
| `DEMO_PASSWORD` | Demo account password used by the demo login route | Secret; server/scripts only |
| `DEMO_RESET_KEY` | Secret for manually invoking the demo reset endpoint | Secret; server-side only |
| `CRON_SECRET` | Bearer secret used by Vercel Cron for the scheduled demo reset | Secret; server-side only |

Google OAuth provider credentials are configured in the Supabase dashboard and are not read from this app's environment.

## Checks

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run test:coverage
npm run contract:compile
npm run build
```

The GitHub Actions workflow runs the same checks. Tests use fakes and do not require production credentials.

## Known limitations

- This is a prototype on Fuji testnet. Use synthetic sample data only; it is not a medical device and does not provide medical advice.
- Gemini is an external service. Do not upload real health information to this demo.
- Anyone with an active share link can view its selected records until expiry or revocation; treat the link like a secret.
- In-memory rate limits are local to an app instance and are not a production distributed rate limiter.
- The service-role key bypasses RLS, so server route authorization and user-scoped queries are essential.
- A relayer submits chain transactions; keep it funded only with testnet AVAX and protect its key.
- Production deployment, monitoring, privacy review, and operational recovery still require work.

## License

This project is released under the MIT License. See [LICENSE](LICENSE).
