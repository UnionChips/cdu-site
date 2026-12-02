import { createHash, createHmac, timingSafeEqual } from "node:crypto";

const COOKIE = "cdu_admin";
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

function secret() {
  return process.env.ADMIN_SESSION_SECRET || "";
}

function password() {
  return process.env.ADMIN_PASSWORD || "";
}

export function adminConfigured() {
  return Boolean(password() && secret());
}

function digest(value) {
  return createHash("sha256").update(value).digest();
}

export function passwordMatches(input) {
  const expected = password();
  if (!expected || typeof input !== "string") return false;
  return timingSafeEqual(digest(input), digest(expected));
}

function sign(body) {
  return createHmac("sha256", secret()).update(body).digest("base64url");
}

export function sessionCookie() {
  const exp = Date.now() + MAX_AGE_MS;
  const body = Buffer.from(JSON.stringify({ role: "admin", exp })).toString("base64url");
  return `${COOKIE}=${body}.${sign(body)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(MAX_AGE_MS / 1000)}`;
}

export function clearCookie() {
  return `${COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
}

export function isAdmin(req) {
  if (!secret()) return false;
  const header = req.headers.cookie || "";
  const pair = header.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE}=`));
  if (!pair) return false;
  const token = pair.slice(COOKIE.length + 1);
  const dot = token.lastIndexOf(".");
  if (dot < 1) return false;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = sign(body);
  const left = Buffer.from(sig);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return false;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    return payload.role === "admin" && typeof payload.exp === "number" && payload.exp > Date.now();
  } catch {
    return false;
  }
}
