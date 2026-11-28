---
version: 1
slug: "src-components-appshell-tsx"
primary_target: "src/components/AppShell.tsx"
related_targets: ["src/app/dashboard/page.tsx","src/app/upload/page.tsx","src/app/timeline/page.tsx","src/app/agent/page.tsx","src/app/share/page.tsx","src/app/s/[token]/page.tsx"]
---

# App screens (dashboard, scan, timeline, Sehat AI, share, doctor view)

Mode: Operate. Users: patients on phones, often in a clinic; doctors opening a QR link without an account; judges following the demo guide. Tasks: add a paper, check what the AI read, browse history, ask with proof, approve and revoke a share. Constraints: every share needs the patient's approval; sample data; Urdu text must render.

## Direction contract

THESIS: The app is a quiet record sheet, monochrome working surfaces where colour appears only on health data and its proof. Refuses the teal-everything app with emoji tab icons and shadowed cards.

OWN-WORLD: Merino ground, paper surfaces on hairlines, Cedar ink, Sulphur Point at workhorse sizes, Rifle Green pill primary actions, outlined secondary pills, Simple Line Icons in navigation and chips, sea-glass data teal only on lab values, trend bars, citation chips and the active-share state.

STORY: Users always know where they are (labelled bottom navigation), see their own numbers first, and can trace every AI fact to its paper before sharing anything.

FIRST VIEWPORT: Thin top bar with the wordmark and Privacy; on the dashboard, a greeting, then a "Your health" grid of stat cards (latest HbA1c and LDL with mini bars, medicines on record, papers stored) and two pill actions (Scan a paper, Ask Sehat AI); a five-item labelled bottom navigation with line icons and a dot on the active item. Signature move: the proof chip, a teal-tinted pill that carries every cited value back to its paper.

FORM: brief-pinned (hackathon kit + Health Lab pin layout). seed:17c7d71ffbb42f0e (roll recorded; the user-pinned kit + Health Lab layout beats the roll, so the assigned direction was not adopted)

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
