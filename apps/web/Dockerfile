# Dev image for the Next.js app. Prod uses `next build` + a slim runner.
FROM node:20-slim

WORKDIR /app

# pnpm via corepack
RUN corepack enable

# In dev, source is bind-mounted (see docker-compose.yml). Install happens at
# the workspace root; this image just runs the dev server.
EXPOSE 3000
CMD ["pnpm", "dev"]
