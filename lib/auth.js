/* =============================================================
   AUTH — the two shared secrets that guard the private routes.

   ADMIN_SECRET: you, by hand. "Authorization: Bearer <ADMIN_SECRET>" for
                 /api/health and /api/refresh; typed into a form for
                 the connect pages. Never in a URL: addresses end up
                 in server logs and browser history.
   CRON_SECRET:  Vercel's daily cron. Vercel sends it as
                 "Authorization: Bearer <CRON_SECRET>"; header only.
   ============================================================= */

import { createHash, timingSafeEqual } from "node:crypto";
import { env } from "./config.js";

/* Constant-time comparison. Hashing first gives two equal-length
   buffers (timingSafeEqual requires that) and hides the secret's
   length from timing measurements. */
export function sameSecret(given, expected) {
  if (!given || !expected) return false;
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

function bearer(request) {
  const header = request.headers.get("authorization") || "";
  return header.startsWith("Bearer ") ? header.slice(7).trim() : "";
}

export function isAdminKey(given) {
  return sameSecret(given, env("ADMIN_SECRET"));
}

export function isAdmin(request) {
  return isAdminKey(bearer(request));
}

export function isCron(request) {
  return sameSecret(bearer(request), env("CRON_SECRET"));
}
