import type { Room } from "@woezon/shared";
import { useRef, useState } from "react";
import { Link } from "react-router";
import { formatPrice, ROOM_TYPE_LABELS } from "../lib/format.ts";
import { Photo } from "./photo.tsx";
import { Stars } from "./stars.tsx";

/** Cartes à faire glisser au doigt, ou avec les points en dessous. */
export function RoomSlider({ rooms }: { rooms: Room[] }) {
  const list = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);

  const updateCurrent = () => {
    const track = list.current;
    if (!track) return;
    const end = track.scrollWidth - track.clientWidth;
    setCurrent(Math.round((track.scrollLeft / Math.max(end, 1)) * (rooms.length - 1)));
  };
  const goTo = (index: number) => {
    const track = list.current;
    if (!track) return;
    const end = track.scrollWidth - track.clientWidth;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({
      left: (end * index) / (rooms.length - 1),
      behavior: still ? "instant" : "smooth",
    });
  };

  return (
    <>
      <ul
        ref={list}
        onScroll={updateCurrent}
        className="relative -mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pt-3 pb-8 [scrollbar-width:none]"
      >
        {rooms.map((room) => (
          <li
            key={room.id}
            className="flex w-[85%] shrink-0 snap-center flex-col bg-white p-6 shadow-[0_0.5rem_1rem_rgb(0_0_0/0.15)] md:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]"
          >
            <div className="relative">
              <Photo
                name={room.photos[0] ?? ""}
                alt=""
                sizes="(min-width: 1024px) 24rem, 85vw"
                className="h-[200px] w-full rounded-lg"
              />
              <p className="absolute -top-2 -left-2 rounded-lg bg-bleu px-4 py-2 text-lg font-semibold text-white">
                {formatPrice(room.pricePerNight)}/nuit
              </p>
            </div>
            <h3 className="mt-4 text-2xl text-or uppercase">{room.name}</h3>
            <p className="font-medium">{ROOM_TYPE_LABELS[room.type]}</p>
            <p className="mt-2 mb-3 text-gris">{room.description}</p>
            <div className="mt-auto">
              <Stars type={room.type} />
              <Link to={`/chambres/${room.slug}`} className="btn btn-or mt-4">
                Disponibilités<span className="sr-only"> de la chambre {room.name}</span>
              </Link>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex justify-center">
        {rooms.map((room, index) => (
          <button
            key={room.id}
            type="button"
            aria-label={`Voir la chambre ${room.name}`}
            aria-pressed={index === current}
            onClick={() => goTo(index)}
            className="group grid h-11 w-7 place-items-center"
          >
            <span className="size-2.5 rounded-full bg-or/30 group-aria-pressed:bg-or" />
          </button>
        ))}
      </div>
    </>
  );
}
