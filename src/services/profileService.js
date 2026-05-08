import { apiRequest, toArray } from "./apiClient";
import { mapUserFromApi } from "./apiClient";

function normalizeProfile(payload, currentUser) {
  const user = payload || currentUser || {};
  const role = String(user.role || currentUser?.role || "staff").toLowerCase();

  return {
    id: user.id ?? currentUser?.id,
    fullName: user.fullName || user.name || currentUser?.fullName || "",
    email: user.email || currentUser?.email || "",
    phone: user.phone || currentUser?.phone || "",
    title: user.title || currentUser?.title || "",
    department: user.department || currentUser?.department || "",
    role,
    employeeId: user.employeeId || user.employeeNumber || currentUser?.employeeId || "",
    status: user.status || currentUser?.status || "Active",
    createdAt: user.createdAt || currentUser?.createdAt || "",
    lastLoginAt: user.lastLoginAt || user.updatedAt || currentUser?.lastLoginAt || "",
    vehicleCount: Number(user.vehicleCount ?? 0),
  };
}

function normalizeHistoryEntry(item) {
  return {
    id: item.id,
    invoiceNumber: item.invoiceNumber || `INV-${item.id}`,
    date: item.date || "",
    customerName: item.customerName || "",
    total: Number(item.grandTotal ?? item.total ?? 0),
    paymentStatus: item.paymentStatus || "Paid",
    itemCount: Array.isArray(item.items)
      ? item.items.reduce((sum, entry) => sum + Number(entry.quantity || 0), 0)
      : 0,
  };
}

export async function getProfileData(currentUser) {
  const role = currentUser?.role || "staff";

  if (role === "customer") {
    const [profilePayload, purchasesPayload] = await Promise.all([
      apiRequest("/customer-portal/profile"),
      apiRequest("/customer-portal/purchases"),
    ]);

    return {
      profile: normalizeProfile(profilePayload, currentUser),
      salesHistory: toArray(purchasesPayload).map(normalizeHistoryEntry),
      historyLabel: "Recent Purchases",
    };
  }

  const [profilePayload, salesHistoryPayload] = await Promise.all([
    apiRequest("/staff/profile"),
    apiRequest("/staff/profile/sales-history"),
  ]);

  return {
    profile: normalizeProfile(profilePayload, currentUser),
    salesHistory: toArray(salesHistoryPayload).map(normalizeHistoryEntry),
    historyLabel:
      role === "admin" ? "Recent Sales (System)" : "Recent Sales Handled",
  };
}

export { updateCurrentUserProfile as updateProfile } from "./authService";
