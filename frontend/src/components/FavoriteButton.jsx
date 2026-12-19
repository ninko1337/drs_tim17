import { useFavorites } from "../api/useFavorites";
import "./Favorites.css";

export default function FavoriteButton({ trail }) {
  const { trails, busy, error, toggle } = useFavorites();
  if (!trails) return <p role="status">{error || "Učitavam omiljene staze…"}</p>;

  const saved = trails.some((item) => item.id === trail.id);
  return (
    <div>
      <button className="favorite-button" disabled={busy}
        onClick={() => toggle(trail)} type="button">
        <span aria-hidden="true">{saved ? "♥" : "♡"}</span>
        {saved ? "Ukloni iz omiljenih" : "Dodaj u omiljene"}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
