import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth";
import { RegistroForm } from "@/components/auth/registro-form";

export default async function RegistroPage() {
  const user = await getSession();
  if (user) redirect("/cuenta");

  return <RegistroForm />;
}
