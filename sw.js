/* eslint-env serviceworker */
// Service Worker for Silas Anderson's Personal Website
// Provides offline functionality and caching

const CACHE_NAME = 'silas-anderson-v2';
const STATIC_CACHE_URLS = ['/', '/index.html', '/script.js', '/styles.css', '/manifest.json'];

// Install Event - Cache static resources
self.addEventListener('install', event => {
    console.log('Service Worker: Installing...');
    event.waitUntil(
        caches
            .open(CACHE_NAME)
            .then(cache => {
                console.log('Service Worker: Caching static files');
                // 'reload': not what the browser still has from an earlier visit
                return cache.addAll(STATIC_CACHE_URLS.map(url => new Request(url, { cache: 'reload' })));
            })
            .then(() => {
                console.log('Service Worker: Static files cached successfully');
                return self.skipWaiting();
            })
    );
});

// Activate Event - Clean up old caches
self.addEventListener('activate', event => {
    console.log('Service Worker: Activating...');
    event.waitUntil(
        caches
            .keys()
            .then(cacheNames => {
                return Promise.all(
                    cacheNames.map(cacheName => {
                        if (cacheName !== CACHE_NAME) {
                            console.log('Service Worker: Deleting old cache:', cacheName);
                            return caches.delete(cacheName);
                        }
                    })
                );
            })
            .then(() => {
                console.log('Service Worker: Activated successfully');
                return self.clients.claim();
            })
    );
});

// Fetch Event - The network first, so that a new version arrives by itself. The saved copy is
// for when there is no connection.
self.addEventListener('fetch', event => {
    const { request } = event;
    if (request.method !== 'GET' || !request.url.startsWith(self.location.origin)) {
        return;
    }
    event.respondWith(fromNetwork(event).catch(error => fromCache(request, error)));
});

async function fromNetwork(event) {
    // 'no-cache' asks the server whether the file has changed, and only then loads it again
    const response = await fetch(event.request, { cache: 'no-cache' });
    if (response.status === 200 && response.type === 'basic') {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy)));
    }
    return response;
}

async function fromCache(request, error) {
    const saved = await caches.match(request);
    if (saved) return saved;
    if (request.mode === 'navigate') return caches.match('/index.html');
    throw error;
}

// Background Sync for saving game progress
self.addEventListener('sync', event => {
    if (event.tag === 'save-game-data') {
        event.waitUntil(saveGameDataToCloud());
    }
});

// Save game data when connection is restored
async function saveGameDataToCloud() {
    try {
        // In a real implementation, this would sync with a backend
        console.log('Service Worker: Game data sync completed');

        // Notify the main thread that sync completed
        const clients = await self.clients.matchAll();
        clients.forEach(client => {
            client.postMessage({
                type: 'SYNC_COMPLETE',
                data: 'Game data synchronized'
            });
        });
    } catch (error) {
        console.error('Service Worker: Game data sync failed:', error);
    }
}

// Push notifications (for future features)
self.addEventListener('push', event => {
    const options = {
        body: event.data ? event.data.text() : 'New adventure awaits!',
        icon: '/icon-192.png',
        badge: '/badge-72.png',
        tag: 'silas-notification',
        vibrate: [200, 100, 200],
        actions: [
            {
                action: 'explore',
                title: 'Play Game',
                icon: '/action-play.png'
            },
            {
                action: 'close',
                title: 'Close',
                icon: '/action-close.png'
            }
        ]
    };

    event.waitUntil(self.registration.showNotification('Silas Anderson', options));
});

// Notification click handler
self.addEventListener('notificationclick', event => {
    event.notification.close();

    if (event.action === 'explore') {
        event.waitUntil(clients.openWindow('/#game'));
    } else if (event.action === 'close') {
        // Just close the notification
    } else {
        event.waitUntil(clients.openWindow('/'));
    }
});

// Message handling from main thread
self.addEventListener('message', event => {
    // Verify origin for security
    if (event.origin !== location.origin) return;

    if (event.data?.type === 'SKIP_WAITING') {
        globalThis.skipWaiting();
    }
});
