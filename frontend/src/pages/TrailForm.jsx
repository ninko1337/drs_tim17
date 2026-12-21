import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import api from "../api/axios";
import { useAuth } from "../context/useAuth";
import "./TrailForm.css";

// Ista forma služi za novu stazu (/trails/new) i za izmenu (/trails/5/edit).

const TRAIL_TYPES = ["kružna", "jednosmerna", "uspon na vrh", "grebenska", "staza uz reku", "staza do vidikovca"];

const TAGS = [
  ["is_marked", "Markirana staza"],
  ["has_water_source", "Izvor vode na stazi"],
  ["has_mountain_hut", "Planinarski dom na stazi"],
  ["kid_friendly", "Pogodno za decu"],
  ["pets_allowed", "Dozvoljeni kućni ljubimci"],
];

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const EMPTY_FORM = {
  name: "",
  mountain_range: "",
  trail_type: "",
  length_km: "",
  elevation_gain_m: "",
  highest_point_m: "",
  peak_lat: "",
  peak_lon: "",
  recommended_season: "",
  recommended_start_time: "",
  duration_h: "",
  duration_m: "",
  difficulty: "",
  recommended_group_size: "",
  equipment: "",
  is_marked: false,
  has_water_source: false,
  has_mountain_hut: false,
  kid_friendly: false,
  pets_allowed: false,
  steps: [""],
};

// "14,5" -> 14.5 ; "" -> NaN
function toNumber(value) {
  return Number(String(value).trim().replace(",", "."));
}

// Pretvara stazu iz backenda u vrednosti forme (sve su tekst, osim oznaka)
function trailToForm(trail) {
  return {
    ...EMPTY_FORM,
    ...Object.fromEntries(Object.keys(EMPTY_FORM).filter((k) => k in trail).map((k) => [k, trail[k] ?? ""])),
    length_km: String(trail.length_km),
    elevation_gain_m: String(trail.elevation_gain_m),
    highest_point_m: String(trail.highest_point_m),
    peak_lat: String(trail.peak_lat),
    peak_lon: String(trail.peak_lon),
    recommended_group_size: String(trail.recommended_group_size),
    duration_h: String(Math.floor(trail.estimated_duration_min / 60)),
    duration_m: String(trail.estimated_duration_min % 60),
    equipment: trail.equipment || "",
    steps: trail.steps.length ? trail.steps.map((s) => s.description) : [""],
  };
}

// Ista pravila kao na backendu (validate_trail_data). Backend ionako proverava ponovo.
function validate(form) {
  const errors = {};
  const required = ["name", "mountain_range", "trail_type", "recommended_season", "recommended_start_time"];
  for (const field of required) {
    if (!form[field].trim()) errors[field] = "Obavezno polje.";
  }

  const checkNumber = (field, { min, max, integer, message }) => {
    const n = toNumber(form[field]);
    if (String(form[field]).trim() === "" || Number.isNaN(n) || n < min || n > max || (integer && !Number.isInteger(n))) {
      errors[field] = message;
    }
  };
  checkNumber("length_km", { min: 0.1, max: 500, message: "Dužina mora biti broj veći od 0." });
  checkNumber("elevation_gain_m", { min: 0, max: 9000, integer: true, message: "Ceo broj, 0 ili više." });
  checkNumber("highest_point_m", { min: 1, max: 9000, integer: true, message: "Ceo broj veći od 0." });
  checkNumber("peak_lat", { min: -90, max: 90, message: "Širina mora biti između -90 i 90." });
  checkNumber("peak_lon", { min: -180, max: 180, message: "Dužina mora biti između -180 i 180." });
  checkNumber("recommended_group_size", { min: 1, max: 100, integer: true, message: "Ceo broj veći od 0." });

  const minutes = durationMinutes(form);
  if (!Number.isInteger(minutes) || minutes < 1) {
    errors.estimated_duration_min = "Unesite trajanje (sati i/ili minuti, celi brojevi).";
  }

  if (!form.difficulty) errors.difficulty = "Izaberite težinu.";

  if (!form.steps.some((s) => s.trim())) {
    errors.steps = "Unesite bar jednu deonicu.";
  } else if (form.steps.some((s) => !s.trim())) {
    errors.steps = "Popunite ili obrišite praznu deonicu.";
  }
  return errors;
}

