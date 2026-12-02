import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import { apiPlugin } from "./server/plugin.js";

// Relative base keeps `npm run build && npm start` working at the domain root.
// The Pages workflow sets VITE_BASE_PATH=/ for computerdevelopersunion.com.
// Use /cdu-site/ only when the site is served from the GitHub project path.
function siteBase() {
  const configured = process.env.VITE_BASE_PATH;
  if (configured == null || configured === "") return "./";
  if (configured === "/") return "/";
  return configured.endsWith("/") ? configured : `${configured}/`;
}

const staticMode = process.env.VITE_STATIC_MODE === "true";

function staticAdminDocument() {
  const base = siteBase();
  const home = base === "./" ? "./" : base;
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>CDU sign-ups</title>
    <meta name="robots" content="noindex" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="./src/style.css" />
  </head>
  <body>
    <a class="skip" href="#admin-main">Skip to content</a>
    <main id="admin-main" class="admin wrap" tabindex="-1">
      <h1>Admin</h1>
      <p>Admin is available on the full hosted version.</p>
      <p><a class="button" href="${home}">Back to the site</a></p>
    </main>
  </body>
</html>
`;
}

function staticAdminPlugin() {
  return {
    name: "static-admin-page",
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        const filename = ctx.filename || "";
        if (!filename.endsWith("admin.html")) return html;
        return staticAdminDocument();
      },
    },
    closeBundle() {
      const dist = path.resolve("dist");
      const page = path.join(dist, "admin.html");
      if (!fs.existsSync(page)) return;
      const html = fs.readFileSync(page, "utf8");
      const nested = path.join(dist, "admin");
      fs.mkdirSync(nested, { recursive: true });
      fs.writeFileSync(path.join(nested, "index.html"), html);
    },
  };
}

export default defineConfig({
  base: siteBase(),
  plugins: [apiPlugin(), staticMode && staticAdminPlugin()].filter(Boolean),
  build: {
    rollupOptions: {
      input: {
        main: path.resolve("index.html"),
        admin: path.resolve("admin.html"),
      },
    },
  },
  server: {
    host: "0.0.0.0",
    port: 47291,
    strictPort: true,
  },
  preview: {
    host: "0.0.0.0",
    port: 47291,
    strictPort: true,
  },
});
