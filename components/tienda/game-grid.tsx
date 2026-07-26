"use client";

import { GameCard } from "@/components/tienda/game-card";
import type { Juego } from "@/components/tienda/types";
import type { Currency } from "@/lib/currency";

interface GameGridProps {
  games: Juego[];
  addedId: string | null;
  onAdd: (game: Juego) => void;
  onViewDetail: (game: Juego) => void;
  currency: Currency;
  leadingItem?: React.ReactNode;
}

export function GameGrid({
  games,
  addedId,
  onAdd,
  onViewDetail,
  currency,
  leadingItem,
}: GameGridProps) {
  if (games.length === 0 && !leadingItem) {
    return (
      <p className="py-16 text-center text-white/30">
        No hay juegos que coincidan con tu búsqueda.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
      {leadingItem}
      {games.map((game) => (
        <GameCard
          key={game.id}
          game={game}
          isAdded={addedId === game.id}
          onAdd={onAdd}
          onViewDetail={onViewDetail}
          currency={currency}
        />
      ))}
    </div>
  );
}
