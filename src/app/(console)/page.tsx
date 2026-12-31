import { redirect } from "next/navigation";
import { Guard } from "@/components/guard";

export default function HomePage() {
  return <Guard title="Accueil">{() => redirect("/apps")}</Guard>;
}
