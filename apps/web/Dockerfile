# Stage 1: Builder - produce standalone output
FROM node:20-alpine AS builder
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
# Provide API base URL at build time (can be overridden via --build-arg)
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_FRONTEND_URL
ENV NEXT_PUBLIC_FRONTEND_URL=$NEXT_PUBLIC_FRONTEND_URL
# Copy entire monorepo so workspace packages resolve correctly
COPY . .
RUN npm ci
WORKDIR /app/apps/web
ENV NEXT_TURBOPACK=0
RUN npm run build

# Stage 2: Production Runtime - minimal, standalone
FROM node:20-alpine AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_SHARP_PATH=/app/node_modules/sharp
ENV PORT=3005
WORKDIR /app
# Expose API URL at runtime for server-side usage
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_FRONTEND_URL
ENV NEXT_PUBLIC_FRONTEND_URL=$NEXT_PUBLIC_FRONTEND_URL
# Run as non-root
RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001
# Copy minimal standalone output
COPY --from=builder /app/apps/web/public ./public
COPY --from=builder /app/apps/web/.next/standalone/apps/web ./
COPY --from=builder /app/apps/web/.next/standalone/node_modules ./node_modules
COPY --from=builder /app/apps/web/.next/static ./.next/static
USER nextjs
EXPOSE 3005
CMD ["node", "server.js"]
