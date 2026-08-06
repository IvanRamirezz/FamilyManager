import { CancelClient } from "@/components/tienda/cancel-client";

export default async function CancelPage({
  searchParams,
}: {
  searchParams: Promise<{ compra?: string }>;
}) {
  const { compra: compraId } = await searchParams;

  return <CancelClient compraId={compraId ?? null} />;
}
