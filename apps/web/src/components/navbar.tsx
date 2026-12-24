import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Menu, X } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import { api } from "../lib/api.ts";
import { useUser } from "../lib/user.ts";

function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: api.logout,
    onSuccess: async () => {
      await navigate("/");
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== "me" });
      queryClient.setQueryData(["me"], null);
    },
  });
}

function Navbar({ dark = false }: { dark?: boolean }) {
  const { data: user } = useUser();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const links = [
    ["/", "Accueil"],
    ["/chambres", "Chambres"],
    ["/contact", "Contact"],
    ...(user?.role === "guest" ? [["/reservations", "Mes séjours"]] : []),
    ...(user?.role === "staff" ? [["/gestion", "Gestion"]] : []),
  ] as [string, string][];

  return (
    <nav
      aria-label={dark ? "Principale" : "Principale, en haut de page"}
      className="flex min-h-[85px] flex-wrap items-center px-4 md:flex-nowrap md:px-6"
    >
      <Link
        to="/"
        className={`mr-auto inline-flex min-h-11 items-center text-[1.75rem] font-medium ${dark ? "text-or-clair" : "text-or"}`}
      >
        Hot Hotel
      </Link>
      <button
        type="button"
        className="grid size-11 place-items-center md:hidden"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
        onClick={() => setOpen(!open)}
      >
        {open ? <X aria-hidden /> : <Menu aria-hidden />}
      </button>
      <div
        id={menuId}
        className={`${open ? "block" : "hidden"} w-full pb-5 md:flex md:w-auto md:items-center md:gap-7 md:pb-0`}
      >
        <ul className="md:flex md:gap-7">
          {links.map(([to, label]) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === "/"}
                className="lien-menu"
                onClick={() => setOpen(false)}
              >
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
        <Link to="/chambres" className="btn btn-or mt-3 md:mt-0" onClick={() => setOpen(false)}>
          Réserver
        </Link>
      </div>
    </nav>
  );
}

function TopBar() {
  const { data: user, isPending } = useUser();
  const logout = useLogout();
  return (
    <div className="flex min-h-[50px] items-center justify-between gap-4 text-[0.85rem] tracking-wide">
      <p>
        Lomé, Togo<span className="hidden sm:inline"> | Arrivée dès 14 h, départ avant 11 h</span>
      </p>
      <div className={`flex gap-5 text-base tracking-normal ${isPending ? "invisible" : ""}`}>
        {user ? (
          <>
            <span className="hidden min-h-11 items-center sm:inline-flex">{user.firstName}</span>
            <button
              type="button"
              className="min-h-11 hover:text-or-clair"
              onClick={() => logout.mutate()}
              disabled={logout.isPending}
            >
              Déconnexion
            </button>
          </>
        ) : (
          <>
            <Link to="/connexion" className="inline-flex min-h-11 items-center hover:text-or-clair">
              Connexion
            </Link>
            <Link
              to="/inscription"
              className="hidden min-h-11 items-center hover:text-or-clair sm:inline-flex"
            >
              S'inscrire
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

/** Barre d'infos et menu flouté posés sur une photo ou un dégradé, puis menu blanc une fois passés. */
export function SiteHeader({ className, children }: { className: string; children?: ReactNode }) {
  const bar = useRef<HTMLDivElement>(null);
  const [passed, setPassed] = useState(false);

  useEffect(() => {
    if (!bar.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setPassed(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(bar.current);
    return () => observer.disconnect();
  }, []);

  return (
    <header className={`sur-sombre relative text-white ${className}`}>
      <div className="absolute inset-x-0 top-0 z-20">
        <div className="cadre">
          <TopBar />
          <div ref={bar} className="rounded-[10px] bg-black/35 backdrop-blur-[5px]">
            <Navbar dark />
          </div>
        </div>
      </div>
      {passed && (
        <div className="fixed inset-x-0 top-0 z-30 bg-white text-encre shadow-md">
          <div className="cadre">
            <Navbar />
          </div>
        </div>
      )}
      {children}
    </header>
  );
}
