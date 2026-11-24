// 1. Create a project on https://mockapi.io, add a resource named "tasks"
//    with fields: title (string) and completed (boolean).
// 2. Paste your project's endpoint below.
const API_URL = "https://YOUR_PROJECT_ID.mockapi.io/api/v1/tasks";

const form = document.getElementById("taskForm");
const input = document.getElementById("taskInput");
const addBtn = document.getElementById("addBtn");
const statusEl = document.getElementById("status");
const summaryEl = document.getElementById("summary");
const todoList = document.getElementById("todoList");
const doneList = document.getElementById("doneList");
const todoCount = document.getElementById("todoCount");
const doneCount = document.getElementById("doneCount");

let tasks = [];
let editingId = null;

/* ---------- API helpers ---------- */

async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json();
}

const api = {
  list: () => request(API_URL),
  create: (title) =>
    request(API_URL, {
      method: "POST",
      body: JSON.stringify({ title, completed: false }),
    }),
  update: (id, changes) =>
    request(`${API_URL}/${id}`, {
      method: "PUT",
      body: JSON.stringify(changes),
    }),
  remove: (id) => request(`${API_URL}/${id}`, { method: "DELETE" }),
};

/* ---------- UI helpers ---------- */

function showStatus(message, type = "error") {
  statusEl.textContent = message;
  statusEl.className = `status ${type === "info" ? "info" : ""}`;
  statusEl.hidden = false;
}

function clearStatus() {
  statusEl.hidden = true;
  statusEl.textContent = "";
}

function makeButton(label, className, onClick) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `btn btn-small ${className}`;
  btn.textContent = label;
  btn.addEventListener("click", onClick);
  return btn;
}

function emptyItem(text) {
  const li = document.createElement("li");
  li.className = "empty";
  li.textContent = text;
  return li;
}

function renderTask(task) {
  const li = document.createElement("li");
  li.className = `task${task.completed ? " is-done" : ""}`;

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = task.completed;
  checkbox.setAttribute(
    "aria-label",
    task.completed ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`
  );
  checkbox.addEventListener("change", () => toggleTask(task));
  li.appendChild(checkbox);

  if (editingId === task.id) {
    const editInput = document.createElement("input");
    editInput.type = "text";
    editInput.className = "edit-input";
    editInput.value = task.title;
    editInput.maxLength = 120;
    editInput.setAttribute("aria-label", "Edit task title");
    editInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") saveEdit(task, editInput.value);
      if (e.key === "Escape") cancelEdit();
    });
    li.appendChild(editInput);

    const actions = document.createElement("div");
    actions.className = "task-actions";
    actions.append(
      makeButton("Save", "btn-save", () => saveEdit(task, editInput.value)),
      makeButton("Cancel", "", cancelEdit)
    );
    li.appendChild(actions);

    setTimeout(() => editInput.focus(), 0);
    return li;
  }

  const title = document.createElement("span");
  title.className = "task-title";
  title.textContent = task.title; // textContent keeps user input safe from HTML injection
  li.appendChild(title);

  const actions = document.createElement("div");
  actions.className = "task-actions";
  actions.append(
    makeButton("Edit", "", () => startEdit(task.id)),
    makeButton("Delete", "btn-danger", () => deleteTask(task))
  );
  li.appendChild(actions);

  return li;
}

function render() {
  const todo = tasks.filter((t) => !t.completed);
  const done = tasks.filter((t) => t.completed);

  todoList.replaceChildren(
    ...(todo.length ? todo.map(renderTask) : [emptyItem("Nothing to do. Add a task above to get started.")])
  );
  doneList.replaceChildren(
    ...(done.length ? done.map(renderTask) : [emptyItem("Completed tasks will show up here.")])
  );

  todoCount.textContent = todo.length;
  doneCount.textContent = done.length;
  summaryEl.textContent = tasks.length
    ? `${done.length} of ${tasks.length} tasks completed`
    : "No tasks yet";
}

/* ---------- Actions ---------- */

async function loadTasks() {
  if (API_URL.includes("YOUR_PROJECT_ID")) {
    summaryEl.textContent = "Setup needed";
    showStatus("Add your MockAPI endpoint to API_URL at the top of script.js.", "info");
    render();
    return;
  }
  try {
    const data = await api.list();
    tasks = data.sort((a, b) => Number(a.id) - Number(b.id));
    clearStatus();
  } catch {
    showStatus("Couldn't load your tasks. Check your connection and reload the page.");
  }
  render();
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = input.value.trim();
  if (!title) return;

  addBtn.disabled = true;
  try {
    const created = await api.create(title);
    tasks.push(created);
    input.value = "";
    clearStatus();
    render();
  } catch {
    showStatus("Couldn't add the task. Try again.");
  } finally {
    addBtn.disabled = false;
    input.focus();
  }
});

async function toggleTask(task) {
  try {
    const updated = await api.update(task.id, { completed: !task.completed });
    task.completed = updated.completed;
    clearStatus();
  } catch {
    showStatus("Couldn't update the task. Try again.");
  }
  render();
}

function startEdit(id) {
  editingId = id;
  render();
}

function cancelEdit() {
  editingId = null;
  render();
}

async function saveEdit(task, value) {
  const title = value.trim();
  if (!title) {
    showStatus("A task needs a title. Type something or cancel.");
    return;
  }
  try {
    const updated = await api.update(task.id, { title });
    task.title = updated.title;
    editingId = null;
    clearStatus();
  } catch {
    showStatus("Couldn't save your changes. Try again.");
  }
  render();
}

async function deleteTask(task) {
  if (!confirm(`Delete "${task.title}"?`)) return;
  try {
    await api.remove(task.id);
    tasks = tasks.filter((t) => t.id !== task.id);
    clearStatus();
  } catch {
    showStatus("Couldn't delete the task. Try again.");
  }
  render();
}

loadTasks();

/* ---------- Site chrome: mobile menu and footer year ---------- */
const menuBtn = document.getElementById("menuBtn");
const mainNav = document.getElementById("mainNav");

function setMenu(open) {
  mainNav.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}

menuBtn.addEventListener("click", () => setMenu(!mainNav.classList.contains("open")));
mainNav.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

document.getElementById("year").textContent = new Date().getFullYear();