export const TONES = ["標準", "やわらかい", "実務的", "数字を入れる"] as const;
export const LENGTHS = [28, 32, 40] as const; // 1タイトルの最大文字数
export const COUNT = 10;
export const HISTORY_MAX = 20;
export const FIELD_MAX = 100;

export type Input = { theme: string; reader: string; tone: string; maxLength: number };
export type Entry = Input & { id: string; createdAt: number; titles: string[] };

export function parseInput(value: unknown): Input | null {
  const v = (value ?? {}) as Record<string, unknown>;
  const theme = typeof v.theme === "string" ? v.theme.trim() : "";
  const reader = typeof v.reader === "string" ? v.reader.trim() : "";
  if (!theme || !reader || theme.length > FIELD_MAX || reader.length > FIELD_MAX) return null;
  if (!(TONES as readonly unknown[]).includes(v.tone)) return null;
  if (!(LENGTHS as readonly unknown[]).includes(v.maxLength)) return null;
  return { theme, reader, tone: v.tone as string, maxLength: v.maxLength as number };
}

// 全角半角・大文字小文字・空白・記号の違いは同じタイトルとみなす
const key = (title: string) => title.normalize("NFKC").toLowerCase().replace(/[\p{P}\p{S}\s]/gu, "");

export function collect(current: string[], candidates: string[], maxLength: number): string[] {
  const out = [...current];
  const seen = new Set(out.map(key));
  for (const raw of candidates) {
    const title = raw.trim();
    if (out.length >= COUNT) break;
    if (!key(title) || Array.from(title).length > maxLength || seen.has(key(title))) continue;
    seen.add(key(title));
    out.push(title);
  }
  return out;
}

export const addHistory = (list: Entry[], entry: Entry) => [entry, ...list].slice(0, HISTORY_MAX);

export function parseHistory(raw: string | null): Entry[] {
  try {
    const list = JSON.parse(raw ?? "[]");
    if (!Array.isArray(list)) return [];
    return list
      .filter((e) => typeof e?.id === "string" && typeof e.theme === "string" && Array.isArray(e.titles))
      .slice(0, HISTORY_MAX);
  } catch {
    return [];
  }
}
