# Build stage
FROM node:20-alpine AS builder

# Install build dependencies including OpenSSL
RUN apk add --no-cache python3 make g++ openssl-dev

# Install pnpm
RUN npm install -g pnpm@12.16.1

WORKDIR /app

# Copy workspace files
COPY pnpm-lock.yaml package.json pnpm-workspace.yaml ./
COPY packages ./packages
COPY apps/api ./apps/api
COPY prisma ./prisma

# Install dependencies
RUN pnpm install --frozen-lockfile

# Generate Prisma client
RUN pnpm exec prisma generate --schema=./prisma/schema.prisma

# Production stage
FROM node:20-alpine

# Install runtime dependencies
RUN apk add --no-cache openssl

# Install pnpm
RUN npm install -g pnpm@12.16.1

WORKDIR /app

# Copy built application
COPY --from=builder /app ./

WORKDIR /app/apps/api

# Expose port
EXPOSE 3001

# Generate Prisma client, run migrations, and start server
CMD ["sh", "-c", "cd /app && pnpm exec prisma generate --schema=./prisma/schema.prisma && cd /app/apps/api && pnpm exec prisma migrate deploy --schema=../../prisma/schema.prisma && pnpm exec tsx src/server.ts"]
