// 페이지를 폰에 저장해 두어 인터넷이 없어도 열리게 한다.
// 화면은 저장본을 먼저 보여 주고 뒤에서 새 판을 받아 다음에 열 때 반영한다.
const CACHE = "talk-v1";
const SHELL = ["./", "index.html", "manifest.json", "icon.png", "rate.json"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;  // 번역과 환율 API 는 그대로 통과

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = url.pathname.endsWith("/") ? "./" : url.pathname.split("/").pop();
    const fresh = fetch(e.request, { cache: "no-store" }).then(r => { if (r.ok) cache.put(key, r.clone()); return r; });

    if (key === "rate.json") {  // 환율은 새 값이 먼저, 안 되면 저장본
      try { const r = await fresh; if (r.ok) return r; } catch (err) {}
      return (await cache.match(key)) || Response.error();
    }
    const saved = await cache.match(key);
    if (saved) { e.waitUntil(fresh.catch(() => {})); return saved; }
    return fresh;
  })());
});
