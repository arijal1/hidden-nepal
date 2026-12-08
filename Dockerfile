# syntax=docker/dockerfile:1.10
# Hideout Nepal web app (Next.js) - built by GitHub Actions, run on the Oracle server.
FROM node:22-bookworm-slim AS build
RUN corepack enable && corepack prepare pnpm@9.14.0 --activate
WORKDIR /repo
COPY . .
RUN pnpm install --no-frozen-lockfile
# Public values baked into the browser bundle (set as GitHub Actions secrets, see deploy/oracle/README.md)
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ARG NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_MAPBOX_TOKEN
ARG NEXT_PUBLIC_SITE_URL=https://hideoutnepal.com
ARG NEXT_PUBLIC_SAFETYWING_REF
ARG NEXT_PUBLIC_WHATSAPP_NUMBER
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL \
    NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY \
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=$NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY \
    NEXT_PUBLIC_MAPBOX_TOKEN=$NEXT_PUBLIC_MAPBOX_TOKEN \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_SAFETYWING_REF=$NEXT_PUBLIC_SAFETYWING_REF \
    NEXT_PUBLIC_WHATSAPP_NUMBER=$NEXT_PUBLIC_WHATSAPP_NUMBER \
    NEXT_TELEMETRY_DISABLED=1 NODE_OPTIONS=--max-old-space-size=4096
# Server key is only mounted for this step (never stored in the image): pages are pre-rendered from the database.
RUN --mount=type=secret,id=SUPABASE_SERVICE_ROLE_KEY,env=SUPABASE_SERVICE_ROLE_KEY \
    pnpm --filter @hidden-nepal/web build

FROM node:22-bookworm-slim
RUN corepack enable && corepack prepare pnpm@9.14.0 --activate
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
WORKDIR /repo
COPY --from=build /repo /repo
WORKDIR /repo/apps/web
EXPOSE 3000
CMD ["node_modules/.bin/next", "start", "-H", "0.0.0.0", "-p", "3000"]
