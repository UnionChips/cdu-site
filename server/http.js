import { loadEnv } from "./env.js";
import { getStore } from "./store.js";
import { validateSignup } from "./validate.js";
import { filterSignups, toCsv } from "./filter.js";
import { rateLimit, clientIp } from "./rate-limit.js";
import { adminConfigured, passwordMatches, sessionCookie, clearCookie, isAdmin } from "./auth.js";

export function createHandler(root) {
  loadEnv(root);

  return async function handle(req, res) {
    const url = new URL(req.url || "/", "http://localhost");
    if (!url.pathname.startsWith("/api/")) return false;

    try {
      if (req.method === "POST" && url.pathname === "/api/signups") {
        await postSignup(req, res, root);
        return true;
      }
      if (req.method === "POST" && url.pathname === "/api/admin/login") {
        await postLogin(req, res);
        return true;
      }
      if (req.method === "POST" && url.pathname === "/api/admin/logout") {
        res.setHeader("set-cookie", clearCookie());
        sendJson(res, 200, { ok: true });
        return true;
      }
      if (req.method === "GET" && url.pathname === "/api/admin/session") {
        sendJson(res, 200, { ok: isAdmin(req) });
        return true;
      }
      if (req.method === "GET" && url.pathname === "/api/admin/signups") {
        await getSignups(req, res, root, url);
        return true;
      }
      if (req.method === "GET" && url.pathname === "/api/admin/export.csv") {
        await getCsv(req, res, root, url);
        return true;
      }
      sendJson(res, 404, { ok: false, error: "Not found." });
      return true;
    } catch (error) {
      console.error(error);
      sendJson(res, 500, { ok: false, error: "The sign-up store is unavailable." });
      return true;
    }
  };
}

async function postSignup(req, res, root) {
  if (!rateLimit(`signup:${clientIp(req)}`, 8, 15 * 60 * 1000)) {
    sendJson(res, 429, { ok: false, error: "Too many attempts. Wait a few minutes, or email Stum." });
    return;
  }
  const body = await readJson(req);
  const parsed = validateSignup(body);
  if (!parsed.ok) {
    sendJson(res, 400, { ok: false, error: parsed.error });
    return;
  }
  const saved = await getStore(root).insert(parsed.value);
  sendJson(res, 201, { ok: true, id: saved.id, kind: saved.kind });
}

async function postLogin(req, res) {
  if (!rateLimit(`login:${clientIp(req)}`, 10, 15 * 60 * 1000)) {
    sendJson(res, 429, { ok: false, error: "Too many sign-in attempts. Wait a few minutes." });
    return;
  }
  if (!adminConfigured()) {
    sendJson(res, 503, { ok: false, error: "Admin login is not configured. Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET." });
    return;
  }
  const body = await readJson(req);
  const given = body && typeof body.password === "string" ? body.password : "";
  if (!passwordMatches(given)) {
    sendJson(res, 401, { ok: false, error: "That password did not match." });
    return;
  }
  res.setHeader("set-cookie", sessionCookie());
  sendJson(res, 200, { ok: true });
}

async function getSignups(req, res, root, url) {
  if (!isAdmin(req)) {
    sendJson(res, 401, { ok: false, error: "Sign in required." });
    return;
  }
  const all = await getStore(root).list();
  sendJson(res, 200, { ok: true, ...filterSignups(all, url.searchParams) });
}

async function getCsv(req, res, root, url) {
  if (!isAdmin(req)) {
    sendJson(res, 401, { ok: false, error: "Sign in required." });
    return;
  }
  const all = await getStore(root).list();
  const { rows } = filterSignups(all, url.searchParams);
  res.statusCode = 200;
  res.setHeader("content-type", "text/csv; charset=utf-8");
  res.setHeader("content-disposition", "attachment; filename=\"cdu-signups.csv\"");
  res.end(toCsv(rows));
}

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}
