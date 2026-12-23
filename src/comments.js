// Approved comments live in comments.json, which is published with the static site.
// A new comment is never written onto the page. The form opens an email to Stum,
// and he adds a comment to comments.json only after he decides it should appear.

const list = document.querySelector("[data-comment-list]");
const form = document.querySelector("form[data-comment-form]");

function commentsUrl() {
  const base = import.meta.env.BASE_URL || "./";
  return new URL("comments.json", new URL(base, window.location.href)).href;
}

function renderComments(comments) {
  if (!list) return;
  list.replaceChildren();
  comments.forEach((comment) => {
    const name = typeof comment?.name === "string" ? comment.name.trim() : "";
    const body = typeof comment?.body === "string" ? comment.body.trim() : "";
    if (!name || !body) return;

    const item = document.createElement("article");
    item.className = "comment";

    const label = typeof comment.label === "string" ? comment.label.trim() : "";
    if (label) {
      const kicker = document.createElement("p");
      kicker.className = "kicker";
      const pill = document.createElement("span");
      pill.className = "pill";
      pill.textContent = label;
      kicker.append(pill);
      item.append(kicker);
    }

    const who = document.createElement("p");
    who.className = "comment-name";
    who.textContent = name;

    const text = document.createElement("p");
    text.className = "comment-body";
    text.textContent = body;

    item.append(who, text);
    list.append(item);
  });
}

async function loadComments() {
  if (!list) return;
  try {
    const response = await fetch(commentsUrl(), { headers: { accept: "application/json" } });
    if (!response.ok) return;
    const data = await response.json();
    if (!Array.isArray(data?.comments)) return;
    renderComments(data.comments);
  } catch {
    // The seeded comment already in the page stays visible if the file cannot load.
  }
}

function field(commentForm, name) {
  const input = commentForm.elements.namedItem(name);
  return input && "value" in input ? input.value.trim() : "";
}

function openCommentMailto(commentForm) {
  const name = field(commentForm, "Name");
  const body = field(commentForm, "Comment");
  const lines = [
    `Name: ${name}`,
    "",
    "Comment:",
    body,
    "",
    "Please review this comment before it appears on computerdevelopersunion.com.",
  ];
  const href = `mailto:Stum@ComputerDevelopersUnion.com?subject=${encodeURIComponent("Website comment")}&body=${encodeURIComponent(lines.join("\n"))}`;
  const link = document.createElement("a");
  link.href = href;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function wireForm(commentForm) {
  const status = commentForm.querySelector("[data-status]");
  const error = commentForm.querySelector("[data-error]");
  commentForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!commentForm.reportValidity()) return;
    if (status) status.hidden = true;
    if (error) error.hidden = true;
    if (field(commentForm, "company_website")) return;
    openCommentMailto(commentForm);
    if (status) {
      status.textContent = "Your email app should open with this comment. It stays off this page until Stum reads it and chooses to publish it.";
      status.hidden = false;
    }
  });
}

loadComments();
if (form) wireForm(form);
