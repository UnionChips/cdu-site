// The Node server stores POST /api/signups and shows a confirmation only after
// it returns a stored id. A static build (VITE_STATIC_MODE=true) has no server,
// so those forms open a prefilled mailto and never show a saved confirmation.

function values(form, name) {
  return [...form.querySelectorAll(`[name="${name}"]:checked`)].map((input) => input.value);
}

function field(form, name) {
  const input = form.elements.namedItem(name);
  return input && "value" in input ? input.value.trim() : "";
}

function payloadFrom(form) {
  const kind = form.dataset.kind === "band" ? "band" : "list";
  return {
    kind,
    name: field(form, "Name"),
    town: field(form, "Town"),
    contact: field(form, "Email or phone"),
    roles: values(form, "Role"),
    crews: values(form, "Crew"),
    instrument: field(form, "Instrument"),
    style: field(form, "Style"),
    musicLink: field(form, "Music link"),
    company_website: field(form, "company_website"),
  };
}

const staticMode = import.meta.env.VITE_STATIC_MODE === "true";

function mailtoLines(form, payload) {
  const lines = [
    `Name: ${payload.name}`,
    `Town: ${payload.town}`,
    `Email or phone: ${payload.contact}`,
  ];
  if (form.querySelector('[name="Role"]')) lines.push(`Roles: ${payload.roles.join(", ")}`);
  if (form.querySelector('[name="Crew"]')) lines.push(`Crews: ${payload.crews.join(", ")}`);
  if (form.querySelector('[name="Instrument"]')) lines.push(`Instrument: ${payload.instrument}`);
  if (form.querySelector('[name="Style"]')) lines.push(`Style: ${payload.style}`);
  if (form.querySelector('[name="Music link"]')) lines.push(`Music link: ${payload.musicLink}`);
  return lines;
}

function openMailto(form) {
  const payload = payloadFrom(form);
  const subject = payload.kind === "band" ? "Union Band sign-up" : "Get on the list";
  const href = `mailto:Stum@ComputerDevelopersUnion.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(mailtoLines(form, payload).join("\n"))}`;
  const link = document.createElement("a");
  link.href = href;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function syncListForm(form) {
  const crewRole = form.querySelector('input[data-role="crew"]');
  const bandCrew = form.querySelector('input[data-crew="band"]');
  const bandFields = form.querySelector("[data-band-fields]");
  if (!bandFields) return;
  const showBand = Boolean(bandCrew?.checked);
  bandFields.hidden = !showBand;
  bandFields.querySelectorAll("input, textarea").forEach((input) => {
    input.disabled = !showBand;
  });
  if (showBand && crewRole && !crewRole.checked) crewRole.checked = true;
}

function wire(form) {
  const status = form.querySelector("[data-status]");
  const error = form.querySelector("[data-error]");
  form.addEventListener("change", () => syncListForm(form));
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    syncListForm(form);
    if (!form.reportValidity()) return;
    if (status) status.hidden = true;
    if (error) error.hidden = true;
    if (staticMode) {
      if (field(form, "company_website")) return;
      openMailto(form);
      return;
    }
    const button = form.querySelector('button[type="submit"]');
    if (button) button.disabled = true;
    try {
      const response = await fetch("/api/signups", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payloadFrom(form)),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok || !data.id) {
        if (error) {
          error.textContent = data.error || "That did not save. Nothing was stored.";
          error.hidden = false;
        }
        return;
      }
      form.reset();
      syncListForm(form);
      if (status) {
        status.textContent = data.kind === "band"
          ? "Saved. You are on the Union Band list."
          : "Saved. You are on the list.";
        status.hidden = false;
      }
    } catch {
      if (error) {
        error.textContent = "That did not save. Nothing was stored. Email or text Stum instead.";
        error.hidden = false;
      }
    } finally {
      if (button) button.disabled = false;
    }
  });
  syncListForm(form);
}

document.querySelectorAll("form[data-signup]").forEach(wire);
