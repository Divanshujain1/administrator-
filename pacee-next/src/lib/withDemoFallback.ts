export type DemoPreviewItem = {
  id: string;
  title: string;
  isDemo?: boolean;
};

function normalizeKey(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function itemKeys(item: DemoPreviewItem): string[] {
  return [`id:${normalizeKey(item.id)}`, `title:${normalizeKey(item.title)}`];
}

/** Keep all live items first, then append distinct preview items up to `min`. */
export function withDemoFallback<T extends DemoPreviewItem>(
  realItems: readonly T[],
  demoItems: readonly T[],
  min = 4,
  options: { forceDemo?: boolean } = {},
): T[] {
  const target = Math.max(0, Math.floor(min));
  if (options.forceDemo) {
    return demoItems.filter((item) => item.isDemo === true).slice(0, target);
  }

  const result = [...realItems];
  const seen = new Set(realItems.flatMap(itemKeys));

  for (const item of demoItems) {
    if (result.length >= target) break;
    if (item.isDemo !== true) continue;

    const keys = itemKeys(item);
    if (keys.some((key) => seen.has(key))) continue;

    result.push(item);
    keys.forEach((key) => seen.add(key));
  }

  return result;
}
