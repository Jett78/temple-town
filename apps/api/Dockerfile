# Temple Town API — same multi-stage pattern as healthify-nepal,
# adapted: API port 4000, and the migrator runs `drizzle-kit push`
# (this repo's migration journal stops at 0031 while later migrations
# were hand-written, so push is what builds the full schema on a
# fresh database — the same command used in local verification).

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

# --- Migrator (one-shot: schema push + optional seed) ---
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
CMD ["npx", "drizzle-kit", "push"]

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
