# GameVault production image (Phase 8 deployment).
# Multi-stage: deps → build → slim runtime. The SQLite dev database is NOT
# baked in — mount ./data and point DATABASE_URL at it (or swap to Postgres
# per README before any real deployment).

FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:24-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# A build-time DATABASE_URL keeps Prisma's generate step happy; the real
# URL comes from the runtime environment.
ENV DATABASE_URL="file:./data/build.db"
RUN npm run build

FROM node:24-alpine AS run
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
RUN addgroup -S nodejs && adduser -S nextjs -G nodejs
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/next.config.ts ./next.config.ts
COPY --from=build /app/prisma ./prisma
RUN mkdir -p data && chown nextjs:nodejs data
USER nextjs
EXPOSE 3000
CMD ["npm", "run", "start"]
