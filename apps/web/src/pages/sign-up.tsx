import { AuthForm } from "../components/auth-form.tsx";
import { Field } from "../components/ui.tsx";
import { api } from "../lib/api.ts";

export function SignUpPage() {
  return (
    <AuthForm
      title="Créer un compte"
      action="Créer mon compte"
      submit={({ firstName = "", lastName = "", email = "", phone = "", password = "" }) =>
        api.register({ firstName, lastName, email, phone, password })
      }
      other={{ to: "/connexion", question: "Déjà un compte ?", label: "Se connecter" }}
      fields={(errors) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Prénom"
              name="firstName"
              autoComplete="given-name"
              error={errors.firstName}
            />
            <Field label="Nom" name="lastName" autoComplete="family-name" error={errors.lastName} />
          </div>
          <Field
            label="E-mail"
            name="email"
            type="email"
            autoComplete="email"
            error={errors.email}
          />
          <Field
            label="Téléphone"
            name="phone"
            type="tel"
            autoComplete="tel"
            hint="Pour vous joindre le jour de l'arrivée."
            error={errors.phone}
          />
          <Field
            label="Mot de passe"
            name="password"
            type="password"
            autoComplete="new-password"
            hint="10 caractères au minimum."
            error={errors.password}
          />
        </>
      )}
    />
  );
}
