import type { Content, Part } from "@google/genai";
import { ai, MODEL } from "./gemini";
import { TOOLS, runTool } from "./tools";
import { loadRecords } from "./records";
import { errorMessage, type Ctx } from "./server";

const AGENT_SYSTEM = `You are Sehat AI, a medical RECORDS assistant for one patient.
- Answer ONLY from tool results about this patient's own records. Immediately cite every factual claim with one or more exact record ids in the form [rec:<uuid>], using ids returned by tools. Never leave a fact uncited or invent ids. Keep citations unchanged in Urdu and Roman Urdu replies.
- If information is not in the records, say exactly: "I couldn't find that in your uploaded records."
- A simple greeting may be answered without a record citation.
- Never diagnose, never recommend medicines or dose changes. You may say "please discuss this with your doctor."
- For visit preparation: search relevant records (use several keywords), compare labs if useful, call generate_visit_brief,
  then call request_approval with the chosen record ids, the requested duration (default 24 hours) and the brief text.
  Never claim something was shared before approval.
- Keep answers short and clear. If the user writes Urdu or Roman Urdu, reply in the same language.`;
const NO_RECORDS_ANSWER = "I couldn't find that in your uploaded records.";
const CITATION_FAILURE_ANSWER = "I couldn't verify sources for that answer. Please try again.";
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}";
const CITATION = new RegExp(`\\[rec:(${UUID})\\]`, "gi");

export type Step = { name: string; ok: boolean; summary: string };
export type CitationSource = { id: string; date: string | null; type: string | null; doctor: string | null };
export type Approval = {
  record_ids: string[];
  duration_hours: number;
  brief: string;
  records: (CitationSource & { summary: string | null })[];
};
export type AgentResult = { steps: Step[]; answer: string; sources?: CitationSource[]; approval?: Approval };
export type ChatTurn = { role: "user" | "model"; text: string };

function citationIds(text: string): string[] {
  return [...text.matchAll(new RegExp(CITATION.source, "gi"))].map((match) => match[1].toLowerCase());
}

function isCompleteCitationText(text: string): boolean {
  const sentences = text.trim().split(/[!?؟۔]+\s*|(?<!Dr)\.\s+|\n+/iu).filter((part) => part.trim());
  return sentences.length > 0 && sentences.every((sentence) => citationIds(sentence).length > 0);
}

function isSimpleGreeting(text: string): boolean {
  return /^(?:hi|hello|hey|salaam|salam|assalamu(?:\s+alaikum)?|assalamualaikum|السلام علیکم|وعلیکم السلام)[!.\s،]*$/iu.test(text.trim());
}

function collectRecordIds(value: unknown, ids: Set<string>) {
  if (Array.isArray(value)) {
    value.forEach((item) => collectRecordIds(item, ids));
  } else if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    for (const key of ["id", "record_id"]) {
      const id = obj[key];
      if (typeof id === "string" && new RegExp(`^${UUID}$`, "i").test(id)) ids.add(id.toLowerCase());
    }
    Object.values(obj).forEach((item) => collectRecordIds(item, ids));
  }
}

function summarize(name: string, result: unknown): string {
  const obj = (result ?? {}) as Record<string, unknown>;
  if (name === "search_records") {
    const n = (obj.records as unknown[] | undefined)?.length ?? 0;
    return obj.note ? `No direct match, reviewed all ${n} records` : `Found ${n} relevant records`;
  }
  if (name === "list_medications") return `Found ${Array.isArray(result) ? result.length : 0} medication entries`;
  if (name === "compare_lab_results") return `Found ${(obj.values as unknown[] | undefined)?.length ?? 0} results`;
  if (name === "generate_visit_brief") return "Consultation brief ready";
  if (name === "verify_document") return obj.intact ? "Document intact" : "Document modified";
  return "Done";
}

async function buildApproval(ctx: Ctx, args: Record<string, unknown>): Promise<Approval> {
  const ids = Array.isArray(args.record_ids) ? args.record_ids.filter((x): x is string => typeof x === "string") : [];
  const recs = await loadRecords(ctx, ids);
  const hours = Number(args.duration_hours) || 24;
  return {
    record_ids: recs.map((r) => r.id),
    duration_hours: Math.min(168, Math.max(1, Math.round(hours))),
    brief: typeof args.brief === "string" ? args.brief : "",
    records: recs.map((r) => ({ id: r.id, date: r.doc_date, type: r.doc_type, doctor: r.doctor, summary: r.summary })),
  };
}

