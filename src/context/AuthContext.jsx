import { useEffect, useState } from "react";
import { AuthContext } from "./authContextInstance";
import {
  fetchCurrentUser,
  loginRequest,
  logoutRequest,
  registerRequest,
  updateCurrentUserProfile,
} from "../services/authService";
import { getToken } from "../services/apiClient";

const SESSION_KEY = "gearnxt_session_user";

function readSessionUser() {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

function persistSession(user) {
  if (user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => readSessionUser());
  const [bootstrapping, setBootstrapping] = useState(Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) {
      setBootstrapping(false);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const user = await fetchCurrentUser();
        if (!cancelled) {
          setCurrentUser(user);
          persistSession(user);
        }
      } catch {
        if (!cancelled) {
          logoutRequest();
          setCurrentUser(null);
          persistSession(null);
        }
      } finally {
        if (!cancelled) {
          setBootstrapping(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  async function login(email, password) {
    try {
      const { user } = await loginRequest(email, password);
      setCurrentUser(user);
      persistSession(user);
      return { ok: true, user };
    } catch (error) {
      return {
        ok: false,
        message: error?.message || "Invalid email or password.",
      };
    }
  }

  async function register(payload) {
    try {
      const { user } = await registerRequest(payload);
      setCurrentUser(user);
      persistSession(user);
      return { ok: true, user };
    } catch (error) {
      return {
        ok: false,
        message: error?.message || "Registration failed.",
      };
    }
  }

  function logout() {
    logoutRequest();
    setCurrentUser(null);
    persistSession(null);
  }

  async function updateProfileDetails(payload) {
    if (!currentUser) {
      return { ok: false, message: "No active session." };
    }

    if (!payload?.fullName?.trim()) {
      return { ok: false, message: "Full name is required." };
    }

    try {
      const user = await updateCurrentUserProfile(payload, currentUser);
      const safeUser = {
        ...currentUser,
        ...user,
        title: payload.title?.trim() || user.title || currentUser.title,
        department:
          payload.department?.trim() || user.department || currentUser.department,
      };
      setCurrentUser(safeUser);
      persistSession(safeUser);
      return { ok: true, user: safeUser };
    } catch (error) {
      return {
        ok: false,
        message: error?.message || "Could not update profile.",
      };
    }
  }

  const value = {
    currentUser,
    isAuthenticated: Boolean(currentUser),
    bootstrapping,
    login,
    register,
    logout,
    updateProfileDetails,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
