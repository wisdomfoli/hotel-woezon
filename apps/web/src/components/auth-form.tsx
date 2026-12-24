import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { User } from "@woezon/shared";
import type { ReactNode, SubmitEvent } from "react";
import { Link, Navigate, useSearchParams } from "react-router";
import { RequestError } from "../lib/api.ts";
import { safeReturn } from "../lib/stay.ts";
import { useUser } from "../lib/user.ts";
import { ErrorNote, Page } from "./ui.tsx";

type AuthFormProps = {
  title: string;
  action: string;
  submit: (values: Record<string, string>) => Promise<User>;
  other: { to: string; question: string; label: string };
  fields: (errors: Record<string, string>) => ReactNode;
};

/** Cadre commun à la connexion et à l'inscription. Une fois connecté, on repart où on en était. */
export function AuthForm({ title, action, submit, other, fields }: AuthFormProps) {
  const [params] = useSearchParams();
  const queryClient = useQueryClient();
  const { data: user } = useUser();
  const send = useMutation({
    mutationFn: submit,
    onSuccess: (signedIn) => queryClient.setQueryData(["me"], signedIn),
  });

  if (user) {
    const wanted = params.get("retour");
    return (
      <Navigate to={!wanted && user.role === "staff" ? "/gestion" : safeReturn(wanted)} replace />
    );
  }

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    send.mutate(values);
  };
  const errors = send.error instanceof RequestError ? send.error.fields : {};
  const isFieldError = Object.keys(errors).length > 0;

  return (
    <Page title={title}>
      <div className="mx-auto mt-10 max-w-md">
        {params.has("retour") && (
          <p className="mt-3 text-gris">
            Vos dates sont gardées, vous les retrouverez juste après.
          </p>
        )}
        <form onSubmit={onSubmit} noValidate className="mt-7 space-y-4">
          {fields(errors)}
          {!isFieldError && <ErrorNote error={send.error} />}
          <button type="submit" className="btn btn-or w-full rounded-md" disabled={send.isPending}>
            {send.isPending ? "Un instant…" : action}
          </button>
        </form>
        <p className="mt-6">
          {other.question}{" "}
          <Link to={`${other.to}?${params}`} className="font-semibold underline underline-offset-4">
            {other.label}
          </Link>
        </p>
      </div>
    </Page>
  );
}
