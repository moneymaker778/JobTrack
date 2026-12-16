
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "./api";
import Dashboard from "./pages/Dashboard";

import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";

import "./App.css";

function App() {
  const [user, setUser] = useState(undefined);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    api("/auth/me").then(profile => {
      if (active) setUser(profile);
    }).catch(err => {
      if (!active) return;
      if (err.status === 401) setUser(null);
      else setError(err.message);
    });
    return () => { active = false; };
  }, []);

  if (error) return <main className="auth-page"><div className="auth-card">
    <p role="alert">{error}</p>
    <button className="primary-btn" onClick={() => window.location.reload()}>Retry</button>
  </div></main>;
  if (user === undefined) return <p className="auth-page" role="status">Checking session…</p>;
  const home = <Navigate to="/dashboard" replace />;
  return (
    <BrowserRouter>

      <Routes>

        <Route path="/" element={<LandingPage user={user} />} />

        <Route path="/login" element={user ? home : <LoginPage onAuth={setUser} />} />

        <Route path="/signup" element={user ? home : <SignupPage onAuth={setUser} />} />
        {["/dashboard", "/applications", "/profile"].map(path => <Route key={path} path={path} element={user
          ? <Dashboard user={user} signOut={setUser} />
          : <Navigate to="/login" replace />} />) }
        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>

    </BrowserRouter>
  );
}

export default App;


