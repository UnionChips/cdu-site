import { CREWS } from "./validate.js";

function includes(value, needle) {
  return value.toLowerCase().includes(needle);
}

/**
 * @param {import("./types.js").Signup[]} rows
 * @param {URLSearchParams} params
 */
export function filterSignups(rows, params) {
  const q = (params.get("q") || "").trim().toLowerCase();
  const kind = params.get("kind") || "";
  const crew = params.get("crew") || "";
  const band = params.get("band") === "1";
  const town = (params.get("town") || "").trim().toLowerCase();
  const from = params.get("from") || "";
  const to = params.get("to") || "";

  const filtered = rows.filter((row) => {
    if (kind && row.kind !== kind) return false;
    if (crew && !row.crews.includes(crew)) return false;
    if (band && row.kind !== "band" && !row.crews.includes("Band")) return false;
    if (town && !row.town.toLowerCase().includes(town)) return false;
    const day = row.createdAt.slice(0, 10);
    if (from && day < from) return false;
    if (to && day > to) return false;
    if (!q) return true;
    const haystack = [row.name, row.town, row.contact, row.instrument, row.style, row.musicLink, row.roles.join(" "), row.crews.join(" ")]
      .join(" ")
      .toLowerCase();
    return includes(haystack, q);
  });

  const counts = Object.fromEntries(CREWS.map((name) => [name, 0]));
  for (const row of filtered) {
    for (const name of row.crews) {
      if (name in counts) counts[name] += 1;
    }
  }
  return { rows: filtered, counts, total: filtered.length };
}

export function toCsv(rows) {
  const headers = ["createdAt", "kind", "name", "town", "contact", "roles", "crews", "instrument", "style", "musicLink", "id"];
  const lines = [headers.join(",")];
  for (const row of rows) {
    const values = [
      row.createdAt,
      row.kind,
      row.name,
      row.town,
      row.contact,
      row.roles.join("|"),
      row.crews.join("|"),
      row.instrument,
      row.style,
      row.musicLink,
      row.id,
    ];
    lines.push(values.map(csvCell).join(","));
  }
  return lines.join("\n");
}

function csvCell(value) {
  const text = String(value ?? "");
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}
