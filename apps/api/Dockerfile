<<<<<<< HEAD
# Base stage
=======
# Temple Town API — same multi-stage pattern as healthify-nepal,
# adapted: API port 4000, and the migrator runs `drizzle-kit migrate`
# (Step 98 squashed baseline in src/db/migrations-v2; the old
# migrations/ journal stopped at 0031 with hand-written files after
# it, which generate/migrate ignored).

# --- Base ---
>>>>>>> 6750a9b1159b08e070188e0c0f9be54b32ff29de
FROM node:20-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl

# Development stage
FROM base AS development
COPY package*.json ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json
COPY apps/docs/package.json ./apps/docs/package.json
COPY packages/ ./packages/
RUN npm install
COPY apps/api/ ./apps/api/
EXPOSE 3001
CMD ["npm", "run", "start:dev", "--workspace=apps/api"]

# Builder stage
FROM base AS builder
COPY package*.json ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json
COPY apps/docs/package.json ./apps/docs/package.json
COPY packages/ ./packages/
RUN npm ci
COPY apps/api/ ./apps/api/
RUN npm run build --workspace=apps/api

<<<<<<< HEAD
# Production stage (slim — no workspace overhead, no migration tooling)
FROM base AS production
ENV NODE_ENV=production
WORKDIR /app/apps/api
=======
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
>>>>>>> 6750a9b1159b08e070188e0c0f9be54b32ff29de

# Strip devDependencies from package.json so workspace-only packages
# (@repo/*) are never resolved, then install only production deps
COPY apps/api/package.json ./package.json
RUN node -e "const p=require('./package.json'); delete p.devDependencies; require('fs').writeFileSync('./package.json', JSON.stringify(p, null, 2));"
RUN npm install --omit=dev --ignore-scripts && npm cache clean --force

# Copy built application
COPY --from=builder /app/apps/api/dist ./dist

# Copy entrypoint script
COPY apps/api/entrypoint.sh ./entrypoint.sh
RUN chmod +x ./entrypoint.sh

EXPOSE 3001
ENTRYPOINT ["./entrypoint.sh"]

# Migrator stage (used by make migrate-*)
FROM builder AS migrator
RUN npm install drizzle-kit@0.31.10 ts-node@10.9.2 tsconfig-paths@4.2.0 --no-save
WORKDIR /app/apps/api
ENTRYPOINT ["npx", "drizzle-kit", "push"]
