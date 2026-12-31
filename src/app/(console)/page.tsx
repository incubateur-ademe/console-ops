import { redirect } from "next/navigation";
import { Garde } from "@/components/garde";

export default function Accueil() {
  return <Garde titre="Accueil">{() => redirect("/apps")}</Garde>;
}
