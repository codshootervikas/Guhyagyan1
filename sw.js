// GuhyaGyan + Brajdham Daily 9:00 PM Progress Card Reminder Service Worker

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Handle notification clicks on mobile / desktop
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/brajdham.html#progress-card';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes('brajdham.html') && 'focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});

// Allow main page or periodic background check to show a mobile OS notification popup
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SHOW_PROGRESS_REMINDER') {
    const title = event.data.title || '⏰ 9:00 PM Daily Progress Card Reminder';
    const body = event.data.body || 'Hare Krishna! 🙏 It is time to fill out your daily Brajdham Progress Card.';
    self.registration.showNotification(title, {
      body: body,
      icon: '/assets/images/logo.png',
      badge: '/assets/images/logo.png',
      tag: 'gg-9pm-progress-reminder',
      renotify: true,
      requireInteraction: true,
      vibrate: [200, 100, 200],
      data: { url: '/brajdham.html#progress-card' }
    });
  }
});

