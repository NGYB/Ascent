/**
 * Deterministic extractor for concise key points from raw job descriptions.
 * Keeps Smart Job Radar cards scannable (under one screen) while preserving
 * the full raw description for CV tailoring.
 */

const BOILERPLATE_PATTERNS = [
  /equal opportunity employer/i,
  /without regard to race/i,
  /protected veteran/i,
  /reasonable accommodation/i,
  /background check/i,
  /right to work/i,
  /e-verify/i,
  /privacy policy/i,
  /terms of service/i,
  /scam|fraudulent/i,
  /click here to apply/i,
  /by applying/i,
];

const HEADER_ONLY_PATTERN =
  /^(about (us|the (company|role|team|job))|company overview|role overview|summary|responsibilities|key responsibilities|what you['’]?ll do|requirements|qualifications|minimum qualifications|preferred qualifications|skills|benefits|what we offer|who we are|job description)[:\s]*$/i;

const PRIORITY_SIGNAL_PATTERN =
  /\b(lead|manage|build|design|develop|own|drive|define|execute|create|oversee|coordinate|establish|implement|collaborate|partner|architect|deliver|analyze|analyse|optimize|optimise|scale|strategy|roadmap|years? of|experience (with|in)|proven track|degree|bachelor|master|proficient|expertise)\b/i;

const BULLET_PREFIX_PATTERN = /^[\s]*(?:[•●▪◦‣⁃\-–—*]|\d+[.)])\s+/;

function truncateCleanly(text: string, maxChars: number): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxChars) return cleaned;
  const slice = cleaned.slice(0, maxChars - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const cutoff = lastSpace > maxChars * 0.6 ? lastSpace : slice.length;
  return `${slice.slice(0, cutoff).replace(/[,;:\s]+$/, '')}…`;
}

function cleanCandidateLine(line: string): string {
  return line
    .replace(/^[\s•●▪◦‣⁃\-–—*]+/, '')
    .replace(/^\d+[.)]\s+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isUsefulLine(line: string): boolean {
  if (line.length < 22) return false;
  if (HEADER_ONLY_PATTERN.test(line)) return false;
  if (BOILERPLATE_PATTERNS.some((re) => re.test(line))) return false;
  return true;
}

/**
 * Extracts up to `maxPoints` concise key points from a raw job description.
 * Handles both bulleted multi-line postings and dense single-paragraph text.
 */
export function extractJobKeyPoints(description: string, maxPoints = 4): string[] {
  if (!description || !description.trim()) {
    return ['No description summary available. Check the original posting for details.'];
  }

  const normalized = description
    .replace(/\r\n/g, '\n')
    .replace(/[•●▪◦‣⁃]/g, '\n• ')
    .trim();

  // 1. Try explicit line/bullet extraction first
  const parsedLines = normalized
    .split('\n')
    .map((raw) => ({
      isBullet: BULLET_PREFIX_PATTERN.test(raw),
      text: cleanCandidateLine(raw),
    }))
    .filter((item) => isUsefulLine(item.text) && item.text.length <= 220);

  // Rank explicit bullet lines with action/requirement signals highest, then other bullets, then other lines
  const tier1: string[] = [];
  const tier2: string[] = [];
  const tier3: string[] = [];

  for (const item of parsedLines) {
    if (item.isBullet && PRIORITY_SIGNAL_PATTERN.test(item.text)) {
      tier1.push(item.text);
    } else if (item.isBullet || PRIORITY_SIGNAL_PATTERN.test(item.text)) {
      tier2.push(item.text);
    } else {
      tier3.push(item.text);
    }
  }

  const combinedLines = [...tier1, ...tier2, ...tier3];
  if (combinedLines.length >= 2) {
    const deduped: string[] = [];
    const seen = new Set<string>();
    for (const item of combinedLines) {
      const key = item.toLowerCase().slice(0, 40);
      if (!seen.has(key)) {
        seen.add(key);
        deduped.push(truncateCleanly(item, 150));
      }
      if (deduped.length >= maxPoints) break;
    }
    if (deduped.length > 0) return deduped;
  }

  // 2. Fallback for dense paragraph descriptions: split by "Requirements:" / sentences
  const flatText = description.replace(/\s+/g, ' ').trim();
  const sentences = flatText
    .split(/(?<=[.!?])\s+(?=[A-Z0-9])|(?:\s*[;]\s+)/)
    .map((s) => cleanCandidateLine(s))
    .filter(isUsefulLine);

  if (sentences.length > 0) {
    // Put priority/action/requirement sentences first while keeping readable order if needed
    const scored = sentences.map((s, idx) => ({
      text: s,
      idx,
      score: (PRIORITY_SIGNAL_PATTERN.test(s) ? 2 : 0) + (idx === 0 ? 1 : 0),
    }));

    const selected = [...scored]
      .sort((a, b) => b.score - a.score || a.idx - b.idx)
      .slice(0, maxPoints)
      .sort((a, b) => a.idx - b.idx)
      .map((item) => truncateCleanly(item.text, 155));

    if (selected.length > 0) return selected;
  }

  // 3. Ultimate fallback: single clean excerpt
  return [truncateCleanly(flatText, 160)];
}
