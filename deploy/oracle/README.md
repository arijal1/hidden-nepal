# Run Hideout Nepal on the Oracle free server

1. GitHub secrets (repo Settings > Secrets > Actions): NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY (already there for auto-reels), NEXT_PUBLIC_MAPBOX_TOKEN (optional: NEXT_PUBLIC_SAFETYWING_REF, NEXT_PUBLIC_WHATSAPP_NUMBER), CRON_SECRET.
2. Run the `docker-image` workflow once. When done, make the package public (GitHub profile > Packages > hidden-nepal-web > Settings > Public).
3. Cloudflare Zero Trust > Networks > Tunnels > Create tunnel (Cloudflared). Copy the token. Public hostname: hideoutnepal.com -> HTTP -> web:3000.
   Delete the old hideoutnepal.com DNS record first (the one pointing at Vercel).
4. On the server: `bash setup.sh`, fill `~/hideout/.env`, then `sudo docker compose up -d`.
5. Every push to main rebuilds the image and the server updates itself within ~5 minutes.

## Secret admin door
Set `ADMIN_SECRET_PATH` (8+ characters, letters/digits) in `~/hideout/.env`. Then `/admin` returns 404 for everyone except a browser that first
opened `https://hideoutnepal.com/<ADMIN_SECRET_PATH>` (sets a 12 hour cookie and redirects to /admin). Clerk sign-in and the admin role still apply.
Unset it to make /admin public again. Restart with `docker compose up -d --force-recreate web` after changing it.
