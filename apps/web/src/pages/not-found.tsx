import { Link } from "react-router";
import { Page } from "../components/ui.tsx";

export function NotFoundPage() {
  return (
    <Page title="Page introuvable" heading="Cette page n'existe pas">
      <p className="mt-12 mb-6 text-lg text-gris">
        L'adresse est fausse ou la page a été déplacée.
      </p>
      <Link to="/" className="btn btn-or">
        Retour à l'accueil
      </Link>
    </Page>
  );
}
