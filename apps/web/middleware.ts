// middleware.ts

import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Routes that require authentication
const isProtectedRoute = createRouteMatcher([
  // /plan is public — sign-in gate is applied inline at the "save itinerary" action
  "/community/submit(.*)",
  "/profile(.*)",
  "/saved(.*)",
  "/admin(.*)",
]);

// Admin-only routes
const isAdminRoute = createRouteMatcher(["/admin(.*)"]);
// Admin APIs (cron/* uses its own CRON_SECRET and is intentionally excluded)
const isAdminApi = createRouteMatcher(["/api/admin(.*)"]);

// Hidden admin door. When ADMIN_SECRET_PATH is set (server env, never committed), /admin only exists for browsers that
// first visited /<ADMIN_SECRET_PATH>, which sets a short-lived cookie. Everyone else gets a normal 404, so the admin
// area cannot be found by guessing. Clerk sign-in and the admin role check still apply on top of this.
async function adminToken(secret: string): Promise<string> {
  const data = new TextEncoder().encode(`hideout-admin-door:${secret}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export default clerkMiddleware(async (auth, req: NextRequest) => {
  const secret = (process.env.ADMIN_SECRET_PATH ?? "").replace(/^\/+|\/+$/g, "");
  if (secret.length >= 8) {
    const path = req.nextUrl.pathname;
    const token = await adminToken(secret);
    if (path === `/${secret}` || path.startsWith(`/${secret}/`)) {
      const rest = path.slice(secret.length + 1);
      const res = NextResponse.redirect(new URL(`/admin${rest}`, req.url));
      res.cookies.set("hn_adm", token, { httpOnly: true, secure: true, sameSite: "strict", path: "/", maxAge: 60 * 60 * 12 });
      return res;
    }
    if (isAdminRoute(req) && req.cookies.get("hn_adm")?.value !== token) {
      return NextResponse.rewrite(new URL("/__not-found", req.url), { status: 404 });
    }
  }

  // Protect authenticated routes
  if (isProtectedRoute(req)) {
    await auth.protect();
  }

  // Admin routes — check for admin role
  if (isAdminRoute(req)) {
    const { userId, sessionClaims } = await auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;

    if (role !== "admin") {
      // Signed in but not admin: go home. Sending them to /sign-in would bounce
      // straight back to /admin (Clerk redirects signed-in users) and loop.
      if (userId) return NextResponse.redirect(new URL("/", req.url));
      const signInUrl = new URL("/sign-in", req.url);
      signInUrl.searchParams.set("redirect_url", req.url);
      return NextResponse.redirect(signInUrl);
    }
  }

  if (isAdminApi(req)) {
    const { userId, sessionClaims } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const role = (sessionClaims?.metadata as { role?: string })?.role;
    if (role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    // Skip Next.js internals and static files
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
