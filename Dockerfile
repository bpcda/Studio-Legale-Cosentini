# ===== BUILD STAGE =====
FROM node:20-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

ARG VITE_APPWRITE_ENDPOINT
ARG VITE_APPWRITE_PROJECT_ID
RUN npm run build


# ===== PRODUCTION STAGE =====
FROM nginx:alpine

# Copia build (Vite → dist)
COPY --from=build /app/dist /usr/share/nginx/studio
RUN chmod -R a+rX /usr/share/nginx/studio

COPY --from=build /app/dist-ssr/redirects.map /etc/nginx/redirects.map
COPY util/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]