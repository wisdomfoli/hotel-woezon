import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { SiteHeader } from "./navbar.tsx";

const slides = [
  ["restaurant", "Au restaurant, entre brique et bois"],
  ["jardin-soir", "Le jardin et la piscine, à la tombée du jour"],
  ["piscine-nuit", "La nuit, sous les palmiers"],
] as const;

const arrowClass =
  "absolute top-1/2 z-10 hidden size-[50px] -translate-y-1/2 place-items-center rounded-full border-2 border-white/90 bg-black/25 hover:bg-white hover:text-or-fonce md:grid";

export function Hero() {
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  // Repart de zéro à chaque changement : une photo choisie à la main reste affichée le temps voulu.
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setCurrent((current + 1) % slides.length), 6000);
    return () => clearTimeout(timer);
  }, [playing, current]);

  const move = (step: number) => setCurrent((current + step + slides.length) % slides.length);

  return (
    <SiteHeader className="h-[90svh] min-h-[36rem] overflow-hidden bg-nuit md:h-svh">
      {slides.map(([name], index) => (
        <img
          key={name}
          src={`/photos/${name}-1280.webp`}
          srcSet={`/photos/${name}-640.webp 640w, /photos/${name}-1280.webp 1280w, /photos/${name}-1920.webp 1920w`}
          sizes="100vw"
          alt=""
          loading={index === 0 ? "eager" : "lazy"}
          fetchPriority={index === 0 ? "high" : "low"}
          className={`absolute inset-0 size-full object-cover transition-opacity duration-700 motion-reduce:transition-none ${index === current ? "opacity-100" : "opacity-0"}`}
        />
      ))}
      {/* Assombrit le haut et le bas pour que les textes restent lisibles sur toutes les photos. */}
      <div className="absolute inset-0 bg-linear-to-b from-black/60 via-black/10 to-black/80" />

      <button
        type="button"
        aria-label="Photo précédente"
        className={`${arrowClass} left-[5%]`}
        onClick={() => move(-1)}
      >
        <ArrowLeft aria-hidden size={20} />
      </button>
      <button
        type="button"
        aria-label="Photo suivante"
        className={`${arrowClass} right-[5%]`}
        onClick={() => move(1)}
      >
        <ArrowRight aria-hidden size={20} />
      </button>

      <div className="absolute inset-x-0 bottom-16 z-10 px-6 text-center">
        <h1 className="text-4xl sm:text-5xl">Un hôtel exquis à Lomé</h1>
        <p className="mt-2 text-lg">{slides[current]?.[1]}</p>
        <div className="mt-2 flex items-center justify-center">
          {slides.map(([name, caption], index) => (
            <button
              key={name}
              type="button"
              aria-label={`Photo ${index + 1} : ${caption}`}
              aria-pressed={index === current}
              onClick={() => setCurrent(index)}
              className="group grid h-11 w-10 place-items-center"
            >
              <span className="h-[3px] w-8 bg-white/50 group-aria-pressed:bg-white" />
            </button>
          ))}
          <button
            type="button"
            aria-label={playing ? "Arrêter le défilement" : "Relancer le défilement"}
            onClick={() => setPlaying(!playing)}
            className="grid size-11 place-items-center"
          >
            {playing ? <Pause aria-hidden size={16} /> : <Play aria-hidden size={16} />}
          </button>
        </div>
      </div>
    </SiteHeader>
  );
}
