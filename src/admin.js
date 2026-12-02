const login = document.querySelector("#login");
const board = document.querySelector("#board");
const loginError = login.querySelector("[data-error]");
const boardError = document.querySelector("#board-error");
const rows = document.querySelector("#rows");
const counts = document.querySelector("#counts");
const total = document.querySelector("#total");
const filters = document.querySelector("#filters");
const csv = document.querySelector("#csv");

function queryString() {
  const params = new URLSearchParams(new FormData(filters));
  for (const [key, value] of [...params.entries()]) {
    if (!value) params.delete(key);
  }
  return params.toString();
}

async function load() {
  boardError.hidden = true;
  const response = await fetch(`/api/admin/signups?${queryString()}`);
  if (response.status === 401) {
    board.hidden = true;
    login.hidden = false;
    return;
  }
  const data = await response.json();
  if (!response.ok || !data.ok) {
    boardError.textContent = data.error || "The list did not load.";
    boardError.hidden = false;
    return;
  }
  login.hidden = true;
  board.hidden = false;
  total.textContent = `${data.total} sign-up${data.total === 1 ? "" : "s"} in this view.`;
  counts.replaceChildren(
    ...Object.entries(data.counts).map(([name, count]) => {
      const item = document.createElement("li");
      item.textContent = `${name}: ${count}`;
      return item;
    }),
  );
  rows.replaceChildren(
    ...data.rows.map((row) => {
      const tr = document.createElement("tr");
      for (const value of [
        row.createdAt.replace("T", " ").slice(0, 16),
        row.kind,
        row.name,
        row.town,
        row.contact,
        row.roles.join(", "),
        row.crews.join(", "),
        row.instrument,
        row.style,
        row.musicLink,
      ]) {
        const cell = document.createElement("td");
        cell.textContent = value || "";
        tr.append(cell);
      }
      return tr;
    }),
  );
  if (!data.rows.length) {
    const tr = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 10;
    cell.textContent = "No sign-ups match.";
    tr.append(cell);
    rows.append(tr);
  }
  csv.href = `/api/admin/export.csv?${queryString()}`;
}

login.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginError.hidden = true;
  const response = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ password: new FormData(login).get("password") }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.ok) {
    loginError.textContent = data.error || "Sign-in failed.";
    loginError.hidden = false;
    return;
  }
  login.reset();
  await load();
});

document.querySelector("#logout").addEventListener("click", async () => {
  await fetch("/api/admin/logout", { method: "POST" });
  board.hidden = true;
  login.hidden = false;
});

filters.addEventListener("submit", (event) => {
  event.preventDefault();
  load();
});

fetch("/api/admin/session")
  .then((response) => response.json())
  .then((data) => {
    if (data.ok) load();
  });
