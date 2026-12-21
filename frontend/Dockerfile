# Frontend u dva koraka:
#   1) "build": Node napravi gotove statičke fajlove (npm run build -> dist/)
#   2) "nginx": mali web server samo služi te fajlove. Node nije potreban u gotovoj slici.

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Adresa backenda se UGRAĐUJE u JavaScript pri build-u.
# Za pokretanje na više računara: --build-arg VITE_API_URL=http://IP-backenda:5000
ARG VITE_API_URL=http://localhost:5000
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
