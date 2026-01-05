import { showToast } from "./dashboard.js";

// tiny API helper - expects auth stored in localStorage as 'oauth_code' or 'token'
const base = "/api";

function getAuthHeader() {
  return;
}

export async function apiGet(path) {
  // Wait 400ms before each request to avoid rate limiting
  await new Promise(resolve => setTimeout(resolve, 800));
  const res = await fetch(base + path, { headers: { ...getAuthHeader() } });

  if (res.status === 429) {
    const retryAfter = await res.json();
    showToast(`Rate limited, retrying in ${retryAfter.retry_after} seconds`, true);
    await new Promise(resolve => setTimeout(resolve, retryAfter.retry_after));
    return apiGet(path);
  }

  if (res.status === 401) {
    showToast("Not logged in", true);
    window.location.href = "/login";
  }

  return res;
}

export async function apiPost(path, body) {
  return fetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeader() },
    body: JSON.stringify(body)
  });
}

export async function apiPut(path, body) {
  return fetch(base + path, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeader() },
    body: JSON.stringify(body)
  });
}

export async function apiDelete(path) {
  return fetch(base + path, {
    method: "DELETE",
    headers: { ...getAuthHeader() }
  });
}
