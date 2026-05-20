import { apiRequest, toArray } from "./apiClient";

export function normalizeStaff(item) {
  return {
    id: item.id,
    name: item.name || item.fullName || "",
    email: item.email || "",
    phone: item.phone || item.contact || "",
    role: item.role || "Staff",
    username:
      item.employeeNumber || item.username || item.userName || item.email || "",
    status: item.isActive === false ? "Inactive" : item.status || "Active",
  };
}

export async function getStaff() {
  const payload = await apiRequest("/admin/users?role=Staff");
  return toArray(payload).map(normalizeStaff);
}

export async function createStaff(data) {
  const password = data.password?.trim();
  if (!password || password.length < 8) {
    throw new Error("A temporary password of at least 8 characters is required.");
  }

  if (password !== data.confirmPassword?.trim()) {
    throw new Error("Passwords do not match.");
  }

  const response = await apiRequest("/auth/register-staff", {
    method: "POST",
    body: JSON.stringify({
      name: data.name,
      email: data.email,
      password,
      confirmPassword: password,
      phone: data.phone,
      role: "Staff",
    }),
  });

  const createdUser = response?.user || response?.data?.user;
  const staff = createdUser
    ? normalizeStaff(createdUser)
    : (await getStaff()).find((member) => member.email === data.email) ||
      normalizeStaff({ ...data, status: "Active" });

  return {
    staff,
    credentials: {
      email: data.email.trim(),
      password,
    },
  };
}

export async function updateStaff(id, data) {
  const payload = await apiRequest(`/admin/staff/${id}/update`, {
    method: "PATCH",
    body: JSON.stringify({
      name: data.name,
      email: data.email,
      phone: data.phone,
    }),
  });
  return normalizeStaff({
    id,
    role: "Staff",
    isActive: data.status !== "Inactive",
    ...payload,
  });
}

export async function resetStaffPassword(id, password, confirmPassword) {
  await apiRequest(`/admin/staff/${id}/reset-password`, {
    method: "PATCH",
    body: JSON.stringify({
      password,
      confirmPassword,
    }),
  });
}

export async function deactivateStaff(id) {
  await apiRequest(`/admin/users/${id}/toggle-active`, { method: "PATCH" });
  const staff = await getStaff();
  return (
    staff.find((member) => Number(member.id) === Number(id)) || {
      id,
      status: "Inactive",
    }
  );
}