function durationMinutes(form) {
  const h = form.duration_h.trim() === "" ? 0 : toNumber(form.duration_h);
  const m = form.duration_m.trim() === "" ? 0 : toNumber(form.duration_m);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || m < 0) return NaN;
  return h * 60 + m;
}

// Telo zahteva koje backend očekuje
function formToBody(form) {
  return {
    name: form.name.trim(),
    mountain_range: form.mountain_range.trim(),
    trail_type: form.trail_type.trim(),
    length_km: toNumber(form.length_km),
    elevation_gain_m: toNumber(form.elevation_gain_m),
    highest_point_m: toNumber(form.highest_point_m),
    peak_lat: toNumber(form.peak_lat),
    peak_lon: toNumber(form.peak_lon),
    recommended_season: form.recommended_season.trim(),
    recommended_start_time: form.recommended_start_time.trim(),
    estimated_duration_min: durationMinutes(form),
    difficulty: form.difficulty,
    recommended_group_size: toNumber(form.recommended_group_size),
    equipment: form.equipment.trim(),
    ...Object.fromEntries(TAGS.map(([key]) => [key, form[key]])),
    steps: form.steps.map((s) => s.trim()),
  };
}

export default function TrailForm() {
  const { id } = useParams();
  const isEdit = id !== undefined;
  return <TrailFormPage key={id || "new"} id={id} isEdit={isEdit} />;
}

