# SehatVault — why it fits BASECAMP 2026

**One line:** Your medical history in one QR — an AI agent organises your prescriptions and reports, prepares you for a doctor visit, and shares exactly what you approve, with integrity and permissions proven on Avalanche Fuji.

**Live:** https://sehat-vault.vercel.app · **Contract:** Avalanche Fuji (C-Chain, chain 43113)

## The problem
Pakistani patients carry plastic bags of prescriptions and reports from doctor to doctor. Files get lost, handwriting is unreadable, and every new doctor starts from zero. Hospital systems serve the hospital — nothing follows the patient.

## How it maps to the hackathon tracks
| Track | What SehatVault does |
|---|---|
| 🤖 **AI & Agentic AI** (primary) | Gemini vision reads printed *and handwritten* documents and flags unclear fields. Sehat AI is a tool-calling agent: it searches records, lists medicines, compares lab results, writes a **cited** visit brief, then asks the patient to approve sharing. Every step is shown on screen. |
| ⛓️ **Avalanche (mandatory)** | `SehatVault.sol` on Fuji: document fingerprints (`registerRecord`), time-limited share permissions (`createShare` / `revokeShare`), and an on-chain access log every time a doctor opens a share (`logAccess`). Users connect **MetaMask on Fuji**; gas is sponsored by a relayer so patients never need AVAX. |
| 🖼 **Digital Ownership** | The patient owns their history, not a hospital. Any edit to a stored file is detectable against its on-chain fingerprint. |
| 💡 **Open Innovation** | Healthcare continuity infrastructure that works **without** hospital adoption — patients get value on day one. |

## Scope (what is built and working)
1. Scan or upload → AI extraction → patient confirms → saved and fingerprinted on Fuji.
2. Health timeline by year, doctor, type, medicine and test.
3. Agent: *"I'm seeing a cardiologist tomorrow — prepare and share for 24 hours"* → search → brief with sources → approval → QR.
4. Doctor scans the QR: read-only view, no app or login; the visit is logged on-chain.
5. Revoke anytime → link stops working, enforced by the contract.
6. Verify a document copy → "intact" or "modified".
7. Demo account with 14 fictional records (2022–2026), responsive on phone and laptop, 188 automated tests.

## Why it is better than the usual "medical records on blockchain"
- **No medical data on-chain** — only salted hashes, random share ids, expiry and access timestamps. Many projects put records or links on a public chain; we don't.
- **Agent that acts, not a chatbot** — multi-step tool use ending in a real, approved on-chain permission.
- **AI never shares on its own** — sharing and revoking only happen from the patient's buttons.
- **Doctors need nothing** — a phone camera is enough; no wallet, no install.
- **Handles real Pakistani paperwork** — old handwritten prescriptions, with uncertainty flagged instead of guessed.
- **Honest limits** — not medical advice, sample data only, relayer-signed prototype.

## Roadmap
Patient-signed transactions from the connected wallet · family/caregiver profiles · emergency QR card · lab and clinic integrations (signed reports) · Urdu voice.
