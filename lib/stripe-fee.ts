// Stripe México's standard rate for domestic credit/debit cards (as of this
// writing). If this account's actual negotiated rate differs, check
// Stripe Dashboard → Configuración → Precios and update these two
// constants — everywhere that charges a card reads from here.
export const STRIPE_FEE_PERCENT = 0.036; // 3.6%
export const STRIPE_FEE_FIXED_MXN = 3;
// Stripe's own fee is itself subject to Mexican IVA — confirmed against a
// real Dashboard "Payment breakdown" (Tax = 16% of Stripe processing fees).
// Without this, the surcharge undercharges the buyer and the business eats
// the difference.
export const IVA_PERCENT = 0.16; // 16%

// Simple additive surcharge passed on to the buyer (subtotal + fee), not a
// gross-up solving for an exact net amount after Stripe's cut.
export function calcularComisionStripe(subtotal: number): number {
  const comisionBase = subtotal * STRIPE_FEE_PERCENT + STRIPE_FEE_FIXED_MXN;
  return Math.round(comisionBase * (1 + IVA_PERCENT) * 100) / 100;
}
