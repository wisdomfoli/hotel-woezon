import { useMutation } from "@tanstack/react-query";
import type { SubmitEvent } from "react";
import { Photo } from "../components/photo.tsx";
import { ErrorNote, Field, Page } from "../components/ui.tsx";
import { api, RequestError } from "../lib/api.ts";

function ContactForm() {
  const send = useMutation({ mutationFn: api.sendMessage });
  const errors = send.error instanceof RequestError ? send.error.fields : {};

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const text = (name: string) => String(values.get(name) ?? "");
    send.mutate({
      name: text("name"),
      email: text("email"),
      phone: text("phone"),
      body: text("body"),
    });
  };

  if (send.isSuccess) {
    return (
      <p role="status" className="border border-trait border-t-4 border-t-or p-6 text-lg">
        Votre message est bien arrivé à la réception.
      </p>
    );
  }
  return (
    <form onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Field label="Nom complet" name="name" autoComplete="name" error={errors.name} />
      </div>
      <Field label="E-mail" name="email" type="email" autoComplete="email" error={errors.email} />
      <Field label="Téléphone" name="phone" type="tel" autoComplete="tel" error={errors.phone} />
      <div className="sm:col-span-2">
        <label htmlFor="body" className="mb-1 block font-medium">
          Message
        </label>
        <textarea
          id="body"
          name="body"
          rows={5}
          maxLength={2000}
          className="champ py-2"
          aria-invalid={errors.body ? true : undefined}
          aria-describedby={errors.body ? "body-note" : undefined}
        />
        {errors.body && (
          <p id="body-note" className="mt-1 text-sm text-rouge">
            {errors.body}
          </p>
        )}
      </div>
      <div className="space-y-4 text-center sm:col-span-2">
        {Object.keys(errors).length === 0 && <ErrorNote error={send.error} />}
        <button
          type="submit"
          className="btn btn-or w-full rounded-md sm:w-72"
          disabled={send.isPending}
        >
          {send.isPending ? "Envoi…" : "Envoyer"}
        </button>
      </div>
    </form>
  );
}

export function ContactPage() {
  return (
    <Page title="Contact" heading="Contactez-nous">
      <div className="mt-12 grid items-center gap-8 md:grid-cols-2">
        <div className="md:px-6 md:text-center">
          <h2 className="text-[1.75rem]">Une question avant de réserver ?</h2>
          <p className="mt-3 text-lg text-gris">
            Un lit pour bébé, une arrivée tardive, un anniversaire à préparer : écrivez à la
            réception. Pour annuler un séjour, passez plutôt par « Mes séjours ».
          </p>
        </div>
        <Photo
          name="piscine-nuit"
          alt="La piscine et les palmiers à la tombée de la nuit"
          sizes="(min-width: 768px) 40rem, 100vw"
          className="h-72 w-full"
        />
      </div>
      <section className="mx-auto mt-14 max-w-4xl">
        <h2 className="titre mb-6 text-center">Envoyer un message</h2>
        <ContactForm />
      </section>
    </Page>
  );
}
