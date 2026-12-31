# The registry site. Build from the repository root:
#   docker build -f apps/registry/Dockerfile -t lexicon-registry .
FROM node:22-bookworm-slim

WORKDIR /app
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 NODE_ENV=production

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/registry/package.json apps/registry/
COPY packages/lexicons/package.json packages/lexicons/
RUN corepack pnpm install --frozen-lockfile --prod --filter @driftwell/registry

# What the site reads at start.
COPY namespace.json CHANGELOG.md LICENSE ./
COPY lexicons lexicons
COPY docs docs
COPY packages/lexicons/examples packages/lexicons/examples
COPY apps/registry/src apps/registry/src

ENV HOST=0.0.0.0 PORT=3000
EXPOSE 3000
USER node
CMD ["node", "apps/registry/src/server.ts"]
