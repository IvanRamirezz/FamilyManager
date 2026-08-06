import { getCompra } from "@/lib/compras";
import { SuccessClient } from "@/components/tienda/success-client";

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ compra?: string }>;
}) {
  const { compra: compraId } = await searchParams;
  const compra = compraId ? await getCompra(compraId) : null;

  return <SuccessClient initialCompra={compra} />;
}
