import { ChevronDown } from "lucide-react";

const questions = [
  ["Où se trouve Hot Hotel ?", "À Lomé, au Togo."],
  [
    "Combien coûte une nuit ?",
    "Le prix dépend de la chambre et vaut pour la chambre entière. Indiquez vos dates en haut de la page pour voir le total de votre séjour.",
  ],
  [
    "Quand et comment payer ?",
    "À l'hôtel, le jour de votre arrivée. Aucune carte n'est demandée en ligne.",
  ],
  [
    "Puis-je annuler ma réservation ?",
    "Oui, gratuitement, jusqu'à la veille de l'arrivée, depuis la page « Mes séjours ».",
  ],
  [
    "Y a-t-il une piscine ?",
    "Oui, une piscine extérieure au milieu du jardin, ouverte à tous les clients.",
  ],
  ["Y a-t-il un restaurant ?", "Oui, dans l'hôtel, avec une salle ouverte sur les plantes."],
] as const;

export function Faq() {
  return (
    <section id="questions" className="mt-16">
      <h2 className="titre mb-8">Questions fréquentes</h2>
      <div className="border-t border-trait">
        {questions.map(([question, answer]) => (
          <details key={question} className="group border-b border-trait">
            <summary className="flex min-h-14 items-center justify-between gap-4 px-4 py-3 marker:content-none group-open:bg-[#faf4e8] group-open:text-or-fonce [&::-webkit-details-marker]:hidden">
              {question}
              <ChevronDown
                aria-hidden
                className="shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"
              />
            </summary>
            <p className="max-w-prose px-4 py-4">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
