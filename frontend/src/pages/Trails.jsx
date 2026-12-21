import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import api from "../api/axios";
import { useAuth } from "../context/useAuth";
import { formatDuration } from "../utils/format";
import "./Trails.css";

const DIFFICULTY_LABEL = { LAKA: "laka", SREDNJA: "srednja", ZAHTEVNA: "zahtevna" };

export default function Trails() {
  const { isAuthenticated, role } = useAuth();

  // Pretraga se čuva u adresi (/trails?q=tara), pa link sa pretragom može da se pošalje drugom
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get("q") || "";
  const [input, setInput] = useState(q);

  const [trails, setTrails] = useState(null); // null = još se učitava
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    api
      .get("/trails", { params: q ? { q } : {}, signal: controller.signal, skipAuth: true })
      .then(({ data }) => {
        setTrails(data.trails);
        setError("");
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(err.response?.data?.message || "Učitavanje staza nije uspelo.");
        setTrails([]);
      });
    return () => controller.abort();
  }, [q]);

  function handleSearch(e) {
    e.preventDefault();
    const value = input.trim();
    setTrails(null);
    setSearchParams(value ? { q: value } : {});
  }

  function clearSearch() {
    setInput("");
    setTrails(null);
    setSearchParams({});
  }

  return (
    <div className="trails-page">
      <header className="trails-header">
        <div>
          <h1>Planinarske staze</h1>
          <p>Staze koje su objavili autori, sa prosečnom ocenom korisnika.</p>
        </div>
        {isAuthenticated && role === "AUTOR" && (
          <Link className="trails-new" to="/trails/new">+ Nova staza</Link>
        )}
      </header>

      <form className="trails-search" onSubmit={handleSearch} role="search">
        <input
          type="search"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Pretraži po nazivu ili planinskom masivu"
          aria-label="Pretraga staza"
        />
        <button type="submit">Traži</button>
        {q && (
          <button type="button" className="secondary" onClick={clearSearch}>Poništi</button>
        )}
      </form>

      {error && <p role="alert" className="trails-error">{error}</p>}

      {trails === null && <p role="status">Učitavam staze…</p>}

      {trails && trails.length === 0 && !error && (
        <p className="trails-empty">
          {q ? `Nema staza za „${q}“.` : "Još nema objavljenih staza."}
        </p>
      )}

      {trails && trails.length > 0 && (
        <ul className="trail-grid">
          {trails.map((t) => (
            <li key={t.id}>
              <TrailCard trail={t} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function TrailCard({ trail }) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = trail.has_image && !imageFailed;

  return (
    <Link to={`/trails/${trail.id}`} className="trail-card">
      <div className="trail-card-image">
        {showImage ? (
          <img
            src={api.getUri({ url: `/trails/${trail.id}/image` })}
            alt=""
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span aria-hidden="true">⛰</span>
        )}
        <span className={`difficulty difficulty-${trail.difficulty.toLowerCase()}`}>
          {DIFFICULTY_LABEL[trail.difficulty] || trail.difficulty.toLowerCase()}
        </span>
      </div>
      <div className="trail-card-body">
        <p className="trail-card-range">{trail.mountain_range} · {trail.trail_type}</p>
        <h2>{trail.name}</h2>
        <p className="trail-card-facts">
          {trail.length_km.toLocaleString("sr-Latn")} km · {formatDuration(trail.estimated_duration_min)}
        </p>
        <p className="trail-card-rating">
          {trail.average_rating != null
            ? <>★ {Number(trail.average_rating).toLocaleString("sr-Latn", { maximumFractionDigits: 2 })} <small>({trail.rating_count})</small></>
            : <small>Još nema ocena</small>}
        </p>
        {trail.author && (
          <p className="trail-card-author">Autor: {trail.author.first_name} {trail.author.last_name}</p>
        )}
      </div>
    </Link>
  );
}
