# ============================================
# Stage 1: Build
# ============================================
FROM node:20-alpine AS builder

# Install pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

# Copy package files from monorepo root
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY tsconfig.base.json nx.json ./

# Copy api project
COPY api ./api/

# Install all dependencies
RUN pnpm install --frozen-lockfile

# Generate Prisma client
RUN pnpm exec prisma generate --schema=api/prisma/schema.prisma

# Build the application
RUN pnpm nx build api

# ============================================
# Stage 2: Production
# ============================================
FROM node:20-alpine AS production

WORKDIR /app

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nestjs -u 1001

# Copy built application from builder stage
COPY --from=builder /app/dist/api ./dist/api

# Copy node_modules from builder (pnpm structure)
COPY --from=builder /app/node_modules ./node_modules

# Copy Prisma schema for db push at startup
COPY --from=builder /app/api/prisma ./prisma

# Copy entrypoint script
COPY api/entrypoint.sh ./entrypoint.sh

# Make entrypoint executable and change ownership
RUN chmod +x ./entrypoint.sh && \
    chown -R nestjs:nodejs /app

USER nestjs

# Expose port
EXPOSE 3000

# Health check - accepts any HTTP response (401 = server is up)
HEALTHCHECK --interval=30s --timeout=3s --start-period=15s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3000/api/auth/me',(r)=>{process.exit(r.statusCode<500?0:1)}).on('error',()=>process.exit(1))"

# Run entrypoint (db push + start app)
ENTRYPOINT ["./entrypoint.sh"]
