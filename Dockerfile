# syntax=docker/dockerfile:1
FROM node:24-alpine3.25 AS build
WORKDIR /app
RUN npm install -g pnpm@12.23.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
# The second build bundles the server with its packages: no node_modules needed.
RUN pnpm build && pnpm build:node

# The node image without npm and yarn. Keep the Alpine version the same.
FROM alpine:3.25
RUN apk add --no-cache libstdc++
COPY --from=build /usr/local/bin/node /usr/local/bin/node
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/dist/client ./dist/client
COPY --from=build /app/dist/node ./dist/node
USER nobody
EXPOSE 3000
CMD ["node", "dist/node/server.node.js"]
