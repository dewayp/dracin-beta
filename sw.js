const CACHE_NAME = 'dramarosi-v1';
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './manifest.json',
    './assets/css/style.css',
    './assets/css/player.css',
    './assets/js/api.js',
    './assets/js/app.js',
    './assets/js/player.js',
    './assets/js/storage.js',
    './assets/icons/icon.svg',
    'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap',
    'https://fonts.googleapis.com/icon?family=Material+Icons+Rounded'
];

// Install Event
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            console.log('Opened cache');
            return cache.addAll(ASSETS_TO_CACHE);
        })
    );
});

// Fetch Event - Stale while revalidate or Network First
self.addEventListener('fetch', event => {
    // We only want to cache our static assets, not the API calls.
    // API calls (https://api.sansekai.my.id) should go to network.
    if (event.request.url.includes('api.sansekai.my.id')) {
        event.respondWith(
            fetch(event.request).catch(() => {
                // Return a generic fallback if needed, but for now just fail gracefully
                return new Response(JSON.stringify({ error: "Offline" }), {
                    headers: { 'Content-Type': 'application/json' }
                });
            })
        );
        return;
    }

    // For static assets, Cache First, falling back to network
    event.respondWith(
        caches.match(event.request)
            .then(response => {
                if (response) {
                    return response; // Cache hit
                }
                return fetch(event.request).then(
                    function (response) {
                        // Check if valid response
                        if (!response || response.status !== 200 || response.type !== 'basic') {
                            return response;
                        }

                        // Clone response to cache it
                        var responseToCache = response.clone();
                        caches.open(CACHE_NAME)
                            .then(function (cache) {
                                cache.put(event.request, responseToCache);
                            });
                        return response;
                    }
                );
            })
    );
});

// Activate Event
self.addEventListener('activate', event => {
    const cacheWhitelist = [CACHE_NAME];
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheWhitelist.indexOf(cacheName) === -1) {
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
});
