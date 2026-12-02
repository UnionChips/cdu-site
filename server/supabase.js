function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}. Set it before using DATA_DRIVER=supabase.`);
  return value;
}

async function rest(pathname, options = {}) {
  const base = required("SUPABASE_URL").replace(/\/$/, "");
  const key = required("SUPABASE_SERVICE_ROLE_KEY");
  const response = await fetch(`${base}/rest/v1/${pathname}`, {
    method: options.method || "GET",
    headers: {
      apikey: key,
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
      prefer: options.prefer || "return=representation",
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Supabase ${response.status}: ${detail.slice(0, 300)}`);
  }
  if (response.status === 204) return null;
  return response.json();
}

function rowToSignup(row) {
  return {
    id: row.id,
    createdAt: row.created_at,
    kind: row.kind,
    name: row.name,
    town: row.town,
    contact: row.contact,
    roles: row.roles || [],
    crews: row.crews || [],
    instrument: row.instrument || "",
    style: row.style || "",
    musicLink: row.music_link || "",
  };
}

/** @returns {import("./types.js").SignupStore} */
export function openSupabase() {
  return {
    async insert(input) {
      const rows = await rest("signups", {
        method: "POST",
        body: {
          kind: input.kind,
          name: input.name,
          town: input.town,
          contact: input.contact,
          roles: input.roles,
          crews: input.crews,
          instrument: input.instrument,
          style: input.style,
          music_link: input.musicLink,
        },
      });
      return rowToSignup(rows[0]);
    },
    async list() {
      const rows = await rest("signups?select=*&order=created_at.desc");
      return rows.map(rowToSignup);
    },
  };
}
