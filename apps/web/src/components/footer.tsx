import { Link } from "react-router";

const columns = [
  {
    title: "Explorer",
    links: [
      ["/", "Accueil"],
      ["/chambres", "Chambres"],
      ["/contact", "Contact"],
    ],
  },
  {
    title: "En savoir plus",
    links: [
      ["/#a-propos", "À propos"],
      ["/#questions", "Questions fréquentes"],
      ["/reservations", "Mes séjours"],
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="mt-20 bg-fond pt-12">
      <div className="cadre">
        <div className="flex flex-col gap-10 md:flex-row md:justify-between">
          <div className="max-w-md">
            <p className="titre font-medium">Hot Hotel</p>
            <p className="text-sm">Un hôtel exquis</p>
            <p className="mt-5 text-gris">
              Cet hôtel n'existe pas : le site est un projet de démonstration. Aucune réservation
              n'est réelle, aucun paiement n'est demandé. N'utilisez pas un mot de passe que vous
              avez ailleurs.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:gap-16">
            {columns.map(({ title, links }) => (
              <div key={title}>
                <h2 className="titre text-2xl">{title}</h2>
                <ul className="mt-2">
                  {links.map(([to, label]) => (
                    <li key={to}>
                      <Link
                        to={to}
                        className="inline-flex min-h-11 items-center font-medium tracking-wide hover:text-or-fonce"
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-8 border-t border-or py-6 text-center">Hot Hotel, Lomé, 2026</p>
      </div>
    </footer>
  );
}
