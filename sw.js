/* 電波なしで開くための控え。版の名前は build.py が中身から決める。
   控えの置き場は同じホスト全体で共通なので、名前に自分のフォルダを入れ、ほかのフォルダの物には触らない。 */
const PREFIX = 'tango-quiz:' + new URL(self.registration.scope).pathname + ':';
const CACHE = PREFIX + '5be5d1bfafb6';
const PAGES = ['./index.html', './kanji/index.html']; /* 英語と漢字。版がずれないよう、いつも一緒に控える */
const EXTRA = ['./manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
const full = (p) => new URL(p, self.registration.scope).href;

/* 足りない物だけ取る。クイズ本体が取れなければ失敗、アイコンなどは取れなくてもよい */
async function fill() {
  const c = await caches.open(CACHE);
  const get = async (p) => { if (!(await c.match(full(p)))) await c.add(new Request(full(p), { cache: 'reload' })); };
  await Promise.all(PAGES.map(get));
  await Promise.allSettled(EXTRA.map(get));
}
self.addEventListener('install', (e) => e.waitUntil(fill()));
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => {
  if (e.data === 'swap') self.skipWaiting();
  if (e.data === 'fill') e.waitUntil(fill().catch(() => {}));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = e.request.url.split(/[?#]/)[0];
  const key = url.endsWith('/') ? url + 'index.html' : url;
  if (![...PAGES, ...EXTRA].some((p) => full(p) === key)) return;
  e.respondWith((async () => {
    const hit = await (await caches.open(CACHE)).match(key);
    if (hit) return hit;
    e.waitUntil(fill().catch(() => {})); /* 控えが消えていたら、つながったときに作り直す */
    return fetch(e.request);
  })());
});
