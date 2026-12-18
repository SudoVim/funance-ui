FROM node:22-bookworm-slim AS build

WORKDIR /src

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Vite inlines VITE_API_URL at build time. pathToURL concatenates onto it,
# so the value has to end with a slash. A runtime env var does not change it.
ARG VITE_API_URL
RUN sh scripts/require-api-url.sh
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.31.7-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build --chown=nginx:nginx /src/dist /usr/share/nginx/html

EXPOSE 8080
