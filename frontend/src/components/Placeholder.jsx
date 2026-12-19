// Privremeni sadržaj stranice dok je neko ne napravi. Kad praviš svoju stranicu, obriši ga iz nje.
export default function Placeholder({ title, owner, children }) {
  return (
    <div className="placeholder">
      <h1>{title}</h1>
      <p className="owner">Radi: {owner}</p>
      {children}
    </div>
  );
}
