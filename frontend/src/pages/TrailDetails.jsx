
import { useParams } from "react-router-dom";

import FavoriteButton from "../components/FavoriteButton";
import { useAuth } from "../context/useAuth";
import Rating from "../components/Rating";

const testTrail = {
  id: 1,
  name: "Stara planina - uspon na Midzor",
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
  equipment: "Planinarske cipele, vetrovka, 2 l vode, stapovi",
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
      description: "Grebenom do sedla ispod Midzora.",
    },
    {
      order_index: 3,
      description: "Zavrsni uspon do vrha Midzor.",
    },
  ],
};

export default function TrailDetails() {
  const { id } = useParams();

  const { isAuthenticated, user } = useAuth();
  const trail = testTrail;

  return (
    <div className="trail-details">
      <h1>{trail.name}</h1>
      <p>Staza #{id}</p>
      {isAuthenticated && id === String(trail.id) && (
        <FavoriteButton key={user.id} trail={trail} />
      )}

      <h2>Osnovne informacije</h2>
      <p>Planinski masiv: {trail.mountain_range}</p>
      <p>Tip staze: {trail.trail_type}</p>
      <p>Tezina: {trail.difficulty}</p>
      <p>Duzina: {trail.length_km} km</p>
      <p>Ukupan uspon: {trail.elevation_gain_m} m</p>
      <p>Najvisa tacka: {trail.highest_point_m} m</p>
      <p>Trajanje: {trail.estimated_duration_min} minuta</p>
      {id === String(trail.id) && <Rating trailId={trail.id} />}

      <h2>Preporuke</h2>
      <p>Sezona: {trail.recommended_season}</p>
      <p>Vreme polaska: {trail.recommended_start_time}</p>
      <p>Velicina grupe: {trail.recommended_group_size}</p>
      <p>Oprema: {trail.equipment}</p>

      <h2>Opis rute po deonicama</h2>
      <ol>
        {[...trail.steps]
          .sort((a, b) => a.order_index - b.order_index)
          .map((step) => (
            <li key={step.order_index}>{step.description}</li>
          ))}
      </ol>

      <h2>Dodatne informacije</h2>
      <p>Markirana: {trail.is_marked ? "Da" : "Ne"}</p>
      <p>Izvor vode: {trail.has_water_source ? "Da" : "Ne"}</p>
      <p>Planinarski dom: {trail.has_mountain_hut ? "Da" : "Ne"}</p>
      <p>Pogodno za decu: {trail.kid_friendly ? "Da" : "Ne"}</p>
      <p>Kucni ljubimci: {trail.pets_allowed ? "Da" : "Ne"}</p>
      <p>Koordinate vrha: {trail.peak_lat}, {trail.peak_lon}</p>
    </div>
  );
}
