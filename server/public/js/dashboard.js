import { apiGet, apiPost, apiPut, apiDelete } from "./api.js";

// state
let currentServer = null;
let serversCache = [];
let conditionsSchema = null;


const serversEl = document.getElementById("servers");
const commandsEl = document.getElementById("commands");
const serverTitle = document.getElementById("serverTitle");
const newCmdBtn = document.getElementById("newCmdBtn");

const modalRoot = document.getElementById("modalRoot");

// bootstrap
window.addEventListener("DOMContentLoaded", init);

async function init() {
  conditionsSchema = await fetch("/conditions/schema.json").then(r => r.json());
  await loadServers();
  attachGlobalHandlers();
}

function attachGlobalHandlers() {
  document.getElementById("logoutBtn").addEventListener("click", () => {
    document.cookie = "auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    location.href = "/"; // or your logout route
  });

  document.getElementById("importBtn").addEventListener("click", () => {
    showImportModal();
  });

  newCmdBtn.addEventListener("click", () => {
    showCommandModal({ mode: "create" });
  });
}

async function loadServers() {
  const res = await apiGet("/servers");
  if (!res.ok) {
    serversEl.innerHTML = `<div class="empty">Could not load servers. Try logging in again.</div>`;
    return;
  }

  const data = await res.json();
  serversCache = data.servers || [];
  renderServers(serversCache);
}

function renderServers(list) {
  serversEl.innerHTML = "";
  if (list.length === 0) {
    serversEl.innerHTML = `<div class="empty">No servers found</div>`;
    return;
  }

  for (const s of list) {
    const btn = document.createElement("div");
    btn.className = "server-item";
    btn.dataset.serverId = s.id;
    btn.innerHTML = `<div style="flex:1">
        <div style="font-weight:700">${escapeHtml(s.name)}</div>
        <div class="small">${s.owner ? "Owner" : "Member"}</div>
      </div>`;
    btn.addEventListener("click", () => selectServer(s));
    serversEl.appendChild(btn);
  }
}

async function selectServer(s) {
  currentServer = s;
  serverTitle.textContent = s.name;
  newCmdBtn.disabled = false;

  // mark active
  Array.from(serversEl.children).forEach(ch => ch.classList.toggle("active", ch.dataset.serverId === s.id));

  // load commands
  await loadCommands(s.id);
}

async function loadCommands(serverId) {
  commandsEl.innerHTML = `<div class="empty">Loading commands…</div>`;
  const res = await apiGet(`/commands/${serverId}`);
  if (!res.ok) {
    commandsEl.innerHTML = `<div class="empty">Could not load commands.</div>`;
    return;
  }
  const data = await res.json();
  renderCommands(data.commands || []);
}

