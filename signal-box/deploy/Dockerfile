# Build context: the repository root (see compose.yaml).
FROM node:22.22-bookworm-slim AS build
RUN corepack enable
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY signal-box/package.json signal-box/
RUN pnpm install --frozen-lockfile --filter @open-kitty/doc-kitty-signal-box
COPY signal-box/ signal-box/
RUN pnpm --filter @open-kitty/doc-kitty-signal-box build \
 && pnpm --filter @open-kitty/doc-kitty-signal-box deploy --legacy --prod /out \
 && cp -r signal-box/dist signal-box/migrations signal-box/static /out/

FROM node:22.22-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out /app
USER node
EXPOSE 47800
ENTRYPOINT ["node", "/app/dist/cli.js"]
CMD ["serve"]
