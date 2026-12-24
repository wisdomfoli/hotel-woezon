import type { ComponentProps } from "react";
import { Navigate, useLocation } from "react-router";
import { useUser } from "../lib/user.ts";
import { Page, Pending } from "./ui.tsx";

/** Confort d'affichage seulement : c'est l'API qui protège les données. */
export function RequireUser({ title, ...page }: ComponentProps<typeof Page>) {
  const { data: user, error, refetch } = useUser();
  const { pathname } = useLocation();
  if (user === undefined) {
    return (
      <Page title={title}>
        <Pending error={error} retry={refetch} />
      </Page>
    );
  }
  if (!user) return <Navigate to={`/connexion?retour=${encodeURIComponent(pathname)}`} replace />;
  return <Page title={title} {...page} />;
}
