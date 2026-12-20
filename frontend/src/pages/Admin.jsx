import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import api from "../api/axios";
import { API_URL } from "../config";
import { useAuth } from "../context/useAuth";

export default function Admin() {
  const { token, user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [reasons, setReasons] = useState({});
  const [error, setError] = useState("");
  const [live, setLive] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.get("/admin/users"), api.get("/admin/role-requests")])
      .then(([u, r]) => {
        if (cancelled) return;
        setUsers(u.data);
        setRequests(r.data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.response?.data?.message || "Učitavanje nije uspelo.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // WebSocket: novi zahtevi stižu bez osvežavanja
  useEffect(() => {
    const socket = io(API_URL, { auth: { token } });
    socket.on("connect", () => setLive(true));
    socket.on("disconnect", () => setLive(false));
    socket.on("new_role_request", (req) => {
      setRequests((prev) => (prev.some((r) => r.id === req.id) ? prev : [req, ...prev]));
    });
    return () => socket.disconnect();
  }, [token]);

  async function deleteUser(u) {
    if (!window.confirm(`Trajno obrisati nalog ${u.email}?`)) return;
    setError("");
    try {
      await api.delete(`/admin/users/${u.id}`);
      setUsers((prev) => prev.filter((x) => x.id !== u.id));
      setRequests((prev) => prev.filter((r) => r.user.id !== u.id));
    } catch (err) {
      setError(err.response?.data?.message || "Brisanje nije uspelo.");
    }
  }

  async function decide(req, action) {
    setError("");
    const body = action === "reject" ? { reason: reasons[req.id] || "" } : {};
    try {
      const { data } = await api.post(`/admin/role-requests/${req.id}/${action}`, body);
      setRequests((prev) => prev.map((r) => (r.id === data.id ? data : r)));
      if (action === "approve") {
        setUsers((prev) =>
          prev.map((u) => (u.id === data.user.id ? { ...u, role: "AUTOR" } : u))
        );
      }
    } catch (err) {
      setError(err.response?.data?.message || "Akcija nije uspela.");
    }
  }

  const pending = requests.filter((r) => r.status === "PENDING");
  const decided = requests.filter((r) => r.status !== "PENDING");

  return (
    <section>
      <h1>Admin panel</h1>
      <p>{live ? "● Veza uživo je aktivna" : "○ Veza uživo nije aktivna"}</p>
      {error && <p role="alert" style={{ color: "#a32222" }}>{error}</p>}

      <h2>Zahtevi za ulogu autora ({pending.length})</h2>
      {pending.length === 0 && <p>Nema zahteva na čekanju.</p>}
      <ul style={{ listStyle: "none", padding: 0 }}>
        {pending.map((r) => (
          <li key={r.id} style={cardStyle}>
            <strong>{r.user.first_name} {r.user.last_name}</strong> ({r.user.email})
            <div style={{ marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button onClick={() => decide(r, "approve")}>Odobri</button>
              <input
                placeholder="Razlog odbijanja"
                value={reasons[r.id] || ""}
                onChange={(e) => setReasons({ ...reasons, [r.id]: e.target.value })}
              />
              <button onClick={() => decide(r, "reject")}>Odbij</button>
            </div>
          </li>
        ))}
      </ul>

      {decided.length > 0 && (
        <>
          <h2>Odlučeni zahtevi</h2>
          <ul>
            {decided.map((r) => (
              <li key={r.id}>
                {r.user.email}: {r.status === "APPROVED" ? "odobren" : `odbijen (${r.rejection_reason})`}
              </li>
            ))}
          </ul>
        </>
      )}

      <h2>Korisnici ({users.length})</h2>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th align="left">Ime</th>
            <th align="left">Email</th>
            <th align="left">Uloga</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.first_name} {u.last_name}</td>
              <td>{u.email}</td>
              <td>{u.role}</td>
              <td>
                {u.id !== me?.id && (
                  <button onClick={() => deleteUser(u)}>Obriši</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

const cardStyle = {
  background: "white",
  border: "1px solid #d2dfd9",
  borderRadius: 12,
  padding: 16,
  marginBottom: 12,
};