FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --include=dev
COPY . .
ARG VITE_APPWRITE_ENDPOINT
ARG VITE_APPWRITE_PROJECT_ID
ARG VITE_MEASUREMENT=false
ENV VITE_MEASUREMENT=${VITE_MEASUREMENT}
RUN npm run build && npm prune --omit=dev --offline \
    && mkdir -p /runtime/scripts /runtime/src/lib /runtime/seo \
    && mv package.json node_modules dist dist-ssr /runtime/ \
    && cp scripts/indexnow.js scripts/assessment-stats.js scripts/server.js scripts/html.js scripts/content.js /runtime/scripts/ \
    && cp src/lib/assessment-score.js src/lib/publication.js /runtime/src/lib/ \
    && cp seo/*.json seo/*.txt /runtime/seo/

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=80
COPY --from=build --chown=node:node /runtime/ ./
USER node
EXPOSE 80
CMD ["node", "scripts/server.js"]
