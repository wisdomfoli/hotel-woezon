import type { RoomType } from "@woezon/shared";
import { Star } from "lucide-react";

const LEVELS: Record<RoomType, number> = { standard: 3, luxe: 4, suite: 5 };

/** Niveau de confort de la chambre, pas une note de clients. */
export function Stars({ type }: { type: RoomType }) {
  const level = LEVELS[type];
  return (
    <p className="flex items-center gap-0.5 text-etoile">
      <span className="sr-only">Confort : {level} étoiles</span>
      {Array.from({ length: level }, (_, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: étoiles identiques, jamais réordonnées
        <Star key={index} aria-hidden size={18} fill="currentColor" />
      ))}
    </p>
  );
}
