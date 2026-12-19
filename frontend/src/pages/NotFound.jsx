import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div>
      <h1>Stranica ne postoji</h1>
      <Link to="/">Nazad na početnu</Link>
    </div>
  );
}
