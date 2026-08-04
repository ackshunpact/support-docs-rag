// In a combined deploy (see render.yaml) the client is served from the same
// origin as the API, so an unset VITE_API_BASE_URL just means "same origin"
// — no env var needed in production. Local dev sets it to the API dev server.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

const ACCESS_CODE_KEY = "jobRagAccessCode";

// Not real auth — just a passphrase held in this tab's sessionStorage so the
// paid /api/search endpoint isn't wide open to anyone with the link. See
// server/src/routes/search.js.
export function getStoredAccessCode() {
  return sessionStorage.getItem(ACCESS_CODE_KEY) || "";
}

export function setStoredAccessCode(code) {
  if (code) {
    sessionStorage.setItem(ACCESS_CODE_KEY, code);
  } else {
    sessionStorage.removeItem(ACCESS_CODE_KEY);
  }
}

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed with status ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export function fetchJobs() {
  return request("/api/jobs").then((d) => d.jobs);
}

export function fetchJob(id) {
  return request(`/api/jobs/${id}`).then((d) => d.job);
}

export function searchJobs(query) {
  return request("/api/search", {
    method: "POST",
    body: JSON.stringify({ query }),
    headers: { "X-Demo-Access-Code": getStoredAccessCode() },
  });
}
