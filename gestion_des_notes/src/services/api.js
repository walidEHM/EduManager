import axios from "axios";
import { getDataMode } from "./dataMode.js";
export class ApiError extends Error {
  constructor(message, { status = 0, code = "NETWORK_ERROR", details = null } = {}) {
    super(message); this.name = "ApiError"; this.status = status; this.code = code; this.details = details;
  }
}
export const apiBaseURL = import.meta.env.VITE_API_BASE_URL || "http://localhost/gestion_scolaires/public";
const api = axios.create({ baseURL: apiBaseURL, timeout: 10000, withCredentials: true, headers: { Accept: "application/json", "Content-Type": "application/json" } });
api.interceptors.response.use((response) => response, (error) => {
  const status = error.response?.status || 0; const payload = error.response?.data;
  if (status === 401 && !["/connexion", "/deconnexion"].includes(error.config?.url) && typeof window !== "undefined") {
    window.dispatchEvent(new Event("edumanager:auth-expired"));
  }
  const fallback = status === 401 ? "Votre session a expiré. Reconnectez-vous." : status === 403 ? "Vous n’êtes pas autorisé à effectuer cette action." : status === 404 ? "La ressource demandée est introuvable." : status === 422 ? "Certaines données sont invalides. Vérifiez les champs indiqués." : status === 409 ? "Cette modification entre en conflit avec une autre donnée." : status >= 500 ? "Le serveur rencontre un problème. Réessayez plus tard." : status ? "La demande n’a pas pu être traitée." : "Impossible de joindre le serveur. Vérifiez votre connexion.";
  return Promise.reject(new ApiError(payload?.message || fallback, { status, code: payload?.code || error.code || "API_ERROR", details: payload?.errors || null }));
});
export function normalizePaginatedResponse(payload, page = 1, limit = 10) {
  if (!payload || !Array.isArray(payload.data)) throw new ApiError("La réponse du serveur ne respecte pas le format paginé convenu.", { code: "INVALID_RESPONSE" });
  const meta = payload.meta || {};
  return { data: payload.data, meta: { page: Number(meta.page) || page, limit: Number(meta.limit) || limit, total: Number(meta.total) || 0 } };
}
export async function getPaginated(endpoint, { page = 1, limit = 10, params = {} } = {}) {
  if (getDataMode() !== "api") throw new ApiError("Le mode fictif est actif : aucun appel au backend n’a été effectué.", { code: "MOCK_MODE" });
  const response = await api.get(endpoint, { params: { ...params, page, limit } });
  return normalizePaginatedResponse(response.data, page, limit);
}
export default api;
