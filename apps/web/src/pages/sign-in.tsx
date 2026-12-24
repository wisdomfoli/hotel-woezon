import { AuthForm } from "../components/auth-form.tsx";
import { Field } from "../components/ui.tsx";
import { api } from "../lib/api.ts";

export function SignInPage() {
  return (
    <AuthForm
      title="Connexion"
      action="Se connecter"
      submit={({ email = "", password = "" }) => api.login({ email, password })}
      other={{ to: "/inscription", question: "Pas encore de compte ?", label: "Créer un compte" }}
      fields={(errors) => (
        <>
          <Field
            label="E-mail"
            name="email"
            type="email"
            autoComplete="email"
            error={errors.email}
          />
          <Field
            label="Mot de passe"
            name="password"
            type="password"
            autoComplete="current-password"
            error={errors.password}
          />
        </>
      )}
    />
  );
}
