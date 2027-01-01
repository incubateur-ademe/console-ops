function readMessage(data) {
  try {
    return data?.json() ?? {};
  } catch {
    return {};
  }
}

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
