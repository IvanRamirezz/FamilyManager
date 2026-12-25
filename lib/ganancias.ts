export type Propietario = "admin" | "nancy";

export const COSTO_SUSCRIPCION_DEFAULT = 1238;

export const PROPIETARIOS: { id: Propietario; label: string }[] = [
  { id: "admin", label: "Admin" },
  { id: "nancy", label: "Nancy" },
];

// ganancia = lo que pagaron los miembros − costo de la suscripción.
// Solo en grupos de Nancy se calcula su parte: ganancia ÷ 2.
export function calcularGanancia(
  pagado: number,
  costoSuscripcion: number,
  propietario: Propietario
) {
  const ganancia = pagado - costoSuscripcion;
  return {
    ganancia,
    gananciaNancy: propietario === "nancy" ? ganancia / 2 : null,
  };
}

export function formatMXN(n: number): string {
  return n.toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 2,
  });
}
