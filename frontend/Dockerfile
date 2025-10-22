# ==========================
# ✅ FRONTEND Dockerfile
# React + Tailwind (create-react-app)
# ==========================

# Etap 1: budowanie aplikacji
FROM node:20-alpine AS build

WORKDIR /app
COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# Etap 2: serwowanie przez nginx
FROM nginx:1.27-alpine

# Skopiuj zbudowane pliki (dla CRA używamy build/)
COPY --from=build /app/build /usr/share/nginx/html

# Ustawienia nginx (obsługa SPA)
RUN rm /etc/nginx/conf.d/default.conf
RUN echo 'server { \
    listen 80; \
    server_name localhost; \
    root /usr/share/nginx/html; \
    index index.html; \
    location / { \
        try_files $uri /index.html; \
    } \
}' > /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
