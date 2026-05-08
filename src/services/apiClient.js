export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5274/api";

const TOKEN_KEY = "gearnxt_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function toArray(payload) {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (Array.isArray(payload?.data)) {
    return payload.data;
  }
  if (Array.isArray(payload?.items)) {
    return payload.items;
  }
  return [];
}

export function mapUserFromApi(user) {
  if (!user) {
    return null;
  }

  const role = String(user.role || "customer").toLowerCase();

  return {
    id: user.id,
    fullName: user.name || user.fullName || "",
    email: user.email || "",
    phone: user.phone || "",
    role,
    title: user.title || "",
    department: user.department || "",
    employeeId: user.employeeNumber || user.employeeId || "",
    customerId: user.customerId ?? null,
    status: user.isActive === false ? "Inactive" : "Active",
    createdAt: user.createdAt || "",
    lastLoginAt: user.lastLoginAt || user.updatedAt || "",
  };
}

export async function apiRequest(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  const token = getToken();
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const text = await response.text();
  let body = null;

  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }

  if (!response.ok) {
    const message =
      (typeof body === "object" && body?.message) ||
      (typeof body === "object" && body?.title) ||
      (typeof body === "string" && body) ||
      `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.body = body;
    throw error;
  }

  if (response.status === 204) {
    return null;
  }

  return body;
}

export async function downloadFile(path, filename) {
  const token = getToken();
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, { headers });

  if (!response.ok) {
    const text = await response.text();
    let message = `Download failed with status ${response.status}`;
    try {
      const body = JSON.parse(text);
      message = body?.message || message;
    } catch {
      if (text) {
        message = text;
      }
    }
    throw new Error(message);
  }

  const contentType = response.headers.get("content-type") || "";
  const blob = await response.blob();

  if (
    !contentType.includes("application/pdf") &&
    blob.type &&
    !blob.type.includes("application/pdf")
  ) {
    const text = await blob.text();
    let message = "Server did not return a PDF file.";
    try {
      const body = JSON.parse(text);
      message = body?.message || message;
    } catch {
      if (text) {
        message = text;
      }
    }
    throw new Error(message);
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
