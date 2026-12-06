import { createContext, useContext, useEffect, useMemo, useState } from "react";
import api, { ApiError } from "./api.js";
import { useDataMode } from "./dataMode.js";

const AuthContext = createContext(null);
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

  async function login(credentials) {
    const response = await api.post("/connexion", credentials);
    const nextUser = response.data?.data?.utilisateur;
    if (response.data?.success !== true || !Number.isInteger(nextUser?.id) || !Number.isInteger(nextUser?.id_role)) {
      throw new ApiError("La réponse de connexion ne contient pas le compte attendu.", { code: "INVALID_RESPONSE" });
    }
    setUser(nextUser);
    try { sessionStorage.setItem(AUTH_USER_KEY, JSON.stringify(nextUser)); } catch { /* session conservée en mémoire */ }
    return nextUser;
  }

  async function logout() {
    try {
      if (dataMode === "api") await api.post("/deconnexion");
    } finally {
      setUser(null);
      try { sessionStorage.removeItem(AUTH_USER_KEY); } catch { /* stockage indisponible */ }
    }
  }

  const value = useMemo(() => ({ user, login, logout }), [user, dataMode]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth doit être utilisé dans AuthProvider.");
  return context;
}

export const authExpiredEvent = AUTH_EXPIRED_EVENT;
