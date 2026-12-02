import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const SCHEMA = `
create table if not exists signups (
  id text primary key,
  created_at text not null,
  kind text not null,
  name text not null,
  town text not null,
  contact text not null,
  roles text not null,
  crews text not null,
  instrument text not null default '',
  style text not null default '',
  music_link text not null default ''
);
`;

function rowToSignup(row) {
  return {
    id: row.id,
    createdAt: row.created_at,
    kind: row.kind,
    name: row.name,
    town: row.town,
    contact: row.contact,
    roles: JSON.parse(row.roles),
    crews: JSON.parse(row.crews),
    instrument: row.instrument,
    style: row.style,
    musicLink: row.music_link,
  };
}

/** @returns {import("./types.js").SignupStore} */
export function openSqlite(file) {
  mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(SCHEMA);
  const insert = db.prepare(`
    insert into signups (id, created_at, kind, name, town, contact, roles, crews, instrument, style, music_link)
    values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const select = db.prepare("select * from signups order by created_at desc");
  return {
    async insert(input) {
      const signup = {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        ...input,
      };
      insert.run(
        signup.id,
        signup.createdAt,
        signup.kind,
        signup.name,
        signup.town,
        signup.contact,
        JSON.stringify(signup.roles),
        JSON.stringify(signup.crews),
        signup.instrument,
        signup.style,
        signup.musicLink,
      );
      return signup;
    },
    async list() {
      return select.all().map(rowToSignup);
    },
  };
}
