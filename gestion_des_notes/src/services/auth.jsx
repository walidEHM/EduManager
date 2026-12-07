import { useCallback, useEffect, useMemo, useState } from "react";
import api, { ApiError } from "./api.js";
import { useDataMode } from "./dataMode.js";
import { AuthContext } from "./authContext.js";

const AUTH_USER_KEY = "edumanager.authUser.v1";
const AUTH_EXPIRED_EVENT = "edumanager:auth-expired";

function readStoredUser() {
  try {
    const value = sessionStorage.getItem(AUTH_USER_KEY);
    if (!value) return null;
    const user = JSON.parse(value);
    return Number.isInteger(user?.id) && Number.isInteger(user?.id_role) ? user : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const dataMode = useDataMode();

  useEffect(() => {
    const expire = () => {
      setUser(null);
      try { sessionStorage.removeItem(AUTH_USER_KEY); } catch { /* stockage indisponible */ }
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, expire);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, expire);
  }, []);

  const login = useCallback(async (credentials) => {
    const response = await api.post("/connexion", credentials);
    const nextUser = response.data?.data?.utilisateur;
    if (response.data?.success !== true || !Number.isInteger(nextUser?.id) || !Number.isInteger(nextUser?.id_role)) {
      throw new ApiError("La réponse de connexion ne contient pas le compte attendu.", { code: "INVALID_RESPONSE" });
    }
    setUser(nextUser);
    try { sessionStorage.setItem(AUTH_USER_KEY, JSON.stringify(nextUser)); } catch { /* session conservée en mémoire */ }
    return nextUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (dataMode === "api") await api.post("/deconnexion");
    } finally {
      setUser(null);
      try { sessionStorage.removeItem(AUTH_USER_KEY); } catch { /* stockage indisponible */ }
    }
  }, [dataMode]);

  const value = useMemo(() => ({ user, login, logout }), [user, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

