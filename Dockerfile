FROM node:24-slim AS base
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/

FROM base AS web
RUN pnpm install --frozen-lockfile --ignore-scripts
COPY . .
RUN pnpm --filter @woezon/web build

# Image finale : l'API, qui sert aussi le site compilé. Node lit le TypeScript directement.
FROM base
ENV NODE_ENV=production WEB_DIST=/app/apps/web/dist
RUN pnpm install --frozen-lockfile --prod --ignore-scripts --filter "@woezon/api..."
COPY packages/shared packages/shared
COPY apps/api apps/api
COPY --from=web /app/apps/web/dist apps/web/dist
WORKDIR /app/apps/api
USER node
EXPOSE 4000
CMD ["sh", "-c", "node src/db/migrate.ts && exec node src/main.ts"]