export async function runAgent(ctx: Ctx, message: string, history: ChatTurn[]): Promise<AgentResult> {
  const contents: Content[] = [
    ...history.slice(-10).map((h) => ({ role: h.role, parts: [{ text: h.text }] })),
    { role: "user", parts: [{ text: message }] },
  ];
  const steps: Step[] = [];
  const visibleRecordIds = new Set<string>();
  history.filter((turn) => turn.role === "model").forEach((turn) => citationIds(turn.text).forEach((id) => visibleRecordIds.add(id)));
  let citationRetryUsed = false;
  let verifiedBrief: string | null = null;

  for (let i = 0; i < 8; i++) {
    const res = await ai().models.generateContent({
      model: MODEL(),
      contents,
      config: { systemInstruction: AGENT_SYSTEM, tools: [{ functionDeclarations: TOOLS }], temperature: 0.2 },
    });
    const calls = res.functionCalls ?? [];
    const modelTurn = res.candidates?.[0]?.content;
    if (!calls.length) {
      const answer = res.text?.trim() ?? "";
      if (answer === NO_RECORDS_ANSWER || isSimpleGreeting(answer)) return { steps, answer };
      const ids = [...new Set(citationIds(answer))];
      if (
        isCompleteCitationText(answer) &&
        ids.length > 0 &&
        ids.every((id) => visibleRecordIds.has(id))
      ) {
        const records = await loadRecords(ctx, ids);
        if (records.length === ids.length) {
          return {
            steps,
            answer,
            sources: records.map((r) => ({ id: r.id, date: r.doc_date, type: r.doc_type, doctor: r.doctor })),
          };
        }
      }
      if (!citationRetryUsed) {
        citationRetryUsed = true;
        if (modelTurn) contents.push(modelTurn);
        else contents.push({ role: "model", parts: [{ text: answer }] });
        contents.push({
          role: "user",
          parts: [{
            text: `Your previous answer failed citation validation. Retry once using only records in the tool results. Cite every factual sentence with [rec:<uuid>]. If no record supports the answer, reply exactly: "${NO_RECORDS_ANSWER}".`,
          }],
        });
        continue;
      }
      return { steps, answer: CITATION_FAILURE_ANSWER };
    }

    if (modelTurn) contents.push(modelTurn);

    const responses: Part[] = [];
    for (const call of calls) {
      const name = call.name ?? "";
      const args = (call.args ?? {}) as Record<string, unknown>;
      if (name === "request_approval") {
        const approval = await buildApproval(ctx, { ...args, brief: verifiedBrief ?? "" });
        const briefIds = [...new Set(citationIds(approval.brief))];
        if (
          !verifiedBrief ||
          !isCompleteCitationText(approval.brief) ||
          briefIds.length === 0 ||
          briefIds.some((id) => !approval.record_ids.some((recordId) => recordId.toLowerCase() === id))
        ) {
          if (citationRetryUsed) return { steps, answer: CITATION_FAILURE_ANSWER };
          citationRetryUsed = true;
          steps.push({ name, ok: false, summary: "Brief citations could not be verified" });
          responses.push({
            functionResponse: {
              name,
              response: { error: "Use the generated cited brief unchanged and select all of its source records." },
            },
          });
          continue;
        }
        steps.push({ name, ok: true, summary: "Waiting for your approval" });
        return {
          steps,
          answer: "Your consultation brief is ready. Review the records below and approve to create a secure QR link.",
          approval,
        };
      }
      try {
        const result = await runTool(name, args, ctx);
        collectRecordIds(result, visibleRecordIds);
        if (
          name === "generate_visit_brief" &&
          result &&
          typeof result === "object" &&
          typeof (result as { brief?: unknown }).brief === "string"
        ) {
          verifiedBrief = (result as { brief: string }).brief;
        }
        steps.push({ name, ok: true, summary: summarize(name, result) });
        responses.push({ functionResponse: { name, response: { result } } });
      } catch (e) {
        steps.push({ name, ok: false, summary: errorMessage(e) });
        responses.push({ functionResponse: { name, response: { error: errorMessage(e) } } });
      }
    }
    contents.push({ role: "user", parts: responses });
  }
  return { steps, answer: "I stopped after several steps. Please try a more specific request." };
}
