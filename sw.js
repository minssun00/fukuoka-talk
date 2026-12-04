// 페이지를 폰에 저장해 두어 인터넷이 없어도 열리게 한다.
// 페이지와 환율은 새 판을 먼저 받고, 3초 안에 안 오면 저장본을 보여 준다.
const CACHE = "talk-v2";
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

    if (key === "rate.json" || key === "./" || key === "index.html") {
      const slow = new Promise(res => setTimeout(res, 3000));
      try { const r = await Promise.race([fresh, slow]); if (r && r.ok) return r; } catch (err) {}
      e.waitUntil(fresh.catch(() => {}));
      return (await cache.match(key)) || (await cache.match("./")) || fresh;
    }
    const saved = await cache.match(key);
    if (saved) { e.waitUntil(fresh.catch(() => {})); return saved; }
    return fresh;
  })());
});
