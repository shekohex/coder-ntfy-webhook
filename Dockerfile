# Build stage
FROM oven/bun:1-distroless AS builder
WORKDIR /app

COPY package.json bun.lock tsconfig.json ./
COPY src ./src

# Final stage
FROM oven/bun:1-distroless
WORKDIR /app

COPY --from=builder /app/package.json .
COPY --from=builder /app/bun.lock .
COPY --from=builder /app/tsconfig.json .
COPY --from=builder /app/src ./src

# Run as non-root user
USER nonroot

EXPOSE 3000

ENTRYPOINT ["bun", "run", "src/index.ts"]
