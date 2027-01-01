function readMessage(data) {
  try {
    return data?.json() ?? {};
  } catch {
    return {};
  }
}

// Without this, an open tab keeps the previous version in charge of the notifications.
self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("push", (event) => {
  const { title, body, tag, state } = readMessage(event.data);
  event.waitUntil(
    self.registration.showNotification(title || "Alerte", {
      body: body || "Consultez la page Alertes.",
      icon: "/icon.png",
      requireInteraction: state === "firing",
      silent: state === "resolved",
      // Browsers reject `renotify` without a tag.
      ...(tag && { tag, renotify: true }),
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/alerts"));
});
