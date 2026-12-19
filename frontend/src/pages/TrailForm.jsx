import { useParams } from "react-router-dom";
import Placeholder from "../components/Placeholder";

// Ista forma za novu stazu (/trails/new) i za izmenu (/trails/5/edit)
export default function TrailForm() {
  const { id } = useParams();
  const isEdit = id !== undefined;
  return <Placeholder title={isEdit ? `Izmena staze #${id}` : "Nova staza"} owner="Ninko" />;
}
