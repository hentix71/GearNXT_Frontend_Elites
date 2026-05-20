import { apiRequest, toArray } from "./apiClient";

function normalizeAuditLog(item) {
  return {
    id: item.id,
    action: item.action || item.type || "",
    user: item.user || item.username || "System",
    userId: item.userId ?? null,
    target: item.target || item.resource || "",
    timestamp: item.timestamp || item.createdAt || "",
    details: item.details || item.description || "",
  };
}

export async function getAuditLogs({ limit = 50, action, user } = {}) {
  const params = new URLSearchParams();
  params.set("limit", String(limit));
  params.set("sortBy", "timestamp");
  if (action) params.set("action", action);
  if (user) params.set("user", user);

  const payload = await apiRequest(`/audit-logs?${params.toString()}`);
  return toArray(payload).map(normalizeAuditLog);
}

export async function getPurchases({ limit = 200, startDate, endDate, vendor } = {}) {
  const params = new URLSearchParams();
  params.set("limit", String(limit));
  if (startDate) params.set("startDate", startDate);
  if (endDate) params.set("endDate", endDate);
  if (vendor) params.set("vendor", vendor);

  const payload = await apiRequest(`/audit-logs/purchases?${params.toString()}`);
  return toArray(payload).map((p) => ({
    id: p.id,
    vendor: p.vendor,
    totalAmount: p.totalAmount,
    invoiceDate: p.invoiceDate,
    createdBy: p.createdBy,
    status: p.status,
    itemsCount: p.itemsCount,
  }));
}

export async function getSalesSummary({ limit = 200, startDate, endDate, staffId } = {}) {
  const params = new URLSearchParams();
  params.set("limit", String(limit));
  if (startDate) params.set("startDate", startDate);
  if (endDate) params.set("endDate", endDate);
  if (staffId) params.set("staffId", String(staffId));

  const payload = await apiRequest(`/audit-logs/sales?${params.toString()}`);
  return payload || {};
}

export async function getCredits({ limit = 200, customerId, onlyUnpaid } = {}) {
  const params = new URLSearchParams();
  params.set("limit", String(limit));
  if (customerId) params.set("customerId", String(customerId));
  if (onlyUnpaid) params.set("onlyUnpaid", String(onlyUnpaid));

  const payload = await apiRequest(`/audit-logs/credits?${params.toString()}`);
  return payload || {};
}
