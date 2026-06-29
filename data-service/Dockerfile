FROM node:20-alpine AS builder

RUN corepack enable && corepack prepare pnpm@9 --activate

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY tsconfig.base.json nx.json ./

COPY data-service ./data-service/

RUN pnpm install --frozen-lockfile

RUN pnpm exec prisma generate --schema=data-service/prisma/schema.prisma

RUN pnpm nx build data-service

FROM node:20-alpine AS production

WORKDIR /app

RUN addgroup -g 1001 -S nodejs && \
    adduser -S nestjs -u 1001

COPY --from=builder /app/dist/data-service ./dist/data-service
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/data-service/node_modules/@prisma/client-ds ./data-service/node_modules/@prisma/client-ds
COPY --from=builder /app/data-service/prisma ./data-service/prisma

COPY data-service/entrypoint.sh ./entrypoint.sh
RUN chmod +x ./entrypoint.sh && chown -R nestjs:nodejs /app

USER nestjs

EXPOSE 3001

ENTRYPOINT ["./entrypoint.sh"]
