import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { Link } from "react-router";
import { Faq } from "../components/faq.tsx";
import { Hero } from "../components/hero.tsx";
import { Photo } from "../components/photo.tsx";
import { RoomSlider } from "../components/room-slider.tsx";
import { StaySearch } from "../components/stay-search.tsx";
import { Pending } from "../components/ui.tsx";
import { api } from "../lib/api.ts";

function Strength({ title, children }: { title: string; children: string }) {
  return (
    <div className="flex min-h-[250px] flex-col items-center justify-center px-4 text-center">
      <Star aria-hidden size={36} fill="currentColor" className="text-etoile" />
      <h3 className="titre mt-2">{title}</h3>
      <p className="mt-1 text-lg font-light">{children}</p>
    </div>
  );
}

function Tile({ name, alt }: { name: string; alt: string }) {
  return (
    <div className="h-[250px] overflow-hidden rounded-md">
      <Photo
        name={name}
        alt={alt}
        sizes="(min-width: 1024px) 20rem, 100vw"
        className="size-full transition-transform duration-500 hover:scale-125 motion-reduce:transition-none"
      />
    </div>
  );
}

function AboutUs() {
  return (
    <section id="a-propos" className="mt-16">
      <h2 className="titre mb-8">À propos</h2>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="grid gap-3 sm:grid-cols-2">
          <Strength title="Une équipe présente">
            Quelqu'un pour vous accueillir, du matin au soir
          </Strength>
          <Tile name="kpalime" alt="Chambre claire avec banquette et grand lit" />
          <Tile name="aneho" alt="Chambre aux meubles en bois massif" />
          <Strength title="Des chambres à part">
            Six chambres, chacune avec son nom et son décor
          </Strength>
        </div>
        <div className="relative grid min-h-[26rem] items-center overflow-hidden">
          <Photo
            name="jardin"
            alt=""
            sizes="(min-width: 1024px) 40rem, 100vw"
            className="absolute inset-0 size-full"
          />
          <div className="relative grid h-full content-center justify-items-center gap-5 bg-white/92 p-7 text-center sm:justify-items-start sm:text-left">
            <h3 className="text-4xl sm:text-[2.6rem] sm:leading-tight">
              Un jardin, une piscine, et le calme de Lomé
            </h3>
            <p className="max-w-prose tracking-wide">
              On arrive par le jardin, on pose ses valises dans une chambre qui porte le nom d'une
              ville du Togo, et on finit la journée au bord de l'eau. Le restaurant est à deux pas.
            </p>
            <Link to="/chambres" className="btn btn-or">
              Réserver
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomePage() {
  const { data: rooms, error, refetch } = useQuery({ queryKey: ["rooms"], queryFn: api.rooms });
  return (
    <>
      <title>Hot Hotel, Lomé</title>
      <Hero />
      <main id="contenu" className="cadre">
        <StaySearch />
        <AboutUs />
        <section className="mt-16">
          <h2 className="titre mb-5">Nos chambres</h2>
          {rooms ? <RoomSlider rooms={rooms} /> : <Pending error={error} retry={refetch} />}
        </section>
        <Faq />
      </main>
    </>
  );
}
