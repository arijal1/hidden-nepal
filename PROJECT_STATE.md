# Hideout Nepal — Project State

**Site:** https://hideoutnepal.com  
**Pi dev:** rpi@192.168.5.95 at `~/hidden-nepal/`  
**Stack:** Next.js 15.5.18, Supabase (PostGIS), Clerk (Production with custom domain `clerk.hideoutnepal.com`), Mapbox, Anthropic Claude (claude-haiku-4-5-20251001), Resend, Vercel Hobby, Turborepo + pnpm

---

## Active Phase
Phase 5 (Content Engine + Admin tooling). Phase E (autonomous content agent) complete. Full admin parity across all four content types: destinations, treks, adventures, festivals.

---

## What's working end-to-end

### Foundation (Phases 1-4)
- Brand, navigation, hero, festivals (26 with Bikram Sambat dates), SEO, security headers, CSP, ISR
- Discovery system: OSM + Wikipedia + Wikidata + Mapbox aggregator at `lib/discovery/`
- Bulk find by 15 categories × 7 provinces, queue with inline edit
- Newsletter, Clerk auth (FB + Google OAuth, custom domain), admin role gate

### Social Content Engine (Phases A–E)
- **Phase A — 8 Content Templates:** hidden_gem, did_you_know, best_time, photo_story, cost_reality, top_highlights, local_insider, altitude_challenge. Auto-rotation tracking per entity in 14-day window. Template IDs stored in social_posts.template.
- **Phase B — AI-Generated Branded Cards:** Sharp + SVG + text-to-svg (Inter font at `public/fonts/InterVariable.ttf`). 4 visual templates: quote / stat / fact / alert. Hideout Nepal logo composited bottom-right. UI toggle: branded card vs raw photo.
- **Phase C — Scheduling:** scheduled_for column, datetime picker in UI, cron-job.org publishes every 15 min (Vercel Hobby = 1/day limit).
- **Phase D — Multi-Platform Publishing:** Facebook Page + Instagram Feed + Instagram Stories + Instagram Carousels (5 swipeable slides, parallel child container upload). Single long-lived FB Page Access Token serves both platforms.
- **Phase E — Autonomous Content Agent:** Scores entities (featured +30, hidden_gem +20, in_season +15, recently_added +10, trust_score, rich_content, has_highlights, festival_nearby +25). Skip if recently posted. Variety enforced (max 2 per province). Cross-posts each entity to IG (morning, 11am NPT) + FB (evening, 7pm NPT) on same day. Auto-approves + auto-schedules. Daily Resend email summary at 5:15am NPT.

### Quality & Analytics
- **Multi-variant generation:** Single Anthropic call generates 3 caption variants, AI picks best by index + reason, only winner saved
- **Engagement metrics:** Daily 6am UTC cron fetches FB + IG likes/comments/reach/saves. Stored as snapshots with history (last 10). Manual refresh button on published filter
- **Auto-cleanup cron** (3am UTC): approved drafts >24h, rejected/failed/draft >7d. Published retained forever

### Admin Power-Ups (full field coverage + AI enrichment for each)
- **Destinations:** Slug, video, coords (PostGIS WKT), highlights, warnings, transport routes CRUD, photo + AI content enrichment
- **Treks:** All 28 DB fields. Slug, start/end points, permits (required/cost/info), packing list, emergency contacts, gallery with hover-set-cover. AI enrichment for description (220-320w), highlights (5-7), packing list (8-12)
- **Adventures:** 40+ fields across Basics / Location / Pricing / Logistics / Operator / 5 content arrays / Media / SEO. AI generates tagline, description (200-300w), highlights, included, excluded, what to bring, warnings, SEO
- **Festivals:** Basics with Nepali name, classification (type/season/jatra/KV flag), dates (Gregorian + Bikram Sambat), region, cities array, etiquette do's/don'ts, cultural notes, full story. AI enrichment generates tagline, description (200-300w), full story (500-800w), cultural notes (150-250w), tourist intents, best for, etiquette, SEO
- Admin listings: destinations, adventures, treks, festivals — all paginated with filters
- Admin dashboard now links to all four content type managers

### Other Recent Fixes
- Booking.com "Where to stay near {festival name}" → "Places to stay in {city}"
- HotelsNearby component accepts optional `title` and `subtitle` props

---

## Key DB Schema (additions over time)

```sql
-- social_posts additions
ALTER TABLE social_posts ADD COLUMN scheduled_for timestamptz;
ALTER TABLE social_posts ADD COLUMN template text;
ALTER TABLE social_posts ADD COLUMN planned_by_agent boolean DEFAULT false;
ALTER TABLE social_posts ADD COLUMN agent_score numeric;
ALTER TABLE social_posts ADD COLUMN is_carousel boolean DEFAULT false;
ALTER TABLE social_posts ADD COLUMN carousel_slides jsonb;
ALTER TABLE social_posts ADD COLUMN engagement_data jsonb;
CREATE INDEX idx_social_posts_agent ON social_posts (planned_by_agent, created_at DESC);
```

---

## Environment Variables (in Vercel, all set)
- `FACEBOOK_PAGE_ID` = 1040027859203460
- `FACEBOOK_PAGE_ACCESS_TOKEN` (long-lived, never expires)
- `INSTAGRAM_BUSINESS_ACCOUNT_ID` = 17841444773067911
- `FACEBOOK_APP_ID` = 1820146899369681 (same app for FB + IG)
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (pk_live_)
- `CLERK_SECRET_KEY` (sk_live_)
- `ANTHROPIC_API_KEY`
- `CRON_SECRET`
- `RESEND_API_KEY`
- Supabase URL + service role key

---

## Cron Schedule

| Endpoint | Schedule | What it does |
|---|---|---|
| `/api/cron/social-publish` | every 15 min (via cron-job.org) | Publish scheduled posts |
| `/api/cron/social-engagement-fetch` | 6am UTC daily | Refresh metrics |
| `/api/cron/agent-daily-summary` | 23:30 UTC daily | Email yesterday/today/tomorrow summary |
| `/api/cron/social-cleanup` | 3am UTC daily | Purge old drafts |

---

## Key Decisions / Learnings
- Page Access Token must be fetched via `GET /{page-id}?fields=access_token,instagram_business_account` (Business Manager owned) — not `/me/accounts`
- `sharp.strategy.attention` is the reliable crop strategy for Instagram image proxying
- Image proxy skip when URL already from hideoutnepal.com (prevents double-encoding timeouts)
- FB photo posts: use `result.post_id ?? result.id` (not just `id`) — photo_id ≠ feed post_id
- FB photo engagement: remove `shares` field from query (only valid for feed posts)
- Parallelize IG carousel child container creation (Promise.all) + maxDuration = 60s
- Multi-variant gen: 3x token cost but better posts
- Agent variety: max 2 per province in selection
- Cross-post strategy: each entity to BOTH IG (morning) + FB (evening) on same day
- `req.json()` can only be consumed once — destructure all fields in single call

---

## What's Deferred / Future
- Reddit subreddit research helper (~30 min)
- Token rotation reminder system (~30 min)
- Festivals — booking_location resolution for non-KV jatras (currently uses default coords)
- IG Reels with Nepali music (Phase F — needs video gen pipeline + royalty-free music library)
- Pinterest API access appeal follow-up

---

*Last updated: Wednesday, June 03, 2026*
