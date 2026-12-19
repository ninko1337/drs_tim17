import { Link } from "react-router-dom";
import { useFavorites } from "../api/useFavorites";
import "../components/Favorites.css";

export default function Favorites() {
  const { trails, busy, error, toggle } = useFavorites();

  return (
    <section>
      <h1>Moje omiljene staze</h1>
      {error && <p role="alert">{error}</p>}
      {!trails && !error && <p role="status">Učitavam staze…</p>}
      {trails?.length === 0 && (
        <p>Još nemaš omiljene staze. <Link to="/trails">Pogledaj staze</Link></p>
      )}
      <ul className="favorite-list">
        {trails?.map((trail) => (
          <li key={trail.id}>
            <div>
              <h2>{trail.id === 1 ? <Link to="/trails/1">{trail.name}</Link> : trail.name}</h2>
              {trail.length_km} km · {trail.difficulty.toLowerCase()}
            </div>
            <button className="favorite-button" disabled={busy}
              aria-label={`Ukloni iz omiljenih: ${trail.name}`}
              onClick={() => toggle(trail)}>
              <span aria-hidden="true">♥</span> Ukloni
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
