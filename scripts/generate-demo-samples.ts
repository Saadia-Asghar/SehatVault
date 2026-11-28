import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO_RECORDS } from "./demo-data";
import { renderDocumentPng } from "./document-image";

const samples = [
  ["vitamin-d-lab.png", "demo-2022-vitamin-d-baseline"],
  ["antibiotic-prescription.png", "demo-2023-augmentin-course"],
  ["gastritis-prescription.png", "demo-2025-gastritis"],
  ["cardiology-consultation.png", "demo-2025-cardiology"],
] as const;

async function main() {
  const outputDir = fileURLToPath(new URL("../public/demo-samples/", import.meta.url));
  await mkdir(outputDir, { recursive: true });

  for (const [filename, id] of samples) {
    const record = DEMO_RECORDS.find((item) => item.id === id);
    if (!record) throw new Error(`Missing demo record ${id}`);
    await writeFile(join(outputDir, filename), await renderDocumentPng(record));
  }
  console.log(`Wrote ${samples.length} synthetic sample PNGs to public/demo-samples/.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
