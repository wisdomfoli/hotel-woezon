---
paths:
  - "apps/web/**"
---

# apps/web (React)

React, Vite, TypeScript, Tailwind CSS 4, TanStack Query. Jamais Next.js.

- Tous les appels passent par `src/lib/api.ts`. Le site et l'API ont la même origine (proxy Vite en développement).
- Les dates et voyageurs choisis vivent dans l'adresse de la page (`src/lib/stay.ts`), pas dans un état global.
- Importer les fonctions depuis `@woezon/shared/stay` et seulement des types depuis `@woezon/shared`, sinon Zod part dans le navigateur.
- Le design vient de l'ancienne version (Hot Hotel) et Wisdom y tient : photo plein écran avec carrousel, menu flouté, barre de recherche blanche à cheval sur l'image, titres dorés, boutons dorés carrés, prix sur étiquette bleue, bandeau en dégradé sur les pages intérieures. Ne pas changer de direction sans qu'il le demande.
- Couleurs : variables de `src/index.css`. `or` pour les titres, `or-fonce` pour les boutons et les petits textes (contraste).
- Police : Lato, hébergée dans le projet avec `@fontsource/lato` (300, 400, 700). Pas de lien Google Fonts, la CSP le bloque.
- Une page intérieure utilise `Page` (`components/ui.tsx`), qui pose le bandeau et le menu.
- La politique CSP interdit les scripts et styles en ligne, et tout domaine extérieur.
- Textes en français, contrôles avec un nom accessible, cibles d'au moins 44 px.
