const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8787";

async function request(path, options) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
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
  });
}
