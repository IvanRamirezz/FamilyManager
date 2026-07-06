// Shape of a row in the Supabase `juegos` table — that table is the single
// source of truth for catalog data (title, price, category, cover image).
// To add/edit a game (or wire up a real cover image via `imagen_url`), edit
// the table directly in Supabase; see supabase/juegos.sql for the schema
// and example seed rows. Nothing here or in game-card.tsx/hero-banner.tsx
// hardcodes a specific game — they only render whatever `Juego` they're given.
export type Juego = {
  id: string;
  nombre: string;
  categoria: string;
  descripcion: string | null;
  precio: number;
  precio_original: number | null;
  plataforma: string | null;
  // Real cover image, when available. Falls back to the color_inicio/color_fin
  // gradient when null — lets the catalog ship before any art exists.
  imagen_url: string | null;
  color_inicio: string | null;
  color_fin: string | null;
  destacado: boolean;
  orden: number;
  // Soft-delete flag: false hides the game from the public /tienda catalog
  // while keeping the row (and any items_compra referencing it) intact —
  // hard-deleting a sold game fails on the items_compra foreign key.
  activo: boolean;
};

export const CATEGORIAS = [
  "Todos",
  "Aventura",
  "Acción",
  "Carreras",
  "Estrategia",
  "Simulación",
] as const;

export const PLATAFORMAS = ["Nintendo Switch", "Nintendo Switch 2"] as const;

// Badge color per platform in the /tienda catalog cards — keeps "Nintendo
// Switch 2" visually distinct at a glance. Falls back to a neutral badge
// for "Nintendo Switch" or any unrecognized value.
export const PLATAFORMA_BADGE_CLASS: Record<string, string> = {
  "Nintendo Switch 2": "bg-red-500/85",
};
export const PLATAFORMA_BADGE_DEFAULT = "bg-black/40";
