# Build from the repository root:  docker build -f server/Dockerfile -t pilgrims-mahjong-server .
FROM node:22-alpine AS build
WORKDIR /src
COPY package.json package-lock.json ./
COPY packages/engine/package.json packages/engine/
COPY server/package.json server/
COPY app/package.json app/
RUN npm ci -w server -w @pm/engine --include-workspace-root --ignore-scripts
COPY packages/engine packages/engine
COPY server server
RUN npm -w server run build

FROM node:22-alpine
WORKDIR /app
COPY --from=build /src/server/dist/server.js ./server.js
ENV PORT=8080
EXPOSE 8080
USER node
CMD ["node", "server.js"]
