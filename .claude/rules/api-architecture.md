---
paths:
  - "apps/api/**"
---

# apps/api (Express)

- Un dossier par domaine : `routes.ts` valide, appelle le service, répond. `service.ts` porte les règles et les requêtes Drizzle.
- Toute entrée passe par un schéma Zod de `packages/shared`.
- L'identité vient de la session (`currentUser(res)`), jamais d'un identifiant reçu.
- La ressource d'un autre client répond 404, pas 403 : on ne confirme pas qu'elle existe.
- Les prix sont lus en base et figés dans la réservation.
- La contrainte `bookings_no_overlap` empêche les doubles réservations. Ne pas la remplacer par une vérification en JavaScript : deux demandes simultanées passeraient.
- Une migration est un fichier `drizzle/NNNN_nom.sql`. On n'en modifie jamais une déjà appliquée. Mettre `src/db/schema.ts` à jour avec elle.
- Une route livrée a ses tests : anonyme, mauvais compte, bon compte.
