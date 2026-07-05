// Every price in the `juegos` table (and everywhere in /tienda) is stored
// in MXN — that's what the admin types into the "Juegos" form. The USD
// toggle in the storefront is purely a display conversion using the rate
// below; nothing is ever stored in USD.
//
// Update this to match the real exchange rate periodically — there's no
// live FX API wired up, same spirit as the other hardcoded business
// constants in this app (see PRICE_PER_ACCOUNT in stats-cards.tsx).
export const MXN_PER_USD = 18.5;

export type Currency = "MXN" | "USD";

export function convertFromMxn(mxnAmount: number, currency: Currency): number {
  return currency === "USD" ? mxnAmount / MXN_PER_USD : mxnAmount;
}

export function formatPrice(mxnAmount: number, currency: Currency): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(convertFromMxn(mxnAmount, currency));
}
