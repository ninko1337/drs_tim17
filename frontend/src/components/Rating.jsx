import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/useAuth";
import "./Rating.css";

export default function Rating({ trailId, onSaved }) {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) {
    return <p><Link to="/login">Prijavi se</Link> da oceniš stazu.</p>;
  }

  return <RatingStars key={`${user.id}-${trailId}`} trailId={trailId} onSaved={onSaved} />;
}

function RatingStars({ trailId, onSaved }) {
  const [loading, setLoading] = useState(true);
  const [value, setValue] = useState(null);
  const [hover, setHover] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadRating() {
      try {
        const response = await api.get(`/trails/${trailId}/rating`, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setValue(response.data.value);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.response?.data?.message || "Učitavanje ocene nije uspelo.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadRating();
    return () => controller.abort();
  }, [trailId]);

  if (loading) return <p role="status">Učitavam ocenu…</p>;

  async function saveRating(stars) {
    setSaving(true);
    setError("");
    setHover(0);
    try {
      const response = await api.post(`/trails/${trailId}/rating`, { value: stars });
      setValue(response.data.value);
      onSaved?.(response.data.average_rating);
    } catch (err) {
      setError(err.response?.data?.message || "Ocena nije sačuvana. Pokušaj ponovo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="trail-rating" aria-label="Ocenjivanje staze">
      <strong>Oceni stazu</strong>
      <div className="rating-stars" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            aria-label={`Oceni sa ${star} od 5`}
            aria-pressed={value === star}
            className={star <= (hover || value) ? "filled" : ""}
            disabled={saving}
            onMouseEnter={() => setHover(star)}
            onClick={() => saveRating(star)}
          >
            ★
          </button>
        ))}
      </div>
      <div role="status">
        {saving ? "Čuvam ocenu…" : error || (value && `Sačuvana ocena: ${value}/5`)}
      </div>
    </section>
  );
}