function renderCommands(list) {
  commandsEl.innerHTML = "";
  if (list.length === 0) {
    commandsEl.innerHTML = `<div class="empty">No commands yet — create your first one!</div>`;
    return;
  }

  for (const c of list) {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <h3>${escapeHtml(c.id)}</h3>
      <p>${escapeHtml(c.description || "")}</p>
      <div class="kv">Conditions: <span class="small">${escapeHtml(JSON.stringify(c.conditions || {}))}</span></div>
      <div class="card-actions">
        <button class="btn ghost btn-edit">Edit</button>
        <button class="btn ghost btn-copy">Copy</button>
        <button class="btn btn-danger btn-delete">Delete</button>
      </div>
    `;

    card.querySelector(".btn-edit").addEventListener("click", () => showCommandModal({ mode: "edit", command: c }));
    card.querySelector(".btn-delete").addEventListener("click", () => removeCommand(c));
    card.querySelector(".btn-copy").addEventListener("click", () => {
      navigator.clipboard.writeText(JSON.stringify(c, null, 2));
      showToast("Copied JSON to clipboard");
    });

    commandsEl.appendChild(card);
  }
}

/* ---------- CRUD actions ---------- */

async function removeCommand(c) {
  if (!confirm(`Delete command "${c.id}"?`)) return;
  const res = await apiDelete(`/commands/${currentServer.id}/${encodeURIComponent(c.id)}`);
  if (!res.ok) return showToast("Could not delete command", true);
  await loadCommands(currentServer.id);
  showToast("Deleted");
}

async function saveCommand(payload, mode, origName) {
  if (!currentServer) return showToast("Select a server first", true);

  const path = `/commands/${currentServer.id}` + (mode === "edit" ? `/${encodeURIComponent(origName)}` : "");
  const res = mode === "create" ? await apiPost(path, payload) : await apiPut(path, payload);
  if (!res.ok) {
    const err = await res.text();
    showToast("Error: " + err, true);
    return false;
  }
  await loadCommands(currentServer.id);
  return true;
}

/* ---------- Modals ---------- */
function enableModalA11y() {
  const modal = modalRoot.querySelector(".modal");
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.focus();

  function esc(e) {
    if (e.key === "Escape") hideModal();
  }
  document.addEventListener("keydown", esc);

  modalRoot._cleanup = () => {
    document.removeEventListener("keydown", esc);
  };
}

function showModal(html) {
  modalRoot.innerHTML = `<div class="modal" tabindex="-1">${html}</div>`;
  modalRoot.classList.add("show");
  enableModalA11y();
}

function hideModal() {
  modalRoot.classList.remove("show");
  modalRoot.innerHTML = "";
  modalRoot._cleanup?.();
}


/* command create/edit modal */
function showCommandModal({ mode = "create", command = null } = {}) {
  const name = command?.id || "";
  const description = command?.description || "";
  const conditions = command?.conditions ? JSON.stringify(command.conditions, null, 2) : "{}";

  const html = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <h3>${mode === "create" ? "New Command" : `Edit: ${escapeHtml(name)}`}</h3>
      <button class="btn ghost" id="closeModal">Close</button>
    </div>

    <div class="form-row"><div class="col">
      <label>Command name</label>
      <input id="cmd_name" type="text" value="${escapeHtml(name)}" ${mode === "edit" ? "disabled" : ""} />
    </div></div>

    <div class="form-row"><div class="col">
      <label>Description</label>
      <input id="cmd_desc" type="text" value="${escapeHtml(description)}" />
    </div></div>

    <label class="title">Conditions</label>
    <div id="condEditorWrapper"></div>

    <button id="toggleAdvanced" class="btn ghost small">Advanced JSON</button>
    <textarea id="cmd_conditions" style="display:none;height:140px;">${escapeHtml(conditions)}</textarea>


    <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:12px">
      <button class="btn ghost" id="pasteSample">Sample</button>
      <button class="btn" id="saveCmd">${mode === "create" ? "Create" : "Save"}</button>
    </div>
  `;

  showModal(html);

  const wrapper = document.getElementById("condEditorWrapper");
  const existing = command?.conditions || {};
  const editor = renderConditionEditor(conditionsSchema, existing);
  wrapper.appendChild(editor);

  // Toggle advanced
  document.getElementById("toggleAdvanced").addEventListener("click", () => {
    const ta = document.getElementById("cmd_conditions");
    ta.style.display = ta.style.display === "none" ? "block" : "none";
  });


  document.getElementById("closeModal").addEventListener("click", hideModal);
  document.getElementById("pasteSample").addEventListener("click", () => {
    document.getElementById("cmd_conditions").value = JSON.stringify({
      required_role: "",
      min_account_age_days: 0,
      min_server_age_days: 0,
      deny_bots: false,
      user_cooldown_seconds: 0,
      requires_reaction: { channel_id: "", message_id: "", emoji: "" },
      min_messages: 0,
      max_server_uses: 0
    }, null, 2);
  });

  document.getElementById("saveCmd").addEventListener("click", async () => {
    const nameVal = document.getElementById("cmd_name").value.trim();
    const descVal = document.getElementById("cmd_desc").value.trim();
    const ta = document.getElementById("cmd_conditions");

    let condVal;
    if (ta.style.display === "block") {
      try { condVal = JSON.parse(ta.value || "{}"); }
      catch { return showToast("Invalid JSON in advanced mode", true); }
    } else {
      const editor = document.getElementById("condEditorWrapper");
      condVal = readConditionEditor(editor, conditionsSchema);
    }


    const ok = await saveCommand({ name: nameVal, description: descVal, conditions: condVal }, mode, name);
    if (ok) {
      hideModal();
      showToast(mode === "create" ? "Created" : "Saved");
    }
  });
}

/* import modal */
function showImportModal() {
  const html = `
    <h3>Import commands</h3>
    <p class="small">Paste a JSON array of commands: [{name,description,conditions}]</p>
    <textarea id="importArea" placeholder='[{"name":"x","description":"x","conditions":{}}]'></textarea>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px">
      <button class="btn ghost" id="closeImport">Close</button>
      <button class="btn" id="doImport">Import</button>
    </div>
  `;
  showModal(html);
  document.getElementById("closeImport").addEventListener("click", hideModal);
  document.getElementById("doImport").addEventListener("click", async () => {
    const raw = document.getElementById("importArea").value;
    let arr;
    try { arr = JSON.parse(raw); }
    catch { return showToast("Invalid JSON", true); }
    if (!Array.isArray(arr)) return showToast("Expected an array", true);

    let failures = 0;
    for (const cmd of arr) {
      const payload = { name: cmd.name, description: cmd.description || "", conditions: cmd.conditions || {} };
      const res = await apiPost(`/commands/${currentServer.id}`, payload);
      if (!res.ok) failures++;
    }
    hideModal();
    await loadCommands(currentServer.id);
    showToast(`Imported, ${failures} failed`);
  });
}

function renderConditionEditor(schema, values = {}) {
  const root = document.createElement("div");
  root.className = "conditions-editor";

  function createField(key, rule, value) {
    const wrapper = document.createElement("div");
    wrapper.className = "cond-field";

    const label = document.createElement("label");
    label.textContent = rule.label || key;
    wrapper.appendChild(label);

    // Simple types
    if (rule.type === "string") {
      const input = document.createElement("input");
      input.type = "text";
      input.value = value || "";
      input.dataset.key = key;
      wrapper.appendChild(input);
    }

    if (rule.type === "number") {
      const input = document.createElement("input");
      input.type = "number";
      input.value = value ?? NaN;
      input.dataset.key = key;
      wrapper.appendChild(input);
    }

    if (rule.type === "boolean") {
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = value === true;
      box.dataset.key = key;
      wrapper.appendChild(box);
    }

    // Nested objects
    if (rule.type === "object") {
      const group = document.createElement("div");
      group.className = "cond-group";
      group.style.marginLeft = "12px";

      for (const subKey in rule.fields) {
        const subRule = rule.fields[subKey];
        const subValue = value ? value[subKey] : undefined;
        group.appendChild(createField(subKey, subRule, subValue));
      }

      wrapper.appendChild(group);
    }

    return wrapper;
  }

  for (const key in schema) {
    const rule = schema[key];
    const value = values[key];
    root.appendChild(createField(key, rule, value));
  }

  return root;
}

// Extract values
function readConditionEditor(container, schema) {
  const result = {};

  // Helper to find a cond-field by its label text
  function findFieldByLabel(parent, labelText) {
    const fields = parent.querySelectorAll(".cond-field");
    for (const field of fields) {
      const label = field.querySelector("label");
      if (label && label.textContent === labelText) {
        return field;
      }
    }
    return null;
  }

  function readField(wrapper, key, rule) {
    if (rule.type === "string") {
      const input = wrapper.querySelector(`[data-key="${key}"]`);
      return input.value;
    }
    if (rule.type === "number") {
      const input = wrapper.querySelector(`[data-key="${key}"]`);
      return Number(input.value);
    }
    if (rule.type === "boolean") {
      const input = wrapper.querySelector(`[data-key="${key}"]`);
      return input.checked;
    }
    if (rule.type === "object") {
      const group = wrapper.querySelector(".cond-group");
      const obj = {};
      for (const subKey in rule.fields) {
        const subRule = rule.fields[subKey];
        const labelText = subRule.label || subKey;
        const subWrapper = findFieldByLabel(group, labelText);
        if (subWrapper) {
          obj[subKey] = readField(subWrapper, subKey, subRule);
        }
      }
      return obj;
    }
  }

  for (const key in schema) {
    const labelText = schema[key].label || key;
    const wrapper = findFieldByLabel(container, labelText);
    if (!wrapper) continue;
    result[key] = readField(wrapper, key, schema[key]);
  }

  return result;
}


/* toast */
export function showToast(msg, isErr = false) {
  const t = document.createElement("div");
  t.className = "toast";
  t.style.position = "fixed";
  t.style.right = "20px";
  t.style.bottom = "20px";
  t.style.padding = "10px 14px";
  t.style.borderRadius = "10px";
  t.style.background = isErr ? "rgba(204, 25, 25, 0.12)" : "rgba(37, 37, 37, 0.12)";
  t.style.color = isErr ? "#ffdddd" : "#dfefff";
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}

/* tiny escape helper */
function escapeHtml(s = "") {
  return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
