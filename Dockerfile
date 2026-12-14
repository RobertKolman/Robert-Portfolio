FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/dist/client ./dist/client
COPY --from=build /app/worker ./worker
COPY --from=build /app/scripts/render-server.mjs ./scripts/render-server.mjs
COPY --from=build /app/package.json ./package.json
EXPOSE 10000
CMD ["node", "scripts/render-server.mjs"]
