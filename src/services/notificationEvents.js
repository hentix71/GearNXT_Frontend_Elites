const listeners = new Set();

export function subscribeNotificationUpdates(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function emitNotificationUpdates() {
  listeners.forEach((listener) => listener());
}
