export const CREWS = ["Software", "Robotics", "Construction", "Food", "Band"];
export const ROLES = ["Member", "Customer", "Crew"];

const LIMITS = {
  name: 120,
  town: 120,
  contact: 200,
  instrument: 200,
  style: 200,
  musicLink: 500,
};

function text(value, max) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function list(value, allowed) {
  const raw = Array.isArray(value) ? value : [];
  const picked = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const match = allowed.find((name) => name.toLowerCase() === item.trim().toLowerCase());
    if (match && !picked.includes(match)) picked.push(match);
  }
  return picked;
}

function looksLikeContact(value) {
  if (value.includes("@")) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }
  const digits = value.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

function looksLikeUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * @param {unknown} body
 * @returns {{ ok: true, value: import("./types.js").SignupInput } | { ok: false, error: string }}
 */
export function validateSignup(body) {
  if (!body || typeof body !== "object") return { ok: false, error: "Send the form as JSON." };
  const record = /** @type {Record<string, unknown>} */ (body);
  if (typeof record.company_website === "string" && record.company_website.trim()) {
    return { ok: false, error: "That submission was rejected." };
  }

  const kind = record.kind === "band" ? "band" : record.kind === "list" ? "list" : "";
  if (!kind) return { ok: false, error: "Choose the list or the Union Band." };

  const name = text(record.name, LIMITS.name);
  const town = text(record.town, LIMITS.town);
  const contact = text(record.contact, LIMITS.contact);
  if (!name) return { ok: false, error: "Name is required." };
  if (!town) return { ok: false, error: "Town is required." };
  if (!looksLikeContact(contact)) return { ok: false, error: "Enter an email address or a phone number." };

  const roles = list(record.roles, ROLES);
  let crews = list(record.crews, CREWS);
  const instrument = text(record.instrument, LIMITS.instrument);
  const style = text(record.style, LIMITS.style);
  const musicLink = text(record.musicLink, LIMITS.musicLink);
  if (musicLink && !looksLikeUrl(musicLink)) {
    return { ok: false, error: "The music link must start with http:// or https://." };
  }

  if (kind === "band") {
    if (!instrument) return { ok: false, error: "Instrument is required for the Union Band." };
    if (!style) return { ok: false, error: "Style or genre is required for the Union Band." };
    if (!crews.includes("Band")) crews = [...crews, "Band"];
  }

  return {
    ok: true,
    value: { kind, name, town, contact, roles, crews, instrument, style, musicLink },
  };
}
