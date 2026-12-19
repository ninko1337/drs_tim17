import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

export default function Home() {
  // Provera da frontend može da priča sa backendom (GET /api/health)
  const [status, setStatus] = useState("proveravam...");

  useEffect(() => {
    api
      .get("/health")
      .then((res) => setStatus(res.data.status === "ok" ? "radi ✔" : "čudan odgovor"))
      .catch(() => setStatus("NE RADI ✘ (da li je pokrenut python run.py?)"));
  }, []);

  return (
    <div>
      <h1>Platforma za planinarske staze</h1>
      <p>
        Backend: <b>{status}</b>
      </p>
      <p>
        <Link to="/trails">Pogledaj staze</Link>
      </p>
    </div>
  );
}
