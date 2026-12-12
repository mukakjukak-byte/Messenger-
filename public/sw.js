// Н-Мс — service worker: push-уведомления, когда вкладка закрыта
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    // если приложение открыто и видно — оно само покажет уведомление
    if (wins.some((w) => w.visibilityState === 'visible' && w.focused)) return;
    await self.registration.showNotification(d.title || 'Н-Мс', {
      body: d.body || 'Новое сообщение',
      icon: 'icons/icon-512.png',
      badge: 'icons/icon-512.png',
      tag: d.tag || 'nms',
      renotify: true,
      vibrate: [80, 60, 80],
      data: { chatId: d.chatId },
    });
  })());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const chatId = e.notification.data && e.notification.data.chatId;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if ('focus' in w) { await w.focus(); w.postMessage({ type: 'open-chat', chatId }); return; }
    }
    await self.clients.openWindow(chatId ? `./?chat=${chatId}` : './');
  })());
});
