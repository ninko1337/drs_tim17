import { useEffect, useState } from "react";
import api from "../api/axios";

export function useFavorites() {
  const [trails, setTrails] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    api.get("/users/me/favorites", { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setTrails(data);
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err.response?.data?.message || "Učitavanje omiljenih staza nije uspelo.");
        }
      });
    return () => controller.abort();
  }, []);

  async function toggle(trail) {
    const url = `/trails/${trail.id}/favorite`;
    setBusy(true);
    setError("");
    try {
      if (trails.some((item) => item.id === trail.id)) {
        await api.delete(url);
        setTrails(trails.filter((item) => item.id !== trail.id));
      } else {
        await api.post(url);
        setTrails([trail, ...trails]);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Izmena nije sačuvana. Pokušaj ponovo.");
    } finally {
      setBusy(false);
    }
  }

  return { trails, busy, error, toggle };
}
