import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth";
import { CuentaClient } from "@/components/cuenta/cuenta-client";

export default async function CuentaPage() {
  const user = await getSession();
  if (!user) redirect("/ingresar?redirect=/cuenta");

  return (
    <CuentaClient
      email={user.email}
      name={user.name}
      codigoAmigo={user.codigoAmigo}
    />
  );
}
