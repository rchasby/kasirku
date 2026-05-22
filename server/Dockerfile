FROM node:20-alpine AS base
WORKDIR /workspace

# Install dependencies separately for layer caching
COPY package*.json ./
COPY server/package*.json ./server/
COPY database/package*.json ./database/

RUN npm ci --workspace=@kasirku/server --workspace=@kasirku/database --if-present 2>/dev/null || \
    npm ci --prefix server && npm ci --prefix database 2>/dev/null || true

COPY server/ ./server/
COPY database/ ./database/

WORKDIR /workspace/server
ENV NODE_ENV=production

RUN mkdir -p /workspace/server/logs

EXPOSE 4000
CMD ["node", "src/server.js"]
