# Build stage
FROM node:20-alpine AS builder

# Install pnpm
RUN npm install -g pnpm@12.16.1

WORKDIR /app

# Copy workspace files
COPY pnpm-lock.yaml package.json pnpm-workspace.yaml ./
COPY packages ./packages
COPY apps/api ./apps/api

# Install dependencies
RUN pnpm install --frozen-lockfile

# Generate Prisma client
WORKDIR /app/apps/api
RUN pnpm exec prisma generate

# Production stage
FROM node:20-alpine

# Install pnpm
RUN npm install -g pnpm@12.16.1

WORKDIR /app

# Copy built application
COPY --from=builder /app ./

WORKDIR /app/apps/api

# Expose port
EXPOSE 3001

# Run migrations and start
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && pnpm start"]
