# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two audiences weighted equally:

- **Patients and families in Pakistan** who keep their medical history as loose paper: prescriptions, lab reports and visit notes, often handwritten, carried in bags from clinic to clinic. Many are older or not confident with technology and use the app on a phone. Their job: keep everything in one place, find an answer about their own history, and show it to a new doctor.
- **Hackathon judges** evaluating the prototype in a short guided walkthrough (the `/demo` judges' guide: timeline, scan, ask Sehat AI, approve a share, open the doctor view, revoke, privacy).

Secondary: **doctors** who open a shared QR link in a normal phone browser with no account, and **verified doctors** who submit entries for the patient to review. An **admin** verifies doctors.

## Product Purpose

SehatVault turns a patient's paper medical history into one private, searchable timeline that the patient controls. Users photograph a document, review what the AI extracted, ask questions answered only from their own records with citations back to the originals, and share chosen records with a doctor through a QR link that expires or can be revoked. Success: a patient walks into a new clinic and the doctor sees the right history in seconds, and the patient never loses a paper again.

## Positioning

The patient, not the clinic, holds the record. Answers are grounded only in the patient's own uploaded papers with a visible source for every fact, and every share is time-limited, revocable and logged, with integrity proofs (hashes and share state, never medical data) anchored on Avalanche Fuji.

## Operating Context

- Phone first, often in a clinic waiting room or at a doctor's desk; the doctor scans a QR code with the phone camera.
- Source material is messy: handwritten prescriptions, printed lab reports, discharge summaries.
- AI answers may be in English, Urdu or Roman Urdu, matching the user.
- Demo walkthrough for judges using a fictional sample patient, Ayesha Khan.

## Capabilities and Constraints

- Next.js 15 (App Router), React 19, Tailwind CSS v4, TypeScript; Supabase auth (email/password and Google), Postgres and private storage; Gemini 2.5 Flash for extraction and answers; viem and a Solidity contract on Avalanche Fuji.
- Routes: landing `/`, `/login`, `/reset-password`, `/demo`, `/privacy`, app screens `/dashboard`, `/upload` (Scan), `/timeline`, `/agent` (Sehat AI), `/share`, doctor view `/s/[token]`, `/doctor/register`, `/admin/doctors`.
- Prototype on testnet with sample data only; not a medical device and not medical advice. Sehat AI never diagnoses or recommends treatment.
- The patient must approve every share; the AI can only propose one.
- Terminology: "Sehat AI", "Scan", "Timeline", "Share", "records", "papers".

## Brand Commitments

- Name and wordmark: **SehatVault** ("Sehat" means health in Urdu).
- Voice: plain, warm, reassuring words a non-technical patient understands ("papers", "Take a photo", "The link closes by itself"). No jargon, no hype.
- Visual commitments the user made binding for this restyle: their hackathon kit (palette Merino `#F1F1EC`, Kangaroo `#D0C7B3`, Oyster `#939474`, Rifle Green `#43442B`, Cedar `#292728`; font Sulphur Point; Simple Line Icons) combined with the layout language of the "Health Lab" reference pin (monochrome ground, hairline cards, pill buttons, stat cards with small charts, one cool accent used only on health data).

## Evidence on Hand

- Fictional demo dataset in `scripts/demo-data.ts` (sample patient Ayesha Khan, four years of records) and sample documents in `public/demo-samples/`.
- No real users, testimonials, partner clinics, usage numbers or press. Do not invent any.

## Product Principles

1. The patient is in control: nothing is shared without their explicit approval, and every share ends.
2. Every answer shows its proof: facts link back to the original paper.
3. Plain words first: if a grandparent cannot follow a screen, it is not done.
4. Honest about being a prototype: sample data, testnet, not medical advice.
5. Fast at the doctor's desk: the share and QR flow must work in seconds on a phone.

## Accessibility & Inclusion

- WCAG 2.2 AA: text contrast at least 4.5:1, large touch targets, visible focus, no meaning by colour alone.
- Older and low-literacy users: large readable body text, short sentences, clear labels.
- Urdu content (right-to-left script) must render correctly wherever user or AI text appears.
