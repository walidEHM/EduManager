import { useEffect, useState } from "react";
export const DATA_MODE_KEY = "edumanager.dataMode.v1";
const DATA_MODE_EVENT = "edumanager:data-mode-change";
const modes = ["mock", "api"];
export function getDataMode() {
  try { const saved = localStorage.getItem(DATA_MODE_KEY); if (modes.includes(saved)) return saved; } catch { /* fallback */ }
  return import.meta.env.VITE_DATA_MODE === "api" ? "api" : "mock";
}
export function setDataMode(mode) {
  if (!modes.includes(mode)) throw new Error("Mode de données inconnu.");
  try { localStorage.setItem(DATA_MODE_KEY, mode); } catch { /* le choix reste en mémoire */ }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(DATA_MODE_EVENT));
}
export function useDataMode() {
  const [mode, setMode] = useState(getDataMode);
  useEffect(() => {
    const sync = () => setMode(getDataMode());
    window.addEventListener(DATA_MODE_EVENT, sync); window.addEventListener("storage", sync);
    return () => { window.removeEventListener(DATA_MODE_EVENT, sync); window.removeEventListener("storage", sync); };
  }, []);
  return mode;
}