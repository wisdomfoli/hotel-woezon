# Hot Hotel

Réservation en ligne pour un hôtel fictif de six chambres à Lomé. Projet de portfolio de Wisdom. Nom technique du dépôt et des paquets : `woezon`. Répondre en français.

Monorepo pnpm + Nx : API Express, site React (Vite), contrats partagés.

## Commandes

```bash
docker compose up -d   # PostgreSQL sur 5434
pnpm db:migrate
pnpm db:seed           # chambres, et compte de l'hôtel si STAFF_* est rempli
pnpm dev               # site sur 5173, API sur 4000

pnpm lint              # Biome
pnpm typecheck
pnpm test              # Vitest, base woezon_test recréée à chaque fois
pnpm test:e2e          # Playwright, base woezon_e2e_test
pnpm build
```

Toujours `pnpm`, jamais `npm` ni `yarn`.

## Carte du dépôt

| Chemin | Rôle | Règle détaillée |
| --- | --- | --- |
| `apps/api` | API Express, PostgreSQL | [api-architecture](.claude/rules/api-architecture.md) |
| `apps/web` | Site React | [web-architecture](.claude/rules/web-architecture.md) |
| `packages/shared` | Schémas Zod, types, règles de dates | |
| `e2e` | Parcours Playwright, ordinateur et téléphone | |

## Conventions

- TypeScript strict. Node exécute les fichiers `.ts` tels quels : imports avec l'extension `.ts`, ni `enum` ni propriétés de constructeur.
- Un contrat entre l'API et le site se déclare dans `packages/shared`, jamais des deux côtés.
- Dates de séjour : chaînes `AAAA-MM-JJ`, sans fuseau. Prix : entiers en francs CFA.
- Vérifier la version actuelle d'un paquet avant de l'ajouter. Jamais de secret committé.
- Notes du projet dans Obsidian : `~/Documents/Notes/hotel-woezon/`.

## Git

- Branche de travail : `develop`. Les PR ciblent `main`.
- Conventional Commits, scope = app ou paquet : `feat(api): …`.
- Ne commit et ne push que si on te le demande.

## Avant de considérer une tâche terminée

1. `pnpm lint`, `pnpm typecheck`, `pnpm test`.
2. `pnpm test:e2e` si un écran ou une route a changé.
3. Signale ce qui n'a pas pu être vérifié.
