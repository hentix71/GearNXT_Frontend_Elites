import { apiRequest, toArray } from "./apiClient";
import { emitNotificationUpdates } from "./notificationEvents";

function normalizeReview(item) {
  return {
    id: item.id,
    customerId: item.customerId,
    customerName: item.customerName || "",
    reviewText: item.reviewText || item.comment || "",
    rating: Number(item.rating || 0),
    date: item.date || new Date().toISOString().slice(0, 10),
    status: item.status || "Pending",
  };
}

export async function getReviews() {
  const payload = await apiRequest("/reviews");
  return toArray(payload).map(normalizeReview);
}

export async function approveReview(id) {
  const payload = await apiRequest(`/reviews/${id}/approve`, { method: "PATCH" });
  emitNotificationUpdates();
  return normalizeReview(payload?.data || payload);
}

export async function rejectReview(id) {
  const payload = await apiRequest(`/reviews/${id}/reject`, { method: "PATCH" });
  emitNotificationUpdates();
  return normalizeReview(payload?.data || payload);
}

export async function deleteReview(id) {
  const payload = await apiRequest(`/reviews/${id}/deactivate`, {
    method: "PATCH",
  });
  emitNotificationUpdates();
  return normalizeReview(payload?.data || payload);
}
