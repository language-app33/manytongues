/*
 * The practice reminder, on the device (0.882). Read into the service
 * worker the build makes (vite.config.js).
 *
 * The push carries nothing: the words were left here when the reminder was
 * saved (src/reminder.ts), so they never pass through anybody's server.
 * Something is always shown, even with no words left, because a browser
 * takes the permission away from a site that is woken and shows nothing.
 */
const left = async () => {
  try {
    const cache = await caches.open("reminder");
    const held = await cache.match("/reminder-words");
    return held ? await held.json() : {};
  } catch (e) {
    return {};
  }
};

self.addEventListener("push", (event) => {
  event.waitUntil(left().then(({ words }) =>
    self.registration.showNotification("ManyTongues", {
      body: words || "Time for a little practice.",
      icon: "/icon-192.png",
      tag: "reminder",
      silent: true,
    })));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const [open] = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (open) return open.focus();
    const { url } = await left();
    return self.clients.openWindow(url || "/");
  })());
});
