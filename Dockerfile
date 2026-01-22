FROM node:22-alpine AS base
WORKDIR /usr/src/app
RUN corepack enable && corepack prepare pnpm@10.26.0 --activate

FROM base AS deps
COPY package.json pnpm-lock.yaml ./
# CI=true skips postinstall scripts
ENV CI=true
# Install ALL dependencies (including devDependencies)
RUN pnpm install --frozen-lockfile

FROM base AS builder
COPY --from=deps /usr/src/app/node_modules ./node_modules
# Copy remaining source files
COPY . .
RUN pnpm run build

FROM base AS prod-deps
COPY package.json pnpm-lock.yaml ./
# CI=true also for production dependencies
ENV CI=true
RUN pnpm install --frozen-lockfile --prod --ignore-scripts

FROM node:22-alpine AS runner
WORKDIR /usr/src/app
ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nestjs

COPY --from=builder --chown=nestjs:nodejs /usr/src/app/dist ./dist
COPY --from=prod-deps --chown=nestjs:nodejs /usr/src/app/node_modules ./node_modules
COPY package.json ./

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD node -e "fetch('http://127.0.0.1:7000/health').then(()=>process.exit(0)).catch(()=>process.exit(1))"

USER nestjs
EXPOSE 7000

CMD ["node", "dist/src/bin/single"]
