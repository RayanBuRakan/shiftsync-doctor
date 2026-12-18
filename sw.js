/* ============================================================
   ShiftSync service worker — Web Push while the app is closed.
   Served from the app root (GitHub Pages: /shiftsync-doctor/sw.js)
   ============================================================ */

const DEFAULT_ICON = "./assets/icon-192.png";
const DEFAULT_URL = "./#today";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// No-op fetch listener: lets browsers treat the app as an installable PWA
// (e.g. Chrome install criteria) while all requests continue to the network.
self.addEventListener("fetch", () => {});

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (e) {
    payload = {
      title: "منسّق الورديات الذكي",
      body: event.data ? event.data.text() : ""
    };
  }
  const title = payload.title || "منسّق الورديات الذكي";
  const body = payload.body || "";
  const data = payload.data && typeof payload.data === "object" ? payload.data : {};
  const url = data.url || payload.url || DEFAULT_URL;
  const tag = payload.tag || "shiftsync-reminder";
  const isTest = data.kind === "test";

  const options = {
    body,
    tag,
    dir: "rtl",
    lang: "ar",
    icon: payload.icon || DEFAULT_ICON,
    badge: payload.badge || DEFAULT_ICON,
    data: { ...data, url },
    timestamp: payload.timestamp || Date.now(),
    renotify: true
  };

  event.waitUntil((async () => {
    // If the app is open and focused, in-app reminders already handle the
    // alert. Test pushes always show as a system notification.
    try {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const focused = windows.some((client) => client.focused);
      if (focused && !isTest) {
        windows.forEach((client) => {
          try {
            client.postMessage({
              type: "shiftsync:push",
              payload: {
                title,
                body,
                tag,
                kind: data.kind || null,
                shiftId: data.shiftId || null
              }
            });
          } catch (e) {}
        });
        return;
      }
    } catch (e) {}
    await self.registration.showNotification(title, options);
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const target = data.url || DEFAULT_URL;
  event.waitUntil((async () => {
    const absolute = new URL(target, self.registration.scope).href;
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      try {
        const focused = await client.focus();
        if (focused && "navigate" in focused) {
          try { await focused.navigate(absolute); } catch (e) {}
        }
        return;
      } catch (e) {}
    }
    if (self.clients.openWindow) {
      try { await self.clients.openWindow(absolute); } catch (e) {}
    }
  })());
});

self.addEventListener("pushsubscriptionchange", (event) => {
  // Ask open clients to resubscribe using the stored VAPID key. If no client
  // is open, the app will detect the missing subscription on next launch.
  event.waitUntil((async () => {
    try {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      windows.forEach((client) => {
        try { client.postMessage({ type: "shiftsync:resubscribe" }); } catch (e) {}
      });
    } catch (e) {}
  })());
});
