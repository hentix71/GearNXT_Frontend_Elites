import { apiRequest, toArray } from "./apiClient";

function normalizeUser(item) {
  const role = String(item.role || "Customer").toLowerCase();
  return {
    id: item.id,
    name: item.name || item.fullName || "",
    email: item.email || "",
    phone: item.phone || "",
    role,
    roleLabel: item.role || "Customer",
    employeeNumber: item.employeeNumber || "",
    status: item.isActive === false ? "Inactive" : "Active",
    isActive: item.isActive !== false,
  };
}

export async function getAllUsers(role) {
  const query = role ? `?role=${encodeURIComponent(role)}` : "";
  const payload = await apiRequest(`/admin/users${query}`);
  return toArray(payload).map(normalizeUser);
}

export async function toggleUserActive(id) {
  const payload = await apiRequest(`/admin/users/${id}/toggle-active`, {
    method: "PATCH",
  });
  return payload;
}
