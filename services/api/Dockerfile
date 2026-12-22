# syntax=docker/dockerfile:1
# Build from the IslandOfWord repository root so `packages/curriculum/*.json`
# is embedded cleanly from the single source of truth:
#   docker build -f services/api/Dockerfile -t islandofword-api .

FROM rust:1-slim-bookworm AS builder

WORKDIR /workspace/services/api

# Cache dependency compilation first
COPY services/api/Cargo.toml services/api/Cargo.lock ./
RUN mkdir -p src && \
    echo 'fn main() {}' > src/main.rs && \
    echo '' > src/lib.rs && \
    cargo build --release --locked && \
    rm -rf src

# Copy real API source and shared curriculum JSONs, then build release binary
COPY packages/curriculum /workspace/packages/curriculum
COPY services/api/src ./src
RUN touch src/main.rs src/lib.rs && \
    cargo build --release --locked --bin island-of-word-api

FROM debian:bookworm-slim AS runner

RUN apt-get update && \
    apt-get install -y --no-install-recommends ca-certificates curl && \
    rm -rf /var/lib/apt/lists/* && \
    useradd --system --create-home --uid 10001 appuser && \
    mkdir -p /data && \
    chown -R appuser:appuser /data

ENV PORT=4000 \
    STORAGE_BACKEND=json \
    STATE_FILE_PATH=/data/store.json \
    IDENTITY_SERVICE_URL=http://edtech-identity-service:8786

WORKDIR /app
COPY --from=builder /workspace/services/api/target/release/island-of-word-api /usr/local/bin/island-of-word-api

USER appuser
VOLUME ["/data"]
EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD sh -c 'curl -fsS http://127.0.0.1:${PORT:-4000}/health/live || exit 1'

CMD ["island-of-word-api"]
