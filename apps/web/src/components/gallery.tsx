import type { Room } from "@woezon/shared";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Photo } from "./photo.tsx";

const arrowClass =
  "absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-white hover:bg-black/75";

/** Grande photo et vignettes. Avec une seule photo, ni flèche ni vignette. */
export function Gallery({ room }: { room: Room }) {
  const [current, setCurrent] = useState(0);
  const { photos } = room;
  const move = (step: number) => setCurrent((current + step + photos.length) % photos.length);

  return (
    <div>
      <div className="relative">
        <Photo
          name={photos[current] ?? ""}
          alt={`La chambre ${room.name}, photo ${current + 1} sur ${photos.length}`}
          sizes="(min-width: 1024px) 58rem, 100vw"
          priority
          className="aspect-3/2 w-full"
        />
        {photos.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Photo précédente"
              className={`${arrowClass} left-3`}
              onClick={() => move(-1)}
            >
              <ChevronLeft aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Photo suivante"
              className={`${arrowClass} right-3`}
              onClick={() => move(1)}
            >
              <ChevronRight aria-hidden />
            </button>
          </>
        )}
      </div>
      {photos.length > 1 && (
        <div className="mt-2 flex justify-center gap-2">
          {photos.map((photo, index) => (
            <button
              key={photo}
              type="button"
              aria-label={`Photo ${index + 1}`}
              aria-pressed={index === current}
              onClick={() => setCurrent(index)}
              className="opacity-50 hover:opacity-100 aria-pressed:opacity-100"
            >
              <Photo name={photo} alt="" sizes="70px" className="h-[50px] w-[70px]" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
