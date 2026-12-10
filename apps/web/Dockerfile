# Temple Town Web — same pattern as healthify-nepal (Next standalone),
# adapted: port 3000, and the API URL is a runtime env (the web proxies
# /api to API_URL via next.config rewrites), so no build-time API URL
# is baked into the image.

# --- Base ---
FROM node:20-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json turbo.json ./
COPY apps/web/package.json apps/web/
COPY packages/ packages/
RUN npm install --workspaces --include-workspace-root

# --- Builder ---
FROM base AS builder
COPY . .
RUN npm run build --workspace=apps/web

# --- Production ---
FROM node:20-alpine AS production
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs
# Monorepo standalone layout: server entry is apps/web/server.js,
# workspace node_modules sit at the standalone root.
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder /app/apps/web/public ./apps/web/public
USER nextjs
ENV PORT=3000
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
