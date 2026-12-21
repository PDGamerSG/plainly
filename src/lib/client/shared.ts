"use client";

const BOX = "plainly-shared";

/** Takes what another app shared (see public/sw.js) and removes it from storage. */
export async function takeShared(): Promise<{ text?: string; files: File[] } | null> {
  if (!("caches" in window)) return null;
  const box = await caches.open(BOX);
  const keys = await box.keys();
  if (!keys.length) return null;
  let text: string | undefined;
  const files: File[] = [];
  for (const key of keys) {
    const res = await box.match(key);
    if (!res) continue;
    if (key.url.endsWith("/shared/text")) text = await res.text();
    else {
      const blob = await res.blob();
      files.push(new File([blob], decodeURIComponent(res.headers.get("x-name") ?? "document"), { type: blob.type }));
    }
  }
  await caches.delete(BOX);
  return { text, files };
}