function TrailFormPage({ id, isEdit }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(isEdit);
  const [forbidden, setForbidden] = useState(false);
  const [saving, setSaving] = useState(false);

  // Slika: postojeća (kod izmene), nova izabrana, ili zahtev da se ukloni
  const [hadImage, setHadImage] = useState(false);
  const [removeImage, setRemoveImage] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  // Kod izmene: učitaj stazu i popuni formu
  useEffect(() => {
    if (!isEdit) return;
    const controller = new AbortController();
    api
      .get(`/trails/${id}`, { signal: controller.signal, skipAuth: true })
      .then(({ data }) => {
        if (data.author_id !== user?.id) {
          setForbidden(true);
        } else {
          setForm(trailToForm(data));
          setHadImage(data.has_image);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setMessage(err.response?.status === 404 ? "Staza nije pronađena." : "Učitavanje staze nije uspelo.");
        setLoading(false);
      });
    return () => controller.abort();
  }, [id, isEdit, user?.id]);

  // Oslobodi privremeni URL pregleda slike kad se promeni ili kad se izađe sa stranice
  useEffect(() => () => imagePreview && URL.revokeObjectURL(imagePreview), [imagePreview]);

  function setField(name, value) {
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => ({ ...e, [name]: "", ...(name.startsWith("duration") ? { estimated_duration_min: "" } : {}) }));
    setMessage("");
  }

  function handleChange(e) {
    const { name, type, value, checked } = e.target;
    setField(name, type === "checkbox" ? checked : value);
  }

  // --- deonice ---
  function setStep(index, value) {
    setField("steps", form.steps.map((s, i) => (i === index ? value : s)));
  }
  function addStep() {
    setField("steps", [...form.steps, ""]);
  }
  function removeStep(index) {
    const steps = form.steps.filter((_, i) => i !== index);
    setField("steps", steps.length ? steps : [""]);
  }
  function moveStep(index, delta) {
    const target = index + delta;
    if (target < 0 || target >= form.steps.length) return;
    const steps = [...form.steps];
    [steps[index], steps[target]] = [steps[target], steps[index]];
    setField("steps", steps);
  }

  // --- slika ---
  function handleImage(e) {
    const file = e.target.files[0];
    setErrors((er) => ({ ...er, image: "" }));
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) {
      setErrors((er) => ({ ...er, image: "Dozvoljene su samo PNG, JPEG i WEBP slike." }));
      e.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setErrors((er) => ({ ...er, image: "Slika može imati najviše 5 MB." }));
      e.target.value = "";
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setRemoveImage(false);
  }

  function clearNewImage() {
    setImageFile(null);
    setImagePreview("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");

    const invalid = validate(form);
    setErrors(invalid);
    const first = Object.keys(invalid)[0];
    if (first) {
      const name = first === "estimated_duration_min" ? "duration_h" : first === "steps" ? "step-0" : first;
      document.getElementById(name)?.focus();
      setMessage("Proverite označena polja.");
      return;
    }

    setSaving(true);
    let trailId;
    try {
      const body = formToBody(form);
      const { data } = isEdit
        ? await api.put(`/trails/${id}`, body)
        : await api.post("/trails", body);
      trailId = data.id;
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) setErrors(data.errors); // poruke backenda pored polja
      setMessage(data?.message || "Čuvanje staze nije uspelo.");
      setSaving(false);
      return;
    }

    // Slika se šalje posle staze, posebnim zahtevom
    try {
      if (imageFile) {
        const formData = new FormData();
        formData.append("image", imageFile);
        await api.put(`/trails/${trailId}/image`, formData);
      } else if (isEdit && hadImage && removeImage) {
        await api.delete(`/trails/${trailId}/image`);
      }
    } catch (err) {
      setSaving(false);
      setMessage(
        `Staza je sačuvana, ali slika nije: ${err.response?.data?.message || "greška pri slanju."}`
      );
      if (!isEdit) navigate(`/trails/${trailId}/edit`, { replace: true });
      return;
    }

    navigate(`/trails/${trailId}`);
  }

  if (loading) return <p role="status">Učitavam stazu…</p>;
  if (forbidden) {
    return (
      <div className="trail-form-page">
        <p role="alert">Samo autor koji je objavio ovu stazu može da je menja.</p>
        <Link to={`/trails/${id}`}>Nazad na stazu</Link>
      </div>
    );
  }
  if (isEdit && message && !form.name) {
    return <p role="alert">{message}</p>;
  }

  // Pomoćna komponenta: polje sa natpisom i porukom o grešci
  const field = (name, label, props = {}, errorKey = name) => (
    <div className="tf-field">
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        value={form[name]}
        onChange={handleChange}
        aria-invalid={Boolean(errors[errorKey])}
        aria-describedby={errors[errorKey] ? `${name}-error` : undefined}
        {...props}
      />
      {errors[errorKey] && <span id={`${name}-error`} role="alert">{errors[errorKey]}</span>}
    </div>
  );

  const existingImageUrl = api.getUri({ url: `/trails/${id}/image` });

  return (
    <div className="trail-form-page">
      <h1>{isEdit ? "Izmena staze" : "Nova staza"}</h1>

      <form className="trail-form" onSubmit={handleSubmit} noValidate>
        <section>
          <h2>Osnovno</h2>
          {field("name", "Naziv staze", { maxLength: 200, placeholder: "npr. Stara planina - uspon na Midžor" })}
          <div className="tf-row">
            {field("mountain_range", "Planinski masiv", { maxLength: 100, placeholder: "npr. Kopaonik" })}
            {field("trail_type", "Tip staze", { maxLength: 50, list: "trail-types", placeholder: "izaberite ili upišite" })}
            <datalist id="trail-types">
              {TRAIL_TYPES.map((t) => <option key={t} value={t} />)}
            </datalist>
          </div>
          <div className="tf-row">
            <div className="tf-field">
              <label htmlFor="difficulty">Težina</label>
              <select
                id="difficulty"
                name="difficulty"
                value={form.difficulty}
                onChange={handleChange}
                aria-invalid={Boolean(errors.difficulty)}
              >
                <option value="">— izaberite —</option>
                <option value="LAKA">Laka</option>
                <option value="SREDNJA">Srednja</option>
                <option value="ZAHTEVNA">Zahtevna</option>
              </select>
              {errors.difficulty && <span role="alert">{errors.difficulty}</span>}
            </div>
            {field("recommended_group_size", "Preporučena veličina grupe", { inputMode: "numeric" })}
          </div>
        </section>

        <section>
          <h2>Brojke</h2>
          <div className="tf-row">
            {field("length_km", "Dužina (km)", { inputMode: "decimal", placeholder: "npr. 14,5" })}
            {field("elevation_gain_m", "Ukupan uspon (m)", { inputMode: "numeric" })}
            {field("highest_point_m", "Najviša tačka (m)", { inputMode: "numeric" })}
          </div>
          <div className="tf-field">
            <span className="tf-label" id="duration-label">Procenjeno trajanje</span>
            <div className="tf-duration" role="group" aria-labelledby="duration-label">
              <input id="duration_h" name="duration_h" value={form.duration_h} onChange={handleChange}
                inputMode="numeric" aria-label="Sati" aria-invalid={Boolean(errors.estimated_duration_min)} />
              <span>h</span>
              <input id="duration_m" name="duration_m" value={form.duration_m} onChange={handleChange}
                inputMode="numeric" aria-label="Minuti" aria-invalid={Boolean(errors.estimated_duration_min)} />
              <span>min</span>
            </div>
            {errors.estimated_duration_min && <span role="alert">{errors.estimated_duration_min}</span>}
          </div>
        </section>

        <section>
          <h2>Koordinate najviše tačke</h2>
          <p className="tf-hint">Obavezne. Koriste se za vremensku prognozu na vrhu (npr. Midžor: 43.396, 22.678).</p>
          <div className="tf-row">
            {field("peak_lat", "Geografska širina", { inputMode: "decimal", placeholder: "43.396" })}
            {field("peak_lon", "Geografska dužina", { inputMode: "decimal", placeholder: "22.678" })}
          </div>
        </section>

        <section>
          <h2>Preporuke</h2>
          <div className="tf-row">
            {field("recommended_season", "Preporučena sezona", { maxLength: 100, placeholder: "npr. jun - septembar" })}
            {field("recommended_start_time", "Doba dana za polazak", { maxLength: 100, placeholder: "npr. rano ujutru" })}
          </div>
          <div className="tf-field">
            <label htmlFor="equipment">Potrebna oprema</label>
            <textarea id="equipment" name="equipment" rows={3} value={form.equipment} onChange={handleChange}
              placeholder="npr. planinarske cipele, vetrovka, 2 l vode" />
          </div>
        </section>

        <section>
          <h2>Opis rute po deonicama</h2>
          <ol className="tf-steps">
            {form.steps.map((step, i) => (
              <li key={i}>
                <textarea
                  id={`step-${i}`}
                  rows={2}
                  value={step}
                  onChange={(e) => setStep(i, e.target.value)}
                  aria-label={`Deonica ${i + 1}`}
                  aria-invalid={Boolean(errors.steps) && !step.trim()}
                  placeholder={i === 0 ? "npr. Polazak sa Babinog zuba stazom ka grebenu." : "Sledeća deonica…"}
                />
                <div className="tf-step-actions">
                  <button type="button" onClick={() => moveStep(i, -1)} disabled={i === 0} aria-label="Pomeri gore">↑</button>
                  <button type="button" onClick={() => moveStep(i, 1)} disabled={i === form.steps.length - 1} aria-label="Pomeri dole">↓</button>
                  <button type="button" onClick={() => removeStep(i)} aria-label="Obriši deonicu">✕</button>
                </div>
              </li>
            ))}
          </ol>
          {errors.steps && <span role="alert" className="tf-error">{errors.steps}</span>}
          <button type="button" className="tf-add" onClick={addStep}>+ Dodaj deonicu</button>
        </section>

        <section>
          <h2>Na stazi</h2>
          <div className="tf-tags">
            {TAGS.map(([key, label]) => (
              <label key={key} className="tf-check">
                <input type="checkbox" name={key} checked={form[key]} onChange={handleChange} />
                {label}
              </label>
            ))}
          </div>
        </section>

        <section>
          <h2>Slika staze</h2>
          {imagePreview ? (
            <div className="tf-image">
              <img src={imagePreview} alt="Pregled nove slike" />
              <button type="button" onClick={clearNewImage}>Odustani od nove slike</button>
            </div>
          ) : (
            isEdit && hadImage && (
              <div className="tf-image">
                {!removeImage && <img src={existingImageUrl} alt="Trenutna slika staze" />}
                <label className="tf-check">
                  <input type="checkbox" checked={removeImage} onChange={(e) => setRemoveImage(e.target.checked)} />
                  Ukloni trenutnu sliku
                </label>
              </div>
            )
          )}
          <div className="tf-field">
            <label htmlFor="image">{isEdit && hadImage ? "Zameni sliku" : "Izaberi sliku"} (PNG, JPEG ili WEBP, do 5 MB)</label>
            <input id="image" type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImage} />
            {errors.image && <span role="alert">{errors.image}</span>}
          </div>
        </section>

        {message && <p role="alert" className="tf-message">{message}</p>}

        <div className="tf-submit">
          <button type="submit" disabled={saving}>
            {saving ? "Čuvam…" : isEdit ? "Sačuvaj izmene" : "Objavi stazu"}
          </button>
          <Link to={isEdit ? `/trails/${id}` : "/trails"}>Odustani</Link>
        </div>
      </form>
    </div>
  );
}
