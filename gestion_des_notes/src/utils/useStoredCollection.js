import { useEffect, useState } from "react";

export function useStoredCollection(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem(key);
      const parsed = stored ? JSON.parse(stored) : null;
      return Array.isArray(parsed) ? parsed : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Le mode démo reste disponible si le stockage local est indisponible.
    }
  }, [key, value]);

  return [value, setValue];
}
