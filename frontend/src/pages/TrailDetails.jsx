import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import FavoriteButton from "../components/FavoriteButton";
import { useAuth } from "../context/useAuth";
import Rating from "../components/Rating";
import Comments from "../components/Comments";

import api from "../api/axios";
import "./TrailDetails.css";

const testTrail = {
  id: 1,
  author_id: 4,
  average_rating: 3,
  demo: true,
  name: "Uspon na Midžor sa Babinog zuba",
  mountain_range: "Stara planina",
  trail_type: "uspon na vrh",
  length_km: 14.5,
  elevation_gain_m: 750,
  highest_point_m: 2169,
  peak_lat: 43.396,
  peak_lon: 22.678,
  recommended_season: "jun - septembar",
  recommended_start_time: "rano ujutru",
  estimated_duration_min: 360,
  difficulty: "zahtevna",
  recommended_group_size: 4,
  equipment: "Planinarske cipele, vetrovka, 2 l vode, štapovi",
  is_marked: true,
  has_water_source: false,
  has_mountain_hut: true,
  kid_friendly: false,
  pets_allowed: true,
  steps: [
    {
      order_index: 1,
      description: "Polazak sa Babinog zuba stazom ka grebenu.",
    },
    {
      order_index: 2,
      description: "Grebenom do sedla ispod Midžora.",
    },
    {
      order_index: 3,
      description: "Završni uspon do vrha Midžor.",
    },
  ],
};

export default function TrailDetails() {
  const { id } = useParams();

  if (!/^[1-9][0-9]*$/.test(id)) return <p>Neispravna adresa staze.</p>;
  return <TrailPage key={id} id={id} />;
}

