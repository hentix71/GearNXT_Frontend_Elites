import { apiRequest, mapUserFromApi, setToken } from "./apiClient";

export async function loginRequest(email, password) {
  const result = await apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: email.trim(), password }),
  });

  setToken(result.token);
  return {
    token: result.token,
    user: mapUserFromApi(result.user),
  };
}

export async function registerRequest(payload) {
  const result = await apiRequest("/auth/register-user", {
    method: "POST",
    body: JSON.stringify({
      name: payload.fullName.trim(),
      email: payload.email.trim(),
      password: payload.password,
      confirmPassword: payload.confirmPassword || payload.password,
      phone: payload.phone?.trim() || "+9779800000000",
      role: "Customer",
    }),
  });

  setToken(result.token);
  return {
    token: result.token,
    user: mapUserFromApi(result.user),
  };
}

export async function fetchCurrentUser() {
  const user = await apiRequest("/auth/me");
  return mapUserFromApi(user);
}

export async function updateCurrentUserProfile(payload, currentUser) {
  const body = {
    name: payload.fullName?.trim(),
    email: payload.email?.trim(),
    phone: payload.phone?.trim(),
  };

  const role = currentUser?.role;

  if (role === "staff" || role === "admin") {
    const result = await apiRequest("/staff/profile", {
      method: "PUT",
      body: JSON.stringify(body),
    });
    return mapUserFromApi({
      ...result,
      role: result.role || role,
    });
  }

  const result = await apiRequest("/auth/me", {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  return mapUserFromApi(result);
}

export function logoutRequest() {
  setToken(null);
}
