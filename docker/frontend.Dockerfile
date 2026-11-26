# Etape 1 : Build de l'application React (Create React App sans Vite)
FROM node:20-alpine AS builder

WORKDIR /app

COPY frontend/package.json frontend/package-lock.json ./
RUN npm install --legacy-peer-deps

COPY frontend/public ./public
COPY frontend/src ./src

RUN npm run build

# Etape 2 : Serveur Nginx leger + Reverse Proxy /api vers Laravel
FROM nginx:1.27-alpine

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/build /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
