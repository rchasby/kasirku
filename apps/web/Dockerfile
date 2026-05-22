FROM node:20-alpine AS builder
WORKDIR /app

# Install deps
COPY package*.json ./
COPY apps/web/package*.json ./apps/web/
RUN npm ci --prefix apps/web 2>/dev/null || (cd apps/web && npm ci)

COPY apps/web/ ./apps/web/

# Build args for Vite env
ARG VITE_API_URL
ARG VITE_MIDTRANS_CLIENT_KEY
ARG VITE_MIDTRANS_IS_PRODUCTION=false

ENV VITE_API_URL=$VITE_API_URL
ENV VITE_MIDTRANS_CLIENT_KEY=$VITE_MIDTRANS_CLIENT_KEY
ENV VITE_MIDTRANS_IS_PRODUCTION=$VITE_MIDTRANS_IS_PRODUCTION

RUN cd apps/web && npm run build

# ─── Serve with nginx ────────────────────────────────────────────────────────
FROM nginx:alpine
COPY --from=builder /app/apps/web/dist /usr/share/nginx/html
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