function TrailPage({ id }) {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [trail, setTrail] = useState(null);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [rated, setRated] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function loadTrail() {
      try {
        const { data } = await api.get("/trails/" + id, {
          signal: controller.signal,
          skipAuth: true,
        });
        if (String(data?.id) !== id || !Array.isArray(data.steps)) {
          throw new Error("Neočekivan odgovor za stazu.");
        }
        if (!controller.signal.aborted) setTrail(data);
      } catch (err) {
        if (controller.signal.aborted) return;
        const missing = err.response?.status === 404;
        // Flask vraća HTML 404 dok ruta još nije registrovana.
        if (import.meta.env.DEV && missing && typeof err.response.data === "string"
            && id === String(testTrail.id)) {
          setTrail(testTrail);
        } else {
          setError(missing ? "Staza nije pronađena." : "Učitavanje staze nije uspelo.");
        }
      }
    }
    loadTrail();
    return () => controller.abort();
  }, [id]);

  if (!trail) return <p role="status">{error || "Učitavam stazu…"}</p>;

  const owner = isAuthenticated && user.id === trail.author_id;
  const average = trail.average_rating;

  async function deleteTrail() {
    if (!owner || trail.demo || deleting) return;
    if (!window.confirm("Trajno obrisati stazu „" + trail.name + "“?")) return;
    setDeleting(true);
    setError("");
    try {
      await api.delete("/trails/" + trail.id);
      navigate("/trails", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Brisanje staze nije uspelo.");
      setDeleting(false);
    }
  }

  const minutes = trail.estimated_duration_min;
  const duration = [Math.floor(minutes / 60) ? Math.floor(minutes / 60) + " h" : "",
    minutes % 60 ? minutes % 60 + " min" : ""].filter(Boolean).join(" ");
  const features = [
    ["Markirana staza", trail.is_marked],
    ["Izvor vode", trail.has_water_source],
    ["Planinarski dom", trail.has_mountain_hut],
    ["Pogodno za decu", trail.kid_friendly],
    ["Kućni ljubimci", trail.pets_allowed],
  ];

  return (
    <article className="trail-details">
      {trail.demo && <p className="trail-demo">Probni podaci za Midžor. Ocene i omiljene se čuvaju u bazi.</p>}
      <header className="trail-hero">
        {!imageFailed && !trail.demo && trail.has_image !== false && (
          <img src={api.getUri({ url: "/trails/" + trail.id + "/image" })}
            alt={trail.name} onError={() => setImageFailed(true)} />
        )}
        <svg viewBox="0 0 500 240" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
          <circle cx="374" cy="86" r="44" fill="#f5d598" />
          <path fill="#659686" d="M0 190 130 92 181 138 290 51 347 98 406 74 500 142V240H0Z" />
          <path fill="#cce0d0" d="M231 98 290 51 337 90 304 77 295 89 281 73 270 87 265 82Z" />
          <path fill="#336c5e" d="M0 190 138 138 222 168 309 108 359 141 465 87 500 108V240H0Z" />
          <path fill="#17483e" d="M0 240 192 180 272 205 364 158 401 174 500 125V240Z" />
          <path fill="none" stroke="#f5d598" strokeWidth="2" strokeDasharray="5 5"
            d="M258 240 Q390 193 330 187T357 158Q387 148 317 128T290 53" />
          <circle cx="290" cy="52" r="5" fill="#fff4cf" />
        </svg>
        <div>
          <p>{trail.mountain_range} · {trail.trail_type}</p>
          <h1>{trail.name}</h1>
          <span>{trail.difficulty.toLowerCase()}</span>
        </div>
      </header>

      <dl className="trail-stats">
        <div><dt>Dužina</dt><dd>{trail.length_km.toLocaleString("sr-Latn")} km</dd></div>
        <div><dt>Ukupan uspon</dt><dd>{trail.elevation_gain_m} m</dd></div>
        <div><dt>Najviša tačka</dt><dd>{trail.highest_point_m} m</dd></div>
        <div><dt>Trajanje</dt><dd>{duration}</dd></div>
      </dl>

      <div className="trail-columns">
        <div>
          <section>
            <h2>Deonice staze</h2>
            <ol>
              {[...trail.steps].sort((a, b) => a.order_index - b.order_index)
                .map((step) => <li key={step.order_index}>{step.description}</li>)}
            </ol>
            <p className="trail-coords">Koordinate vrha · {trail.peak_lat}°, {trail.peak_lon}°</p>
          </section>
          <section>
            <h2>Preporuke za polazak</h2>
            <dl className="trail-rows">
              <div><dt>Sezona</dt><dd>{trail.recommended_season}</dd></div>
              <div><dt>Vreme polaska</dt><dd>{trail.recommended_start_time}</dd></div>
              <div><dt>Veličina grupe</dt><dd>{trail.recommended_group_size}</dd></div>
            </dl>
            {trail.equipment && <p><strong>Oprema</strong> · {trail.equipment}</p>}
          </section>
        </div>
        <div>
          <section>
            {isAuthenticated && <FavoriteButton key={user.id} trail={trail} />}
            <p className="trail-average">
              Prosečna ocena{trail.demo && !rated ? " (primer)" : ""} · <strong>
                {average > 0 ? Number(average).toLocaleString("sr-Latn", { maximumFractionDigits: 2 }) + " / 5" : "Još nema ocena"}
              </strong>
            </p>
            {owner ? (
              <div className="trail-owner">
                <p>Ne možeš oceniti sopstvenu stazu.</p>
                <Link to={"/trails/" + trail.id + "/edit"}>Izmeni stazu</Link>
                <button type="button" disabled={deleting || trail.demo} onClick={deleteTrail}>
                  {deleting ? "Brisanje…" : "Obriši stazu"}
                </button>
                {trail.demo && <small>Brisanje je isključeno za probni prikaz.</small>}
                {error && <p role="alert">{error}</p>}
              </div>
            ) : (
              <Rating trailId={trail.id} onSaved={(averageRating) => {
                setRated(true);
                setTrail({ ...trail, average_rating: averageRating });
              }} />
            )}
          </section>
          <section>
            <h2>Na stazi</h2>
            <dl className="trail-rows">
              {features.map(([label, available]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd className={available ? "available" : ""}>{available ? "Da" : "Ne"}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>

      {!trail.demo && <Comments trailId={trail.id} />}
    </article>
  );
}
