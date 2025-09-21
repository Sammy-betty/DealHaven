const CACHE_NAME = 'dealhaven-v1.0.0';
const STATIC_CACHE = 'dealhaven-static-v1';
const DYNAMIC_CACHE = 'dealhaven-dynamic-v1';

// Resources to cache immediately
const STATIC_ASSETS = [
  '/',
  '/manifest.json',
  '/offline.html',
  // Add other critical static assets
];

// API routes that should be cached
const API_CACHE_PATTERNS = [
  /^\/api\/properties/,
  /^\/api\/leads/,
  /^\/api\/deals/,
  /^\/api\/clients/,
];

// Routes that should work offline
const OFFLINE_PAGES = [
  '/',
  '/app',
  '/app/properties',
  '/app/leads',
  '/app/deals'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(cache => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== STATIC_CACHE && cacheName !== DYNAMIC_CACHE) {
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  // Handle navigation requests
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .catch(() => {
          return caches.open(STATIC_CACHE)
            .then(cache => cache.match('/offline.html'));
        })
    );
    return;
  }

  // Handle API requests
  if (url.pathname.startsWith('/api/')) {
    const shouldCache = API_CACHE_PATTERNS.some(pattern => pattern.test(url.pathname));
    
    if (shouldCache) {
      event.respondWith(
        caches.open(DYNAMIC_CACHE).then(cache => {
          return fetch(request).then(response => {
            // Only cache successful responses
            if (response.status === 200) {
              cache.put(request, response.clone());
            }
            return response;
          }).catch(() => {
            return cache.match(request);
          });
        })
      );
      return;
    }
  }

  // Handle static assets
  if (request.destination === 'script' || 
      request.destination === 'style' || 
      request.destination === 'image') {
    event.respondWith(
      caches.match(request).then(response => {
        if (response) {
          return response;
        }
        
        return fetch(request).then(response => {
          if (response.status === 200) {
            const responseClone = response.clone();
            caches.open(STATIC_CACHE).then(cache => {
              cache.put(request, responseClone);
            });
          }
          return response;
        });
      })
    );
    return;
  }

  // Default: try network first, fallback to cache
  event.respondWith(
    fetch(request).catch(() => {
      return caches.match(request);
    })
  );
});

// Background sync for offline actions
self.addEventListener('sync', event => {
  if (event.tag === 'background-sync') {
    event.waitUntil(
      // Handle queued offline actions
      handleBackgroundSync()
    );
  }
});

async function handleBackgroundSync() {
  const cache = await caches.open(DYNAMIC_CACHE);
  const requests = await cache.keys();
  
  for (const request of requests) {
    if (request.url.includes('offline-action')) {
      try {
        await fetch(request);
        await cache.delete(request);
      } catch (error) {
        console.error('Failed to sync offline action:', error);
      }
    }
  }
}

// Push notification handling
self.addEventListener('push', event => {
  if (!event.data) return;

  const data = event.data.json();
  const options = {
    body: data.body,
    icon: '/icon-192x192.png',
    badge: '/icon-72x72.png',
    data: data.data || {},
    actions: data.actions || []
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  
  const urlToOpen = event.notification.data.url || '/';
  
  event.waitUntil(
    clients.matchAll({ type: 'window' }).then(clientList => {
      // Check if there's already a window open
      for (let client of clientList) {
        if (client.url === urlToOpen && 'focus' in client) {
          return client.focus();
        }
      }
      
      // Open new window
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});

// Periodic background sync for data updates
self.addEventListener('periodicsync', event => {
  if (event.tag === 'data-sync') {
    event.waitUntil(syncCriticalData());
  }
});

async function syncCriticalData() {
  try {
    // Sync critical data like notifications, calendar events
    const endpoints = [
      '/api/notifications/unread',
      '/api/calendar/today',
      '/api/deals/urgent'
    ];

    const cache = await caches.open(DYNAMIC_CACHE);
    
    for (const endpoint of endpoints) {
      try {
        const response = await fetch(endpoint);
        if (response.ok) {
          cache.put(endpoint, response.clone());
        }
      } catch (error) {
        console.error(`Failed to sync ${endpoint}:`, error);
      }
    }
  } catch (error) {
    console.error('Critical data sync failed:', error);
  }
}