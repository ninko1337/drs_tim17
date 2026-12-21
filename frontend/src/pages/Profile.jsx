import { useEffect, useState } from "react";
import api from "../api/axios";
import { API_URL } from "../config";
import { useAuth } from "../context/useAuth";

const GENDERS = ["muski", "zenski", "drugo"];
const FIELDS = [
  ["first_name", "Ime"],
  ["last_name", "Prezime"],
  ["email", "Email"],
  ["country", "Država"],
  ["street", "Ulica"],
  ["street_number", "Broj"],
];

export default function Profile() {
  const { token, user, login } = useAuth();
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [avatarVersion, setAvatarVersion] = useState(0);
  const [hasAvatar, setHasAvatar] = useState(false);
  const [roleRequest, setRoleRequest] = useState(undefined);
  const [requestError, setRequestError] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.get("/users/me"), api.get("/role-requests/me")])
      .then(([p, r]) => {
        if (cancelled) return;
        setForm({ ...p.data, password: "" });
        setHasAvatar(p.data.has_avatar);
        setRoleRequest(r.data.request);
      })
      .catch((err) => {
        if (!cancelled) {
          setMessage(err.response?.data?.message || "Učitavanje profila nije uspelo.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!form) return <p role="status">{message || "Učitavam profil…"}</p>;

  function handleChange(e) {
    setErrors({ ...errors, [e.target.name]: "" });
    setMessage("");
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSave(e) {
    e.preventDefault();
    setMessage("");

    const invalid = {};
    for (const [name] of FIELDS) {
      if (!String(form[name]).trim()) invalid[name] = "Popuni ovo polje.";
    }
    if (!invalid.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) {
      invalid.email = "Unesi ispravnu email adresu.";
    }
    if (!form.date_of_birth) invalid.date_of_birth = "Popuni ovo polje.";
    else if (form.date_of_birth >= new Date().toISOString().slice(0, 10)) {
      invalid.date_of_birth = "Datum rođenja mora biti u prošlosti.";
    }
    if (form.password && Array.from(form.password).length < 8) {
      invalid.password = "Lozinka mora imati najmanje 8 karaktera.";
    }
    if (new TextEncoder().encode(form.password).length > 72) {
      invalid.password = "Lozinka može imati najviše 72 bajta.";
    }
    setErrors(invalid);
    if (Object.keys(invalid).length) return;

    setSaving(true);
    try {
      const body = { ...form };
      if (!body.password) delete body.password;
      const { data } = await api.put("/users/me", body);
      setForm({ ...data, password: "" });
      // osveži ime u navigaciji
      login(token, { ...user, first_name: data.first_name, last_name: data.last_name, email: data.email });
      setMessage("Profil je sačuvan.");
    } catch (err) {
      const data = err.response?.data;
      if (data?.field) setErrors({ [data.field]: data.message });
      else setMessage(data?.message || "Čuvanje nije uspelo.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAvatar(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type)) {
      setErrors({ ...errors, avatar: "Dozvoljeni formati: PNG, JPEG, WEBP, GIF." });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrors({ ...errors, avatar: "Slika može imati najviše 2 MB." });
      return;
    }
    const formData = new FormData();
    formData.append("avatar", file);
    try {
      await api.put("/users/me/avatar", formData);
      setHasAvatar(true);
      setAvatarVersion((v) => v + 1);
      setErrors({ ...errors, avatar: "" });
    } catch (err) {
      setErrors({ ...errors, avatar: err.response?.data?.message || "Otpremanje nije uspelo." });
    }
  }

  async function requestAuthor() {
    setRequestError("");
    try {
      const { data } = await api.post("/role-requests");
      setRoleRequest(data);
    } catch (err) {
      setRequestError(err.response?.data?.message || "Slanje zahteva nije uspelo.");
    }
  }

  const genderOptions = GENDERS.includes(form.gender) ? GENDERS : [form.gender, ...GENDERS];
  const pending = roleRequest?.status === "PENDING";

  return (
    <section style={{ maxWidth: 520 }}>
      <h1>Moj profil</h1>

      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 16 }}>
        {hasAvatar ? (
          <img
            src={`${API_URL}/api/users/${form.id}/avatar?v=${avatarVersion}`}
            alt="Profilna slika"
            width={96}
            height={96}
            style={{ borderRadius: "50%", objectFit: "cover" }}
          />
        ) : (
          <div style={{ width: 96, height: 96, borderRadius: "50%", background: "#d2dfd9" }} />
        )}
        <div>
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={handleAvatar} />
          {errors.avatar && <p role="alert" style={{ color: "#a32222" }}>{errors.avatar}</p>}
        </div>
      </div>

      <form noValidate onSubmit={handleSave} style={{ display: "grid", gap: 12 }}>
        {FIELDS.map(([name, label]) => (
          <div key={name}>
            <label htmlFor={name}>{label}</label>
            <input id={name} name={name} value={form[name]} onChange={handleChange}
              style={{ display: "block", width: "100%", padding: 8 }} />
            {errors[name] && <small role="alert" style={{ color: "#a32222" }}>{errors[name]}</small>}
          </div>
        ))}

        <div>
          <label htmlFor="date_of_birth">Datum rođenja</label>
          <input id="date_of_birth" name="date_of_birth" type="date" value={form.date_of_birth}
            onChange={handleChange} style={{ display: "block", width: "100%", padding: 8 }} />
          {errors.date_of_birth && <small role="alert" style={{ color: "#a32222" }}>{errors.date_of_birth}</small>}
        </div>

        <div>
          <label htmlFor="gender">Pol</label>
          <select id="gender" name="gender" value={form.gender} onChange={handleChange}
            style={{ display: "block", width: "100%", padding: 8 }}>
            {genderOptions.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>

        <div>
          <label htmlFor="password">Nova lozinka (ostavi prazno ako se ne menja)</label>
          <input id="password" name="password" type="password" value={form.password}
            onChange={handleChange} style={{ display: "block", width: "100%", padding: 8 }} />
          {errors.password && <small role="alert" style={{ color: "#a32222" }}>{errors.password}</small>}
        </div>

        <button type="submit" disabled={saving}>{saving ? "Čuvanje…" : "Sačuvaj izmene"}</button>
        {message && <p role="status">{message}</p>}
      </form>

      <hr style={{ margin: "24px 0" }} />
      <h2>Uloga: {form.role}</h2>

      {form.role === "PLANINAR" && (
        <>
          {pending ? (
            <p>Vaš zahtev za ulogu autora čeka odluku administratora.</p>
          ) : (
            <>
              {roleRequest?.status === "REJECTED" && (
                <p>Prethodni zahtev je odbijen. Razlog: {roleRequest.rejection_reason}</p>
              )}
              <button type="button" onClick={requestAuthor}>Postani autor</button>
            </>
          )}
          {requestError && <p role="alert" style={{ color: "#a32222" }}>{requestError}</p>}
        </>
      )}
      {form.role === "AUTOR" && <p>Vi ste autor i možete da postavljate staze.</p>}
    </section>
  );
}