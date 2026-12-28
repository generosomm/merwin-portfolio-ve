/* =============================================================
   VISITOR — how the visit counter and the notes rate limit tell
   visitors apart without storing who they are.

   A visitor is reduced to a short one-way hash of
     today's random salt + IP address + browser user-agent.
   - The IP is never stored, only this hash.
   - The salt is random, changes every UTC day, and expires after
     two days, so a hash can't be reversed, and the same visitor
     gets an unrelated hash tomorrow: nobody (me included) can
     follow a visitor across days.
   - Hashes themselves expire with the day's records (2 days).
   ============================================================= */

import { createHash, randomBytes } from "node:crypto";
import { BlockList, isIP } from "node:net";
import { allowedOrigins } from "./config.js";
import { KEYS, command, utcDay } from "./store.js";

const TWO_DAYS = 2 * 24 * 60 * 60;

/* Cloudflare's own addresses, from https://www.cloudflare.com/ips/
   (read 2026-12-29; the list rarely changes). */
const CLOUDFLARE = new BlockList();
for (const range of [
  "173.245.48.0/20", "103.21.244.0/22", "103.22.200.0/22", "103.31.4.0/22", "141.101.64.0/18",
  "108.162.192.0/18", "190.93.240.0/20", "188.114.96.0/20", "197.234.240.0/22", "198.41.128.0/17",
  "162.158.0.0/15", "104.16.0.0/13", "104.24.0.0/14", "172.64.0.0/13", "131.0.72.0/22",
  "2400:cb00::/32", "2606:4700::/32", "2803:f800::/32", "2405:b500::/32", "2405:8100::/32",
  "2a06:98c0::/29", "2c0f:f248::/32"
]) {
  const [network, prefix] = range.split("/");
  CLOUDFLARE.addSubnet(network, Number(prefix), network.includes(":") ? "ipv6" : "ipv4");
}

/* The address that connected to Vercel, which Vercel itself puts in
   x-forwarded-for (it overwrites whatever a proxy or visitor sent). */
function connectingIp(request) {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  return forwarded.split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown";
}

export function viaCloudflare(request) {
  const ip = connectingIp(request);
  const version = isIP(ip);
  return version > 0 && CLOUDFLARE.check(ip, version === 6 ? "ipv6" : "ipv4");
}

/* generosomm.dev runs through Cloudflare, so the connecting address is
   Cloudflare's and many visitors would share it. Cloudflare passes the
   real one in cf-connecting-ip, but anyone who calls the Vercel
   address directly can make that header up (and dodge the notes
   limit), so it only counts when the request came from Cloudflare. */
export function clientIp(request) {
  const visitor = (request.headers.get("cf-connecting-ip") || "").trim();
  return isIP(visitor) && viaCloudflare(request) ? visitor : connectingIp(request);
}

async function dailySalt(day) {
  const key = KEYS.salt(day);
  const existing = await command("GET", key);
  if (existing) return existing;
  /* NX: if two requests race, both end up using whichever was saved first. */
  await command("SET", key, randomBytes(16).toString("hex"), "NX", "EX", TWO_DAYS);
  return command("GET", key);
}

/** A short, salted, one-way id for this visitor, valid for today only. */
export async function visitorHash(request, now = new Date()) {
  const salt = await dailySalt(utcDay(now));
  const userAgent = request.headers.get("user-agent") || "";
  return createHash("sha256").update(`${salt}|${clientIp(request)}|${userAgent}`).digest("base64url").slice(0, 22);
}

/* Crawlers, link previews and monitoring tools aren't visitors. */
const BOT = /bot|crawl|spider|slurp|preview|scan|monitor|headless|lighthouse|pagespeed|facebookexternalhit|whatsapp|telegram|discord|curl|wget|python|node-fetch|axios|go-http/i;

export function isBot(request) {
  const userAgent = request.headers.get("user-agent") || "";
  return !userAgent || BOT.test(userAgent);
}

/* Writes must come from the site itself (or its Vercel preview URLs).
   Browsers always send Origin on POST, so a missing one means the
   request didn't come from a page. */
export function fromOwnSite(request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  if (origin === new URL(request.url).origin) return true;
  return allowedOrigins().includes(origin);
}

export { TWO_DAYS };
