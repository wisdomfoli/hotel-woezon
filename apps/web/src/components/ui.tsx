import type { ReactNode } from "react";
import { SiteHeader } from "./navbar.tsx";

type PageProps = {
  /** Titre de l'onglet et, sauf indication contraire, de la page. */
  title: string;
  heading?: string;
  intro?: ReactNode;
  children: ReactNode;
};

/** Pages intérieures : bandeau en dégradé, puis contenu. */
export function Page({ title, heading = title, intro, children }: PageProps) {
  return (
    <>
      <title>{`${title} · Hot Hotel`}</title>
      <SiteHeader className="bg-linear-135 from-nuit to-or">
        <div className="cadre pt-44 pb-24">
          <h1 className="text-4xl sm:text-5xl">{heading}</h1>
          {intro && <div className="mt-3 max-w-2xl text-lg">{intro}</div>}
        </div>
      </SiteHeader>
      <main id="contenu" className="cadre">
        {children}
      </main>
    </>
  );
}

export function ErrorNote({ error }: { error: Error | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="rounded-md border border-rouge bg-white p-3 text-rouge">
      {error.message}
    </p>
  );
}

/** Attente et erreur d'une requête, au même endroit pour toutes les pages. */
export function Pending({ error, retry }: { error: Error | null; retry: () => void }) {
  if (!error) {
    return (
      <p role="status" className="py-10 text-gris">
        Chargement…
      </p>
    );
  }
  return (
    <div className="space-y-4 py-6">
      <ErrorNote error={error} />
      <button type="button" className="btn btn-contour" onClick={retry}>
        Réessayer
      </button>
    </div>
  );
}

type FieldProps = {
  label: string;
  name: string;
  hint?: string;
  error?: string | undefined;
} & React.ComponentProps<"input">;

export function Field({ label, name, hint, error, ...input }: FieldProps) {
  const noteId = `${name}-note`;
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={name} className="mb-1 block font-medium">
        {label}
      </label>
      <input
        id={name}
        name={name}
        className="champ"
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? noteId : undefined}
        {...input}
      />
      {note && (
        <p id={noteId} className={`mt-1 text-sm ${error ? "text-rouge" : "text-gris"}`}>
          {note}
        </p>
      )}
    </div>
  );
}
