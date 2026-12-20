# Production stage - single stage to avoid copy issues
FROM node:20-alpine

# Install all dependencies including build tools and OpenSSL
RUN apk add --no-cache python3 make g++ openssl openssl-dev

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

# Set working directory to API
WORKDIR /app/apps/api

# Expose port
EXPOSE 3001

# Run migrations and start server
CMD ["sh", "-c", "pnpm exec prisma migrate deploy --schema=../../prisma/schema.prisma && pnpm exec tsx src/server.ts"]
