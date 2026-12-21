# Temple Town API — same multi-stage pattern as healthify-nepal,
# adapted: API port 4000, and the migrator runs `drizzle-kit migrate`
# (Step 98 squashed baseline in src/db/migrations-v2; the old
# migrations/ journal stopped at 0031 with hand-written files after
# it, which generate/migrate ignored).

# --- Base ---
FROM node:20-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json turbo.json ./
COPY apps/api/package.json apps/api/
COPY packages/ packages/
RUN npm install --workspaces --include-workspace-root

# --- Development ---
FROM base AS development
COPY . .
CMD ["npm", "run", "start:dev", "--workspace=apps/api"]

# --- Builder ---
FROM base AS builder
COPY . .
RUN npm run build --workspace=apps/api

# --- Migrator (one-shot: apply migrations + optional seed) ---
FROM node:20-alpine AS migrator
WORKDIR /app
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json turbo.json ./
COPY apps/api/package.json apps/api/
COPY packages/ packages/
RUN npm install --workspaces --include-workspace-root
COPY apps/api/drizzle.config.ts apps/api/
COPY apps/api/src/ apps/api/src/
COPY apps/api/tsconfig.json apps/api/
COPY apps/api/tsconfig.build.json apps/api/
WORKDIR /app/apps/api
CMD ["npx", "drizzle-kit", "migrate"]

# --- Production ---
FROM node:20-alpine AS production
WORKDIR /app
RUN apk add --no-cache libc6-compat
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nestjs
COPY package.json package-lock.json turbo.json ./
COPY apps/api/package.json apps/api/
COPY packages/ packages/
RUN npm install --workspaces --include-workspace-root --omit=dev && npm cache clean --force
COPY --from=builder /app/apps/api/dist ./dist
COPY --from=builder /app/apps/api/src ./src
COPY apps/api/entrypoint.sh ./
RUN chmod +x entrypoint.sh
USER nestjs
EXPOSE 4000
ENTRYPOINT ["./entrypoint.sh"]
