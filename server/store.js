import path from "node:path";
import { driverName } from "./env.js";
import { openSqlite } from "./sqlite.js";
import { openSupabase } from "./supabase.js";

/** @type {import("./types.js").SignupStore | null} */
let store = null;

/** @returns {import("./types.js").SignupStore} */
export function getStore(root) {
  if (store) return store;
  const driver = driverName();
  if (driver === "supabase") {
    store = openSupabase();
    return store;
  }
  if (driver !== "sqlite") {
    throw new Error(`Unknown DATA_DRIVER "${driver}". Use sqlite or supabase.`);
  }
  const file = path.resolve(root, process.env.SQLITE_PATH || "data/signups.sqlite");
  store = openSqlite(file);
  return store;
}
