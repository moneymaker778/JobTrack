export async function api(path, method = "GET", data) {
  let response;
  try {
    response = await fetch((import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "") + path, {
      method, credentials: "include",
      headers: { "Content-Type": "application/json", "X-JobTrack": "1" },
      body: data && JSON.stringify(data),
      signal: AbortSignal.timeout(20000)
    });
  } catch {
    throw new Error("Could not reach JobTrack. Check your connection and refresh.");
  }
  if (response.status === 204) return null;
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    const error = new Error(result?.message || "Server unavailable. Please try again.");
    error.status = response.status;
    throw error;
  }
  return result;
}
