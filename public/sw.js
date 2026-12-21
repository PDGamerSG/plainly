/*
 * Plainly's service worker. It does two jobs:
 * 1. Receives files and text shared from other apps and keeps them on the device.
 * 2. Keeps the pages working without a connection: the rules engine runs in the browser.
 * It never stores anything from /api.
 */
const PAGES = "plainly-pages-1";
const ASSETS = "plainly-assets-1";
const SHARED = "plainly-shared";
/** /report is the report page without an id; it reads the real one from the address. */
const SHELL = ["/app", "/report", "/practice", "/vault", "/compare", "/scams", "/guides"];

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  const keep = [PAGES, ASSETS, SHARED];
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n.startsWith("plainly-") && !keep.includes(n)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "plainly:precache") event.waitUntil(precache());
});

/**
 * Fetches the main pages and the scripts and styles they name, so a later visit works offline.
 * A page is stored only after its files are, so every stored page can run.
 */
async function precache() {
  const pages = await caches.open(PAGES);
  const assets = await caches.open(ASSETS);
  for (const path of SHELL) {
    try {
      const res = await fetch(path, { credentials: "same-origin" });
      if (!res.ok || res.redirected) continue;
      const html = await res.clone().text();
      const files = new Set(Array.from(html.matchAll(/\/_next\/static\/[^"'\\\s)>]+/g), (m) => m[0]));
      await Promise.all(
        Array.from(files, async (url) => {
          if (await assets.match(url)) return;
          const file = await fetch(url);
          if (file.ok) await assets.put(url, file);
        }),
      );
      await pages.put(path, res);
    } catch {
      return; // Offline already: keep what is stored.
    }
  }
  // Old builds leave files behind. The oldest entries come first.
  const keys = await assets.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - 400)).map((k) => assets.delete(k)));
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.method === "POST" && url.pathname === "/share") {
    event.respondWith(receiveShare(request));
    return;
  }
  if (request.method !== "GET" || url.pathname.startsWith("/api/") || url.pathname.startsWith("/embed")) return;

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(fromCacheFirst(request));
    return;
  }
  if (request.mode === "navigate") event.respondWith(fromNetworkFirst(request, url));
});

async function fromCacheFirst(request) {
  const assets = await caches.open(ASSETS);
  const hit = await assets.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) await assets.put(request, res.clone());
  return res;
}

async function fromNetworkFirst(request, url) {
  try {
    return await fetch(request);
  } catch {
    const pages = await caches.open(PAGES);
    const key = url.pathname.startsWith("/report/") ? "/report" : url.pathname;
    return (await pages.match(key)) ?? (await pages.match("/app")) ?? Response.error();
  }
}

/** Another app shared something. It goes into on-device storage and the app page picks it up. */
async function receiveShare(request) {
  try {
    const form = await request.formData();
    const box = await caches.open(SHARED);
    for (const k of await box.keys()) await box.delete(k);
    const text = ["title", "text", "url"].map((k) => form.get(k)).filter((v) => typeof v === "string" && v.trim()).join("\n");
    if (text) await box.put("/shared/text", new Response(text));
    let n = 0;
    for (const file of form.getAll("files")) {
      if (typeof file === "string" || !file.size) continue;
      await box.put(`/shared/file/${n++}`, new Response(file, { headers: { "content-type": file.type, "x-name": encodeURIComponent(file.name) } }));
    }
    return Response.redirect("/app?shared=1", 303);
  } catch {
    return Response.redirect("/app?shared=failed", 303);
  }
}
