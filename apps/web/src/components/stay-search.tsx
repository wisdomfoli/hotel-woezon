import type { RoomType } from "@woezon/shared";
import { addDays, stayProblem, todayAtHotel } from "@woezon/shared/stay";
import { type SubmitEvent, useState } from "react";
import { useNavigate } from "react-router";
import type { Search } from "../lib/api.ts";
import { writeStay } from "../lib/stay.ts";

/** Recherche par dates et voyageurs. Le résultat s'affiche sur /chambres. */
export function StaySearch({ initial = {} }: { initial?: Partial<Search> }) {
  const navigate = useNavigate();
  const today = todayAtHotel();
  const [arrival, setArrival] = useState(initial.arrival ?? addDays(today, 1));
  const [departure, setDeparture] = useState(initial.departure ?? addDays(today, 3));
  const [adults, setAdults] = useState(initial.adults ?? 2);
  const [children, setChildren] = useState(initial.children ?? 0);
  const [type, setType] = useState<RoomType | "">(initial.type ?? "");
  const [problem, setProblem] = useState<string | null>(null);

  const changeArrival = (value: string) => {
    setArrival(value);
    if (value && value >= departure) setDeparture(addDays(value, 1));
  };

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found =
      arrival && departure ? stayProblem(arrival, departure) : "Choisissez vos deux dates.";
    setProblem(found);
    if (!found)
      navigate(
        `/chambres?${writeStay({ arrival, departure, adults, children, type: type || undefined })}`,
      );
  };

  return (
    <form
      onSubmit={submit}
      noValidate
      className="relative z-10 -mt-12 bg-white p-4 font-bold shadow-[0_0.5rem_1rem_rgb(0_0_0/0.15)] sm:p-5"
    >
      <div className="grid grid-cols-2 items-end gap-4 lg:grid-cols-[1fr_1fr_1fr_1fr_1.5fr]">
        <label>
          Arrivée
          <input
            type="date"
            className="champ mt-1"
            value={arrival}
            min={today}
            onChange={(event) => changeArrival(event.target.value)}
          />
        </label>
        <label>
          Départ
          <input
            type="date"
            className="champ mt-1"
            value={departure}
            min={arrival ? addDays(arrival, 1) : today}
            onChange={(event) => setDeparture(event.target.value)}
          />
        </label>
        <label>
          Adultes
          <select
            className="champ mt-1"
            value={adults}
            onChange={(event) => setAdults(Number(event.target.value))}
          >
            {[1, 2, 3, 4].map((count) => (
              <option key={count}>{count}</option>
            ))}
          </select>
        </label>
        <label>
          Enfants
          <select
            className="champ mt-1"
            value={children}
            onChange={(event) => setChildren(Number(event.target.value))}
          >
            {[0, 1, 2].map((count) => (
              <option key={count}>{count}</option>
            ))}
          </select>
        </label>
        <div className="col-span-2 flex items-end lg:col-span-1">
          <label className="min-w-0 flex-1">
            Type de chambre
            <select
              className="champ mt-1 rounded-r-none"
              value={type}
              onChange={(event) => setType(event.target.value as RoomType | "")}
            >
              <option value="">Toutes</option>
              <option value="standard">Standard</option>
              <option value="luxe">Luxe</option>
              <option value="suite">Suite</option>
            </select>
          </label>
          <button type="submit" className="btn btn-contour font-normal">
            Chercher
          </button>
        </div>
      </div>
      {problem && (
        <p role="alert" className="mt-3 font-normal text-rouge">
          {problem}
        </p>
      )}
    </form>
  );
}
