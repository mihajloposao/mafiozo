// Network-first, so a new version shows up on the next launch; the cache keeps the game playable offline.
const CACHE = 'mafiozo-v50';
const SHELL = ['./', 'index.html', 'css/style.css', 'js/data.js', 'js/registry.js', 'js/tune.js', 'js/city.js', 'js/people.js', 'js/minigames.js', 'js/school.js', 'js/moves.js', 'js/moves-people.js', 'js/law.js', 'js/core.js', 'js/families.js', 'js/world.js', 'js/power.js', 'js/events-childhood.js', 'js/events-adult.js', 'js/data-text.js', 'js/game.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
