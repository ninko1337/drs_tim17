import { useParams } from "react-router-dom";
import Placeholder from "../components/Placeholder";

export default function TrailDetails() {
  // /trails/5  ->  id = "5"
  const { id } = useParams();
  return <Placeholder title={`Staza #${id}`} owner="Mateja" />;
}
