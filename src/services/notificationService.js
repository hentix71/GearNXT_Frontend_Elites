import { apiRequest, toArray } from "./apiClient";

function formatNotificationTime(value) {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return String(value);
  }
  return parsed.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function normalizeNotification(item) {
  const createdAt = item.createdAt || item.time || "";
  return {
    id: item.id,
    type: item.type || item.title || "Notification",
    message: item.message || item.body || "",
    time: formatNotificationTime(createdAt),
    read: Boolean(item.read ?? item.isRead ?? false),
  };
}

export async function getNotifications() {
  const payload = await apiRequest("/notifications?includeRead=true");
  return toArray(payload).map(normalizeNotification);
}

export async function getUnreadNotificationCount() {
  const payload = await apiRequest("/notifications/unread-count");
  const count = payload?.count ?? payload?.unreadCount ?? 0;
  return Number(count) || 0;
}

export async function markNotificationRead(id) {
  await apiRequest(`/notifications/${id}/read`, { method: "PUT" });
}

export async function markAllNotificationsRead() {
  await apiRequest("/notifications/read-all", { method: "PUT" });
}

export async function clearNotification(id) {
  await markNotificationRead(id);
}

export async function clearAllNotifications() {
  await markAllNotificationsRead();
}
