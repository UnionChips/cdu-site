import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHandler } from "./http.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function apiPlugin() {
  const handle = createHandler(root);
  const attach = (server) => {
    server.middlewares.use(async (req, res, next) => {
      const url = req.url || "/";
      if (url === "/admin" || url.startsWith("/admin?")) {
        req.url = "/admin.html";
      }
      const handled = await handle(req, res);
      if (!handled) next();
    });
  };
  return {
    name: "cdu-api",
    configureServer: attach,
    configurePreviewServer: attach,
  };
}
