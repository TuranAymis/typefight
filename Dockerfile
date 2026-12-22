# syntax=docker/dockerfile:1
# TypeFight production image: the API and the built web app in one Node.js process, port 8787.
# Used by deploy/compose.server.yml; see docs/DEPLOY.md.

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/engine/package.json packages/engine/
COPY packages/texts/package.json packages/texts/
RUN npm ci --no-audit --no-fund
COPY tsconfig.base.json ./
COPY packages packages
COPY apps apps
# Public build settings of the web app (apps/web/src/vite-env.d.ts); the API is on the same origin.
ARG VITE_FEEDBACK_URL=
ENV VITE_FEEDBACK_URL=${VITE_FEEDBACK_URL}
RUN npm run build -w @typefight/web && npm run build -w @typefight/api

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8787 WEB_ROOT=/app/web MIGRATIONS_DIR=/app/migrations
COPY --from=build /app/apps/api/dist ./
COPY --from=build /app/apps/web/dist ./web
COPY --from=build /app/apps/api/migrations-postgres ./migrations
# The bundle is an ES module.
RUN echo '{"type":"module"}' > package.json
USER node
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --start-interval=2s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8787/health/db >/dev/null || exit 1
CMD ["node", "--enable-source-maps", "server.js"]
