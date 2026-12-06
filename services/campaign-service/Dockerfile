FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y openssl --no-install-recommends && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY services/campaign-service/package*.json ./
RUN --mount=type=cache,id=charityhub-npm,target=/root/.npm,sharing=locked \
    for attempt in 1 2 3; do \
      if npm ci --no-audit --no-fund --maxsockets=3 --fetch-retries=4 --fetch-retry-mintimeout=2000 --fetch-retry-maxtimeout=15000 --fetch-timeout=60000; then exit 0; fi; \
      if [ "$attempt" -lt 3 ]; then echo "npm ci failed; retrying using cached downloads ($attempt/3)"; sleep 3; fi; \
    done; exit 1
COPY services/campaign-service/ ./
RUN npm run build
USER node
EXPOSE 3000
CMD ["sh", "-c", "npm run migrate && npm run seed && npm start"]
