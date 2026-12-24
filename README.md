# Hot Hotel

[![CI](https://github.com/wisdomfoli/hotel-woezon/actions/workflows/ci.yml/badge.svg)](https://github.com/wisdomfoli/hotel-woezon/actions/workflows/ci.yml)

Réservation en ligne pour un hôtel de six chambres à Lomé : on cherche des dates, on réserve, on annule. L'hôtel suit ses arrivées et change ses tarifs.

L'hôtel est fictif.

![Page d'accueil](docs/captures/accueil.webp)

## Ce que fait l'application

- **Client** : recherche par dates et voyageurs, calendrier des nuits prises pour chaque chambre, réservation, annulation jusqu'à la veille de l'arrivée.
- **Hôtel** : séjours à venir, en cours et passés avec les coordonnées des clients, tarifs, fermeture d'une chambre, messages reçus par la page Contact.

Le paiement se fait à l'hôtel. L'application n'envoie pas d'e-mail.

## Points techniques

**Pas de double réservation, même au même instant.** Vérifier puis réserver en JavaScript laisse passer deux clients qui cliquent ensemble. Ici, PostgreSQL refuse lui-même deux séjours qui se chevauchent dans une chambre :

```sql
CONSTRAINT bookings_no_overlap EXCLUDE USING gist (
  room_id WITH =,
  daterange(arrival, departure, '[)') WITH &&
) WHERE (status = 'confirmed')
```

Un test lance dix réservations simultanées : une seule passe, les neuf autres reçoivent une réponse 409.

**Un seul contrat pour l'API et le site.** Les schémas Zod et les types vivent dans `packages/shared`. Renommer un champ casse la compilation des deux côtés.

**Sécurité.** Mots de passe hachés avec argon2id, session dans un cookie `HttpOnly` dont seule l'empreinte est en base, prix calculé par le serveur, essais de connexion limités, politique CSP stricte. La réservation d'un autre client répond 404.

## Stack

TypeScript · React 19, Vite, Tailwind CSS 4, TanStack Query · Express 5, Drizzle, PostgreSQL · Vitest, Supertest, Playwright, axe · pnpm, Nx, Biome

## Lancer le projet

Il faut Node 22.18 ou plus, pnpm et Docker.

```bash
pnpm install
cp .env.example .env        # remplir STAFF_EMAIL et STAFF_PASSWORD
docker compose up -d        # PostgreSQL sur le port 5434
pnpm db:migrate
pnpm db:seed                # les chambres et le compte de l'hôtel
pnpm dev                    # http://localhost:5173
```

## Tests

```bash
pnpm test                               # règles, API sur une vraie base PostgreSQL
pnpm exec playwright install chromium   # une seule fois
pnpm test:e2e                           # parcours sur ordinateur et téléphone, accessibilité
```

## Structure

```text
apps/api          API Express : auth, rooms, bookings, contact, admin
apps/web          site React
packages/shared   schémas, types et règles de dates
e2e               parcours Playwright
```

## Mise en ligne

Le `Dockerfile` produit une seule image : l'API, qui sert aussi le site. Elle applique les migrations au démarrage. Variables à fournir : `DATABASE_URL`, `PUBLIC_URL` (l'adresse en https) et `TRUST_PROXY=1` derrière le proxy de l'hébergeur.
