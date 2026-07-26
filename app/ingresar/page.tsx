import { redirect } from "next/navigation";

import { getSession, isSafeRedirectPath } from "@/lib/auth";
import { IngresarForm } from "@/components/auth/ingresar-form";

export default async function IngresarPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const { redirect: redirectParam } = await searchParams;
  const redirectTo = isSafeRedirectPath(redirectParam) ? redirectParam : "/cuenta";

  const user = await getSession();
  if (user) redirect(redirectTo);

  return <IngresarForm redirectTo={redirectTo} />;
}
