import { apiRequest, toArray } from "./apiClient";
import { emitNotificationUpdates } from "./notificationEvents";

function normalizePartRequestHistory(entry) {
  if (!entry || typeof entry !== "object") return null;
  return {
    timestamp: entry.timestamp || "",
    status: entry.status || "",
    comment: entry.comment || "",
  };
}

function normalizePartRequest(item) {
  return {
    id: item.id,
    customerId: item.customerId,
    customerName: item.customerName || "",
    vehicleId: item.vehicleId ?? null,
    partName: item.partName || "",
    partNumber: item.partNumber || "",
    quantity: Number(item.quantity ?? 1),
    category: item.category || "",
    urgency: item.urgency || "",
    description: item.description || "",
    customerNotes: item.customerNotes || item.description || "",
    status: item.status || "Pending",
    staffComment: item.staffComment || "",
    commentHistory: Array.isArray(item.commentHistory)
      ? item.commentHistory.map(normalizePartRequestHistory).filter(Boolean)
      : [],
    vehicleInfo: item.vehicleInfo || "—",
    requestDate: item.requestDate || item.createdAt?.split?.("T")?.[0] || "",
  };
}

export async function getAllPartRequests() {
  const payload = await apiRequest("/part-requests/all");
  return toArray(payload).map(normalizePartRequest);
}

export async function getCustomerPartRequests() {
  const payload = await apiRequest("/part-requests");
  return toArray(payload).map(normalizePartRequest);
}

export async function updatePartRequestStatus(id, status, staffComment) {
  const payload = await apiRequest(`/part-requests/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status, staffComment }),
  });
  emitNotificationUpdates();
  return normalizePartRequest(payload);
}
