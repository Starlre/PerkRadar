export type Personal = { claimed: string[]; favorites: string[] };
export const STORAGE_KEY = "perkradar-personal-v1";
export const LEGACY_STORAGE_KEY = "daily-deals-personal-v1";
export const SHOW_ALL_KEY = "perkradar-show-all-v1";
export const LEGACY_SHOW_ALL_KEY = "daily-deals-show-all-v1";
export const KEYWORDS_KEY = "perkradar-keywords-v1";
export const MAX_KEYWORDS = 50;
export const MAX_KEYWORD_LENGTH = 40;
type Store = Pick<Storage, "getItem" | "setItem">;

export function normalizeKeyword(raw: string): string {
  return raw.trim().replace(/\s+/g, " ").slice(0, MAX_KEYWORD_LENGTH);
}

export function parseKeywordsInput(raw: string): string[] {
  const parts = raw.split(/[,，、;；\r\n]+/);
  return mergeKeywords([], parts);
}

export function mergeKeywords(existing: string[], incoming: string[]): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const raw of [...existing, ...incoming]) {
    if (typeof raw !== "string") continue;
    const cleaned = normalizeKeyword(raw);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length >= MAX_KEYWORDS) break;
  }
  return result;
}

export function matchedKeywords(title: string, keywords: string[]): string[] {
  if (!title || !Array.isArray(keywords) || keywords.length === 0) return [];
  const lower = title.toLowerCase();
  const hits: string[] = [];
  for (const keyword of keywords) {
    if (typeof keyword !== "string") continue;
    const cleaned = normalizeKeyword(keyword);
    if (cleaned && lower.includes(cleaned.toLowerCase())) hits.push(cleaned);
  }
  return hits;
}

export function loadPersonal(store: Store, fallback: Personal = { claimed: [], favorites: [] }): Personal {
  try {
    const current = store.getItem(STORAGE_KEY);
    const raw = current ?? store.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return fallback;
    const strings = (value: unknown): string[] => Array.isArray(value) ? value.filter((v): v is string => typeof v === "string").slice(0, 10_000) : [];
    const result = { claimed: strings(parsed.claimed), favorites: strings(parsed.favorites) };
    if (current === null) { try { store.setItem(STORAGE_KEY, JSON.stringify(result)); } catch { /* legacy stays intact */ } }
    return result;
  } catch { return fallback; }
}
export function loadShowAll(store: Store): boolean {
  try {
    const current = store.getItem(SHOW_ALL_KEY);
    const legacy = current ?? store.getItem(LEGACY_SHOW_ALL_KEY);
    if (legacy !== null && current === null) { try { store.setItem(SHOW_ALL_KEY, legacy); } catch { /* keep old key */ } }
    return legacy === null ? true : legacy === "1";
  } catch { return true; }
}
export function loadKeywords(store: Store, fallback: string[] = []): string[] {
  try {
    const raw = store.getItem(KEYWORDS_KEY);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return fallback;
    return mergeKeywords([], parsed.filter((value): value is string => typeof value === "string"));
  } catch { return fallback; }
}
export function saveKeywords(store: Store, keywords: string[]): boolean {
  try {
    store.setItem(KEYWORDS_KEY, JSON.stringify(mergeKeywords([], keywords)));
    return true;
  } catch { return false; }
}
