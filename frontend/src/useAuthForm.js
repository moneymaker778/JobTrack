import { useState } from "react";
import { api } from "./api";

export function useAuthForm(action, onAuth) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const { confirm, remember, ...data } = Object.fromEntries(new FormData(event.currentTarget));
    if (action === "register" && data.password !== confirm) {
      return setError("Passwords do not match.");
    }
    setError("");
    setBusy(true);
    try {
      onAuth(await api("/auth/" + action, "POST", { ...data, remember: !!remember }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return { submit, error, busy };
}
