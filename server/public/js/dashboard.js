import { apiGet, apiPost, apiPut, apiDelete } from "./api.js";

// state
let currentServer = null;
let serversCache = [];
let conditionsSchema = null;
let userData = null;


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
  await loadUserData();
}

function attachGlobalHandlers() {
  document.getElementById("logoutBtn").addEventListener("click", () => {
    location.href = "/api/auth/logout"; 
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
  commandsEl.innerHTML = `<div class="empty"> <div class="loader"></div>  Loading commands…</div>`;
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
    commandsEl.innerHTML = `<div class="empty">No commands yet — create your first one!<br>Hasn't added the bot yet? <button class="btn ghost" id="addBotBtn">Add Bot</button></div>`;
    document.getElementById("addBotBtn").addEventListener("click", () => {
      window.location.href = `/add?server=${currentServer.id}`;
    });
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
  const reward = command?.reward || null;

  const html = `
    <div style="margin-bottom:24px;border-bottom:1px solid var(--border);padding-bottom:16px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;">
        <div>
          <h2 style="margin:0 0 4px 0;font-size:24px;font-weight:700;">${mode === "create" ? "Create Command" : "Edit Command"}</h2>
          ${mode === "edit" ? `<p style="margin:0;color:var(--text-secondary);font-size:13px;">Command: <code style="background:rgba(0,0,0,0.2);padding:2px 6px;border-radius:4px;font-family:monospace;">${escapeHtml(name)}</code></p>` : ""}
        </div>
        <button class="btn ghost small" id="closeModal" style="white-space:nowrap;">Close ✕</button>
      </div>
    </div>

    <div class="form-row"><div class="col">
      <label>Command Name</label>
      <input id="cmd_name" type="text" placeholder="my-command" value="${escapeHtml(name)}" ${mode === "edit" ? "disabled" : ""} />
      <div class="cond-field-hint" style="margin-top:4px;">Unique identifier for this command</div>
    </div></div>

    <div class="form-row"><div class="col">
      <label>Description</label>
      <input id="cmd_desc" type="text" placeholder="What does this command do?" value="${escapeHtml(description)}" />
      <div class="cond-field-hint" style="margin-top:4px;">Optional brief description of the command's purpose</div>
    </div></div>

    <div style="margin-bottom:16px;">
      <label class="title">Reward (Optional)</label>
      <div style="display:flex;gap:10px;align-items:flex-end;">
        <div style="flex:1;">
          <label style="font-size:13px;color:var(--text-secondary);margin-bottom:4px;display:block;">Role ID</label>
          <input id="cmd_reward_role" type="text" placeholder="Enter role ID to award on success" value="${reward?.role_id ? escapeHtml(reward.role_id) : ""}" />
          <div class="cond-field-hint" style="margin-top:4px;">Optional: Award this role when user meets all conditions</div>
        </div>
        ${reward ? `<button class="btn btn-danger small" id="removeRewardBtn" style="white-space:nowrap;">Remove</button>` : ""}
      </div>
    </div>

    <div style="margin-bottom:16px;">
      <label class="title">Conditions</label>
      <div id="condEditorWrapper"></div>
    </div>

    <details style="margin-bottom:16px;cursor:pointer;">
      <summary style="padding:8px;border-radius:var(--radius);background:rgba(88,101,242,0.05);border:1px solid var(--border);cursor:pointer;user-select:none;">
        <strong>Advanced JSON Editor</strong> <span style="font-size:12px;color:var(--muted);">(for bulk imports)</span>
      </summary>
      <textarea id="cmd_conditions" style="margin-top:10px;">${escapeHtml(conditions)}</textarea>
    </details>

    <div style="display:flex;gap:10px;justify-content:flex-end;">
      <button class="btn ghost" id="pasteSample">Sample JSON</button>
      <button class="btn" id="saveCmd">${mode === "create" ? "Create Command" : "Save Changes"}</button>
    </div>
  `;

  showModal(html);

  const wrapper = document.getElementById("condEditorWrapper");
  const existing = command?.conditions || {};
  const editor = renderConditionEditor(conditionsSchema, existing);
  wrapper.appendChild(editor);

  document.getElementById("closeModal").addEventListener("click", hideModal);
  
  // Handle remove reward button if it exists
  const removeRewardBtn = document.getElementById("removeRewardBtn");
  if (removeRewardBtn) {
    removeRewardBtn.addEventListener("click", () => {
      document.getElementById("cmd_reward_role").value = "";
      removeRewardBtn.style.display = "none";
    });
  }
  
  document.getElementById("pasteSample").addEventListener("click", () => {
    document.querySelector("details").open = true;
    document.getElementById("cmd_conditions").value = JSON.stringify({
      required_role: "",
      deny_if_has_role: "",
      deny_bots: false,
      require_bot: false,
      min_account_age_days: 0,
      min_server_age_days: 0,
      must_be_booster: false,
      user_cooldown_seconds: 0,
      time_window: { start: "", end: "" },
      allowed_days: [],
      requires_reaction: { message_id: "", emoji: "" }
    }, null, 2);
  });

  document.getElementById("saveCmd").addEventListener("click", async () => {
    const nameVal = document.getElementById("cmd_name").value.trim();
    const descVal = document.getElementById("cmd_desc").value.trim();
    const rewardRoleId = document.getElementById("cmd_reward_role").value.trim();

    // Validation
    if (!nameVal) {
      return showToast("Command name is required", true);
    }
    if (nameVal.length > 100) {
      return showToast("Command name must be 100 characters or less", true);
    }
    if (!/^[\w-]+$/.test(nameVal)) {
      return showToast("Command name can only contain letters, numbers, hyphens, and underscores", true);
    }

    let condVal;
    const details = document.querySelector("details");
    if (details && details.open) {
      try {
        condVal = JSON.parse(document.getElementById("cmd_conditions").value || "{}");
      } catch {
        return showToast("Invalid JSON in Advanced Editor", true);
      }
    } else {
      const editor = document.getElementById("condEditorWrapper");
      condVal = readConditionEditor(editor, conditionsSchema);
    }

    // Build payload
    const payload = { 
      name: nameVal, 
      description: descVal, 
      conditions: condVal 
    };

    // Add reward if role ID is provided
    if (rewardRoleId) {
      payload.reward = { role_id: rewardRoleId };
    }

    const ok = await saveCommand(payload, mode, name);
    if (ok) {
      hideModal();
      showToast(mode === "create" ? "Command created successfully" : "Command saved successfully");
    }
  });
}

/* import modal */
function showImportModal() {
  const html = `
    <div style="margin-bottom:20px;">
      <h2 style="margin:0 0 8px 0;font-size:24px;font-weight:700;">Import Commands</h2>
      <p style="margin:0;color:var(--text-secondary);font-size:13px;">Paste a JSON array of command objects to bulk import them into this server.</p>
    </div>

    <label style="display:block;margin-bottom:8px;">JSON Array</label>
    <textarea id="importArea" placeholder='[{"name":"command1","description":"Description","conditions":{},"reward":{"role_id":"123456789"}}]'></textarea>

    <div style="color:var(--text-secondary);font-size:12px;margin-top:8px;padding:10px;background:rgba(88,101,242,0.05);border-radius:var(--radius);border-left:3px solid var(--accent);">
      <strong>Format:</strong> Array of objects with <code style="background:rgba(0,0,0,0.2);padding:2px 4px;border-radius:2px;">{name, description, conditions, reward}</code>
    </div>

    <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px;">
      <button class="btn ghost" id="closeImport">Cancel</button>
      <button class="btn" id="doImport">Import</button>
    </div>
  `;
  showModal(html);
  document.getElementById("closeImport").addEventListener("click", hideModal);
  document.getElementById("doImport").addEventListener("click", async () => {
    const raw = document.getElementById("importArea").value.trim();
    
    if (!raw) {
      return showToast("Paste JSON data first", true);
    }

    let arr;
    try {
      arr = JSON.parse(raw);
    } catch (e) {
      return showToast(`Invalid JSON: ${e.message}`, true);
    }

    if (!Array.isArray(arr)) {
      return showToast("Expected a JSON array of commands", true);
    }

    if (arr.length === 0) {
      return showToast("Array is empty", true);
    }

    let success = 0;
    let failures = 0;
    
    for (const cmd of arr) {
      if (!cmd.name || typeof cmd.name !== "string") {
        failures++;
        continue;
      }

      const payload = { 
        name: cmd.name, 
        description: cmd.description || "", 
        conditions: cmd.conditions || {} 
      };
      
      // Include reward if provided
      if (cmd.reward && cmd.reward.role_id) {
        payload.reward = cmd.reward;
      }
      
      const res = await apiPost(`/commands/${currentServer.id}`, payload);
      if (res.ok) {
        success++;
      } else {
        failures++;
      }
    }

    hideModal();
    await loadCommands(currentServer.id);
    
    if (failures === 0) {
      showToast(`Successfully imported ${success} command${success !== 1 ? "s" : ""}`);
    } else {
      showToast(`Imported ${success}, failed ${failures}`, failures > success);
    }
  });
}

function renderConditionEditor(schema, values = {}) {
  const root = document.createElement("div");
  root.className = "conditions-editor";

  // Organize conditions into logical groups
  const groups = {
    "User Restrictions": ["required_role", "deny_if_has_role", "deny_bots", "require_bot", "username_includes", "require_nickname", "deny_roles_above_position"],
    "Account Age": ["min_account_age_days", "min_server_age_days", "joined_before_timestamp"],
    "Server Status": ["must_be_booster"],
    "Time & Scheduling": ["time_window", "allowed_days"],
    "Engagement": ["user_cooldown_seconds", "requires_reaction"]
  };

  function createField(key, rule, value) {
    const wrapper = document.createElement("div");
    wrapper.className = "cond-field";

    // Header with label and description
    const header = document.createElement("div");
    header.className = "label-with-desc";
    
    const label = document.createElement("label");
    label.textContent = rule.label || formatLabel(key);
    header.appendChild(label);

    if (rule.description) {
      const desc = document.createElement("span");
      desc.className = "label-desc";
      desc.textContent = rule.description;
      header.appendChild(desc);
    }
    wrapper.appendChild(header);

    // Input field
    if (rule.type === "string") {
      const input = document.createElement("input");
      input.type = "text";
      input.placeholder = rule.placeholder || "";
      input.value = value || "";
      input.dataset.key = key;
      wrapper.appendChild(input);
    } else if (rule.type === "number") {
      const input = document.createElement("input");
      input.type = "number";
      input.placeholder = rule.placeholder || "0";
      input.value = value ?? "";
      input.dataset.key = key;
      wrapper.appendChild(input);
    } else if (rule.type === "boolean") {
      const checkboxWrapper = document.createElement("div");
      checkboxWrapper.className = "checkbox-field";
      
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = value === true;
      box.dataset.key = key;
      checkboxWrapper.appendChild(box);

      const checkLabel = document.createElement("label");
      checkLabel.textContent = rule.label || formatLabel(key);
      checkboxWrapper.appendChild(checkLabel);
      
      wrapper.replaceChild(checkboxWrapper, header);
      wrapper.style.marginBottom = "8px";
      wrapper.style.paddingBottom = "8px";
    } else if (rule.type === "object") {
      const group = document.createElement("div");
      group.className = "cond-group";

      for (const subKey in rule.fields) {
        const subRule = rule.fields[subKey];
        const subValue = value ? value[subKey] : undefined;
        group.appendChild(createField(subKey, subRule, subValue));
      }

      wrapper.appendChild(group);
    } else if (rule.type === "array") {
      const input = document.createElement("input");
      input.type = "text";
      input.placeholder = "Enter comma-separated values (e.g., 1,2,3)";
      input.value = Array.isArray(value) ? value.join(",") : "";
      input.dataset.key = key;
      wrapper.appendChild(input);

      const hint = document.createElement("div");
      hint.className = "cond-field-hint";
      hint.textContent = rule.description || "Enter values separated by commas";
      wrapper.appendChild(hint);
    }

    return wrapper;
  }

  function formatLabel(key) {
    return key
      .split("_")
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  }

  // Render grouped conditions
  for (const [groupName, keys] of Object.entries(groups)) {
    const hasAnyKey = keys.some(k => k in schema);
    if (!hasAnyKey) continue;

    const groupTitle = document.createElement("div");
    groupTitle.className = "title";
    groupTitle.textContent = groupName;
    root.appendChild(groupTitle);

    for (const key of keys) {
      if (!(key in schema)) continue;
      const rule = schema[key];
      const value = values[key];
      root.appendChild(createField(key, rule, value));
    }
  }

  // Render any ungrouped conditions
  const groupedKeys = new Set(Object.values(groups).flat());
  const ungroupedKeys = Object.keys(schema).filter(k => !groupedKeys.has(k));
  
  if (ungroupedKeys.length > 0) {
    const groupTitle = document.createElement("div");
    groupTitle.className = "title";
    groupTitle.textContent = "Other";
    root.appendChild(groupTitle);

    for (const key of ungroupedKeys) {
      const rule = schema[key];
      const value = values[key];
      root.appendChild(createField(key, rule, value));
    }
  }

  return root;
}

// Extract values from condition editor
function readConditionEditor(container, schema) {
  const result = {};

  function readField(wrapper, key, rule) {
    if (rule.type === "string") {
      const input = wrapper.querySelector(`[data-key="${key}"]`);
      const val = input ? input.value.trim() : "";
      return val === "" ? undefined : val;
    }
    if (rule.type === "number") {
      const input = wrapper.querySelector(`[data-key="${key}"]`);
      if (!input || input.value === "") return undefined;
      const num = Number(input.value);
      return isNaN(num) ? undefined : num;
    }
    if (rule.type === "boolean") {
      const input = wrapper.querySelector(`[data-key="${key}"]`);
      return input ? input.checked : false;
    }
    if (rule.type === "array") {
      const input = wrapper.querySelector(`[data-key="${key}"]`);
      if (!input || input.value.trim() === "") return undefined;
      return input.value.split(",").map(v => {
        const num = Number(v.trim());
        return isNaN(num) ? v.trim() : num;
      });
    }
    if (rule.type === "object") {
      const group = wrapper.querySelector(".cond-group");
      if (!group) return undefined;
      
      const obj = {};
      let hasValue = false;
      
      for (const subKey in rule.fields) {
        const subRule = rule.fields[subKey];
        // Create a temporary wrapper to read the field
        const tempWrapper = document.createElement("div");
        tempWrapper.appendChild(group.cloneNode(true));
        
        const val = readFieldFromGroup(group, subKey, subRule);
        if (val !== undefined) {
          obj[subKey] = val;
          hasValue = true;
        }
      }
      
      return hasValue ? obj : undefined;
    }
    return undefined;
  }

  function readFieldFromGroup(group, key, rule) {
    const inputs = group.querySelectorAll(`[data-key="${key}"]`);
    if (inputs.length === 0) return undefined;
    
    const input = inputs[0];
    
    if (rule.type === "string") {
      const val = input.value.trim();
      return val === "" ? undefined : val;
    }
    if (rule.type === "number") {
      if (input.value === "") return undefined;
      const num = Number(input.value);
      return isNaN(num) ? undefined : num;
    }
    if (rule.type === "boolean") {
      return input.checked;
    }
    return undefined;
  }

  for (const key in schema) {
    const rule = schema[key];
    const val = readField(container, key, rule);
    if (val !== undefined) {
      result[key] = val;
    }
  }

  return result;
}

/* Load user Data */
async function loadUserData() {
  const res = await apiGet("/user");
  if (!res.ok) {
    showToast("Could not load user data", true);
    return;
  };
  const data = await res.json();
  userData = data.user || {};


  const avatar = document.querySelector(".avatar");
  avatar.src = `https://cdn.discordapp.com/avatars/${userData.id}/${userData.avatar}.png?size=64`;
  avatar.alt = userData.global_name;
}


/* toast notifications */
export function showToast(msg, isErr = false) {
  const t = document.createElement("div");
  t.className = "toast";
  t.style.position = "fixed";
  t.style.right = "20px";
  t.style.bottom = "20px";
  t.style.padding = "14px 18px";
  t.style.borderRadius = "8px";
  t.style.fontWeight = "500";
  t.style.fontSize = "14px";
  t.style.boxShadow = "0 8px 24px rgba(0, 0, 0, 0.4)";
  t.style.zIndex = "10000";
  t.style.animation = "slideUp 0.3s cubic-bezier(0.4, 0, 0.2, 1)";
  t.style.maxWidth = "300px";
  t.style.wordWrap = "break-word";
  
  if (isErr) {
    t.style.background = "rgba(240, 71, 71, 0.9)";
    t.style.color = "#fff";
    t.style.borderLeft = "4px solid #f04747";
  } else {
    t.style.background = "rgba(67, 181, 129, 0.9)";
    t.style.color = "#fff";
    t.style.borderLeft = "4px solid #43b581";
  }
  
  t.textContent = msg;
  document.body.appendChild(t);
  
  setTimeout(() => {
    t.style.animation = "slideDown 0.3s cubic-bezier(0.4, 0, 0.2, 1)";
    setTimeout(() => t.remove(), 300);
  }, 2500);
}

/* tiny escape helper */
function escapeHtml(s = "") {
  return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
