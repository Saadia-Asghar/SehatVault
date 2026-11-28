/**
 * Citation checks for Sehat AI answers and consultation briefs.
 *
 * Every factual sentence must carry at least one `[rec:<uuid>]` citation. Lines that only
 * structure the text (section headings, "Here is what I found:"), questions, and the
 * "discuss this with your doctor" reminder carry no facts and need no citation.
 */

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}";
const CITATION_SOURCE = `\\[rec:(${UUID})\\]`;
const CITATION_NON_CAPTURING = `\\[rec:${UUID}\\]`;
const SENTENCE_END = "[.!?؟۔]";

/** Abbreviations whose trailing full stop does not end a sentence. */
const ABBREVIATIONS = ["Dr", "Mr", "Mrs", "Ms", "Prof", "St", "No", "vs", "approx", "e\\.g", "i\\.e"];
/** Longest line (in words) that may be read as an uncited section heading. */
const MAX_HEADING_WORDS = 6;

const BULLET = /^(?:[-*•–]|\d+[.)])\s+/u;
const QUESTION = /[?؟]$/u;
const HAS_DIGIT = /\p{Nd}/u;
const ENDS_SENTENCE = new RegExp(`${SENTENCE_END}$`, "u");
const DOCTOR_REMINDER = /discuss (?:(?:this|these|it|them|that) )?with your doctor|ڈاکٹر سے (?:مشورہ|بات)/iu;
/** A citation run that follows sentence punctuation, e.g. `was on 2025-03-02. [rec:…]`. */
const TRAILING_CITATIONS = new RegExp(`(${SENTENCE_END})((?:\\s*${CITATION_NON_CAPTURING})+)`, "giu");
const SENTENCE_BREAK = new RegExp(`(?<=${SENTENCE_END})(?<!\\b(?:${ABBREVIATIONS.join("|")})\\.)\\s+`, "iu");

export function citationIds(text: string): string[] {
  return [...text.matchAll(new RegExp(CITATION_SOURCE, "gi"))].map((match) => match[1].toLowerCase());
}

/** Moves citations written after the full stop to before it, so they stay with their sentence. */
function attachTrailingCitations(line: string): string {
  return line.replace(TRAILING_CITATIONS, (_match, mark: string, citations: string) => `${citations}${mark}`);
}

/** Headings and intro lines: no numbers, and either end in a colon or are short non-bullet phrases. */
function isStructuralLine(line: string, isBullet: boolean): boolean {
  if (HAS_DIGIT.test(line)) return false;
  if (line.endsWith(":")) return true;
  return !isBullet && !ENDS_SENTENCE.test(line) && line.split(/\s+/u).length <= MAX_HEADING_WORDS;
}

function isExemptSentence(sentence: string): boolean {
  return QUESTION.test(sentence) || DOCTOR_REMINDER.test(sentence);
}

function isLineCited(rawLine: string): boolean {
  const isBullet = BULLET.test(rawLine);
  const line = rawLine.replace(BULLET, "").trim();
  if (!line) return true;
  if (citationIds(line).length === 0 && isStructuralLine(line, isBullet)) return true;
  return attachTrailingCitations(line)
    .split(SENTENCE_BREAK)
    .map((sentence) => sentence.trim())
    .filter(Boolean)
    .every((sentence) => citationIds(sentence).length > 0 || isExemptSentence(sentence));
}

/**
 * True when every factual sentence in `text` cites a record, the text cites at least one
 * record, and (when `allowedIds` is given) every cited id is in that set.
 */
export function isFullyCited(text: string, allowedIds?: ReadonlySet<string>): boolean {
  const ids = citationIds(text);
  if (ids.length === 0) return false;
  if (allowedIds && ids.some((id) => !allowedIds.has(id))) return false;
  return text.trim().split(/\n+/u).every((line) => isLineCited(line.trim()));
}
